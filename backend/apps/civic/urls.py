from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .admin_views import (
    AdminAnnouncementViewSet,
    AdminDevelopmentWorkViewSet,
    AdminFacilityViewSet,
)
from .views import (
    PublicAnnouncementListView,
    PublicDevelopmentWorkListView,
    PublicFacilityCategoryListView,
    PublicFacilityListView,
    PublicSchemeListView,
)

router = DefaultRouter()
router.register("admin/facilities", AdminFacilityViewSet, basename="admin-facility")
router.register("admin/works", AdminDevelopmentWorkViewSet, basename="admin-work")
router.register("admin/announcements", AdminAnnouncementViewSet, basename="admin-announcement")

urlpatterns = [
    path(
        "public/facility-categories/",
        PublicFacilityCategoryListView.as_view(),
        name="public-facility-category-list",
    ),
    path("public/facilities/", PublicFacilityListView.as_view(), name="public-facility-list"),
    path("public/works/", PublicDevelopmentWorkListView.as_view(), name="public-work-list"),
    path(
        "public/announcements/",
        PublicAnnouncementListView.as_view(),
        name="public-announcement-list",
    ),
    path("public/schemes/", PublicSchemeListView.as_view(), name="public-scheme-list"),
    path("", include(router.urls)),
]
