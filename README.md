<<<<<<< HEAD
# PulseLink (core)

বাংলা গাইড: GUIDE_BANGLA.md
Django REST API and Next.js web app. Web: http://localhost:3000 with Docker; otherwise start the API, then `cd frontend && npm ci && npm run dev`. Local development only. This is NOT the full PulseLink specification.

## Run with Docker
    cp .env.example .env        # PowerShell: copy .env.example .env  (then edit SECRET_KEY)
    docker compose up --build
    docker compose exec api python manage.py createsuperuser
Stop: `docker compose down`

## Run without Docker
    python -m venv .venv
    source .venv/bin/activate   # PowerShell: .venv\Scripts\Activate.ps1
    pip install -r requirements.txt
    export SECRET_KEY=dev-only-change-me-to-a-long-random-string DEBUG=1   # PowerShell: $env:SECRET_KEY="..."; $env:DEBUG="1"
    python manage.py migrate
    python manage.py test
    python manage.py runserver

## API (JSON; send `Authorization: Bearer <access>`)
- POST /api/register/, /api/login/, /api/refresh/
- GET, PUT /api/donor/ (own profile)
- GET, POST /api/requests/
- GET /api/requests/{id}/ and /matches/ (owner only, 25 km)
- POST /api/requests/{id}/cancel/
- GET, POST /api/requests/{id}/contacts/ (owner)
- GET /api/inbox/; POST /api/inbox/ marks all read
- POST /api/invitations/{id}/respond/ {accept, phone}
- POST /api/donations/ (staff only)

Verify donors at /admin/. Matching is for red blood cells only; clinicians decide real transfusions.
The 120-day interval is an assumption (DONATION_INTERVAL_DAYS).

## Extras
- Demo data (synthetic): `docker compose exec api python manage.py seed_demo`
- Assistant: /help (rule-based, Bangla/English)
- Forecast (staff token): GET /api/forecast/
- OpenAPI schema (partial): GET /api/schema/

## Email
Docker uses PostGIS and Celery; set POSTGRES_PASSWORD in .env. Notification emails print to the worker log, reset emails to the API log. Set the EMAIL_* variables (add them to docker-compose.yml) for SMTP.

Also: GET /api/availability/ (public counts); staff: /api/admin/donors/ and /{id}/verify/.
Forecast compares a moving average with a scikit-learn linear trend by backtest error.

Staff overview: GET /api/admin/overview/. Public counts: GET /api/impact/.

## Staff and notifications
POST /api/admin/users/{id}/active/ {active}; GET /api/admin/report/ (CSV). SMS (Twilio) and web push send only when their .env keys are set (see .env.example).

## Not included
Real SMS and push delivery have not been tested against a live provider. Local development only.

## Troubleshooting
- Compose asks for a variable: set SECRET_KEY and POSTGRES_PASSWORD in .env.
- Port in use: stop whatever uses 3000 or 8000.
- Logs: `docker compose logs api worker web`

## Before any production use
HTTPS, DEBUG off, a production server, strong secrets, backups, data retention rules, legal and medical review.

## Tests
Backend: `python manage.py test`. Frontend (Node 22.6+): `cd frontend && npm test && npm run lint`. Full flow: `python scripts/smoke_test.py`
=======
#  PulseLink: Smart Blood Donation Network for Universities & Public

> **Connecting Verified Campus Donors with Lives in Need — Faster, Safer, Smarter.**

PulseLink is a centralized, cross-university and public blood donation platform engineered to connect verified university student donors with emergency patients in real time. By combining campus-level verification, automated donor eligibility tracking, privacy-preserving communication, and predictive demand analytics, PulseLink eliminates delays and misinformation during critical medical emergencies.

---

##  Project Overview
Finding reliable blood donors during medical emergencies in Bangladesh often relies on fragmented social media posts and unverified lists. PulseLink solves this by establishing a unified digital network where university blood clubs, verified students, and the general public can coordinate seamless, transparent, and rapid blood donations.

---

##  Key Features
- **Campus-Verified Trust Layer:** Students verify their identity via institutional `.edu.bd` email or Student ID to earn a Verified Student Donor badge, eliminating fake listings and spam.
- **Automated 90-Day Cooldown Tracker:** Dynamically tracks post-donation recovery periods so unavailable donors are automatically filtered out and never disturbed.
- **Hyper-Local Radius & Emergency Alerts:** Dispatches instant alerts to nearby eligible donors during urgent requests, prioritizing rare blood groups (`O-`, `AB-`).
- **Privacy-Safe Contact Relay:** Shields donor phone numbers—particularly for female donors—through a secure in-app callback and relay request system.
- **AI Seasonal Shortage Forecaster:** Analyzes historical trends (such as seasonal Dengue surges) to forecast blood group shortages and recommend proactive campus blood drives.
- **Bilingual Accessibility:** Built with full support for both **English** and **বাংলা** to ensure effortless usability for students and the general public alike.

---

##  Technology Stack

| Layer | Technologies | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React.js, Next.js, Tailwind CSS | Responsive, mobile-first user interface |
| **Backend** | Django, Django REST Framework | RESTful APIs, authentication, business logic |
| **Database** | PostgreSQL, PostGIS | Relational data & geo-radius donor matching |
| **AI & Alerts** | Time-Series Forecasting, Firebase Cloud Messaging | Demand prediction & real-time push alerts |

---

##  Project Team & Contributors

| Name | Student ID | Role |
| :--- | :--- | :--- |
| **Mohammad Ta-Ha** | `232-35-405` | Team Lead, Full-Stack / AI Engineer, Database & QA Engineer |
| **Bushra Jahan Liza** | `232-35-409` | Frontend & UI/UX Engineer, Research |

**Supervised By:**  
Md Rashedul Alam, Lecturer, Department of Software Engineering, Daffodil International University (DIU)
Status: Active Development
>>>>>>> origin/main
