from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
import base64, json, logging, os, re, secrets, urllib.parse, urllib.request
from datetime import timedelta
from urllib.parse import urlsplit
from django.contrib.auth.hashers import check_password, make_password
from django.utils import timezone
from pywebpush import WebPushException, webpush
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle
from rest_framework.views import APIView
from .models import Phone, PushSub

log = logging.getLogger(__name__)
# The server posts to these URLs, so only known push services are allowed.
PUSH_HOSTS = ("fcm.googleapis.com", "push.services.mozilla.com", "push.apple.com", "notify.windows.com")

def sms_ready():
    return all(os.getenv(k) for k in ("TWILIO_SID", "TWILIO_TOKEN", "TWILIO_FROM"))

def send_sms(to, text):
    sid = os.environ["TWILIO_SID"]
    auth = base64.b64encode(f"{sid}:{os.environ['TWILIO_TOKEN']}".encode()).decode()
    data = urllib.parse.urlencode({"To": to, "From": os.environ["TWILIO_FROM"], "Body": text}).encode()
    req = urllib.request.Request(f"https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json", data, {"Authorization": f"Basic {auth}"})
    urllib.request.urlopen(req, timeout=10).close()

def deliver(user_id, text):
    phone = Phone.objects.filter(user_id=user_id, verified=True, user__is_active=True).first()
    if phone and sms_ready():
        try:
            send_sms(phone.number, text)
        except OSError:
            log.exception("SMS failed for user %s", user_id)
    key = os.getenv("VAPID_PRIVATE_KEY")
    for s in PushSub.objects.filter(user_id=user_id, user__is_active=True) if key else []:
        try:
            webpush({"endpoint": s.endpoint, "keys": {"p256dh": s.p256dh, "auth": s.auth}}, json.dumps({"body": text}),
                    vapid_private_key=key, vapid_claims={"sub": os.getenv("VAPID_SUBJECT", "mailto:admin@example.com")}, timeout=10)
        except WebPushException as e:
            if e.response is not None and e.response.status_code in (404, 410):
                s.delete()
            log.warning("Push failed for user %s", user_id)
        except (OSError, ValueError):
            log.exception("Push failed for user %s", user_id)

class CodeThrottle(UserRateThrottle):
    scope, rate = "sms_code", "3/hour"

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class SmsStart(APIView):
    throttle_classes = [CodeThrottle]
    def post(self, request):
        number = str(request.data.get("phone", ""))
        if not re.fullmatch(r"\+[1-9][0-9]{7,14}", number):
            raise ValidationError("Use international format, for example +8801XXXXXXXXX.")
        if not sms_ready():
            return Response({"detail": "SMS is not configured on this server."}, status=503)
        code = f"{secrets.randbelow(10 ** 6):06d}"
        try:
            send_sms(number, f"PulseLink code: {code}")
        except OSError:
            return Response({"detail": "Could not send the SMS."}, status=502)
        Phone.objects.update_or_create(user=request.user, defaults={"number": number, "code_hash": make_password(code),
            "expires": timezone.now() + timedelta(minutes=10), "attempts": 0, "verified": False})
        return Response({"detail": "Code sent."})

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class SmsConfirm(APIView):
    def post(self, request):
        p = Phone.objects.filter(user=request.user, expires__gt=timezone.now(), attempts__lt=5).first()
        if p:
            p.attempts += 1
            p.verified = check_password(str(request.data.get("code", "")), p.code_hash)
            if p.verified:
                p.expires = None
            p.save()
        if not p or not p.verified:
            raise ValidationError("Wrong or expired code.")
        return Response({"detail": "SMS notifications are on."})

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Push(APIView):
    def get(self, request):
        return Response({"key": os.getenv("VAPID_PUBLIC_KEY", "")})
    def post(self, request):
        endpoint, keys = str(request.data.get("endpoint", "")), request.data.get("keys")
        url = urlsplit(endpoint)
        host = url.hostname or ""
        if (url.scheme != "https" or len(endpoint) > 600 or not any(host == h or host.endswith("." + h) for h in PUSH_HOSTS)
                or not isinstance(keys, dict) or not keys.get("p256dh") or not keys.get("auth")):
            raise ValidationError("Invalid subscription.")
        PushSub.objects.update_or_create(endpoint=endpoint, defaults={"user": request.user, "p256dh": str(keys["p256dh"])[:200], "auth": str(keys["auth"])[:100]})
        return Response({"detail": "Push notifications are on."})
    def delete(self, request):
        PushSub.objects.filter(user=request.user).delete()
        Phone.objects.filter(user=request.user).delete()
        return Response({"detail": "SMS and push are off."})
