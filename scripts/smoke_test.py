"""End-to-end check against a running app: python scripts/smoke_test.py (creates test accounts)."""
import json, time, urllib.request
from datetime import date, timedelta
BASE = "http://localhost:3000/api/"

def call(path, body=None, token=None, method=None):
    req = urllib.request.Request(BASE + path, json.dumps(body).encode() if body else None,
        {"Content-Type": "application/json", **({"Authorization": f"Bearer {token}"} if token else {})}, method=method)
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)

def account(name):
    body = {"username": name, "password": "Demo-Pass-9431"}
    call("register/", body)
    return call("login/", body)

stamp = int(time.time())
donor, owner = account(f"smoke_d{stamp}"), account(f"smoke_o{stamp}")
d, o = donor["access"], owner["access"]
place = {"latitude": 10.0, "longitude": 10.0}
profile = call("donor/", {"blood_group": "O-", "available": True, **place}, d, "PUT")
input(f"Verify donor smoke_d{stamp} in /admin/ or /manage, then press Enter. ")
req = call("requests/", {"blood_group": "A+", "units": 1, "hospital": "SMOKE TEST", "required_date": str(date.today() + timedelta(days=2)), **place}, o)
url = f"requests/{req['id']}/"
assert any(m["donor_id"] == profile["id"] for m in call(url + "matches/", token=o)), "donor not matched"
call(url + "contacts/", {"donor_id": profile["id"]}, o)
invite = call("inbox/", token=d)["invitations"][0]["id"]
call(f"invitations/{invite}/respond/", {"accept": True, "phone": "01000000000"}, d)
assert call(url + "contacts/", token=o)[0]["phone"] == "01000000000"
assert call("refresh/", {"refresh": owner["refresh"]})["access"]
call(url + "cancel/", token=o, method="POST")
print("SMOKE TEST PASSED")
