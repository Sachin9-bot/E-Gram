"""Serializers for public civic domain endpoints."""
from rest_framework import serializers
from apps.civic.models import (
    Announcement,
    DevelopmentWork,
    FacilityCategory,
    GovernmentSchemeReference,
    PublicFacility,
)
from apps.governance.models import Attachment, EntityType
from apps.governance.serializers import (
    PublicAttachmentSerializer,
    SourceMetadataSerializerMixin,
)


def _get_public_attachments(
    entity_type: str, entity_id, context: dict | None = None
) -> list[dict]:
    if context and "attachments_by_entity" in context:
        return context["attachments_by_entity"].get(entity_id, [])
    qs = Attachment.objects.filter(
        entity_type=entity_type,
        entity_id=entity_id,
        is_public_approved=True,
    )
    return PublicAttachmentSerializer(qs, many=True).data


class FacilityCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = FacilityCategory
        fields = ["id", "slug", "name_en", "name_ta", "icon_name", "display_order"]


class PublicFacilitySerializer(SourceMetadataSerializerMixin, serializers.ModelSerializer):
    panchayat_id = serializers.UUIDField(source="panchayat.id", read_only=True)
    panchayat_name_en = serializers.CharField(source="panchayat.name_en", read_only=True)
    panchayat_name_ta = serializers.CharField(source="panchayat.name_ta", read_only=True)
    block_name_en = serializers.CharField(source="panchayat.block.name_en", read_only=True)
    block_name_ta = serializers.CharField(source="panchayat.block.name_ta", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    category_name_en = serializers.CharField(source="category.name_en", read_only=True)
    category_name_ta = serializers.CharField(source="category.name_ta", read_only=True)
    attachments = serializers.SerializerMethodField()

    class Meta:
        model = PublicFacility
        fields = [
            "id",
            "panchayat_id",
            "panchayat_name_en",
            "panchayat_name_ta",
            "block_name_en",
            "block_name_ta",
            "category_slug",
            "category_name_en",
            "category_name_ta",
            "name_en",
            "name_ta",
            "description_en",
            "description_ta",
            "operational_status",
            "location_text",
            "latitude",
            "longitude",
            "verification_status",
            "visibility",
            "source_name",
            "source_type",
            "source_url",
            "retrieved_at",
            "last_updated_at",
            "attachments",
        ]

    def get_attachments(self, obj: PublicFacility) -> list[dict]:
        return _get_public_attachments(EntityType.PUBLIC_FACILITY, obj.id, self.context)


class PublicDevelopmentWorkSerializer(SourceMetadataSerializerMixin, serializers.ModelSerializer):
    panchayat_id = serializers.UUIDField(source="panchayat.id", read_only=True)
    panchayat_name_en = serializers.CharField(source="panchayat.name_en", read_only=True)
    panchayat_name_ta = serializers.CharField(source="panchayat.name_ta", read_only=True)
    block_name_en = serializers.CharField(source="panchayat.block.name_en", read_only=True)
    block_name_ta = serializers.CharField(source="panchayat.block.name_ta", read_only=True)
    attachments = serializers.SerializerMethodField()

    class Meta:
        model = DevelopmentWork
        fields = [
            "id",
            "panchayat_id",
            "panchayat_name_en",
            "panchayat_name_ta",
            "block_name_en",
            "block_name_ta",
            "work_code",
            "title_en",
            "title_ta",
            "category",
            "financial_year",
            "work_status",
            "sanctioned_amount_inr",
            "scheme_name",
            "start_date",
            "completion_date",
            "verification_status",
            "visibility",
            "source_name",
            "source_type",
            "source_url",
            "retrieved_at",
            "last_updated_at",
            "attachments",
        ]

    def get_attachments(self, obj: DevelopmentWork) -> list[dict]:
        return _get_public_attachments(EntityType.DEVELOPMENT_WORK, obj.id, self.context)


class PublicAnnouncementSerializer(SourceMetadataSerializerMixin, serializers.ModelSerializer):
    panchayat_id = serializers.UUIDField(source="panchayat.id", read_only=True, allow_null=True)
    panchayat_name_en = serializers.CharField(
        source="panchayat.name_en", read_only=True, allow_null=True
    )
    panchayat_name_ta = serializers.CharField(
        source="panchayat.name_ta", read_only=True, allow_null=True
    )
    district_name_en = serializers.CharField(source="district.name_en", read_only=True)
    district_name_ta = serializers.CharField(source="district.name_ta", read_only=True)
    attachments = serializers.SerializerMethodField()

    class Meta:
        model = Announcement
        fields = [
            "id",
            "district_name_en",
            "district_name_ta",
            "panchayat_id",
            "panchayat_name_en",
            "panchayat_name_ta",
            "announcement_type",
            "title_en",
            "title_ta",
            "summary_en",
            "summary_ta",
            "event_date",
            "event_venue",
            "official_notice_url",
            "expires_at",
            "verification_status",
            "visibility",
            "source_name",
            "source_type",
            "source_url",
            "retrieved_at",
            "last_updated_at",
            "attachments",
        ]

    def get_attachments(self, obj: Announcement) -> list[dict]:
        return _get_public_attachments(EntityType.ANNOUNCEMENT, obj.id, self.context)


class PublicSchemeSerializer(SourceMetadataSerializerMixin, serializers.ModelSerializer):
    class Meta:
        model = GovernmentSchemeReference
        fields = [
            "id",
            "title_en",
            "title_ta",
            "department_name",
            "summary_en",
            "summary_ta",
            "eligibility_notes_en",
            "eligibility_notes_ta",
            "official_url",
            "verification_status",
            "visibility",
            "source_name",
            "source_type",
            "source_url",
            "retrieved_at",
            "last_updated_at",
        ]
