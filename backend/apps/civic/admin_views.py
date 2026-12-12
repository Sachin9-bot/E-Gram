"""Jurisdiction-scoped admin ViewSets for Facilities, Development Works, and Announcements."""
from drf_spectacular.utils import extend_schema
from rest_framework import serializers, viewsets

from apps.civic.models import Announcement, DevelopmentWork, PublicFacility
from apps.core.permissions import HasAnyAdminRole
from apps.governance.admin_mixins import JurisdictionScopedRecordMixin
from apps.governance.models import EntityType
from apps.governance.serializers import SourceMetadataSerializerMixin


class AdminFacilitySerializer(SourceMetadataSerializerMixin, serializers.ModelSerializer):
    panchayat_name_en = serializers.CharField(source="panchayat.name_en", read_only=True)
    category_name_en = serializers.CharField(source="category.name_en", read_only=True)

    class Meta:
        model = PublicFacility
        fields = [
            "id",
            "panchayat",
            "panchayat_name_en",
            "category",
            "category_name_en",
            "name_en",
            "name_ta",
            "description_en",
            "description_ta",
            "operational_status",
            "location_text",
            "latitude",
            "longitude",
            "source",
            "source_url_or_ref",
            "source_published_at",
            "retrieved_at",
            "verification_status",
            "visibility",
            "source_name",
            "source_url",
            "last_updated_at",
        ]
        read_only_fields = ["id", "verification_status", "visibility", "last_updated_at"]


class AdminDevelopmentWorkSerializer(SourceMetadataSerializerMixin, serializers.ModelSerializer):
    panchayat_name_en = serializers.CharField(source="panchayat.name_en", read_only=True)

    class Meta:
        model = DevelopmentWork
        fields = [
            "id",
            "panchayat",
            "panchayat_name_en",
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
            "source",
            "source_url_or_ref",
            "source_published_at",
            "retrieved_at",
            "verification_status",
            "visibility",
            "source_name",
            "source_url",
            "last_updated_at",
        ]
        read_only_fields = ["id", "verification_status", "visibility", "last_updated_at"]


class AdminAnnouncementSerializer(SourceMetadataSerializerMixin, serializers.ModelSerializer):
    panchayat_name_en = serializers.CharField(
        source="panchayat.name_en", read_only=True, allow_null=True
    )

    class Meta:
        model = Announcement
        fields = [
            "id",
            "panchayat",
            "panchayat_name_en",
            "announcement_type",
            "title_en",
            "title_ta",
            "summary_en",
            "summary_ta",
            "event_date",
            "event_venue",
            "official_notice_url",
            "expires_at",
            "source",
            "source_url_or_ref",
            "source_published_at",
            "retrieved_at",
            "verification_status",
            "visibility",
            "source_name",
            "source_url",
            "last_updated_at",
        ]
        read_only_fields = ["id", "verification_status", "visibility", "last_updated_at"]


@extend_schema(tags=["Admin Civic"])
class AdminFacilityViewSet(JurisdictionScopedRecordMixin, viewsets.ModelViewSet):
    permission_classes = [HasAnyAdminRole]
    serializer_class = AdminFacilitySerializer
    audit_entity_type = EntityType.PUBLIC_FACILITY
    http_method_names = ["get", "post", "patch", "head", "options"]
    queryset = PublicFacility.objects.select_related("panchayat", "category", "source").order_by(
        "-last_updated_at"
    )
    filterset_fields = ["panchayat", "verification_status", "category"]
    search_fields = ["name_en", "name_ta"]


@extend_schema(tags=["Admin Civic"])
class AdminDevelopmentWorkViewSet(JurisdictionScopedRecordMixin, viewsets.ModelViewSet):
    permission_classes = [HasAnyAdminRole]
    serializer_class = AdminDevelopmentWorkSerializer
    audit_entity_type = EntityType.DEVELOPMENT_WORK
    http_method_names = ["get", "post", "patch", "head", "options"]
    queryset = DevelopmentWork.objects.select_related("panchayat", "source").order_by(
        "-last_updated_at"
    )
    filterset_fields = ["panchayat", "verification_status", "financial_year"]
    search_fields = ["title_en", "title_ta", "work_code"]


@extend_schema(tags=["Admin Civic"])
class AdminAnnouncementViewSet(JurisdictionScopedRecordMixin, viewsets.ModelViewSet):
    permission_classes = [HasAnyAdminRole]
    serializer_class = AdminAnnouncementSerializer
    audit_entity_type = EntityType.ANNOUNCEMENT
    http_method_names = ["get", "post", "patch", "head", "options"]
    queryset = Announcement.objects.select_related("panchayat", "district", "source").order_by(
        "-last_updated_at"
    )
    filterset_fields = ["panchayat", "verification_status", "announcement_type"]
    search_fields = ["title_en", "title_ta"]

    def perform_create(self, serializer):
        panchayat = serializer.validated_data.get("panchayat")
        if panchayat is None:
            raise serializers.ValidationError({"panchayat": "Village Panchayat is required."})
        serializer.validated_data["district"] = panchayat.block.district
        super().perform_create(serializer)
