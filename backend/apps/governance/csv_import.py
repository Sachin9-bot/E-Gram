"""Validated CSV bulk import endpoint creating draft records with source provenance."""
import csv
import io
from django.db import transaction
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import parsers, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.civic.models import FacilityCategory, FacilityOperationalStatus, PublicFacility
from apps.core.audit import record_audit_event
from apps.core.models import AuditAction
from apps.core.permissions import IsPlatformAdmin, get_user_role_codes
from apps.governance.models import DataSource, VerificationStatus, VisibilityLevel
from apps.locations.models import DevelopmentBlock, VillagePanchayat


class CsvImportInputSerializer(serializers.Serializer):
    import_type = serializers.ChoiceField(choices=["panchayats", "facilities"])
    source = serializers.PrimaryKeyRelatedField(queryset=DataSource.objects.all())
    visibility = serializers.ChoiceField(
        choices=[VisibilityLevel.INTERNAL, VisibilityLevel.DEMO],
        default=VisibilityLevel.INTERNAL,
    )
    dry_run = serializers.BooleanField(default=True)
    file = serializers.FileField()


class CsvImportReportSerializer(serializers.Serializer):
    import_type = serializers.CharField()
    dry_run = serializers.BooleanField()
    committed = serializers.BooleanField()
    total_rows = serializers.IntegerField()
    valid_rows = serializers.IntegerField()
    error_rows = serializers.IntegerField()
    created_count = serializers.IntegerField()
    errors = serializers.ListField(child=serializers.DictField())


class AdminCsvImportView(APIView):
    """Validates CSV imports and stores records strictly as draft INTERNAL/DEMO entries."""

    permission_classes = [IsPlatformAdmin]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser]
    serializer_class = CsvImportInputSerializer

    @extend_schema(
        summary="Validate or import Panchayats/Facilities from CSV",
        tags=["Admin Governance"],
        request=CsvImportInputSerializer,
        responses={200: CsvImportReportSerializer},
    )
    def post(self, request):
        serializer = CsvImportInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        import_type = serializer.validated_data["import_type"]
        source = serializer.validated_data["source"]
        visibility = serializer.validated_data["visibility"]
        dry_run = serializer.validated_data["dry_run"]
        uploaded = serializer.validated_data["file"]

        if not uploaded.name.lower().endswith(".csv") or uploaded.size > 5 * 1024 * 1024:
            return Response(
                {"error": {"code": "invalid_csv", "message": "Provide a .csv file under 5 MB.", "details": None}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            decoded = uploaded.read().decode("utf-8-sig")
        except UnicodeDecodeError:
            return Response(
                {"error": {"code": "invalid_encoding", "message": "CSV must be UTF-8 encoded.", "details": None}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        reader = csv.DictReader(io.StringIO(decoded))
        rows = list(reader)
        errors: list[dict] = []
        prepared: list = []
        now = timezone.now()

        if import_type == "panchayats":
            blocks_by_code = {b.lgd_code: b for b in DevelopmentBlock.objects.all()}
            existing_codes = set(VillagePanchayat.objects.values_list("lgd_code", flat=True))
            for idx, row in enumerate(rows, start=2):
                block_code = (row.get("block_lgd_code") or "").strip()
                vp_code = (row.get("lgd_code") or "").strip()
                name_en = (row.get("name_en") or "").strip()
                if not block_code or not vp_code or not name_en:
                    errors.append({"row": idx, "message": "Missing block_lgd_code, lgd_code, or name_en."})
                    continue
                if block_code not in blocks_by_code:
                    errors.append({"row": idx, "message": f"Unknown block_lgd_code '{block_code}'."})
                    continue
                if vp_code in existing_codes:
                    errors.append({"row": idx, "message": f"Duplicate lgd_code '{vp_code}'."})
                    continue
                existing_codes.add(vp_code)
                prepared.append(
                    VillagePanchayat(
                        block=blocks_by_code[block_code],
                        lgd_code=vp_code,
                        name_en=name_en,
                        name_ta=(row.get("name_ta") or "").strip(),
                        source=source,
                        source_url_or_ref=(row.get("source_url_or_ref") or "").strip(),
                        retrieved_at=now,
                        verification_status=VerificationStatus.DRAFT,
                        visibility=visibility,
                        created_by=request.user,
                        updated_by=request.user,
                    )
                )
        else:
            panchayats_by_code = {vp.lgd_code: vp for vp in VillagePanchayat.objects.all()}
            categories_by_slug = {c.slug: c for c in FacilityCategory.objects.all()}
            for idx, row in enumerate(rows, start=2):
                vp_code = (row.get("panchayat_lgd_code") or "").strip()
                cat_slug = (row.get("category_slug") or "").strip()
                name_en = (row.get("name_en") or "").strip()
                op_status = (row.get("operational_status") or FacilityOperationalStatus.NOT_AVAILABLE).strip()
                if not vp_code or not cat_slug or not name_en:
                    errors.append({"row": idx, "message": "Missing panchayat_lgd_code, category_slug, or name_en."})
                    continue
                if vp_code not in panchayats_by_code:
                    errors.append({"row": idx, "message": f"Unknown panchayat_lgd_code '{vp_code}'."})
                    continue
                if cat_slug not in categories_by_slug:
                    errors.append({"row": idx, "message": f"Unknown category_slug '{cat_slug}'."})
                    continue
                if op_status not in FacilityOperationalStatus.values:
                    errors.append({"row": idx, "message": f"Invalid operational_status '{op_status}'."})
                    continue
                prepared.append(
                    PublicFacility(
                        panchayat=panchayats_by_code[vp_code],
                        category=categories_by_slug[cat_slug],
                        name_en=name_en,
                        name_ta=(row.get("name_ta") or "").strip(),
                        operational_status=op_status,
                        location_text=(row.get("location_text") or "").strip(),
                        source=source,
                        source_url_or_ref=(row.get("source_url_or_ref") or "").strip(),
                        retrieved_at=now,
                        verification_status=VerificationStatus.DRAFT,
                        visibility=visibility,
                        created_by=request.user,
                        updated_by=request.user,
                    )
                )

        committed = False
        created_count = 0
        if not dry_run and not errors and prepared:
            with transaction.atomic():
                model_cls = VillagePanchayat if import_type == "panchayats" else PublicFacility
                model_cls.objects.bulk_create(prepared)
                created_count = len(prepared)
                committed = True
                record_audit_event(
                    action=AuditAction.IMPORT,
                    actor=request.user,
                    actor_role=",".join(sorted(get_user_role_codes(request.user))),
                    entity_type=import_type.upper(),
                    request=request,
                    metadata={
                        "source_id": str(source.id),
                        "created_count": created_count,
                        "visibility": visibility,
                    },
                )

        return Response(
            {
                "import_type": import_type,
                "dry_run": dry_run,
                "committed": committed,
                "total_rows": len(rows),
                "valid_rows": len(prepared),
                "error_rows": len(errors),
                "created_count": created_count,
                "errors": errors,
            }
        )
