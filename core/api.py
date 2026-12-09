from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.utils import timezone
from rest_framework import generics, permissions, serializers
from rest_framework.response import Response
from rest_framework.throttling import SimpleRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView
from .matching import can_donate, match
from .models import BloodRequest, Donation, Donor

class UserS(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    class Meta:
        model, fields = User, ["id", "username", "email", "password"]
    def create(self, data):
        return User.objects.create_user(**data)

class DonorS(serializers.ModelSerializer):
    eligible = serializers.BooleanField(read_only=True)
    class Meta:
        model, exclude = Donor, ["user"]
        read_only_fields = ["verified", "last_donation"]
    def update(self, obj, data):
        if data.get("blood_group", obj.blood_group) != obj.blood_group:
            obj.verified = False
        return super().update(obj, data)

class RequestS(serializers.ModelSerializer):
    class Meta:
        model, exclude = BloodRequest, ["requester"]
        read_only_fields = ["status"]
    def validate_required_date(self, v):
        if v < timezone.localdate():
            raise serializers.ValidationError("Date is in the past.")
        return v

class DonationS(serializers.ModelSerializer):
    class Meta:
        model, fields = Donation, ["id", "donor", "request", "date"]
    def validate(self, a):
        donor, req = a["donor"], a.get("request")
        if a["date"] > timezone.localdate():
            raise serializers.ValidationError("Date is in the future.")
        if req and (req.status != "open" or not can_donate(donor.blood_group, req.blood_group)):
            raise serializers.ValidationError("Request is closed or incompatible.")
        return a

class Register(generics.CreateAPIView):
    serializer_class, permission_classes = UserS, [permissions.AllowAny]

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Profile(generics.GenericAPIView):
    def get(self, request):
        return Response(DonorS(generics.get_object_or_404(Donor, user=request.user)).data)
    def put(self, request):
        s = DonorS(Donor.objects.filter(user=request.user).first(), data=request.data)
        s.is_valid(raise_exception=True)
        s.save(user=request.user)
        return Response(s.data)

class Mine:
    serializer_class = RequestS
    def get_queryset(self):
        return BloodRequest.objects.filter(requester=self.request.user).order_by("-id")

class Requests(Mine, generics.ListCreateAPIView):
    def perform_create(self, s):
        s.save(requester=self.request.user)

class RequestDetail(Mine, generics.RetrieveAPIView):
    pass

class Cancel(Mine, generics.GenericAPIView):
    def post(self, request, pk):
        obj = self.get_object()
        if obj.status != "open":
            return Response({"detail": "Not open."}, status=409)
        obj.status = "cancelled"
        obj.save()
        return Response(RequestS(obj).data)

class Matches(Mine, generics.GenericAPIView):
    def get(self, request, pk):
        obj = self.get_object()
        if obj.status != "open":
            return Response({"detail": "Not open."}, status=409)
        return Response(match(obj, 25))

class Donations(generics.CreateAPIView):
    serializer_class, permission_classes = DonationS, [permissions.IsAdminUser]
    @transaction.atomic
    def perform_create(self, s):
        donor = Donor.objects.select_for_update().get(pk=s.validated_data["donor"].pk)
        date = s.validated_data["date"]
        known = [d.date for d in donor.donation_set.all()] + ([donor.last_donation] if donor.last_donation else [])
        if any(abs((date - d).days) < settings.DONATION_INTERVAL_DAYS for d in known):
            raise serializers.ValidationError("Within the donation interval.")
        s.save(recorded_by=self.request.user)
        donor.last_donation = max([date] + known)
        donor.save()

class LoginThrottle(SimpleRateThrottle):
    scope, rate = "login", "10/min"
    def get_cache_key(self, request, view):
        return f"login:{str(request.data.get('username', '')).lower()[:150]}".replace(" ", "_")

class Login(TokenObtainPairView):
    throttle_classes = [LoginThrottle]
