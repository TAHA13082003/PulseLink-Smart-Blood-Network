from django.contrib import admin
from django.urls import include, path
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from coreapp.views import *

r = DefaultRouter()
r.register("donors", DonorViewSet, basename="donors")
r.register("requests", RequestViewSet, basename="requests")
r.register("contacts", ContactViewSet, basename="contacts")
r.register("notifications", NotificationViewSet, basename="notifications")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/register/", RegisterView.as_view()),
    path("api/auth/token/", TokenObtainPairView.as_view()),
    path("api/auth/refresh/", TokenRefreshView.as_view()),
    path("api/me/", MeView.as_view()),
    path("api/stats/", stats),
    path("api/analytics/forecast/", analytics_forecast),
    path("api/verifications/student/", SubmitStudentVerificationView.as_view()),
    path("api/admin/verifications/", AdminVerificationListView.as_view()),
    path(
        "api/admin/verifications/<int:pk>/decision/",
        AdminVerificationDecisionView.as_view(),
    ),
    path("api/", include(r.urls)),
]