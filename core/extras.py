from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from datetime import timedelta
from django.utils import timezone
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from .ml import best
from .models import GROUPS, BloodRequest, Donor

# (keywords, English, Bangla). First match wins, so emergency stays first.
TOPICS = [
    (("emergency", "urgent", "bleeding", "জরুরি", "রক্তক্ষরণ"), "Do not wait for this app. Go to the nearest hospital or call 999 in Bangladesh.", "এই অ্যাপের জন্য অপেক্ষা করবেন না। নিকটস্থ হাসপাতালে যান অথবা ৯৯৯-এ কল করুন।"),
    (("status", "স্ট্যাটাস", "অবস্থা"), "A request is open or cancelled. A donor invitation is pending, accepted or declined.", "রিকোয়েস্ট open বা cancelled হয়। ডোনারকে পাঠানো অনুরোধ pending, accepted বা declined হয়।"),
    (("eligib", "interval", "যোগ্য"), "The app only checks the time since your last donation. A health professional must confirm you can donate.", "অ্যাপ শুধু শেষ রক্তদানের পর কত দিন হয়েছে তা দেখে। আপনি রক্ত দিতে পারবেন কিনা তা স্বাস্থ্যকর্মী নিশ্চিত করবেন।"),
    (("donor", "donate", "ডোনার", "রক্তদান", "রক্ত দিতে"), "Create an account, then fill in Donor profile (/donor). Staff must verify you.", "অ্যাকাউন্ট খুলে Donor profile (/donor) পূরণ করুন। স্টাফ আপনাকে ভেরিফাই করবেন।"),
    (("request", "need blood", "রক্ত লাগবে", "রিকোয়েস্ট"), "Log in and open Blood requests (/requests).", "লগইন করে Blood requests (/requests) পেজে যান।"),
]

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Assistant(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        q = str(request.data.get("message", ""))[:500]
        bn = any("\u0980" <= ch <= "\u09ff" for ch in q)
        for keys, en, bangla in TOPICS:
            if any(k in q.lower() for k in keys):
                return Response({"reply": bangla if bn else en})
        return Response({"reply": "আমি ডোনার, রিকোয়েস্ট, যোগ্যতা, স্ট্যাটাস ও জরুরি সহায়তা নিয়ে সাহায্য করতে পারি।" if bn else "I can help with donors, requests, eligibility, statuses and emergencies."})

def forecast():
    """Units requested per 30-day window (6 windows, by required date)."""
    today = timezone.localdate()
    since = today - timedelta(days=180)
    enough = BloodRequest.objects.filter(required_date__lte=today - timedelta(days=150)).exists()
    rows = list(BloodRequest.objects.filter(status="open", required_date__gt=since, required_date__lte=today).values_list("blood_group", "required_date", "units"))
    donors = [d for d in Donor.objects.filter(verified=True, available=True) if d.eligible]
    out = []
    for g, _ in GROUPS:
        series = [0] * 6
        for group, date, units in rows:
            if group == g:
                series[(date - since).days * 6 // 181] += units
        name, demand, mae = best(series)
        supply = sum(d.blood_group == g for d in donors)
        out.append({"blood_group": g, "forecast_units": demand, "model": name, "backtest_mae": mae, "eligible_donors": supply, "possible_shortage": demand > supply})
    return {"method": "best of moving average and linear trend; illustrative only", "enough_history": enough, "groups": out}

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Forecast(APIView):
    permission_classes = [IsAdminUser]
    def get(self, request):
        return Response(forecast())
