from math import asin, cos, radians, sin, sqrt
from django.db import connection
from .models import Donor

def can_donate(donor, recipient):
    """Red blood cell compatibility only (not plasma or platelets)."""
    d, r = donor[:-1], recipient[:-1]
    return (d == "O" or d == r or r == "AB") and (donor[-1] == "-" or recipient[-1] == "+")

def distance_km(a, b, c, d):
    a, b, c, d = map(radians, (a, b, c, d))
    return 12742 * asin(sqrt(sin((c - a) / 2) ** 2 + cos(a) * cos(c) * sin((d - b) / 2) ** 2))

def match(req, radius):
    found = []
    donors = Donor.objects.filter(verified=True, available=True, user__is_active=True).exclude(user=req.requester)
    if connection.vendor == "postgresql":  # PostGIS radius filter, uses the GiST index
        donors = donors.extra(where=["ST_DWithin(geography(ST_MakePoint(core_donor.longitude, core_donor.latitude)), geography(ST_MakePoint(%s, %s)), %s)"],
                              params=[req.longitude, req.latitude, radius * 1000 * 1.01])
    for d in donors:
        km = distance_km(req.latitude, req.longitude, d.latitude, d.longitude)
        if d.eligible and km <= radius and can_donate(d.blood_group, req.blood_group):
            found.append((km, d.pk, d.blood_group))
    # No names, contacts or coordinates; distance is coarse.
    return [{"donor_id": pk, "blood_group": g, "within_km": (int(km // 5) + 1) * 5} for km, pk, g in sorted(found)[:20]]
