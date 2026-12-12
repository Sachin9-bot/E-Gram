from django.contrib import admin
from apps.civic.models import (
    Announcement,
    DevelopmentWork,
    FacilityCategory,
    GovernmentSchemeReference,
    PublicFacility,
)


@admin.register(FacilityCategory)
class FacilityCategoryAdmin(admin.ModelAdmin):
    list_display = ("name_en", "slug", "display_order")


@admin.register(PublicFacility)
class PublicFacilityAdmin(admin.ModelAdmin):
    list_display = ("name_en", "panchayat", "category", "operational_status", "verification_status", "visibility")
    list_filter = ("category", "operational_status", "verification_status", "visibility")


@admin.register(DevelopmentWork)
class DevelopmentWorkAdmin(admin.ModelAdmin):
    list_display = ("title_en", "panchayat", "financial_year", "work_status", "verification_status", "visibility")
    list_filter = ("financial_year", "work_status", "verification_status", "visibility")


@admin.register(Announcement)
class AnnouncementAdmin(admin.ModelAdmin):
    list_display = ("title_en", "announcement_type", "panchayat", "event_date", "verification_status", "visibility")
    list_filter = ("announcement_type", "verification_status", "visibility")


@admin.register(GovernmentSchemeReference)
class GovernmentSchemeReferenceAdmin(admin.ModelAdmin):
    list_display = ("title_en", "department_name", "verification_status", "visibility")
