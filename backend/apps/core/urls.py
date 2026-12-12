from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .super_views import (
    AdminAppConfigViewSet,
    AdminJurisdictionViewSet,
    AdminRoleListView,
    AdminUserViewSet,
)
from .views import CsrfInitView, CurrentUserView, HealthCheckView, LoginView, LogoutView

router = DefaultRouter()
router.register("admin/users", AdminUserViewSet, basename="admin-user")
router.register("admin/jurisdictions", AdminJurisdictionViewSet, basename="admin-jurisdiction")
router.register("admin/config", AdminAppConfigViewSet, basename="admin-config")

urlpatterns = [
    path("health/", HealthCheckView.as_view(), name="health-check"),
    path("auth/csrf/", CsrfInitView.as_view(), name="auth-csrf"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", CurrentUserView.as_view(), name="auth-me"),
    path("admin/roles/", AdminRoleListView.as_view(), name="admin-role-list"),
    path("", include(router.urls)),
]
