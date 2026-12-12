"""Public directory REST API views (read-only, strictly visibility-isolated)."""
from django.conf import settings
from django.db.models import Count, Q
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.governance.models import VerificationStatus, VisibilityLevel
from apps.governance.querysets import apply_uuid_or_code_filter, filter_public_records
from apps.locations.models import DevelopmentBlock, District, VillagePanchayat
from apps.locations.serializers import (
    PublicBlockSerializer,
    PublicMetaSerializer,
    PublicPanchayatDetailSerializer,
    PublicPanchayatListSerializer,
)

INCLUDE_DEMO_PARAM = OpenApiParameter(
    name="include_demo",
    type=bool,
    location=OpenApiParameter.QUERY,
    description="Set to true (when DEMO_MODE_ENABLED=True) to include DEMO-labelled sample records.",
)


class PublicMetaView(APIView):
    """Returns district metadata and verified DB counts (never hardcoded assumptions)."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = PublicMetaSerializer

    @extend_schema(
        summary="Public district overview metadata",
        tags=["Public Directory"],
        responses=PublicMetaSerializer,
    )
    def get(self, request):
        demo_enabled = getattr(settings, "DEMO_MODE_ENABLED", False)
        district = (
            District.objects.filter(verification_status=VerificationStatus.VERIFIED)
            .filter(
                Q(visibility=VisibilityLevel.PUBLIC)
                | (Q(visibility=VisibilityLevel.DEMO) if demo_enabled else Q(pk__isnull=True))
            )
            .order_by("-visibility")
            .first()
        )

        verified_public_blocks = DevelopmentBlock.objects.filter(
            verification_status=VerificationStatus.VERIFIED,
            visibility=VisibilityLevel.PUBLIC,
        ).count()
        verified_public_panchayats = VillagePanchayat.objects.filter(
            verification_status=VerificationStatus.VERIFIED,
            visibility=VisibilityLevel.PUBLIC,
        ).count()

        demo_blocks = 0
        demo_panchayats = 0
        if demo_enabled:
            demo_blocks = DevelopmentBlock.objects.filter(
                verification_status=VerificationStatus.VERIFIED,
                visibility=VisibilityLevel.DEMO,
            ).count()
            demo_panchayats = VillagePanchayat.objects.filter(
                verification_status=VerificationStatus.VERIFIED,
                visibility=VisibilityLevel.DEMO,
            ).count()

        return Response(
            {
                "district_name_en": district.name_en if district else "Krishnagiri",
                "district_name_ta": district.name_ta if district else "கிருஷ்ணகிரி",
                "district_lgd_code": district.lgd_code if district else None,
                "district_official_lgd_code": (
                    (district.official_lgd_code or district.lgd_code) if district else None
                ),
                "district_internal_code": district.internal_code if district else None,
                "counts_verified": bool(district and district.counts_verified),
                "verified_public_blocks": verified_public_blocks,
                "verified_public_panchayats": verified_public_panchayats,
                "demo_blocks": demo_blocks,
                "demo_panchayats": demo_panchayats,
                "demo_mode_enabled": demo_enabled,
                "stale_record_days": getattr(settings, "STALE_RECORD_DAYS", 90),
                "prototype_disclaimer": (
                    "Independent demonstration prototype — not an official government portal."
                ),
            }
        )


@extend_schema(tags=["Public Directory"], parameters=[INCLUDE_DEMO_PARAM])
class PublicBlockListView(generics.ListAPIView):
    """List and search verified public (or explicitly requested DEMO) development blocks."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = PublicBlockSerializer
    search_fields = [
        "name_en",
        "name_ta",
        "lgd_code",
        "official_lgd_code",
        "internal_code",
        "headquarters_en",
        "headquarters_ta",
    ]
    ordering_fields = ["name_en", "last_updated_at"]
    ordering = ["name_en"]

    def get_queryset(self):
        include_demo = (
            getattr(settings, "DEMO_MODE_ENABLED", False)
            and self.request.query_params.get("include_demo", "").lower() == "true"
        )
        allowed_vis = [VisibilityLevel.PUBLIC] + ([VisibilityLevel.DEMO] if include_demo else [])
        qs = filter_public_records(
            DevelopmentBlock.objects.select_related("source", "district"),
            self.request,
        )
        return qs.annotate(
            panchayat_count=Count(
                "panchayats",
                filter=Q(
                    panchayats__verification_status=VerificationStatus.VERIFIED,
                    panchayats__visibility__in=allowed_vis,
                ),
                distinct=True,
            )
        )


@extend_schema(
    tags=["Public Directory"],
    parameters=[
        INCLUDE_DEMO_PARAM,
        OpenApiParameter(
            name="block",
            type=str,
            location=OpenApiParameter.QUERY,
            description="Filter by DevelopmentBlock UUID or LGD code.",
        ),
    ],
)
class PublicPanchayatListView(generics.ListAPIView):
    """Search and filter verified Village Panchayats by name, LGD code, or block."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = PublicPanchayatListSerializer
    search_fields = [
        "name_en",
        "name_ta",
        "lgd_code",
        "official_lgd_code",
        "internal_code",
        "block__name_en",
        "block__name_ta",
    ]
    ordering_fields = ["name_en", "last_updated_at"]
    ordering = ["name_en"]

    def get_queryset(self):
        qs = filter_public_records(
            VillagePanchayat.objects.select_related("block", "block__district", "source"),
            self.request,
        )
        block_param = self.request.query_params.get("block", "")
        if block_param:
            qs = apply_uuid_or_code_filter(
                qs,
                block_param,
                "block_id",
                "block__lgd_code",
                fallback_code_field="block__internal_code",
            )
        return qs


@extend_schema(tags=["Public Directory"], parameters=[INCLUDE_DEMO_PARAM])
class PublicPanchayatDetailView(generics.RetrieveAPIView):
    """Retrieve a single verified Village Panchayat profile with sourced counts."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = PublicPanchayatDetailSerializer
    lookup_field = "id"

    def get_queryset(self):
        include_demo = (
            getattr(settings, "DEMO_MODE_ENABLED", False)
            and self.request.query_params.get("include_demo", "").lower() == "true"
        )
        allowed_vis = [VisibilityLevel.PUBLIC] + ([VisibilityLevel.DEMO] if include_demo else [])
        qs = filter_public_records(
            VillagePanchayat.objects.select_related("block", "block__district", "source"),
            self.request,
        )
        return qs.annotate(
            verified_facilities_count=Count(
                "facilities",
                filter=Q(
                    facilities__verification_status=VerificationStatus.VERIFIED,
                    facilities__visibility__in=allowed_vis,
                ),
                distinct=True,
            ),
            verified_works_count=Count(
                "development_works",
                filter=Q(
                    development_works__verification_status=VerificationStatus.VERIFIED,
                    development_works__visibility__in=allowed_vis,
                ),
                distinct=True,
            ),
            verified_announcements_count=Count(
                "announcements",
                filter=Q(
                    announcements__verification_status=VerificationStatus.VERIFIED,
                    announcements__visibility__in=allowed_vis,
                ),
                distinct=True,
            ),
        )
