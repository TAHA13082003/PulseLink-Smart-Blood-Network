# Architecture
Browser -> Next.js (port 3000, proxies /api/) -> Django REST (8000) -> PostgreSQL/PostGIS (SQLite without DB_HOST).
Redis queues Celery tasks (notification email; SMS/push log placeholder). Beat runs a daily shortage check.
- Matching (core/matching.py): red cell compatibility, verified, available, interval-eligible, 25 km.
- Privacy: matches hide identity and coordinates; phone is shown only after the donor accepts.
- Forecast (core/ml.py): moving average or linear trend, chosen by backtest error. Demo-level.
- Assistant (core/extras.py): keyword rules, English and Bangla; no external model.
