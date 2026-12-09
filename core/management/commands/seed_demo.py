from datetime import timedelta
from django.conf import settings
from django.contrib.auth.models import User
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone
from core.models import GROUPS, BloodRequest, Donor

class Command(BaseCommand):
    help = "Create SYNTHETIC demo data (DEBUG only)."
    def handle(self, *args, **options):
        if not settings.DEBUG and not options.get("force"):
            raise CommandError("Set DEBUG=1 to seed demo data.")
        for i, (g, _) in enumerate(GROUPS):
            user, new = User.objects.get_or_create(username=f"demo_donor_{i}")
            if new:
                user.set_unusable_password()
                user.save()
                Donor.objects.create(user=user, blood_group=g, latitude=23.8, longitude=90.4, verified=True)
            for days in (10, 40, 70, 100, 130, 160):
                BloodRequest.objects.get_or_create(requester=user, blood_group=g, hospital="SYNTHETIC Demo Hospital",
                    required_date=timezone.localdate() - timedelta(days=days), defaults={"units": 1 + i % 3, "latitude": 23.8, "longitude": 90.4})
        self.stdout.write("Synthetic demo data ready.")

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true")
