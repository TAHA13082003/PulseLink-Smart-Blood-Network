# PulseLink — Smart Blood Donation Network

A local full-stack starter application based on the supplied PulseLink master specification. It includes a Django REST API, JWT authentication, a React/Vite interface, donor directory, blood request workflow, contact acceptance/rejection, private in-app messaging after acceptance, notifications, compatibility filtering, and a responsive UI.

## Quick start (Mac / Windows / Linux)

### Option A — easiest: Docker (PostgreSQL included)
1. Install and open Docker Desktop.
2. Open Terminal in this `PulseLink` folder.
3. Run:

```bash
docker compose up --build
```

4. Open the app: http://localhost:5173
5. API: http://localhost:8000/api/

The first startup creates the database schema and applies migrations. Stop with `Ctrl+C`; run `docker compose down` to stop containers. `docker compose down -v` also deletes the local database volume.

### Option B — run services separately (SQLite; no Docker needed)

**Backend terminal:**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate       # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
python manage.py makemigrations coreapp
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

**Frontend terminal (leave backend running):**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The frontend calls http://localhost:8000/api by default.

## First use
- Register from **Join PulseLink**. Use a valid email and a password of at least 8 characters.
- Sign in; create a blood request from **Blood Requests**.
- To appear in the donor directory, open **Dashboard** and select **Become a donor**.
- A requester can open **Find Donors** and request contact against their most recent blood request.
- The donor sees the incoming contact in their dashboard and can accept/reject it.
- Messaging becomes available in the request case room only after acceptance.
- The user who owns the request can mark it completed.
- Django admin: create a superuser and visit http://localhost:8000/admin/.

## Main API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register/` | Register |
| POST | `/api/auth/token/` | Obtain JWT |
| POST | `/api/auth/refresh/` | Refresh JWT |
| GET/PATCH | `/api/me/` | Current user profile |
| GET/POST | `/api/donors/` | Search donors / become a donor |
| GET | `/api/donors/me/` | Current donor profile |
| POST | `/api/donors/availability/` | Change donor availability |
| GET/POST | `/api/requests/` | Browse / create blood requests |
| GET/PATCH/DELETE | `/api/requests/{id}/` | View/update/cancel own request |
| POST | `/api/requests/{id}/complete/` | Mark own request completed |
| GET/POST | `/api/contacts/` | View / request donor contact |
| POST | `/api/contacts/{id}/respond/` | Donor accepts or rejects |
| GET/POST | `/api/contacts/{id}/messages/` | Read/send messages after acceptance |
| GET | `/api/notifications/` | User notifications |
| POST | `/api/notifications/{id}/read/` | Mark notification read |
| POST | `/api/notifications/read_all/` | Mark all notifications read |
| GET | `/api/stats/` | Network totals |

## Important notes / honest scope

- This is a runnable project foundation, not a certified medical or production deployment. The core donor-to-requester workflow is implemented; the Clubs directory is currently an informational placeholder. Full camp/event management, student verification, password reset email delivery, QR donor cards, poster canvas, WebSockets/live chat, analytics forecasting, admin moderation workflows, PWA installation, and full Bengali localization remain future modules and are not presented as operational features.
- PostgreSQL is used in Docker mode. The no-Docker setup uses SQLite for quick local development.
- Demo statistics are database counts only. Do not enter real patient details or treat demo records as verified donors.
- The 90-day cooldown is a basic configurable business rule. Actual eligibility must be determined by qualified medical staff.
- Blood compatibility shown is for an initial red-cell donor search only; hospital typing, crossmatching and professional approval are mandatory.
- Donor phone numbers are not exposed in public donor cards. Contact requests are limited to the request owner; private messages are available only to the requester and the donor after acceptance.
- Before deployment: set a strong `DJANGO_SECRET_KEY`, `DEBUG=0`, configure allowed hosts/CORS, use HTTPS, configure secure token storage, backups, email delivery, monitoring, and a privacy/data-retention policy. Have the security model reviewed.

## Project layout

```text
PulseLink/
├── backend/                 # Django + DRF API
│   ├── core/                # settings, URLs, WSGI
│   ├── coreapp/             # users, donors, requests, contacts, messages, notifications
│   └── manage.py
├── frontend/                # React + Vite + Tailwind + Framer Motion
│   └── src/
├── docker-compose.yml
├── requirements.txt
└── README.md
```
