from datetime import date, timedelta
from django.db import transaction
from django.db.models import Count, Q, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status, viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import *
from .serializers import *

BLOOD_GROUP_CHOICES = ["O+", "A+", "B+", "AB+", "O-", "A-", "B-", "AB-"]

SEASONAL_MULTIPLIERS = {
    1: 1.05,
    2: 1.00,
    3: 1.05,
    4: 1.15,
    5: 1.20,
    6: 1.25,
    7: 1.25,
    8: 1.20,
    9: 1.15,
    10: 1.10,
    11: 1.00,
    12: 1.05,
}


def _parse_donation_date(raw_value):
    if raw_value in [None, ""]:
        return None
    if isinstance(raw_value, date):
        return raw_value
    try:
        return date.fromisoformat(str(raw_value).strip())
    except ValueError:
        return "INVALID"


class IsClubOrSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        role = getattr(user, "role", "")
        return bool(
            user.is_staff or user.is_superuser or role in ["admin", "club_admin"]
        )


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class DonorViewSet(viewsets.ModelViewSet):
    serializer_class = DonorSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        return [AllowAny()] if self.action in ["list", "retrieve"] else [IsAuthenticated()]

    def get_queryset(self):
        qs = DonorProfile.objects.select_related("user").filter(available=True)
        p = self.request.query_params
        if p.get("blood_group"):
            qs = qs.filter(user__blood_group=p["blood_group"])
        if p.get("district"):
            qs = qs.filter(user__district__icontains=p["district"])
        if p.get("q"):
            qs = qs.filter(
                Q(user__first_name__icontains=p["q"])
                | Q(user__last_name__icontains=p["q"])
                | Q(user__area__icontains=p["q"])
            )
        if p.get("eligible") == "true":
            qs = qs.filter(
                Q(last_donation__isnull=True)
                | Q(last_donation__lte=timezone.localdate() - timedelta(days=90))
            )
        return qs

    def create(self, request):
        d, created = DonorProfile.objects.get_or_create(user=request.user)
        return Response(DonorSerializer(d).data, status=201 if created else 200)

    @action(detail=False, methods=["get", "patch", "put"])
    def me(self, request):
        try:
            d = DonorProfile.objects.select_related("user").get(user=request.user)
        except DonorProfile.DoesNotExist:
            if request.method == "GET":
                return Response(None)
            d = DonorProfile.objects.create(user=request.user)

        if request.method in ["PATCH", "PUT"]:
            if "available" in request.data:
                d.available = bool(request.data.get("available"))
            if "last_donation" in request.data:
                parsed = _parse_donation_date(request.data.get("last_donation"))
                if parsed == "INVALID":
                    return Response(
                        {"detail": "Invalid last_donation date. Use YYYY-MM-DD."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if parsed and parsed > timezone.localdate():
                    return Response(
                        {"detail": "last_donation cannot be in the future."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                d.last_donation = parsed
            d.save()

        return Response(DonorSerializer(d).data)

    @action(detail=False, methods=["post"])
    def availability(self, request):
        d = get_object_or_404(DonorProfile, user=request.user)
        d.available = bool(request.data.get("available"))
        d.save(update_fields=["available"])
        return Response(DonorSerializer(d).data)

    @action(detail=False, methods=["post"], url_path="last-donation")
    def set_last_donation(self, request):
        d, _ = DonorProfile.objects.get_or_create(user=request.user)
        parsed = _parse_donation_date(request.data.get("last_donation"))
        if parsed == "INVALID":
            return Response(
                {"detail": "Invalid last_donation date. Use YYYY-MM-DD."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if parsed and parsed > timezone.localdate():
            return Response(
                {"detail": "last_donation cannot be in the future."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        d.last_donation = parsed or timezone.localdate()
        d.save(update_fields=["last_donation"])
        return Response(DonorSerializer(d).data)


class RequestViewSet(viewsets.ModelViewSet):
    serializer_class = RequestSerializer
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        return [AllowAny()] if self.action in ["list", "retrieve"] else [IsAuthenticated()]

    def get_queryset(self):
        qs = BloodRequest.objects.select_related("requester").all().order_by("-created_at")
        p = self.request.query_params
        if (
            self.action in ["update", "partial_update", "destroy"]
            and not self.request.user.is_staff
        ):
            qs = qs.filter(requester=self.request.user)
        if p.get("mine") == "true":
            qs = qs.filter(requester=self.request.user)
        if p.get("blood_group"):
            qs = qs.filter(blood_group=p["blood_group"])
        if p.get("level"):
            qs = qs.filter(level=p["level"])
        if p.get("district"):
            qs = qs.filter(district__icontains=p["district"])
        return qs

    @transaction.atomic
    def perform_create(self, serializer):
        obj = serializer.save(requester=self.request.user)
        compatible = {
            "A+": ["A+", "A-", "O+", "O-"],
            "A-": ["A-", "O-"],
            "B+": ["B+", "B-", "O+", "O-"],
            "B-": ["B-", "O-"],
            "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
            "AB-": ["A-", "B-", "AB-", "O-"],
            "O+": ["O+", "O-"],
            "O-": ["O-"],
        }[obj.blood_group]
        donors = (
            DonorProfile.objects.select_related("user")
            .filter(user__blood_group__in=compatible, available=True)
            .exclude(user=obj.requester)
        )
        donors = donors.filter(
            Q(last_donation__isnull=True)
            | Q(last_donation__lte=timezone.localdate() - timedelta(days=90))
        )
        # Create actionable incoming requests, not just passive notifications.
        for donor in donors:
            contact, created = ContactRequest.objects.get_or_create(
                request=obj, donor=donor
            )
            if created:
                Notification.objects.create(
                    user=donor.user,
                    title="Matching blood request",
                    body=f"{obj.blood_group} blood needed at {obj.hospital}, {obj.district}. Please review and respond.",
                    url=f"/requests/{obj.id}",
                )

    def perform_update(self, serializer):
        obj = serializer.instance
        if obj.requester != self.request.user and not self.request.user.is_staff:
            raise PermissionError("Not allowed")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.requester != self.request.user and not self.request.user.is_staff:
            raise PermissionError("Not allowed")
        instance.status = "cancelled"
        instance.save()

    @action(detail=True, methods=["post"])
    @transaction.atomic
    def complete(self, request, pk=None):
        obj = self.get_object()
        if obj.requester != request.user and not request.user.is_staff:
            return Response(
                {"detail": "Only the request owner can complete this request."},
                status=403,
            )
        if obj.status in ["cancelled", "expired"]:
            return Response(
                {"detail": "This request cannot be completed."}, status=400
            )
        obj.status = "completed"
        obj.save(update_fields=["status"])

        donation_date = timezone.localdate()
        accepted_contacts = ContactRequest.objects.select_related("donor").filter(
            request=obj, status="accepted"
        )
        for contact in accepted_contacts:
            donor = contact.donor
            donor.last_donation = donation_date
            donor.save(update_fields=["last_donation"])

        return Response(RequestSerializer(obj, context={"request": request}).data)


class ContactViewSet(viewsets.ModelViewSet):
    serializer_class = ContactSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "post", "patch", "head", "options"]

    def get_queryset(self):
        u = self.request.user
        return (
            ContactRequest.objects.select_related("request", "donor__user")
            .filter(Q(request__requester=u) | Q(donor__user=u))
            .order_by("-created_at")
        )

    @action(detail=False, methods=["post"])
    def sync(self, request):
        # Backfill active requests created before automatic donor matching was enabled.
        try:
            donor = DonorProfile.objects.select_related("user").get(user=request.user)
        except DonorProfile.DoesNotExist:
            return Response(
                {
                    "created": 0,
                    "detail": "Register as a donor to receive matching requests.",
                }
            )
        if not donor.available or not donor.eligible:
            return Response(
                {
                    "created": 0,
                    "detail": "Your donor profile is currently unavailable or in recovery.",
                }
            )
        matches = []
        for blood, groups in {
            "A+": ["A+", "A-", "O+", "O-"],
            "A-": ["A-", "O-"],
            "B+": ["B+", "B-", "O+", "O-"],
            "B-": ["B-", "O-"],
            "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
            "AB-": ["A-", "B-", "AB-", "O-"],
            "O+": ["O+", "O-"],
            "O-": ["O-"],
        }.items():
            if donor.user.blood_group in groups:
                matches.extend(
                    BloodRequest.objects.filter(
                        blood_group=blood,
                        status__in=["active", "pending", "donor_accepted", "in_contact"],
                    ).exclude(requester=request.user)
                )
        created_count = 0
        for req in matches:
            contact, created = ContactRequest.objects.get_or_create(
                request=req, donor=donor
            )
            if created:
                created_count += 1
                Notification.objects.create(
                    user=request.user,
                    title="Matching blood request",
                    body=f"{req.blood_group} blood needed at {req.hospital}, {req.district}. Please review and respond.",
                    url=f"/requests/{req.id}",
                )
        return Response(
            {"created": created_count, "detail": "Matching requests synchronized."}
        )

    def create(self, request):
        req = get_object_or_404(BloodRequest, pk=request.data.get("request"))
        donor = get_object_or_404(DonorProfile, pk=request.data.get("donor"))
        if req.requester_id != request.user.id:
            return Response(
                {"detail": "Only the request owner can initiate contact."}, status=403
            )
        compatible = {
            "A+": ["A+", "A-", "O+", "O-"],
            "A-": ["A-", "O-"],
            "B+": ["B+", "B-", "O+", "O-"],
            "B-": ["B-", "O-"],
            "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
            "AB-": ["A-", "B-", "AB-", "O-"],
            "O+": ["O+", "O-"],
            "O-": ["O-"],
        }
        if donor.user.blood_group not in compatible[req.blood_group]:
            return Response(
                {
                    "detail": "This donor is not a compatible match for the requested blood group."
                },
                status=400,
            )
        if not donor.available or not donor.eligible:
            return Response(
                {
                    "detail": "This donor is currently unavailable or in recovery."
                },
                status=400,
            )
        if req.status in ["cancelled", "completed", "expired"]:
            return Response(
                {
                    "detail": "This blood request is no longer accepting donor responses."
                },
                status=400,
            )
        c, created = ContactRequest.objects.get_or_create(request=req, donor=donor)
        if created:
            Notification.objects.create(
                user=donor.user,
                title="New donor contact request",
                body=f"{req.blood_group} blood requested at {req.hospital}, {req.district}.",
                url=f"/requests/{req.id}",
            )
        return Response(
            ContactSerializer(c, context={"request": request}).data,
            status=201 if created else 200,
        )

    @action(detail=True, methods=["post"])
    def respond(self, request, pk=None):
        c = self.get_object()
        if c.donor.user != request.user:
            return Response({"detail": "Only the donor can respond."}, status=403)
        value = request.data.get("status")
        if value not in ["accepted", "rejected"]:
            return Response({"detail": "Invalid response."}, status=400)
        if c.status != "pending":
            return Response(
                {"detail": f"This contact request has already been {c.status}."},
                status=400,
            )
        if c.request.status in ["cancelled", "completed", "expired"]:
            return Response(
                {"detail": "This blood request is no longer active."}, status=400
            )
        c.status = value
        c.save(update_fields=["status", "updated_at"])
        if value == "accepted":
            c.request.status = "donor_accepted"
            c.request.save(update_fields=["status"])
        Notification.objects.create(
            user=c.request.requester,
            title="Donor response received",
            body=f"{c.donor.user.get_full_name() or c.donor.user.email} {value} your {c.request.blood_group} blood request.",
            url=f"/requests/{c.request.id}",
        )
        return Response(ContactSerializer(c, context={"request": request}).data)

    @action(detail=True, methods=["get", "post"])
    def messages(self, request, pk=None):
        c = self.get_object()
        if c.status != "accepted":
            return Response(
                {"detail": "Messaging opens after donor acceptance."}, status=403
            )
        if request.method == "GET":
            return Response(MessageSerializer(c.messages.all(), many=True).data)
        if request.user not in [c.request.requester, c.donor.user]:
            return Response(
                {"detail": "You are not a participant in this conversation."},
                status=403,
            )
        body = request.data.get("body", "").strip()
        if not body:
            return Response({"detail": "Message cannot be empty."}, status=400)
        m = Message.objects.create(contact=c, sender=request.user, body=body)
        other = (
            c.donor.user
            if request.user == c.request.requester
            else c.request.requester
        )
        Notification.objects.create(
            user=other,
            title="New message",
            body=f"New message about request {c.request.code}.",
            url="/dashboard",
        )
        return Response(MessageSerializer(m).data, status=201)


class SubmitStudentVerificationView(generics.CreateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = StudentVerificationSerializer

    def create(self, request, *args, **kwargs):
        edu_email = (request.data.get("edu_email") or "").strip().lower()
        if not edu_email.endswith(".edu.bd"):
            return Response(
                {"detail": "Only valid .edu.bd university emails are accepted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        already_pending = StudentVerification.objects.filter(
            user=request.user,
            edu_email=edu_email,
            status=StudentVerification.STATUS_PENDING,
        ).exists()
        if already_pending:
            return Response(
                {
                    "detail": "A verification request for this .edu.bd email is already pending."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        verification = StudentVerification.objects.create(
            user=request.user,
            edu_email=edu_email,
            university_name=(
                request.data.get("university_name")
                or request.user.university
                or ""
            ).strip(),
            student_id=(
                request.data.get("student_id") or request.user.student_id or ""
            ).strip(),
            batch=(request.data.get("batch") or request.user.batch or "").strip(),
            status=StudentVerification.STATUS_PENDING,
        )
        return Response(
            StudentVerificationSerializer(verification).data,
            status=status.HTTP_201_CREATED,
        )


class AdminVerificationListView(generics.ListAPIView):
    permission_classes = [IsClubOrSuperAdmin]
    serializer_class = StudentVerificationSerializer

    def get_queryset(self):
        status_param = self.request.query_params.get("status")
        qs = StudentVerification.objects.select_related("user", "reviewed_by")
        if status_param in [
            StudentVerification.STATUS_PENDING,
            StudentVerification.STATUS_APPROVED,
            StudentVerification.STATUS_REJECTED,
        ]:
            qs = qs.filter(status=status_param)
        return qs


class AdminVerificationDecisionView(APIView):
    permission_classes = [IsClubOrSuperAdmin]

    @transaction.atomic
    def post(self, request, pk):
        verification = get_object_or_404(
            StudentVerification.objects.select_related("user"), pk=pk
        )
        decision = (request.data.get("decision") or "").strip().lower()
        note = (request.data.get("review_note") or "").strip()

        if decision not in ["approve", "reject"]:
            return Response(
                {"detail": "decision must be 'approve' or 'reject'."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        verification.reviewed_by = request.user
        verification.reviewed_at = timezone.now()
        verification.review_note = note

        target_user = verification.user

        if decision == "approve":
            verification.status = StudentVerification.STATUS_APPROVED
            target_user.is_verified = True
            if target_user.role == "public":
                target_user.role = "student"
            if verification.university_name and not target_user.university:
                target_user.university = verification.university_name
            if verification.student_id and not target_user.student_id:
                target_user.student_id = verification.student_id
            if verification.batch and not target_user.batch:
                target_user.batch = verification.batch
            target_user.save(
                update_fields=[
                    "is_verified",
                    "role",
                    "university",
                    "student_id",
                    "batch",
                ]
            )

            donor_profile = DonorProfile.objects.filter(user=target_user).first()
            if donor_profile and not donor_profile.verified:
                donor_profile.verified = True
                donor_profile.save(update_fields=["verified"])

            Notification.objects.create(
                user=target_user,
                title="Student ID verified",
                body=f"Your student email ({verification.edu_email}) has been verified.",
                url="/dashboard",
            )
        else:
            verification.status = StudentVerification.STATUS_REJECTED
            has_other_approved = StudentVerification.objects.filter(
                user=target_user, status=StudentVerification.STATUS_APPROVED
            ).exclude(pk=verification.pk).exists()
            if not has_other_approved:
                target_user.is_verified = False
                target_user.save(update_fields=["is_verified"])
                donor_profile = DonorProfile.objects.filter(user=target_user).first()
                if donor_profile and donor_profile.verified:
                    donor_profile.verified = False
                    donor_profile.save(update_fields=["verified"])

            Notification.objects.create(
                user=target_user,
                title="Student verification update",
                body=note
                or f"Your verification request for {verification.edu_email} was not approved.",
                url="/dashboard",
            )

        verification.save()
        return Response(
            StudentVerificationSerializer(verification).data,
            status=status.HTTP_200_OK,
        )


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user).order_by(
            "-created_at"
        )

    @action(detail=True, methods=["post"])
    def read(self, request, pk=None):
        n = self.get_object()
        n.read = True
        n.save()
        return Response({"ok": True})

    @action(detail=False, methods=["post"])
    def read_all(self, request):
        self.get_queryset().filter(read=False).update(read=True)
        return Response({"ok": True})


@api_view(["GET"])
@permission_classes([AllowAny])
def stats(request):
    return Response(
        {
            "donors": DonorProfile.objects.count(),
            "requests": BloodRequest.objects.filter(
                status__in=["active", "pending", "donor_accepted", "in_contact"]
            ).count(),
            "completed": BloodRequest.objects.filter(status="completed").count(),
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def analytics_forecast(request):
    now = timezone.now()
    today = now.date()
    thirty_days_ago = now - timedelta(days=30)
    sixty_days_ago = now - timedelta(days=60)

    target_month = (today.month % 12) + 1
    seasonal_factor = SEASONAL_MULTIPLIERS.get(target_month, 1.0)

    recent_qs = BloodRequest.objects.filter(created_at__gte=thirty_days_ago)
    recent_by_group = {
        row["blood_group"]: {
            "requests": row["req_count"] or 0,
            "units": row["total_units"] or 0,
        }
        for row in recent_qs.values("blood_group").annotate(
            req_count=Count("id"),
            total_units=Sum("units"),
        )
    }

    prev_qs = BloodRequest.objects.filter(
        created_at__gte=sixty_days_ago,
        created_at__lt=thirty_days_ago,
    )
    prev_by_group = {
        row["blood_group"]: row["req_count"] or 0
        for row in prev_qs.values("blood_group").annotate(req_count=Count("id"))
    }

    all_time_by_group = {
        row["blood_group"]: {
            "requests": row["req_count"] or 0,
            "units": row["total_units"] or 0,
        }
        for row in BloodRequest.objects.values("blood_group").annotate(
            req_count=Count("id"),
            total_units=Sum("units"),
        )
    }

    donor_counts_by_group = {bg: {"total": 0, "active": 0} for bg in BLOOD_GROUP_CHOICES}
    for donor in DonorProfile.objects.select_related("user").all():
        bg = getattr(donor, "blood_group", None) or getattr(
            getattr(donor, "user", None), "blood_group", None
        )
        if not bg:
            continue
        if bg not in donor_counts_by_group:
            donor_counts_by_group[bg] = {"total": 0, "active": 0}
        donor_counts_by_group[bg]["total"] += 1
        is_eligible = getattr(donor, "eligible", True)
        if getattr(donor, "available", False) and is_eligible:
            donor_counts_by_group[bg]["active"] += 1

    groups_forecast = []
    total_predicted_units = 0.0
    total_active_donors = 0

    for bg in BLOOD_GROUP_CHOICES:
        recent_units = recent_by_group.get(bg, {}).get("units", 0)
        recent_reqs = recent_by_group.get(bg, {}).get("requests", 0)
        prev_reqs = prev_by_group.get(bg, 0)
        all_units = all_time_by_group.get(bg, {}).get("units", 0)

        base_units = recent_units if recent_units > 0 else round(all_units * 0.25, 1)
        predicted_units = (
            round(max(base_units, 1.0) * seasonal_factor, 1)
            if (recent_units > 0 or all_units > 0)
            else 0.0
        )

        active_donors = donor_counts_by_group[bg]["active"]
        total_donors = donor_counts_by_group[bg]["total"]

        coverage_ratio = (
            (active_donors / predicted_units)
            if predicted_units > 0
            else float(active_donors)
        )

        if predicted_units == 0 and active_donors == 0:
            risk_level = "low"
            risk_score = 15
        elif active_donors == 0 or coverage_ratio < 1.0:
            risk_level = "high"
            risk_score = 85
        elif coverage_ratio < 2.0:
            risk_level = "medium"
            risk_score = 55
        else:
            risk_level = "low"
            risk_score = 25

        if recent_reqs > prev_reqs:
            trend = "rising"
        elif recent_reqs < prev_reqs:
            trend = "falling"
        else:
            trend = "steady"

        total_predicted_units += predicted_units
        total_active_donors += active_donors

        groups_forecast.append(
            {
                "blood_group": bg,
                "recent_requests_30d": recent_reqs,
                "recent_units_30d": recent_units,
                "predicted_units_next_30d": predicted_units,
                "active_donors": active_donors,
                "total_donors": total_donors,
                "shortage_risk": risk_level,
                "risk_score": risk_score,
                "trend": trend,
            }
        )

    groups_forecast.sort(key=lambda item: item["risk_score"], reverse=True)

    return Response(
        {
            "generated_at": now.isoformat(),
            "forecast_window_days": 30,
            "target_month": target_month,
            "seasonal_multiplier": seasonal_factor,
            "summary": {
                "total_predicted_units_30d": round(total_predicted_units, 1),
                "total_active_donors": total_active_donors,
                "high_risk_groups": [
                    g["blood_group"]
                    for g in groups_forecast
                    if g["shortage_risk"] == "high"
                ],
            },
            "groups": groups_forecast,
        }
    )