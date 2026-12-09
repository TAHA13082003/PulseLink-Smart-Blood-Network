from django.db import transaction
from django.db.models.signals import post_save
from django.dispatch import receiver
from datetime import timedelta
from django.conf import settings
from django.core.validators import MinValueValidator as Min, MaxValueValidator as Max
from django.db import models
from .context import current
from django.utils import timezone

GROUPS = [(g, g) for g in ("O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+")]
def lat(): return models.FloatField(validators=[Min(-90), Max(90)])
def lng(): return models.FloatField(validators=[Min(-180), Max(180)])

class Donor(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, models.CASCADE)
    blood_group = models.CharField(max_length=3, choices=GROUPS)
    latitude = lat()
    longitude = lng()
    available = models.BooleanField(default=True)
    verified = models.BooleanField(default=False)
    last_donation = models.DateField(null=True, blank=True)

    @property
    def eligible(self):
        """Interval rule only; not a medical screening."""
        return self.last_donation is None or timezone.localdate() >= self.last_donation + timedelta(days=settings.DONATION_INTERVAL_DAYS)

class BloodRequest(models.Model):
    requester = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE)
    blood_group = models.CharField(max_length=3, choices=GROUPS)
    units = models.PositiveSmallIntegerField(validators=[Min(1), Max(20)])
    hospital = models.CharField(max_length=200)
    latitude = lat()
    longitude = lng()
    required_date = models.DateField()
    status = models.CharField(max_length=10, default="open")

class Donation(models.Model):
    donor = models.ForeignKey(Donor, models.PROTECT)
    request = models.ForeignKey(BloodRequest, models.PROTECT, null=True, blank=True)
    date = models.DateField()
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, models.PROTECT)

class Contact(models.Model):
    request = models.ForeignKey(BloodRequest, models.CASCADE)
    donor = models.ForeignKey(Donor, models.CASCADE)
    status = models.CharField(max_length=10, default="pending")
    phone = models.CharField(max_length=16, blank=True)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["request", "donor"], name="one_invite")]

class Notification(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE)
    text = models.CharField(max_length=300)
    read = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

class Event(models.Model):
    """Change history. actor is blank for background or command-line changes."""
    target = models.CharField(max_length=40, db_index=True)
    action = models.CharField(max_length=40)
    actor = models.CharField(max_length=150, blank=True)
    created = models.DateTimeField(auto_now_add=True)

@receiver(post_save, sender=BloodRequest)
@receiver(post_save, sender=Contact)
@receiver(post_save, sender=Donor)
@receiver(post_save, sender=Donation)
def log_event(sender, instance, created, **kwargs):
    state = getattr(instance, "status", None) or ("verified" if getattr(instance, "verified", False) else "saved")
    Event.objects.create(actor=current.get(), target=f"{sender.__name__}:{instance.pk}", action=f"{'created' if created else 'updated'} {state}")

@receiver(post_save, sender=Notification)
def email_notification(sender, instance, created, **kwargs):
    if created and instance.user.email:
        from .tasks import send_email
        transaction.on_commit(lambda: send_email.delay(instance.user.email, instance.text), robust=True)
    if created:
        from .tasks import send_sms_push
        transaction.on_commit(lambda: send_sms_push.delay(instance.user_id, instance.text), robust=True)

class Phone(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, models.CASCADE)
    number = models.CharField(max_length=16)
    code_hash = models.CharField(max_length=128, blank=True)
    expires = models.DateTimeField(null=True)
    attempts = models.PositiveSmallIntegerField(default=0)
    verified = models.BooleanField(default=False)

class PushSub(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, models.CASCADE)
    endpoint = models.URLField(max_length=600, unique=True)
    p256dh = models.CharField(max_length=200)
    auth = models.CharField(max_length=100)
