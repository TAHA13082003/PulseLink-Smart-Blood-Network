# Database (core/models.py)
| Table | Main fields | Relations |
|---|---|---|
| Donor | blood_group, latitude, longitude, available, verified, last_donation | one per User |
| BloodRequest | blood_group, units, hospital, location, required_date, status | User |
| Contact | status, phone, created | BloodRequest, Donor (unique pair) |
| Donation | date | Donor, optional BloodRequest, recorded_by User |
| Notification | text, read, created | User |
| Event | actor, target, action, created | none |
PostgreSQL adds a GiST index on donor location.
