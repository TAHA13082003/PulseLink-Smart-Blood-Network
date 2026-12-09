from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
import re
from datetime import timedelta
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from rest_framework.generics import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView
from .matching import match
from .models import BloodRequest, Contact, Notification

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Contacts(APIView):
    def get(self, request, pk):
        req = get_object_or_404(BloodRequest, pk=pk, requester=request.user)
        return Response([{"donor_id": c.donor_id, "status": c.status,
                          "phone": c.phone if c.status == "accepted" and req.status == "open" else ""}
                         for c in req.contact_set.order_by("id")])

    @transaction.atomic
    def post(self, request, pk):
        req = get_object_or_404(BloodRequest.objects.select_for_update(), pk=pk, requester=request.user, status="open")
        donor = next((m for m in match(req, 25) if str(m["donor_id"]) == str(request.data.get("donor_id"))), None)
        if not donor:
            raise ValidationError("This donor is not a current match.")
        if req.contact_set.filter(donor_id=donor["donor_id"]).exists():
            raise ValidationError("You already contacted this donor.")
        day = timezone.now() - timedelta(days=1)
        if req.contact_set.count() >= 5 or Contact.objects.filter(request__requester=request.user, created__gte=day).count() >= 10:
            raise ValidationError("Contact limit reached.")
        c = Contact.objects.create(request=req, donor_id=donor["donor_id"])
        Notification.objects.create(user=c.donor.user, text=f"New {req.blood_group} blood request at {req.hospital}.")
        return Response({"status": c.status}, status=201)

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Inbox(APIView):
    def get(self, request):
        invites = Contact.objects.filter(donor__user=request.user, request__status="open").select_related("request").order_by("-id")
        notes = Notification.objects.filter(user=request.user).order_by("-id")[:30]
        return Response({
            "invitations": [{"id": c.id, "status": c.status, "blood_group": c.request.blood_group,
                             "hospital": c.request.hospital, "required_date": c.request.required_date} for c in invites],
            "notifications": list(notes.values("id", "text", "read", "created"))})

    def post(self, request):
        Notification.objects.filter(user=request.user).update(read=True)
        return Response({})

@extend_schema(request=OpenApiTypes.OBJECT, responses=OpenApiTypes.OBJECT)
class Respond(APIView):
    @transaction.atomic
    def post(self, request, pk):
        c = get_object_or_404(Contact.objects.select_for_update(), pk=pk, donor__user=request.user, request__status="open")
        accept = request.data.get("accept") is True
        if c.status == "declined" or (accept and c.status != "pending"):
            raise ValidationError("You already responded.")
        phone = str(request.data.get("phone", "")) if accept else ""
        if accept:
            d = c.donor
            if not (d.verified and d.available and d.eligible):
                raise ValidationError("Your profile must be verified, available and eligible.")
            if not re.fullmatch(r"\+?[0-9]{7,15}", phone):
                raise ValidationError("Enter a valid phone number.")
        c.status, c.phone = ("accepted" if accept else "declined"), phone
        c.save()
        Notification.objects.create(user=c.request.requester, text=f"A donor {c.status} your request #{c.request_id}.")
        return Response({"status": c.status})
