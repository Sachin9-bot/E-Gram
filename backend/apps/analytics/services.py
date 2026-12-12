"""DB-computed district and block completeness analytics (no hardcoded KPIs or ranking)."""
from datetime import timedelta
from django.conf import settings
from django.db.models import Count, Q
from django.utils import timezone

from apps.civic.models import Announcement, DevelopmentWork, PublicFacility
from apps.core.models import AppConfig, RoleCode
from apps.core.permissions import get_allowed_block_ids, get_user_role_codes
from apps.governance.models import (
    DataSource,
    ReviewDecision,
    ReviewRequest,
    VerificationStatus,
    VisibilityLevel,
)
from apps.governance.querysets import apply_uuid_or_code_filter
from apps.locations.models import DevelopmentBlock, VillagePanchayat


def resolve_stale_days(override: int | None = None) -> int:
    if override is not None:
        return max(1, min(override, 3650))
    cfg = AppConfig.objects.filter(key="stale_record_days").first()
    if cfg and isinstance(cfg.value, dict) and isinstance(cfg.value.get("days"), int):
        return max(1, min(cfg.value["days"], 3650))
    return getattr(settings, "STALE_RECORD_DAYS", 90)


def compute_dashboard_summary(
    *,
    user,
    block_id: str | None = None,
    visibility: str | None = None,
    stale_days_override: int | None = None,
) -> dict:
    """Compute district/block directory coverage, completeness, pending queue, and stale records."""
    now = timezone.now()
    stale_days = resolve_stale_days(stale_days_override)
    stale_cutoff = now - timedelta(days=stale_days)

    roles = get_user_role_codes(user)
    allowed_block_ids = get_allowed_block_ids(user)
    is_district = RoleCode.DISTRICT_REVIEWER in roles

    blocks_qs = DevelopmentBlock.objects.all()
    if not is_district:
        blocks_qs = blocks_qs.filter(id__in=allowed_block_ids)
    if block_id:
        blocks_qs = apply_uuid_or_code_filter(blocks_qs, block_id, "id", "lgd_code")
    if visibility:
        blocks_qs = blocks_qs.filter(visibility=visibility)

    block_ids = list(blocks_qs.values_list("id", flat=True))
    panchayats_qs = VillagePanchayat.objects.filter(block_id__in=block_ids)
    if visibility:
        panchayats_qs = panchayats_qs.filter(visibility=visibility)

    panchayat_ids = list(panchayats_qs.values_list("id", flat=True))

    facilities_qs = PublicFacility.objects.filter(panchayat_id__in=panchayat_ids)
    works_qs = DevelopmentWork.objects.filter(panchayat_id__in=panchayat_ids)
    announcements_qs = Announcement.objects.filter(panchayat_id__in=panchayat_ids)
    if visibility:
        facilities_qs = facilities_qs.filter(visibility=visibility)
        works_qs = works_qs.filter(visibility=visibility)
        announcements_qs = announcements_qs.filter(visibility=visibility)

    pending_reviews_qs = ReviewRequest.objects.filter(
        decision__in=[ReviewDecision.PENDING, ReviewDecision.UNDER_REVIEW]
    )
    if not is_district:
        # Filter pending reviews to submissions for panchayats/entities inside allowed blocks
        panchayat_id_strs = {str(pid) for pid in panchayat_ids}
        fac_ids = {str(fid) for fid in facilities_qs.values_list("id", flat=True)}
        wrk_ids = {str(wid) for wid in works_qs.values_list("id", flat=True)}
        ann_ids = {str(aid) for aid in announcements_qs.values_list("id", flat=True)}
        allowed_entity_ids = panchayat_id_strs | fac_ids | wrk_ids | ann_ids
        pending_reviews_count = sum(
            1
            for r in pending_reviews_qs.select_related("submission")
            if str(r.submission.entity_id) in allowed_entity_ids
        )
    else:
        pending_reviews_count = pending_reviews_qs.count()

    # Block-wise neutral completeness summaries (ordered alphabetically, never ranked)
    annotated_blocks = (
        blocks_qs.order_by("name_en")
        .annotate(
            panchayats_total=Count("panchayats", distinct=True),
            panchayats_verified=Count(
                "panchayats",
                filter=Q(panchayats__verification_status=VerificationStatus.VERIFIED),
                distinct=True,
            ),
            panchayats_with_overview=Count(
                "panchayats",
                filter=~Q(panchayats__overview_en="") | ~Q(panchayats__overview_ta=""),
                distinct=True,
            ),
            facilities_verified=Count(
                "panchayats__facilities",
                filter=Q(
                    panchayats__facilities__verification_status=VerificationStatus.VERIFIED
                ),
                distinct=True,
            ),
            works_verified=Count(
                "panchayats__development_works",
                filter=Q(
                    panchayats__development_works__verification_status=VerificationStatus.VERIFIED
                ),
                distinct=True,
            ),
            announcements_verified=Count(
                "panchayats__announcements",
                filter=Q(
                    panchayats__announcements__verification_status=VerificationStatus.VERIFIED
                ),
                distinct=True,
            ),
            stale_panchayats=Count(
                "panchayats",
                filter=Q(panchayats__last_updated_at__lt=stale_cutoff),
                distinct=True,
            ),
        )
    )

    block_summaries = [
        {
            "block_id": str(b.id),
            "lgd_code": b.lgd_code,
            "name_en": b.name_en,
            "name_ta": b.name_ta,
            "visibility": b.visibility,
            "panchayats_total": b.panchayats_total,
            "panchayats_verified": b.panchayats_verified,
            "panchayats_with_overview": b.panchayats_with_overview,
            "facilities_verified": b.facilities_verified,
            "works_verified": b.works_verified,
            "announcements_verified": b.announcements_verified,
            "stale_panchayats": b.stale_panchayats,
        }
        for b in annotated_blocks
    ]

    stale_records = []
    for vp in panchayats_qs.filter(last_updated_at__lt=stale_cutoff).select_related(
        "block", "source"
    )[:20]:
        stale_records.append(
            {
                "entity_type": "VILLAGE_PANCHAYAT",
                "id": str(vp.id),
                "title": vp.name_en,
                "panchayat_name": vp.name_en,
                "block_name": vp.block.name_en,
                "verification_status": vp.verification_status,
                "visibility": vp.visibility,
                "source_name": vp.source.name if vp.source else None,
                "last_updated_at": vp.last_updated_at.isoformat(),
            }
        )
    for fac in facilities_qs.filter(last_updated_at__lt=stale_cutoff).select_related(
        "panchayat", "panchayat__block", "source"
    )[:15]:
        stale_records.append(
            {
                "entity_type": "PUBLIC_FACILITY",
                "id": str(fac.id),
                "title": fac.name_en,
                "panchayat_name": fac.panchayat.name_en,
                "block_name": fac.panchayat.block.name_en,
                "verification_status": fac.verification_status,
                "visibility": fac.visibility,
                "source_name": fac.source.name if fac.source else None,
                "last_updated_at": fac.last_updated_at.isoformat(),
            }
        )
    for wrk in works_qs.filter(last_updated_at__lt=stale_cutoff).select_related(
        "panchayat", "panchayat__block", "source"
    )[:15]:
        stale_records.append(
            {
                "entity_type": "DEVELOPMENT_WORK",
                "id": str(wrk.id),
                "title": wrk.title_en,
                "panchayat_name": wrk.panchayat.name_en,
                "block_name": wrk.panchayat.block.name_en,
                "verification_status": wrk.verification_status,
                "visibility": wrk.visibility,
                "source_name": wrk.source.name if wrk.source else None,
                "last_updated_at": wrk.last_updated_at.isoformat(),
            }
        )

    source_coverage = []
    for src in DataSource.objects.all().order_by("name"):
        vp_cnt = panchayats_qs.filter(source=src).count()
        fac_cnt = facilities_qs.filter(source=src).count()
        wrk_cnt = works_qs.filter(source=src).count()
        ann_cnt = announcements_qs.filter(source=src).count()
        source_coverage.append(
            {
                "id": str(src.id),
                "name": src.name,
                "source_type": src.source_type,
                "reuse_permitted": src.reuse_permitted,
                "record_count": vp_cnt + fac_cnt + wrk_cnt + ann_cnt,
            }
        )

    return {
        "generated_at": now.isoformat(),
        "stale_threshold_days": stale_days,
        "disclaimer": (
            "Independent demonstration prototype. Metrics are calculated from current "
            "database records; missing data means 'not available' or 'awaiting verification', "
            "not administrative performance."
        ),
        "totals": {
            "blocks_total": blocks_qs.count(),
            "blocks_verified_public": blocks_qs.filter(
                verification_status=VerificationStatus.VERIFIED,
                visibility=VisibilityLevel.PUBLIC,
            ).count(),
            "blocks_demo": blocks_qs.filter(visibility=VisibilityLevel.DEMO).count(),
            "panchayats_total": panchayats_qs.count(),
            "panchayats_verified_public": panchayats_qs.filter(
                verification_status=VerificationStatus.VERIFIED,
                visibility=VisibilityLevel.PUBLIC,
            ).count(),
            "panchayats_demo": panchayats_qs.filter(visibility=VisibilityLevel.DEMO).count(),
            "facilities_total": facilities_qs.count(),
            "facilities_verified": facilities_qs.filter(
                verification_status=VerificationStatus.VERIFIED
            ).count(),
            "works_total": works_qs.count(),
            "works_verified": works_qs.filter(
                verification_status=VerificationStatus.VERIFIED
            ).count(),
            "announcements_total": announcements_qs.count(),
            "announcements_verified": announcements_qs.filter(
                verification_status=VerificationStatus.VERIFIED
            ).count(),
            "pending_reviews_count": pending_reviews_count,
            "stale_records_count": len(stale_records),
        },
        "block_summaries": block_summaries,
        "stale_records": stale_records,
        "source_coverage": source_coverage,
    }
