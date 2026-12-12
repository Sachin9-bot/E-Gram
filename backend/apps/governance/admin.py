from django.contrib import admin
from apps.governance.models import (
    Attachment,
    DataSource,
    RecordSubmission,
    RecordVersion,
    ReviewRequest,
)


@admin.register(DataSource)
class DataSourceAdmin(admin.ModelAdmin):
    list_display = ("name", "publisher", "source_type", "reuse_permitted")
    list_filter = ("source_type", "reuse_permitted")


@admin.register(RecordSubmission)
class RecordSubmissionAdmin(admin.ModelAdmin):
    list_display = ("entity_type", "entity_id", "submitted_by", "current_status", "submitted_at")
    list_filter = ("entity_type", "current_status")


@admin.register(ReviewRequest)
class ReviewRequestAdmin(admin.ModelAdmin):
    list_display = ("submission", "reviewer", "decision", "reviewed_at")
    list_filter = ("decision",)


@admin.register(RecordVersion)
class RecordVersionAdmin(admin.ModelAdmin):
    list_display = ("entity_type", "entity_id", "version_number", "verification_status", "created_at")


@admin.register(Attachment)
class AttachmentAdmin(admin.ModelAdmin):
    list_display = ("original_filename", "entity_type", "mime_type", "is_public_approved", "uploaded_at")
