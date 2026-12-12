"""Shared governance serializers, DataSource serializer, and private Attachment serializers."""
from rest_framework import serializers
from apps.governance.models import Attachment, DataSource


class SourceMetadataSerializerMixin(serializers.Serializer):
    """Reusable provenance serializer fields for SourceGovernedModel subclasses."""

    source_name = serializers.CharField(source="source.name", read_only=True, default=None)
    source_type = serializers.CharField(source="source.source_type", read_only=True, default=None)
    source_url = serializers.SerializerMethodField()

    def get_source_url(self, obj) -> str | None:
        if obj.source_url_or_ref:
            return obj.source_url_or_ref
        if obj.source and obj.source.base_url:
            return obj.source.base_url
        return None


class PublicAttachmentSerializer(serializers.ModelSerializer):
    """Minimal safe metadata for publicly approved attachments."""

    download_url = serializers.SerializerMethodField()

    class Meta:
        model = Attachment
        fields = [
            "id",
            "original_filename",
            "mime_type",
            "file_size_bytes",
            "uploaded_at",
            "download_url",
        ]

    def get_download_url(self, obj: Attachment) -> str:
        return f"/api/v1/public/attachments/{obj.id}/download/"


class AdminAttachmentSerializer(serializers.ModelSerializer):
    """Serializer for private admin attachment listings and uploads."""

    download_url = serializers.SerializerMethodField()

    class Meta:
        model = Attachment
        fields = [
            "id",
            "entity_type",
            "entity_id",
            "original_filename",
            "mime_type",
            "file_size_bytes",
            "sha256_checksum",
            "is_public_approved",
            "uploaded_at",
            "download_url",
        ]
        read_only_fields = [
            "id",
            "original_filename",
            "mime_type",
            "file_size_bytes",
            "sha256_checksum",
            "is_public_approved",
            "uploaded_at",
            "download_url",
        ]

    def get_download_url(self, obj: Attachment) -> str:
        return f"/api/v1/admin/attachments/{obj.id}/download/"


class DataSourceSerializer(serializers.ModelSerializer):
    """Serializer for DataSource register."""

    class Meta:
        model = DataSource
        fields = [
            "id",
            "name",
            "publisher",
            "source_type",
            "base_url",
            "license_name",
            "reuse_permitted",
            "attribution_text",
            "default_retrieved_at",
            "notes",
        ]
