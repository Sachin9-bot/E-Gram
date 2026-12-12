"""Public civic domain API views (strictly verified + PUBLIC/DEMO isolated)."""
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics
from rest_framework.permissions import AllowAny

from apps.civic.models import (
    Announcement,
    DevelopmentWork,
    FacilityCategory,
    GovernmentSchemeReference,
    PublicFacility,
)
from apps.civic.serializers import (
    FacilityCategorySerializer,
    PublicAnnouncementSerializer,
    PublicDevelopmentWorkSerializer,
    PublicFacilitySerializer,
    PublicSchemeSerializer,
)
from apps.governance.querysets import apply_uuid_or_code_filter, filter_public_records

INCLUDE_DEMO_PARAM = OpenApiParameter(
    name="include_demo",
    type=bool,
    location=OpenApiParameter.QUERY,
    description="Set to true (when DEMO_MODE_ENABLED=True) to include DEMO-labelled records.",
)


@extend_schema(tags=["Public Civic"])
class PublicFacilityCategoryListView(generics.ListAPIView):
    """List normalized public facility categories."""

    permission_classes = [AllowAny]
    authentication_classes = []
    pagination_class = None
    serializer_class = FacilityCategorySerializer
    queryset = FacilityCategory.objects.all()


@extend_schema(
    tags=["Public Civic"],
    parameters=[
        INCLUDE_DEMO_PARAM,
        OpenApiParameter(name="panchayat", type=str, location=OpenApiParameter.QUERY),
        OpenApiParameter(name="block", type=str, location=OpenApiParameter.QUERY),
        OpenApiParameter(name="category", type=str, location=OpenApiParameter.QUERY),
        OpenApiParameter(name="operational_status", type=str, location=OpenApiParameter.QUERY),
    ],
)
class PublicFacilityListView(generics.ListAPIView):
    """List and filter verified public facilities."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = PublicFacilitySerializer
    search_fields = ["name_en", "name_ta", "description_en", "panchayat__name_en"]
    ordering_fields = ["name_en", "last_updated_at"]
    ordering = ["name_en"]

    def get_queryset(self):
        qs = filter_public_records(
            PublicFacility.objects.select_related(
                "panchayat", "panchayat__block", "category", "source"
            ),
            self.request,
        )
        panchayat = self.request.query_params.get("panchayat", "")
        if panchayat:
            qs = apply_uuid_or_code_filter(qs, panchayat, "panchayat_id", "panchayat__lgd_code")
        block = self.request.query_params.get("block", "")
        if block:
            qs = apply_uuid_or_code_filter(
                qs, block, "panchayat__block_id", "panchayat__block__lgd_code"
            )
        category = self.request.query_params.get("category", "")
        if category:
            qs = apply_uuid_or_code_filter(qs, category, "category_id", "category__slug")
        op_status = self.request.query_params.get("operational_status", "").strip()
        if op_status:
            qs = qs.filter(operational_status=op_status)
        return qs


@extend_schema(
    tags=["Public Civic"],
    parameters=[
        INCLUDE_DEMO_PARAM,
        OpenApiParameter(name="panchayat", type=str, location=OpenApiParameter.QUERY),
        OpenApiParameter(name="block", type=str, location=OpenApiParameter.QUERY),
        OpenApiParameter(name="work_status", type=str, location=OpenApiParameter.QUERY),
        OpenApiParameter(name="financial_year", type=str, location=OpenApiParameter.QUERY),
        OpenApiParameter(name="category", type=str, location=OpenApiParameter.QUERY),
    ],
)
class PublicDevelopmentWorkListView(generics.ListAPIView):
    """List and filter verified development works."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = PublicDevelopmentWorkSerializer
    search_fields = ["title_en", "title_ta", "work_code", "scheme_name", "panchayat__name_en"]
    ordering_fields = ["last_updated_at", "title_en", "financial_year"]
    ordering = ["-last_updated_at", "title_en"]

    def get_queryset(self):
        qs = filter_public_records(
            DevelopmentWork.objects.select_related(
                "panchayat", "panchayat__block", "source"
            ),
            self.request,
        )
        panchayat = self.request.query_params.get("panchayat", "")
        if panchayat:
            qs = apply_uuid_or_code_filter(qs, panchayat, "panchayat_id", "panchayat__lgd_code")
        block = self.request.query_params.get("block", "")
        if block:
            qs = apply_uuid_or_code_filter(
                qs, block, "panchayat__block_id", "panchayat__block__lgd_code"
            )
        work_status = self.request.query_params.get("work_status", "").strip()
        if work_status:
            qs = qs.filter(work_status=work_status)
        fy = self.request.query_params.get("financial_year", "").strip()
        if fy:
            qs = qs.filter(financial_year__iexact=fy)
        category = self.request.query_params.get("category", "").strip()
        if category:
            qs = qs.filter(category__icontains=category)
        return qs


@extend_schema(
    tags=["Public Civic"],
    parameters=[
        INCLUDE_DEMO_PARAM,
        OpenApiParameter(name="panchayat", type=str, location=OpenApiParameter.QUERY),
        OpenApiParameter(name="block", type=str, location=OpenApiParameter.QUERY),
        OpenApiParameter(name="announcement_type", type=str, location=OpenApiParameter.QUERY),
    ],
)
class PublicAnnouncementListView(generics.ListAPIView):
    """List and filter verified announcements and Grama Sabha notices."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = PublicAnnouncementSerializer
    search_fields = ["title_en", "title_ta", "summary_en", "summary_ta"]
    ordering_fields = ["event_date", "last_updated_at"]
    ordering = ["-event_date", "-last_updated_at"]

    def get_queryset(self):
        qs = filter_public_records(
            Announcement.objects.select_related(
                "district", "panchayat", "panchayat__block", "source"
            ),
            self.request,
        )
        panchayat = self.request.query_params.get("panchayat", "")
        if panchayat:
            qs = apply_uuid_or_code_filter(qs, panchayat, "panchayat_id", "panchayat__lgd_code")
        block = self.request.query_params.get("block", "")
        if block:
            qs = apply_uuid_or_code_filter(
                qs, block, "panchayat__block_id", "panchayat__block__lgd_code"
            )
        ann_type = self.request.query_params.get("announcement_type", "").strip()
        if ann_type:
            qs = qs.filter(announcement_type=ann_type)
        return qs


@extend_schema(tags=["Public Civic"], parameters=[INCLUDE_DEMO_PARAM])
class PublicSchemeListView(generics.ListAPIView):
    """List verified official government scheme reference entries."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = PublicSchemeSerializer
    search_fields = ["title_en", "title_ta", "department_name", "summary_en"]
    ordering_fields = ["title_en", "last_updated_at"]
    ordering = ["title_en"]

    def get_queryset(self):
        return filter_public_records(
            GovernmentSchemeReference.objects.select_related("source", "state"),
            self.request,
        )
