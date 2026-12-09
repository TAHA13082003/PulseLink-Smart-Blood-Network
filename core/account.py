from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator as tokens
from django.core.exceptions import ValidationError as Invalid
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.db.models import Count, Sum
from rest_framework.exceptions import ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from .extras import forecast
from .models import BloodRequest, Donation, Donor, Event, Notification

def check(fn, *args):
    try:
        fn(*args)
    except Invalid as e:
        raise ValidationError(e.messages)

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Me(APIView):
    def get(self, request):
        return Response({"username": request.user.username, "email": request.user.email})
    def patch(self, request):
        if not request.user.check_password(str(request.data.get("password", ""))):
            raise ValidationError("Current password is wrong.")
        email = str(request.data.get("email", ""))
        check(validate_email, email)
        request.user.email = email
        request.user.save()
        return self.get(request)

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Reset(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        email = str(request.data.get("email", ""))
        for u in User.objects.filter(email__iexact=email, is_active=True) if email else []:
            if u.has_usable_password():
                send_mail("PulseLink password reset", f"User ID: {u.pk}\nCode: {tokens.make_token(u)}", None, [u.email])
        return Response({"detail": "If that email is registered, a code was sent."})

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class ResetConfirm(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        uid = str(request.data.get("uid", ""))
        u = User.objects.filter(pk=int(uid), is_active=True).first() if uid.isdecimal() else None
        if not u or not tokens.check_token(u, str(request.data.get("token", ""))):
            raise ValidationError("Invalid or expired code.")
        password = str(request.data.get("password", ""))
        check(validate_password, password, u)
        u.set_password(password)
        u.save()
        return Response({"detail": "Password changed."})

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class History(APIView):
    def get(self, request, pk):
        get_object_or_404(BloodRequest, pk=pk, requester=request.user)
        return Response(list(Event.objects.filter(target=f"BloodRequest:{pk}").order_by("id").values("action", "created")))

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Dashboard(APIView):
    def get(self, request):
        mine = BloodRequest.objects.filter(requester=request.user)
        data = {
            "requests": list(mine.values("status").annotate(total=Count("id")).order_by("status")),
            "donations": list(Donation.objects.filter(donor__user=request.user).order_by("-date").values("date")),
            "unread": Notification.objects.filter(user=request.user, read=False).count()}
        if request.user.is_staff:
            data["admin"] = {
                "donors": Donor.objects.count(), "available": Donor.objects.filter(available=True).count(),
                "demand": list(BloodRequest.objects.filter(status="open").values("blood_group").annotate(units=Sum("units")).order_by("blood_group")),
                "forecast": forecast()}
        return Response(data)
