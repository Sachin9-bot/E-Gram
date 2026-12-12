from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .admin_views import AdminBlockListView, AdminPanchayatViewSet
from .views import (
    PublicBlockListView,
    PublicMetaView,
    PublicPanchayatDetailView,
    PublicPanchayatListView,
)

router = DefaultRouter()
router.register("admin/panchayats", AdminPanchayatViewSet, basename="admin-panchayat")

urlpatterns = [
    path("public/meta/", PublicMetaView.as_view(), name="public-meta"),
    path("public/blocks/", PublicBlockListView.as_view(), name="public-block-list"),
    path("public/panchayats/", PublicPanchayatListView.as_view(), name="public-panchayat-list"),
    path(
        "public/panchayats/<uuid:id>/",
        PublicPanchayatDetailView.as_view(),
        name="public-panchayat-detail",
    ),
    path("admin/blocks/", AdminBlockListView.as_view(), name="admin-block-list"),
    path("", include(router.urls)),
]
