"""Data provenance, verification workflow, versioning, and private attachment models."""
import uuid
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models


class VerificationStatus(models.TextChoices):
    DRAFT = "draft", "Draft"
    SUBMITTED = "submitted", "Submitted"
    UNDER_REVIEW = "under_review", "Under Review"
    CORRECTION_REQUIRED = "correction_required", "Correction Required"
    VERIFIED = "verified", "Verified"
    REJECTED = "rejected", "Rejected"
    ARCHIVED = "archived", "Archived"


class VisibilityLevel(models.TextChoices):
    PUBLIC = "PUBLIC", "Public"
    INTERNAL = "INTERNAL", "Internal / Restricted"
    DEMO = "DEMO", "Demo Only"


class SourceType(models.TextChoices):
    OFFICIAL_PORTAL = "official_portal", "Official Government Portal"
    GOVERNMENT_ORDER = "government_order", "Government Order / Circular"
    OPEN_DATASET = "open_dataset", "Open Dataset"
    FIELD_RECORD = "field_record", "Authorized Field Record"
    DEMO_SEED = "demo_seed", "Demo Seed Dataset"


class EntityType(models.TextChoices):
    DISTRICT = "DISTRICT", "District"
    DEVELOPMENT_BLOCK = "DEVELOPMENT_BLOCK", "Development Block"
    VILLAGE_PANCHAYAT = "VILLAGE_PANCHAYAT", "Village Panchayat"
    PUBLIC_FACILITY = "PUBLIC_FACILITY", "Public Facility"
    DEVELOPMENT_WORK = "DEVELOPMENT_WORK", "Development Work"
    ANNOUNCEMENT = "ANNOUNCEMENT", "Announcement"
    GOVERNMENT_SCHEME = "GOVERNMENT_SCHEME", "Government Scheme Reference"


class ReviewDecision(models.TextChoices):
    PENDING = "pending", "Pending"
    UNDER_REVIEW = "under_review", "Under Review"
    APPROVED = "approved", "Approved"
    CORRECTION_REQUIRED = "correction_required", "Correction Required"
    REJECTED = "rejected", "Rejected"


class DataSource(models.Model):
    """Authoritative or demo source register for data provenance."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255, unique=True)
    publisher = models.CharField(max_length=255)
    source_type = models.CharField(max_length=40, choices=SourceType.choices, db_index=True)
    base_url = models.URLField(max_length=500, blank=True)
    license_name = models.CharField(max_length=150, blank=True)
    reuse_permitted = models.BooleanField(default=False)
    attribution_text = models.TextField(blank=True)
    default_retrieved_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return f"{self.name} ({self.source_type})"


class SourceGovernedModel(models.Model):
    """Abstract base enforcing provenance, verification state, and visibility rules."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    source = models.ForeignKey(
        DataSource,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="+",
    )
    source_url_or_ref = models.CharField(max_length=500, blank=True)
    source_published_at = models.DateField(null=True, blank=True)
    retrieved_at = models.DateTimeField(null=True, blank=True)
    last_updated_at = models.DateTimeField(auto_now=True, db_index=True)
    verification_status = models.CharField(
        max_length=32,
        choices=VerificationStatus.choices,
        default=VerificationStatus.DRAFT,
        db_index=True,
    )
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    visibility = models.CharField(
        max_length=16,
        choices=VisibilityLevel.choices,
        default=VisibilityLevel.INTERNAL,
        db_index=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        abstract = True

    def clean(self) -> None:
        if self.verification_status in {
            VerificationStatus.SUBMITTED,
            VerificationStatus.UNDER_REVIEW,
            VerificationStatus.VERIFIED,
        }:
            if self.source_id is None or self.retrieved_at is None:
                raise ValidationError(
                    "Submitted or verified records require both a DataSource and retrieved_at."
                )
        if self.verification_status == VerificationStatus.VERIFIED:
            if self.verified_by_id is None or self.verified_at is None:
                raise ValidationError(
                    "Verified records require verified_by and verified_at metadata."
                )
            if (
                self.visibility == VisibilityLevel.PUBLIC
                and self.source is not None
                and self.source.source_type == SourceType.DEMO_SEED
            ):
                raise ValidationError(
                    "Records backed by a DEMO_SEED source cannot have PUBLIC visibility."
                )


class RecordSubmission(models.Model):
    """Represents a formal submission of a record for block/district review."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    entity_type = models.CharField(max_length=40, choices=EntityType.choices)
    entity_id = models.UUIDField()
    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="record_submissions",
    )
    submitted_at = models.DateTimeField(auto_now_add=True, db_index=True)
    submission_notes = models.TextField(blank=True)
    current_status = models.CharField(
        max_length=32,
        choices=VerificationStatus.choices,
        default=VerificationStatus.SUBMITTED,
        db_index=True,
    )
    proposed_visibility = models.CharField(
        max_length=16,
        choices=VisibilityLevel.choices,
        default=VisibilityLevel.PUBLIC,
    )
    snapshot_data = models.JSONField(default=dict)

    class Meta:
        ordering = ["-submitted_at"]
        indexes = [
            models.Index(fields=["entity_type", "entity_id"]),
            models.Index(fields=["current_status", "submitted_at"]),
        ]

    def __str__(self) -> str:
        return f"{self.entity_type}:{self.entity_id} ({self.current_status})"


class ReviewRequest(models.Model):
    """Reviewer assignment and outcome for a RecordSubmission."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    submission = models.ForeignKey(
        RecordSubmission,
        on_delete=models.CASCADE,
        related_name="review_requests",
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="review_requests",
    )
    decision = models.CharField(
        max_length=32,
        choices=ReviewDecision.choices,
        default=ReviewDecision.PENDING,
        db_index=True,
    )
    decision_reason = models.TextField(blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["decision", "reviewed_at"]),
        ]

    def clean(self) -> None:
        if self.decision in {
            ReviewDecision.CORRECTION_REQUIRED,
            ReviewDecision.REJECTED,
        } and not self.decision_reason.strip():
            raise ValidationError(
                "A reason is required when requesting correction or rejecting a record."
            )

    def __str__(self) -> str:
        return f"Review {self.submission_id} -> {self.decision}"


class RecordVersion(models.Model):
    """Immutable snapshot of a record version for retention and change history."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    entity_type = models.CharField(max_length=40, choices=EntityType.choices)
    entity_id = models.UUIDField()
    version_number = models.PositiveIntegerField()
    data_snapshot = models.JSONField(default=dict)
    verification_status = models.CharField(max_length=32, choices=VerificationStatus.choices)
    visibility = models.CharField(max_length=16, choices=VisibilityLevel.choices)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    change_summary = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["-version_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["entity_type", "entity_id", "version_number"],
                name="governance_unique_entity_version",
            )
        ]
        indexes = [
            models.Index(fields=["entity_type", "entity_id", "version_number"]),
        ]

    def __str__(self) -> str:
        return f"{self.entity_type}:{self.entity_id} v{self.version_number}"


class Attachment(models.Model):
    """Metadata for supporting files stored privately outside web root."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    entity_type = models.CharField(max_length=40, choices=EntityType.choices)
    entity_id = models.UUIDField()
    original_filename = models.CharField(max_length=255)
    stored_path = models.CharField(max_length=500, unique=True)
    mime_type = models.CharField(max_length=120)
    file_size_bytes = models.PositiveIntegerField()
    sha256_checksum = models.CharField(max_length=64)
    is_public_approved = models.BooleanField(default=False, db_index=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="uploaded_attachments",
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-uploaded_at"]
        indexes = [
            models.Index(fields=["entity_type", "entity_id"]),
        ]

    def __str__(self) -> str:
        return f"{self.original_filename} ({self.entity_type})"
