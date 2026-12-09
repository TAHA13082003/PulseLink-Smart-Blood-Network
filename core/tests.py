import os
from unittest.mock import patch
from .channels import deliver
from .models import Event
from .ml import best
from django.core import mail
from io import StringIO
from django.core.management import call_command
from datetime import timedelta
from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase
from .matching import can_donate
from .models import BloodRequest, Donor

class Tests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user("owner")
        self.donor = Donor.objects.create(user=User.objects.create_user("d"), blood_group="O-", latitude=23.8, longitude=90.4, verified=True)
        self.req = BloodRequest.objects.create(requester=self.owner, blood_group="A+", units=1, hospital="Demo", latitude=23.8, longitude=90.4, required_date=timezone.localdate())
        self.url = f"/api/requests/{self.req.pk}/"

    def test_compatibility(self):
        self.assertTrue(can_donate("O-", "AB+"))
        self.assertTrue(can_donate("A-", "A+"))
        self.assertFalse(can_donate("A+", "A-"))
        self.assertFalse(can_donate("AB+", "O+"))

    def test_match_privacy_and_access(self):
        url = self.url + "matches/"
        self.assertEqual(self.client.get(url).status_code, 401)
        self.client.force_authenticate(self.donor.user)
        self.assertEqual(self.client.get(url).status_code, 404)
        self.client.force_authenticate(self.owner)
        self.assertEqual(set(self.client.get(url).data[0]), {"donor_id", "blood_group", "within_km"})

    def test_donation_sets_cooldown(self):
        body = {"donor": self.donor.pk, "date": str(timezone.localdate())}
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.post("/api/donations/", body).status_code, 403)
        self.client.force_authenticate(User.objects.create_user("staff", is_staff=True))
        self.assertEqual(self.client.post("/api/donations/", body).status_code, 201)
        self.assertEqual(self.client.post("/api/donations/", body).status_code, 400)
        self.donor.refresh_from_db()
        self.assertFalse(self.donor.eligible)

    def test_register_and_login(self):
        body = {"username": "new", "password": "Demo-Pass-9431"}
        self.assertEqual(self.client.post("/api/register/", body).status_code, 201)
        self.assertIn("access", self.client.post("/api/login/", body).data)

    def test_past_date_and_cancel(self):
        self.client.force_authenticate(self.owner)
        past = {"blood_group": "A+", "units": 1, "hospital": "x", "latitude": 0, "longitude": 0, "required_date": str(timezone.localdate() - timedelta(days=1))}
        self.assertEqual(self.client.post("/api/requests/", past).status_code, 400)
        self.assertEqual(self.client.post(self.url + "cancel/").status_code, 200)
        self.assertEqual(self.client.post(self.url + "cancel/").status_code, 409)

    def test_contact_consent_flow(self):
        url = self.url + "contacts/"
        self.client.force_authenticate(self.donor.user)
        self.assertEqual(self.client.get(url).status_code, 404)
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.post(url, {"donor_id": self.donor.pk}, format="json").status_code, 201)
        self.assertEqual(self.client.post(url, {"donor_id": self.donor.pk}, format="json").status_code, 400)
        self.assertEqual(self.client.get(url).data[0]["phone"], "")
        self.client.force_authenticate(self.donor.user)
        invite = self.client.get("/api/inbox/").data["invitations"][0]["id"]
        respond = f"/api/invitations/{invite}/respond/"
        self.assertEqual(self.client.post(respond, {"accept": True, "phone": "01000000000"}, format="json").status_code, 200)
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.post(respond, {"accept": False}, format="json").status_code, 404)
        self.assertEqual(self.client.get(url).data[0]["phone"], "01000000000")
        self.client.force_authenticate(self.donor.user)
        self.client.post(respond, {"accept": False}, format="json")
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.get(url).data[0]["phone"], "")

    def test_assistant_forecast_seed(self):
        ask = lambda q: self.client.post("/api/assistant/", {"message": q}, format="json").data["reply"]
        self.assertIn("999", ask("urgent"))
        self.assertIn("৯৯৯", ask("জরুরি রক্ত লাগবে"))
        self.assertEqual(self.client.get("/api/forecast/").status_code, 401)
        call_command("seed_demo", force=True, stdout=StringIO())
        self.client.force_authenticate(User.objects.create_user("boss", is_staff=True))
        self.assertTrue(self.client.get("/api/forecast/").data["enough_history"])
        self.assertEqual(self.client.get("/api/schema/").status_code, 200)

    def test_reset_history_dashboard(self):
        u = User.objects.create_user("r", "r@example.com", "Old-Pass-9431")
        self.client.post("/api/password-reset/", {"email": "r@example.com"})
        uid, token = [line.split(": ")[1] for line in mail.outbox[0].body.splitlines()]
        body = {"uid": uid, "token": token, "password": "New-Pass-9431"}
        self.assertEqual(self.client.post("/api/password-reset/confirm/", body).status_code, 200)
        self.assertEqual(self.client.post("/api/password-reset/confirm/", body).status_code, 400)
        self.assertEqual(self.client.get(self.url + "history/").status_code, 401)
        self.client.force_authenticate(self.owner)
        self.assertEqual(len(self.client.get(self.url + "history/").data), 1)
        self.assertNotIn("admin", self.client.get("/api/dashboard/").data)

    def test_radius(self):
        self.client.force_authenticate(self.owner)
        self.donor.latitude = 24.5
        self.donor.save()
        self.assertEqual(self.client.get(self.url + "matches/").data, [])

    def test_availability_verify_ml(self):
        self.assertEqual(set(self.client.get("/api/availability/").data[0]), {"blood_group", "donors"})
        url = f"/api/admin/donors/{self.donor.pk}/verify/"
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.post(url, {"verified": False}, format="json").status_code, 403)
        self.client.force_authenticate(User.objects.create_user("v", is_staff=True))
        self.assertEqual(self.client.post(url, {"verified": False}, format="json").status_code, 200)
        self.assertEqual(best([1, 2, 3, 4, 5, 6]), ("linear_trend", 7.0, 0.0))

    def test_overview_and_schema(self):
        self.assertEqual(self.client.get("/api/impact/").data["requests"], 1)
        self.client.force_authenticate(self.owner)
        self.assertEqual(self.client.get("/api/admin/overview/").status_code, 403)
        self.client.force_authenticate(User.objects.create_user("o", is_staff=True))
        self.assertEqual(len(self.client.get("/api/admin/overview/").data["requests"]), 1)

    def test_actor_deactivate_report(self):
        User.objects.create_user("boss", password="Demo-Pass-9431", is_staff=True)
        token = self.client.post("/api/login/", {"username": "boss", "password": "Demo-Pass-9431"}).data["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        self.client.post(f"/api/admin/donors/{self.donor.pk}/verify/", {"verified": False}, format="json")
        self.assertEqual(Event.objects.latest("id").actor, "boss")
        url = f"/api/admin/users/{self.owner.pk}/active/"
        self.assertEqual(self.client.post(url, {"active": False}, format="json").status_code, 200)
        self.req.hospital = "=1+1"
        self.req.save()
        self.assertIn("'=1+1", self.client.get("/api/admin/report/").content.decode())

    def test_sms_and_push(self):
        self.client.force_authenticate(self.owner)
        env = {"TWILIO_SID": "x", "TWILIO_TOKEN": "x", "TWILIO_FROM": "+10000000000", "VAPID_PRIVATE_KEY": "x"}
        with patch.dict(os.environ, env), patch("core.channels.send_sms") as sms, patch("core.channels.webpush") as push:
            self.assertEqual(self.client.post("/api/sms/", {"phone": "+8801000000000"}).status_code, 200)
            code = sms.call_args[0][1].split()[-1]
            self.assertEqual(self.client.post("/api/sms/confirm/", {"code": "bad"}).status_code, 400)
            self.assertEqual(self.client.post("/api/sms/confirm/", {"code": code}).status_code, 200)
            keys = {"p256dh": "a", "auth": "b"}
            bad = {"endpoint": "https://127.0.0.1/x", "keys": keys}
            good = {"endpoint": "https://fcm.googleapis.com/fcm/send/x", "keys": keys}
            self.assertEqual(self.client.post("/api/push/", bad, format="json").status_code, 400)
            self.assertEqual(self.client.post("/api/push/", good, format="json").status_code, 200)
            deliver(self.owner.pk, "hello")
            self.assertEqual(sms.call_args[0], ("+8801000000000", "hello"))
            push.assert_called_once()

    def test_login_is_rate_limited(self):
        codes = [self.client.post("/api/login/", {"username": "guess", "password": "x"}).status_code for _ in range(11)]
        self.assertEqual(codes[-1], 429)
