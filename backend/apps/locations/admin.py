from django.contrib import admin
from apps.locations.models import DevelopmentBlock, District, State, VillagePanchayat


@admin.register(State)
class StateAdmin(admin.ModelAdmin):
    list_display = ("name_en", "lgd_code", "is_active")


@admin.register(District)
class DistrictAdmin(admin.ModelAdmin):
    list_display = ("name_en", "lgd_code", "state", "verification_status", "visibility")


@admin.register(DevelopmentBlock)
class DevelopmentBlockAdmin(admin.ModelAdmin):
    list_display = ("name_en", "lgd_code", "district", "verification_status", "visibility")
    list_filter = ("district", "verification_status", "visibility")


@admin.register(VillagePanchayat)
class VillagePanchayatAdmin(admin.ModelAdmin):
    list_display = ("name_en", "lgd_code", "block", "verification_status", "visibility")
    list_filter = ("block", "verification_status", "visibility")
    search_fields = ("name_en", "lgd_code")
