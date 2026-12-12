"""Serializers for public directory endpoints."""
from datetime import timedelta
from django.conf import settings
from django.utils import timezone
from rest_framework import serializers
from apps.governance.serializers import SourceMetadataSerializerMixin
from apps.locations.models import DevelopmentBlock, District, VillagePanchayat


class PublicMetaSerializer(serializers.Serializer):
    district_name_en = serializers.CharField(allow_null=True)
    district_name_ta = serializers.CharField(allow_null=True)
    district_lgd_code = serializers.CharField(allow_null=True)
    district_official_lgd_code = serializers.CharField(allow_null=True, required=False)
    district_internal_code = serializers.CharField(allow_null=True, required=False)
    counts_verified = serializers.BooleanField()
    verified_public_blocks = serializers.IntegerField()
    verified_public_panchayats = serializers.IntegerField()
    demo_blocks = serializers.IntegerField()
    demo_panchayats = serializers.IntegerField()
    demo_mode_enabled = serializers.BooleanField()
    stale_record_days = serializers.IntegerField()
    prototype_disclaimer = serializers.CharField()


class PublicBlockSerializer(SourceMetadataSerializerMixin, serializers.ModelSerializer):
    panchayat_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = DevelopmentBlock
        fields = [
            "id",
            "lgd_code",
            "official_lgd_code",
            "internal_code",
            "effective_date",
            "name_en",
            "name_ta",
            "headquarters_en",
            "headquarters_ta",
            "expected_panchayat_count",
            "counts_verified",
            "panchayat_count",
            "verification_status",
            "visibility",
            "source_name",
            "source_type",
            "source_url",
            "retrieved_at",
            "last_updated_at",
        ]


class PublicPanchayatListSerializer(SourceMetadataSerializerMixin, serializers.ModelSerializer):
    block_id = serializers.UUIDField(source="block.id", read_only=True)
    block_name_en = serializers.CharField(source="block.name_en", read_only=True)
    block_name_ta = serializers.CharField(source="block.name_ta", read_only=True)
    block_lgd_code = serializers.CharField(source="block.lgd_code", read_only=True)
    is_stale = serializers.SerializerMethodField()

    class Meta:
        model = VillagePanchayat
        fields = [
            "id",
            "lgd_code",
            "official_lgd_code",
            "internal_code",
            "effective_date",
            "name_en",
            "name_ta",
            "block_id",
            "block_name_en",
            "block_name_ta",
            "block_lgd_code",
            "verification_status",
            "visibility",
            "is_stale",
            "source_name",
            "source_type",
            "source_url",
            "retrieved_at",
            "last_updated_at",
        ]

    def get_is_stale(self, obj: VillagePanchayat) -> bool:
        stale_days = getattr(settings, "STALE_RECORD_DAYS", 90)
        cutoff = timezone.now() - timedelta(days=stale_days)
        return obj.last_updated_at < cutoff


class PublicPanchayatDetailSerializer(PublicPanchayatListSerializer):
    district_name_en = serializers.CharField(source="block.district.name_en", read_only=True)
    district_name_ta = serializers.CharField(source="block.district.name_ta", read_only=True)
    verified_facilities_count = serializers.IntegerField(read_only=True)
    verified_works_count = serializers.IntegerField(read_only=True)
    verified_announcements_count = serializers.IntegerField(read_only=True)

    class Meta(PublicPanchayatListSerializer.Meta):
        fields = PublicPanchayatListSerializer.Meta.fields + [
            "district_name_en",
            "district_name_ta",
            "overview_en",
            "overview_ta",
            "office_address",
            "habitations_count",
            "wards_count",
            "latitude",
            "longitude",
            "official_portal_url",
            "source_published_at",
            "verified_at",
            "verified_facilities_count",
            "verified_works_count",
            "verified_announcements_count",
        ]


class DistrictSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = District
        fields = ["id", "lgd_code", "name_en", "name_ta", "counts_verified"]
