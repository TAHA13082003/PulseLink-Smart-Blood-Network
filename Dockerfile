FROM python:3.12-slim

WORKDIR /app

COPY requirements.lock .

RUN pip install --no-cache-dir --timeout=300 --retries=10 -r requirements.lock

COPY . .

CMD ["sh", "-c", "python manage.py migrate && python manage.py runserver 0.0.0.0:8000"]
