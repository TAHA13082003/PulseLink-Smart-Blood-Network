from base64 import urlsafe_b64encode
from cryptography.hazmat.primitives import serialization as s
from cryptography.hazmat.primitives.asymmetric import ec
from django.core.management.base import BaseCommand

class Command(BaseCommand):
    help = "Print new web push (VAPID) keys for .env"
    def handle(self, *args, **options):
        key = ec.generate_private_key(ec.SECP256R1())
        enc = lambda b: urlsafe_b64encode(b).decode().rstrip("=")
        self.stdout.write("VAPID_PUBLIC_KEY=" + enc(key.public_key().public_bytes(s.Encoding.X962, s.PublicFormat.UncompressedPoint)))
        self.stdout.write("VAPID_PRIVATE_KEY=" + enc(key.private_numbers().private_value.to_bytes(32, "big")))
