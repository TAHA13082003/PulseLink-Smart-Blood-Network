from datetime import timedelta
import uuid
from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone

BLOOD = [(x, x) for x in ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]]


class User(AbstractUser):
    email = models.EmailField(unique=True)
    username = models.CharField(max_length=150, unique=True)
    ROLE = [
        ("public", "General User"),
        ("student", "Student"),
        ("admin", "Admin"),
    ]
    role = models.CharField(max_length=12, choices=ROLE, default="public")
    phone = models.CharField(max_length=20, blank=True)
    blood_group = models.CharField(max_length=3, choices=BLOOD, blank=True)
    district = models.CharField(max_length=80, blank=True)
    area = models.CharField(max_length=100, blank=True)
    university = models.CharField(max_length=150, blank=True)
    student_id = models.CharField(max_length=80, blank=True)
    batch = models.CharField(max_length=40, blank=True)
    is_verified = models.BooleanField(default=False)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["username"]


class DonorProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="donor")
    last_donation = models.DateField(null=True, blank=True)
    available = models.BooleanField(default=True)
    verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def eligible(self):
        return (
            not self.last_donation
            or self.last_donation <= timezone.localdate() - timedelta(days=90)
        )

    @property
    def next_eligible(self):
        return (
            self.last_donation + timedelta(days=90)
            if self.last_donation
            else None
        )


class StudentVerification(models.Model):
    STATUS_PENDING = "pending"
    STATUS_APPROVED = "approved"
    STATUS_REJECTED = "rejected"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_APPROVED, "Approved"),
        (STATUS_REJECTED, "Rejected"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="student_verifications",
    )
    edu_email = models.EmailField()
    university_name = models.CharField(max_length=150, blank=True)
    student_id = models.CharField(max_length=80, blank=True)
    batch = models.CharField(max_length=40, blank=True)
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING
    )
    review_note = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_student_verifications",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if self.edu_email:
            self.edu_email = self.edu_email.strip().lower()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.edu_email} ({self.status})"


class BloodRequest(models.Model):
    LEVEL = [("critical", "Critical"), ("urgent", "Urgent"), ("planned", "Planned")]
    STATUS = [
        (x, x.replace("_", " ").title())
        for x in [
            "pending",
            "active",
            "donor_accepted",
            "in_contact",
            "completed",
            "cancelled",
            "expired",
        ]
    ]
    code = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    requester = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="blood_requests"
    )
    patient_name = models.CharField(max_length=120)
    blood_group = models.CharField(max_length=3, choices=BLOOD)
    units = models.PositiveSmallIntegerField(default=1)
    hospital = models.CharField(max_length=180)
    hospital_address = models.CharField(max_length=250)
    district = models.CharField(max_length=80)
    area = models.CharField(max_length=100, blank=True)
    required_date = models.DateField()
    required_time = models.TimeField(null=True, blank=True)
    contact_name = models.CharField(max_length=120)
    contact_phone = models.CharField(max_length=20)
    level = models.CharField(max_length=10, choices=LEVEL, default="urgent")
    details = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS, default="active")
    created_at = models.DateTimeField(auto_now_add=True)


class ContactRequest(models.Model):
    STATUS = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("rejected", "Rejected"),
        ("completed", "Completed"),
    ]
    request = models.ForeignKey(
        BloodRequest, on_delete=models.CASCADE, related_name="contacts"
    )
    donor = models.ForeignKey(
        DonorProfile, on_delete=models.CASCADE, related_name="contact_requests"
    )
    status = models.CharField(max_length=12, choices=STATUS, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["request", "donor"], name="unique_request_donor"
            )
        ]


class Message(models.Model):
    contact = models.ForeignKey(
        ContactRequest, on_delete=models.CASCADE, related_name="messages"
    )
    sender = models.ForeignKey(User, on_delete=models.CASCADE)
    body = models.TextField(max_length=2000)
    created_at = models.DateTimeField(auto_now_add=True)
    read = models.BooleanField(default=False)


class Notification(models.Model):
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="notifications"
    )
    title = models.CharField(max_length=160)
    body = models.CharField(max_length=300)
    url = models.CharField(max_length=250, blank=True)
    read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)