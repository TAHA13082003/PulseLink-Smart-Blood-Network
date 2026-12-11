from rest_framework import serializers
from .models import *
from django.contrib.auth.password_validation import validate_password
from django.utils import timezone
import re


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "role",
            "phone",
            "blood_group",
            "district",
            "area",
            "university",
            "student_id",
            "batch",
            "is_verified",
        ]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True, validators=[validate_password]
    )
    confirm_password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = [
            "email",
            "username",
            "password",
            "confirm_password",
            "first_name",
            "last_name",
            "role",
            "phone",
            "blood_group",
            "district",
            "area",
            "university",
            "student_id",
            "batch",
        ]

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists. Please sign in instead."
            )
        return value

    def validate_username(self, value):
        value = value.strip().lower()
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("This username is already in use.")
        return value

    def validate(self, d):
        if d.get("role", "public") not in ["public", "student"]:
            raise serializers.ValidationError(
                {"role": "Only General Public and Student accounts can be registered."}
            )
        d["username"] = d["email"]
        phone = d.get("phone", "")
        normalized = phone.replace(" ", "").replace("-", "")
        if normalized and not re.match(r"^(\+?8801|01)[3-9]\d{8}$", normalized):
            raise serializers.ValidationError(
                {
                    "phone": "Enter a valid Bangladesh mobile number (e.g. 01XXXXXXXXX)."
                }
            )
        d["phone"] = normalized
        if d.get("role") == "student":
            missing = [
                field
                for field in ["university", "student_id", "batch"]
                if not str(d.get(field, "")).strip()
            ]
            if missing:
                raise serializers.ValidationError(
                    {
                        field: "This field is required for student registration."
                        for field in missing
                    }
                )
        if d.get("password") != d.pop("confirm_password", None):
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match."}
            )
        return d

    def create(self, d):
        password = d.pop("password")
        user = User(**d)
        user.set_password(password)
        user.save()
        return user


class DonorSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="user.get_full_name", read_only=True)
    blood_group = serializers.CharField(source="user.blood_group", read_only=True)
    district = serializers.CharField(source="user.district", read_only=True)
    area = serializers.CharField(source="user.area", read_only=True)
    university = serializers.CharField(source="user.university", read_only=True)
    phone = serializers.CharField(source="user.phone", read_only=True)
    eligible = serializers.BooleanField(read_only=True)
    next_eligible = serializers.DateField(read_only=True)

    class Meta:
        model = DonorProfile
        fields = [
            "id",
            "name",
            "blood_group",
            "district",
            "area",
            "university",
            "available",
            "verified",
            "last_donation",
            "eligible",
            "next_eligible",
        ]


class RequestSerializer(serializers.ModelSerializer):
    requester_name = serializers.CharField(
        source="requester.get_full_name", read_only=True
    )

    class Meta:
        model = BloodRequest
        fields = "__all__"
        read_only_fields = ["code", "requester", "status", "created_at"]

    def validate(self, data):
        if data.get("required_date") and data["required_date"] < timezone.localdate():
            raise serializers.ValidationError(
                {"required_date": "Required date cannot be in the past."}
            )
        if data.get("units", 1) < 1 or data.get("units", 1) > 20:
            raise serializers.ValidationError(
                {"units": "Units must be between 1 and 20."}
            )
        return data

    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get("request")
        if (
            not request
            or not request.user.is_authenticated
            or (request.user.id != instance.requester_id and not request.user.is_staff)
        ):
            data.pop("contact_phone", None)
            data.pop("contact_name", None)
        return data


class ContactSerializer(serializers.ModelSerializer):
    donor_name = serializers.CharField(
        source="donor.user.get_full_name", read_only=True
    )
    requester_name = serializers.CharField(
        source="request.requester.get_full_name", read_only=True
    )
    request_code = serializers.CharField(source="request.code", read_only=True)
    patient_name = serializers.CharField(
        source="request.patient_name", read_only=True
    )
    blood_group = serializers.CharField(
        source="request.blood_group", read_only=True
    )
    hospital = serializers.CharField(source="request.hospital", read_only=True)
    district = serializers.CharField(source="request.district", read_only=True)
    required_date = serializers.DateField(
        source="request.required_date", read_only=True
    )
    level = serializers.CharField(source="request.level", read_only=True)

    class Meta:
        model = ContactRequest
        fields = [
            "id",
            "request",
            "request_code",
            "donor",
            "donor_name",
            "requester_name",
            "patient_name",
            "blood_group",
            "hospital",
            "district",
            "required_date",
            "level",
            "status",
            "created_at",
        ]
        read_only_fields = ["status", "created_at"]


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(
        source="sender.get_full_name", read_only=True
    )

    class Meta:
        model = Message
        fields = ["id", "sender", "sender_name", "body", "created_at", "read"]
        read_only_fields = ["sender", "created_at", "read"]


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = "__all__"


class StudentVerificationSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.username", read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)
    reviewed_by_name = serializers.CharField(
        source="reviewed_by.username", read_only=True, default=None
    )

    class Meta:
        model = StudentVerification
        fields = [
            "id",
            "user",
            "user_name",
            "user_email",
            "edu_email",
            "university_name",
            "student_id",
            "batch",
            "status",
            "review_note",
            "reviewed_by",
            "reviewed_by_name",
            "created_at",
            "reviewed_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "status",
            "reviewed_by",
            "created_at",
            "reviewed_at",
        ]