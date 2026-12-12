"""Root URL configuration for E Gram backend."""
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path("django-admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="api-schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="api-schema"), name="api-docs"),
    path("api/v1/", include("apps.core.urls")),
    path("api/v1/", include("apps.locations.urls")),
    path("api/v1/", include("apps.governance.urls")),
    path("api/v1/", include("apps.civic.urls")),
    path("api/v1/", include("apps.analytics.urls")),
]
