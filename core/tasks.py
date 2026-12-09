import logging
from celery import shared_task
from django.core.mail import send_mail

@shared_task(autoretry_for=(OSError,), retry_backoff=True, max_retries=3)
def send_email(to, text):
    send_mail("PulseLink", text, None, [to])

@shared_task
def daily_forecast():
    from .extras import forecast
    short = [r["blood_group"] for r in forecast()["groups"] if r["possible_shortage"]]
    logging.getLogger(__name__).warning("Possible shortage: %s", short)
    return short

@shared_task
def send_sms_push(user_id, text):
    from .channels import deliver
    deliver(user_id, text)
