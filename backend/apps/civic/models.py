"""Civic domain models: Facilities, Development Works, Announcements, and Schemes."""
import uuid
from django.db import models
from apps.governance.models import SourceGovernedModel
from apps.locations.models import District, State, VillagePanchayat


class FacilityOperationalStatus(models.TextChoices):
    FUNCTIONAL = "functional", "Functional"
    PARTIAL = "partial", "Partially Functional"
    NON_FUNCTIONAL = "non_functional", "Non-Functional"
    NOT_AVAILABLE = "not_available", "Not Available / Unconfirmed"


class WorkStatus(models.TextChoices):
    PLANNED = "planned", "Planned"
    IN_PROGRESS = "in_progress", "In Progress"
    COMPLETED = "completed", "Completed"
    HALTED = "halted", "Halted"
    NOT_AVAILABLE = "not_available", "Not Available"


class AnnouncementType(models.TextChoices):
    GENERAL = "general", "General Announcement"
    GRAMA_SABHA = "grama_sabha", "Grama Sabha Notice"
    PUBLIC_NOTICE = "public_notice", "Official Public Notice"


class FacilityCategory(models.Model):
    """Normalized public facility categories (water, roads, schools, sanitation, etc.)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(max_length=80, unique=True)
    name_en = models.CharField(max_length=120)
    name_ta = models.CharField(max_length=120, blank=True)
    icon_name = models.CharField(max_length=60, default="building")
    display_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["display_order", "name_en"]
        verbose_name_plural = "Facility categories"

    def __str__(self) -> str:
        return self.name_en


class PublicFacility(SourceGovernedModel):
    """Sourced public facility record associated with a Village Panchayat."""

    panchayat = models.ForeignKey(
        VillagePanchayat, on_delete=models.CASCADE, related_name="facilities"
    )
    category = models.ForeignKey(
        FacilityCategory, on_delete=models.PROTECT, related_name="facilities"
    )
    name_en = models.CharField(max_length=200)
    name_ta = models.CharField(max_length=200, blank=True)
    description_en = models.TextField(blank=True)
    description_ta = models.TextField(blank=True)
    operational_status = models.CharField(
        max_length=24,
        choices=FacilityOperationalStatus.choices,
        default=FacilityOperationalStatus.NOT_AVAILABLE,
    )
    location_text = models.CharField(max_length=255, blank=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    class Meta:
        ordering = ["name_en"]
        verbose_name_plural = "Public facilities"
        indexes = [
            models.Index(
                fields=["panchayat", "category", "verification_status", "visibility"]
            ),
            models.Index(
                fields=["verification_status", "visibility", "operational_status"]
            ),
            models.Index(
                fields=["category", "verification_status", "visibility"]
            ),
        ]

    def __str__(self) -> str:
        return f"{self.name_en} ({self.panchayat.name_en})"


class DevelopmentWork(SourceGovernedModel):
    """Sourced rural development work/project; amounts/dates nullable to avoid fabrication."""

    panchayat = models.ForeignKey(
        VillagePanchayat, on_delete=models.CASCADE, related_name="development_works"
    )
    work_code = models.CharField(max_length=64, blank=True)
    title_en = models.CharField(max_length=255)
    title_ta = models.CharField(max_length=255, blank=True)
    category = models.CharField(max_length=120)
    financial_year = models.CharField(max_length=20, blank=True, db_index=True)
    work_status = models.CharField(
        max_length=24,
        choices=WorkStatus.choices,
        default=WorkStatus.NOT_AVAILABLE,
        db_index=True,
    )
    sanctioned_amount_inr = models.DecimalField(
        max_digits=14, decimal_places=2, null=True, blank=True
    )
    scheme_name = models.CharField(max_length=200, blank=True)
    start_date = models.DateField(null=True, blank=True)
    completion_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["-last_updated_at", "title_en"]
        indexes = [
            models.Index(
                fields=[
                    "panchayat",
                    "financial_year",
                    "work_status",
                    "verification_status",
                    "visibility",
                ]
            ),
            models.Index(
                fields=["verification_status", "visibility", "work_status", "financial_year"]
            ),
        ]

    def __str__(self) -> str:
        return f"{self.title_en} ({self.panchayat.name_en})"


class Announcement(SourceGovernedModel):
    """Public announcements and Grama Sabha meeting notices."""

    district = models.ForeignKey(
        District, on_delete=models.CASCADE, related_name="announcements"
    )
    panchayat = models.ForeignKey(
        VillagePanchayat,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="announcements",
    )
    announcement_type = models.CharField(
        max_length=24,
        choices=AnnouncementType.choices,
        default=AnnouncementType.GENERAL,
        db_index=True,
    )
    title_en = models.CharField(max_length=255)
    title_ta = models.CharField(max_length=255, blank=True)
    summary_en = models.TextField(blank=True)
    summary_ta = models.TextField(blank=True)
    event_date = models.DateField(null=True, blank=True)
    event_venue = models.CharField(max_length=255, blank=True)
    official_notice_url = models.URLField(max_length=500, blank=True)
    expires_at = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["-event_date", "-last_updated_at"]
        indexes = [
            models.Index(
                fields=["panchayat", "announcement_type", "verification_status", "visibility"]
            ),
            models.Index(
                fields=["district", "verification_status", "visibility", "announcement_type"]
            ),
            models.Index(fields=["event_date"]),
        ]

    def __str__(self) -> str:
        return f"{self.title_en} ({self.announcement_type})"


class GovernmentSchemeReference(SourceGovernedModel):
    """Verified reference links and summaries for official rural development schemes."""

    state = models.ForeignKey(
        State, null=True, blank=True, on_delete=models.SET_NULL, related_name="schemes"
    )
    title_en = models.CharField(max_length=255)
    title_ta = models.CharField(max_length=255, blank=True)
    department_name = models.CharField(max_length=200)
    summary_en = models.TextField()
    summary_ta = models.TextField(blank=True)
    eligibility_notes_en = models.TextField(blank=True)
    eligibility_notes_ta = models.TextField(blank=True)
    official_url = models.URLField(max_length=500)

    class Meta:
        ordering = ["title_en"]
        indexes = [
            models.Index(fields=["verification_status", "visibility"]),
        ]

    def __str__(self) -> str:
        return self.title_en
