"""Jurisdiction-scoped admin views for Development Blocks and Village Panchayats."""
from django.db.models import Count, IntegerField, OuterRef, Q, Subquery
from django.db.models.functions import Coalesce
from drf_spectacular.utils import extend_schema
from rest_framework import generics, mixins, serializers, viewsets

from apps.civic.models import DevelopmentWork, PublicFacility
from apps.core.permissions import HasAnyAdminRole, get_allowed_block_ids
from apps.governance.admin_mixins import JurisdictionScopedRecordMixin
from apps.governance.models import EntityType, VerificationStatus
from apps.governance.serializers import SourceMetadataSerializerMixin
from apps.locations.models import DevelopmentBlock, VillagePanchayat


class AdminBlockOverviewSerializer(serializers.ModelSerializer):
    panchayat_count = serializers.IntegerField(read_only=True)
    verified_panchayat_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = DevelopmentBlock
        fields = [
            "id",
            "lgd_code",
            "official_lgd_code",
            "internal_code",
            "name_en",
            "name_ta",
            "headquarters_en",
            "headquarters_ta",
            "counts_verified",
            "verification_status",
            "visibility",
            "panchayat_count",
            "verified_panchayat_count",
            "last_updated_at",
        ]


class AdminPanchayatSerializer(SourceMetadataSerializerMixin, serializers.ModelSerializer):
    block_name_en = serializers.CharField(source="block.name_en", read_only=True)
    block_name_ta = serializers.CharField(source="block.name_ta", read_only=True)
    draft_count = serializers.IntegerField(read_only=True, default=0)
    submitted_count = serializers.IntegerField(read_only=True, default=0)
    verified_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = VillagePanchayat
        fields = [
            "id",
            "lgd_code",
            "official_lgd_code",
            "internal_code",
            "name_en",
            "name_ta",
            "block_name_en",
            "block_name_ta",
            "overview_en",
            "overview_ta",
            "office_address",
            "habitations_count",
            "wards_count",
            "latitude",
            "longitude",
            "official_portal_url",
            "source",
            "source_url_or_ref",
            "source_published_at",
            "retrieved_at",
            "verification_status",
            "visibility",
            "source_name",
            "source_url",
            "last_updated_at",
            "draft_count",
            "submitted_count",
            "verified_count",
        ]
        read_only_fields = [
            "id",
            "lgd_code",
            "official_lgd_code",
            "internal_code",
            "name_en",
            "name_ta",
            "verification_status",
            "visibility",
            "last_updated_at",
        ]


@extend_schema(tags=["Admin Directory"])
class AdminBlockListView(generics.ListAPIView):
    """List Development Blocks within the user's assigned jurisdiction."""

    permission_classes = [HasAnyAdminRole]
    pagination_class = None
    serializer_class = AdminBlockOverviewSerializer

    def get_queryset(self):
        allowed_blocks = get_allowed_block_ids(self.request.user)
        return (
            DevelopmentBlock.objects.filter(id__in=allowed_blocks)
            .annotate(
                panchayat_count=Count("panchayats", distinct=True),
                verified_panchayat_count=Count(
                    "panchayats",
                    filter=Q(panchayats__verification_status=VerificationStatus.VERIFIED),
                    distinct=True,
                ),
            )
            .order_by("name_en")
        )


def _count_subquery(model_cls, statuses: list[str]) -> Coalesce:
    qs = (
        model_cls.objects.filter(
            panchayat_id=OuterRef("pk"),
            verification_status__in=statuses,
        )
        .values("panchayat_id")
        .annotate(c=Count("id"))
        .values("c")
    )
    return Coalesce(Subquery(qs, output_field=IntegerField()), 0)


@extend_schema(tags=["Admin Directory"])
class AdminPanchayatViewSet(
    JurisdictionScopedRecordMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    """List, retrieve, and update Village Panchayat profiles within assigned jurisdiction."""

    permission_classes = [HasAnyAdminRole]
    serializer_class = AdminPanchayatSerializer
    audit_entity_type = EntityType.VILLAGE_PANCHAYAT
    panchayat_lookup_field = "id"
    pagination_class = None
    queryset = VillagePanchayat.objects.select_related("block", "source").annotate(
        draft_count=(
            _count_subquery(PublicFacility, [VerificationStatus.DRAFT])
            + _count_subquery(DevelopmentWork, [VerificationStatus.DRAFT])
        ),
        submitted_count=(
            _count_subquery(
                PublicFacility,
                [VerificationStatus.SUBMITTED, VerificationStatus.UNDER_REVIEW],
            )
            + _count_subquery(
                DevelopmentWork,
                [VerificationStatus.SUBMITTED, VerificationStatus.UNDER_REVIEW],
            )
        ),
        verified_count=(
            _count_subquery(PublicFacility, [VerificationStatus.VERIFIED])
            + _count_subquery(DevelopmentWork, [VerificationStatus.VERIFIED])
        ),
    )
