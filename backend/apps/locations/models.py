"""Administrative hierarchy models: State -> District -> DevelopmentBlock -> VillagePanchayat."""
import uuid
from django.db import models
from apps.governance.models import SourceGovernedModel


class State(models.Model):
    """Top-level state entity (e.g., Tamil Nadu) enabling multi-state reusability."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    lgd_code = models.CharField(max_length=20, unique=True)
    name_en = models.CharField(max_length=150)
    name_ta = models.CharField(max_length=150, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name_en"]

    def __str__(self) -> str:
        return f"{self.name_en} ({self.lgd_code})"


class District(SourceGovernedModel):
    """District administrative unit (e.g., Krishnagiri)."""

    state = models.ForeignKey(State, on_delete=models.PROTECT, related_name="districts")
    lgd_code = models.CharField(max_length=20, unique=True)
    official_lgd_code = models.CharField(max_length=20, blank=True, db_index=True)
    internal_code = models.CharField(max_length=32, blank=True, db_index=True)
    effective_date = models.DateField(null=True, blank=True)
    name_en = models.CharField(max_length=150)
    name_ta = models.CharField(max_length=150, blank=True)
    expected_block_count = models.PositiveIntegerField(null=True, blank=True)
    expected_panchayat_count = models.PositiveIntegerField(null=True, blank=True)
    counts_verified = models.BooleanField(default=False)

    class Meta:
        ordering = ["name_en"]
        indexes = [
            models.Index(fields=["state", "verification_status", "visibility"]),
        ]

    def __str__(self) -> str:
        return f"{self.name_en} ({self.lgd_code})"


class DevelopmentBlock(SourceGovernedModel):
    """Development Block / Panchayat Union within a District."""

    district = models.ForeignKey(District, on_delete=models.PROTECT, related_name="blocks")
    lgd_code = models.CharField(max_length=20, unique=True)
    official_lgd_code = models.CharField(max_length=20, blank=True, db_index=True)
    internal_code = models.CharField(max_length=32, blank=True, db_index=True)
    effective_date = models.DateField(null=True, blank=True)
    name_en = models.CharField(max_length=150, db_index=True)
    name_ta = models.CharField(max_length=150, blank=True)
    headquarters_en = models.CharField(max_length=150, blank=True)
    headquarters_ta = models.CharField(max_length=150, blank=True)
    expected_panchayat_count = models.PositiveIntegerField(null=True, blank=True)
    counts_verified = models.BooleanField(default=False)

    class Meta:
        ordering = ["name_en"]
        indexes = [
            models.Index(fields=["district", "verification_status", "visibility"]),
        ]

    def __str__(self) -> str:
        return f"{self.name_en} ({self.lgd_code})"


class VillagePanchayat(SourceGovernedModel):
    """Village Panchayat within a Development Block; keyed by UUID + code."""

    block = models.ForeignKey(
        DevelopmentBlock, on_delete=models.PROTECT, related_name="panchayats"
    )
    lgd_code = models.CharField(max_length=20, unique=True)
    official_lgd_code = models.CharField(max_length=20, blank=True, db_index=True)
    internal_code = models.CharField(max_length=32, blank=True, db_index=True)
    effective_date = models.DateField(null=True, blank=True)
    name_en = models.CharField(max_length=150, db_index=True)
    name_ta = models.CharField(max_length=150, blank=True)
    overview_en = models.TextField(blank=True)
    overview_ta = models.TextField(blank=True)
    office_address = models.TextField(blank=True)
    habitations_count = models.PositiveIntegerField(null=True, blank=True)
    wards_count = models.PositiveIntegerField(null=True, blank=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    official_portal_url = models.URLField(max_length=500, blank=True)

    class Meta:
        ordering = ["name_en"]
        indexes = [
            models.Index(fields=["block", "verification_status", "visibility"]),
            models.Index(fields=["name_en"]),
        ]

    def __str__(self) -> str:
        return f"{self.name_en} ({self.lgd_code})"
