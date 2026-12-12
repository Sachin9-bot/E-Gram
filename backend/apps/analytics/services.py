"""DB-computed district and block completeness analytics (no hardcoded KPIs or ranking)."""
from datetime import timedelta
from django.conf import settings
from django.db.models import Count, Q
from django.utils import timezone

from apps.civic.models import (
    Announcement,
    DevelopmentWork,
    FacilityCategory,
    PublicFacility,
    WorkStatus,
)
from apps.core.models import AppConfig, AuditEvent, RoleCode
from apps.core.permissions import get_allowed_block_ids, get_user_role_codes
from apps.governance.admin_mixins import resolve_entity_panchayat_map
from apps.governance.models import (
    DataSource,
    EntityType,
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
    panchayat_id: str | None = None,
    visibility: str | None = None,
    financial_year: str | None = None,
    stale_days_override: int | None = None,
) -> dict:
    """Compute district/block directory coverage, completeness, pending queue, and stale metrics."""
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
        blocks_qs = apply_uuid_or_code_filter(
            blocks_qs, block_id, "id", "lgd_code", fallback_code_field="internal_code"
        )
    if visibility:
        blocks_qs = blocks_qs.filter(visibility=visibility)

    blocks = list(blocks_qs.order_by("name_en"))
    block_ids = [b.id for b in blocks]

    panchayats_qs = VillagePanchayat.objects.filter(block_id__in=block_ids)
    if panchayat_id:
        panchayats_qs = apply_uuid_or_code_filter(
            panchayats_qs,
            panchayat_id,
            "id",
            "lgd_code",
            fallback_code_field="internal_code",
        )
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
    if financial_year:
        works_qs = works_qs.filter(financial_year__iexact=financial_year)

    # Review queue metrics (batch-resolved without N+1 queries)
    all_reviews_qs = ReviewRequest.objects.select_related("submission")
    if not is_district or block_id or panchayat_id or visibility:
        panchayat_id_set = set(panchayat_ids)
        review_rows = list(
            all_reviews_qs.values_list(
                "id", "decision", "submission__entity_type", "submission__entity_id", "submission__proposed_visibility"
            )
        )
        panchayat_map = resolve_entity_panchayat_map(
            [(et, eid) for _, _, et, eid, _ in review_rows]
        )
        scoped_decisions: list[str] = []
        for _, decision, et, eid, prop_vis in review_rows:
            if visibility and prop_vis != visibility:
                continue
            if panchayat_map.get((et, eid)) in panchayat_id_set:
                scoped_decisions.append(decision)
        decision_counts: dict[str, int] = {}
        for dec in scoped_decisions:
            decision_counts[dec] = decision_counts.get(dec, 0) + 1
    else:
        decision_counts = {
            row["decision"]: row["c"]
            for row in ReviewRequest.objects.values("decision").annotate(c=Count("id"))
        }

    pending_reviews_count = decision_counts.get(ReviewDecision.PENDING, 0) + decision_counts.get(
        ReviewDecision.UNDER_REVIEW, 0
    )

    # Per-block aggregations without Cartesian JOINs
    vp_by_block = {
        row["block_id"]: row
        for row in panchayats_qs.values("block_id").annotate(
            total=Count("id"),
            verified=Count("id", filter=Q(verification_status=VerificationStatus.VERIFIED)),
            with_overview=Count("id", filter=~Q(overview_en="") | ~Q(overview_ta="")),
            stale=Count("id", filter=Q(last_updated_at__lt=stale_cutoff)),
        )
    }
    fac_by_block = {
        row["panchayat__block_id"]: row["verified"]
        for row in facilities_qs.filter(
            verification_status=VerificationStatus.VERIFIED
        )
        .values("panchayat__block_id")
        .annotate(verified=Count("id"))
    }
    wrk_by_block = {
        row["panchayat__block_id"]: row["verified"]
        for row in works_qs.filter(verification_status=VerificationStatus.VERIFIED)
        .values("panchayat__block_id")
        .annotate(verified=Count("id"))
    }
    ann_by_block = {
        row["panchayat__block_id"]: row["verified"]
        for row in announcements_qs.filter(
            verification_status=VerificationStatus.VERIFIED
        )
        .values("panchayat__block_id")
        .annotate(verified=Count("id"))
    }

    block_summaries = []
    for b in blocks:
        vp_stats = vp_by_block.get(b.id, {})
        block_summaries.append(
            {
                "block_id": str(b.id),
                "lgd_code": b.lgd_code,
                "internal_code": b.internal_code,
                "name_en": b.name_en,
                "name_ta": b.name_ta,
                "visibility": b.visibility,
                "panchayats_total": vp_stats.get("total", 0),
                "panchayats_verified": vp_stats.get("verified", 0),
                "panchayats_with_overview": vp_stats.get("with_overview", 0),
                "facilities_verified": fac_by_block.get(b.id, 0),
                "works_verified": wrk_by_block.get(b.id, 0),
                "announcements_verified": ann_by_block.get(b.id, 0),
                "stale_panchayats": vp_stats.get("stale", 0),
            }
        )

    # True stale counts + sample rows
    stale_vp_qs = panchayats_qs.filter(last_updated_at__lt=stale_cutoff)
    stale_fac_qs = facilities_qs.filter(last_updated_at__lt=stale_cutoff)
    stale_wrk_qs = works_qs.filter(last_updated_at__lt=stale_cutoff)
    stale_ann_qs = announcements_qs.filter(last_updated_at__lt=stale_cutoff)
    total_stale_count = (
        stale_vp_qs.count()
        + stale_fac_qs.count()
        + stale_wrk_qs.count()
        + stale_ann_qs.count()
    )

    stale_records = []
    for vp in stale_vp_qs.select_related("block", "source").order_by("last_updated_at")[:20]:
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
    for fac in stale_fac_qs.select_related("panchayat", "panchayat__block", "source").order_by(
        "last_updated_at"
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
    for wrk in stale_wrk_qs.select_related("panchayat", "panchayat__block", "source").order_by(
        "last_updated_at"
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

    # DataSource coverage via single GROUP BY per model
    vp_src = {r["source_id"]: r["c"] for r in panchayats_qs.values("source_id").annotate(c=Count("id"))}
    fac_src = {r["source_id"]: r["c"] for r in facilities_qs.values("source_id").annotate(c=Count("id"))}
    wrk_src = {r["source_id"]: r["c"] for r in works_qs.values("source_id").annotate(c=Count("id"))}
    ann_src = {r["source_id"]: r["c"] for r in announcements_qs.values("source_id").annotate(c=Count("id"))}

    source_coverage = [
        {
            "id": str(src.id),
            "name": src.name,
            "source_type": src.source_type,
            "reuse_permitted": src.reuse_permitted,
            "record_count": (
                vp_src.get(src.id, 0)
                + fac_src.get(src.id, 0)
                + wrk_src.get(src.id, 0)
                + ann_src.get(src.id, 0)
            ),
        }
        for src in DataSource.objects.all().order_by("name")
    ]

    # Distribution metrics (DB-driven for dashboard charts)
    fac_cat_counts = {
        r["category_id"]: r["c"]
        for r in facilities_qs.values("category_id").annotate(c=Count("id"))
    }
    facility_categories_dist = [
        {
            "slug": cat.slug,
            "name_en": cat.name_en,
            "name_ta": cat.name_ta,
            "count": fac_cat_counts.get(cat.id, 0),
        }
        for cat in FacilityCategory.objects.all().order_by("display_order", "name_en")
        if fac_cat_counts.get(cat.id, 0) > 0
    ]

    work_status_map = {
        r["work_status"]: r["c"]
        for r in works_qs.values("work_status").annotate(c=Count("id"))
    }
    work_statuses_dist = [
        {"status": val, "label": label, "count": work_status_map.get(val, 0)}
        for val, label in WorkStatus.choices
        if work_status_map.get(val, 0) > 0
    ]

    fy_dist = [
        {"financial_year": r["financial_year"] or "Unspecified", "count": r["c"]}
        for r in works_qs.values("financial_year").annotate(c=Count("id")).order_by("financial_year")
    ]

    review_statuses_dist = [
        {"decision": val, "label": label, "count": decision_counts.get(val, 0)}
        for val, label in ReviewDecision.choices
    ]

    # Recent administrative activity (scoped)
    audit_qs = AuditEvent.objects.select_related("actor").order_by("-created_at")
    if not is_district:
        panchayat_id_set = set(panchayat_ids)
        recent_candidates = list(audit_qs[:200])
        panchayat_map = resolve_entity_panchayat_map(
            [
                (ev.entity_type, ev.entity_id)
                for ev in recent_candidates
                if ev.entity_id and ev.entity_type in EntityType.values
            ]
        )
        recent_events = [
            ev
            for ev in recent_candidates
            if (ev.entity_id and panchayat_map.get((ev.entity_type, ev.entity_id)) in panchayat_id_set)
            or ev.actor_id == user.id
        ][:12]
    else:
        recent_events = list(audit_qs[:12])

    recent_activity = [
        {
            "id": str(ev.id),
            "action": ev.action,
            "actor_username": ev.actor.username if ev.actor else "System",
            "actor_role": ev.actor_role,
            "entity_type": ev.entity_type,
            "entity_id": str(ev.entity_id) if ev.entity_id else None,
            "created_at": ev.created_at.isoformat(),
        }
        for ev in recent_events
    ]

    vp_total = panchayats_qs.count()
    vp_with_overview = panchayats_qs.filter(~Q(overview_en="") | ~Q(overview_ta="")).count()
    vp_with_address = panchayats_qs.filter(~Q(office_address="")).count()
    completeness_pct = (
        round(((vp_with_overview + vp_with_address) / (2 * vp_total)) * 100, 1)
        if vp_total > 0
        else 0.0
    )

    draft_records = (
        panchayats_qs.filter(verification_status=VerificationStatus.DRAFT).count()
        + facilities_qs.filter(verification_status=VerificationStatus.DRAFT).count()
        + works_qs.filter(verification_status=VerificationStatus.DRAFT).count()
        + announcements_qs.filter(verification_status=VerificationStatus.DRAFT).count()
    )

    return {
        "generated_at": now.isoformat(),
        "stale_threshold_days": stale_days,
        "disclaimer": (
            "Independent demonstration prototype. Metrics are calculated from current "
            "database records; missing data means 'not available' or 'awaiting verification', "
            "not administrative performance. DEMO records are strictly separated from officially verified data."
        ),
        "totals": {
            "blocks_total": len(blocks),
            "blocks_verified_public": blocks_qs.filter(
                verification_status=VerificationStatus.VERIFIED,
                visibility=VisibilityLevel.PUBLIC,
            ).count(),
            "blocks_demo": blocks_qs.filter(visibility=VisibilityLevel.DEMO).count(),
            "panchayats_total": vp_total,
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
            "approved_records_count": decision_counts.get(ReviewDecision.APPROVED, 0),
            "correction_required_count": decision_counts.get(
                ReviewDecision.CORRECTION_REQUIRED, 0
            ),
            "rejected_records_count": decision_counts.get(ReviewDecision.REJECTED, 0),
            "draft_records_count": draft_records,
            "data_completeness_pct": completeness_pct,
            "stale_records_count": total_stale_count,
        },
        "block_summaries": block_summaries,
        "stale_records": stale_records,
        "source_coverage": source_coverage,
        "distributions": {
            "facility_categories": facility_categories_dist,
            "work_statuses": work_statuses_dist,
            "financial_years": fy_dist,
            "review_statuses": review_statuses_dist,
            "recent_activity": recent_activity,
        },
    }
