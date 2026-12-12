"""District & Block administration dashboard API views and CSV export."""
import csv
import io
from django.http import HttpResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.analytics.services import compute_dashboard_summary
from apps.core.permissions import CanApproveRecords, HasAnyAdminRole


class DashboardSummarySerializer(serializers.Serializer):
    generated_at = serializers.CharField()
    stale_threshold_days = serializers.IntegerField()
    disclaimer = serializers.CharField()
    totals = serializers.DictField()
    block_summaries = serializers.ListField(child=serializers.DictField())
    stale_records = serializers.ListField(child=serializers.DictField())
    source_coverage = serializers.ListField(child=serializers.DictField())
    distributions = serializers.DictField(required=False)


def _parse_dashboard_params(request) -> tuple[str | None, str | None, str | None, str | None, int | None]:
    block_id = request.query_params.get("block", "").strip() or None
    panchayat_id = request.query_params.get("panchayat", "").strip() or None
    visibility = request.query_params.get("visibility", "").strip() or None
    financial_year = request.query_params.get("financial_year", "").strip() or None
    raw_stale = request.query_params.get("stale_days", "").strip()
    stale_days = int(raw_stale) if raw_stale.isdigit() else None
    return block_id, panchayat_id, visibility, financial_year, stale_days


class DashboardSummaryView(APIView):
    """Returns DB-calculated district/block completeness, pending queue, and stale metrics."""

    permission_classes = [HasAnyAdminRole, CanApproveRecords]
    serializer_class = DashboardSummarySerializer

    @extend_schema(
        summary="Get DB-calculated district/block completeness dashboard summary",
        tags=["Admin Analytics"],
        parameters=[
            OpenApiParameter(name="block", type=str, location=OpenApiParameter.QUERY),
            OpenApiParameter(name="panchayat", type=str, location=OpenApiParameter.QUERY),
            OpenApiParameter(name="visibility", type=str, location=OpenApiParameter.QUERY),
            OpenApiParameter(name="financial_year", type=str, location=OpenApiParameter.QUERY),
            OpenApiParameter(name="stale_days", type=int, location=OpenApiParameter.QUERY),
        ],
        responses={200: DashboardSummarySerializer},
    )
    def get(self, request):
        block_id, panchayat_id, visibility, financial_year, stale_days = _parse_dashboard_params(request)
        data = compute_dashboard_summary(
            user=request.user,
            block_id=block_id,
            panchayat_id=panchayat_id,
            visibility=visibility,
            financial_year=financial_year,
            stale_days_override=stale_days,
        )
        return Response(data, status=status.HTTP_200_OK)


class DashboardCsvExportView(APIView):
    """Exports block-wise completeness report CSV with timestamp, sources, and DEMO disclaimer."""

    permission_classes = [HasAnyAdminRole, CanApproveRecords]

    @extend_schema(
        summary="Download CSV completeness report",
        tags=["Admin Analytics"],
        parameters=[
            OpenApiParameter(name="block", type=str, location=OpenApiParameter.QUERY),
            OpenApiParameter(name="panchayat", type=str, location=OpenApiParameter.QUERY),
            OpenApiParameter(name="visibility", type=str, location=OpenApiParameter.QUERY),
            OpenApiParameter(name="financial_year", type=str, location=OpenApiParameter.QUERY),
            OpenApiParameter(name="stale_days", type=int, location=OpenApiParameter.QUERY),
        ],
        responses={(200, "text/csv"): OpenApiTypes.BINARY},
    )
    def get(self, request):
        block_id, panchayat_id, visibility, financial_year, stale_days = _parse_dashboard_params(request)
        summary = compute_dashboard_summary(
            user=request.user,
            block_id=block_id,
            panchayat_id=panchayat_id,
            visibility=visibility,
            financial_year=financial_year,
            stale_days_override=stale_days,
        )

        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["E Gram — Krishnagiri Digital Panchayat (PROTOTYPE REPORT)"])
        writer.writerow(["Generated At", summary["generated_at"]])
        writer.writerow(["Stale Threshold (Days)", summary["stale_threshold_days"]])
        writer.writerow(["Visibility Filter", visibility or "ALL"])
        writer.writerow(["Financial Year Filter", financial_year or "ALL"])
        writer.writerow(["Disclaimer", summary["disclaimer"]])
        writer.writerow([])
        writer.writerow(
            [
                "Block Code",
                "Block Name (EN)",
                "Visibility",
                "Panchayats Total",
                "Panchayats Verified",
                "Panchayats With Overview",
                "Facilities Verified",
                "Works Verified",
                "Announcements Verified",
                "Stale Panchayats",
            ]
        )
        for row in summary["block_summaries"]:
            writer.writerow(
                [
                    row["lgd_code"],
                    row["name_en"],
                    row["visibility"],
                    row["panchayats_total"],
                    row["panchayats_verified"],
                    row["panchayats_with_overview"],
                    row["facilities_verified"],
                    row["works_verified"],
                    row["announcements_verified"],
                    row["stale_panchayats"],
                ]
            )

        response = HttpResponse(buf.getvalue(), content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = 'attachment; filename="egram-district-summary.csv"'
        response["X-Content-Type-Options"] = "nosniff"
        return response
