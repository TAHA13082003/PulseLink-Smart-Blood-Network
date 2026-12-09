from rest_framework_simplejwt.authentication import JWTAuthentication
from .context import current

class Auth(JWTAuthentication):
    def authenticate(self, request):
        result = super().authenticate(request)
        if result:
            current.set(result[0].get_username())
        return result

def middleware(get_response):
    def run(request):
        token = current.set(request.user.get_username() if request.user.is_authenticated else "")
        try:
            return get_response(request)
        finally:
            current.reset(token)
    return run

from drf_spectacular.contrib.rest_framework_simplejwt import SimpleJWTScheme

class AuthScheme(SimpleJWTScheme):
    target_class = "core.actor.Auth"
