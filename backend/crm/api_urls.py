from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .api_views import (
    CSRFCookieView,
    CurrentUserView,
    LeadOptionsView,
    LeadViewSet,
    LoginView,
    LogoutView,
    RefreshView,
)

router = DefaultRouter()
router.register("leads", LeadViewSet, basename="lead")

urlpatterns = [
    path("auth/csrf/", CSRFCookieView.as_view(), name="api-csrf"),
    path("auth/login/", LoginView.as_view(), name="api-login"),
    path("auth/refresh/", RefreshView.as_view(), name="api-refresh"),
    path("auth/logout/", LogoutView.as_view(), name="api-logout"),
    path("auth/me/", CurrentUserView.as_view(), name="api-current-user"),
    path("leads/options/", LeadOptionsView.as_view(), name="api-lead-options"),
    path("", include(router.urls)),
]
