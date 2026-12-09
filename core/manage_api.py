import csv
from django.http import HttpResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from django.contrib.auth.models import User
from .models import GROUPS, BloodRequest, Donation, Donor, Event

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Availability(APIView):
    """Public: counts only, never identities or locations."""
    permission_classes = [AllowAny]
    def get(self, request):
        donors = [d for d in Donor.objects.filter(verified=True, available=True, user__is_active=True) if d.eligible]
        return Response([{"blood_group": g, "donors": sum(d.blood_group == g for d in donors)} for g, _ in GROUPS])

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class AdminDonors(APIView):
    permission_classes = [IsAdminUser]
    def get(self, request):
        return Response([{"id": d.id, "username": d.user.username, "blood_group": d.blood_group, "verified": d.verified}
                         for d in Donor.objects.select_related("user").order_by("verified", "id")[:200]])

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Verify(APIView):
    permission_classes = [IsAdminUser]
    def post(self, request, pk):
        value = request.data.get("verified")
        if not isinstance(value, bool):
            raise ValidationError("verified must be true or false.")
        donor = get_object_or_404(Donor, pk=pk)
        donor.verified = value
        donor.save()
        return Response({"verified": value})

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Overview(APIView):
    permission_classes = [IsAdminUser]
    def get(self, request):
        return Response({
            "users": list(User.objects.order_by("-id").values("id", "username", "is_active", "is_staff")[:100]),
            "requests": list(BloodRequest.objects.order_by("-id").values("id", "blood_group", "units", "hospital", "status", "required_date")[:100]),
            "donations": list(Donation.objects.order_by("-id").values("id", "donor_id", "request_id", "date")[:100]),
            "events": list(Event.objects.order_by("-id").values("actor", "target", "action", "created")[:50])})

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Impact(APIView):
    permission_classes = [AllowAny]
    def get(self, request):
        return Response({"verified_donors": Donor.objects.filter(verified=True).count(),
                         "requests": BloodRequest.objects.count(), "donations": Donation.objects.count()})

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class SetActive(APIView):
    permission_classes = [IsAdminUser]
    def post(self, request, pk):
        user, value = get_object_or_404(User, pk=pk), request.data.get("active")
        if not isinstance(value, bool) or user == request.user or user.is_superuser:
            raise ValidationError("Not allowed.")
        user.is_active = value
        user.save()
        current_action = "activated" if value else "deactivated"
        Event.objects.create(target=f"User:{pk}", action=current_action, actor=request.user.username)
        return Response({"active": value})

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Report(APIView):
    permission_classes = [IsAdminUser]
    def get(self, request):
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        writer = csv.writer(response)
        writer.writerow(["id", "blood_group", "units", "hospital", "status", "required_date"])
        for r in BloodRequest.objects.order_by("id").values_list("id", "blood_group", "units", "hospital", "status", "required_date"):
            # Prefix text that a spreadsheet could run as a formula.
            writer.writerow([f"'{v}" if str(v).startswith(("=", "+", "-", "@", "\t", "\r")) else v for v in r])
        return response
