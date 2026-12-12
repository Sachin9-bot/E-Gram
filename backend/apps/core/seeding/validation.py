"""Data integrity validation and demo-only cleanup helpers."""
from django.db import transaction
from django.db.models import Count, F, Q

from apps.civic.models import (
    Announcement,
    DevelopmentWork,
    GovernmentSchemeReference,
    PublicFacility,
    WorkStatus,
)
from apps.core.models import (
    AuditEvent,
    JurisdictionAssignment,
    RoleCode,
    User,
)
from apps.governance.models import (
    EntityType,
    RecordSubmission,
    RecordVersion,
    ReviewRequest,
    SourceType,
    VisibilityLevel,
)
from apps.locations.models import DevelopmentBlock, District, VillagePanchayat


@transaction.atomic
def clear_generated_demo_data(*, remove_base_demo_accounts: bool = False) -> dict:
    """Remove only synthetic DEMO records while strictly preserving all PUBLIC data."""
    demo_subs_qs = RecordSubmission.objects.filter(
        Q(proposed_visibility=VisibilityLevel.DEMO)
        | Q(submission_notes__startswith="[DEMO-")
    )
    reviews_deleted, _ = ReviewRequest.objects.filter(submission__in=demo_subs_qs).delete()
    subs_deleted, _ = demo_subs_qs.delete()
    versions_deleted, _ = RecordVersion.objects.filter(visibility=VisibilityLevel.DEMO).delete()

    ann_deleted, _ = Announcement.objects.filter(
        Q(visibility=VisibilityLevel.DEMO) | Q(source__source_type=SourceType.DEMO_SEED)
    ).delete()
    wrk_deleted, _ = DevelopmentWork.objects.filter(
        Q(visibility=VisibilityLevel.DEMO) | Q(source__source_type=SourceType.DEMO_SEED)
    ).delete()
    fac_deleted, _ = PublicFacility.objects.filter(
        Q(visibility=VisibilityLevel.DEMO) | Q(source__source_type=SourceType.DEMO_SEED)
    ).delete()
    sch_deleted, _ = GovernmentSchemeReference.objects.filter(
        Q(visibility=VisibilityLevel.DEMO) | Q(source__source_type=SourceType.DEMO_SEED)
    ).delete()

    vp_deleted, _ = VillagePanchayat.objects.filter(
        Q(visibility=VisibilityLevel.DEMO) | Q(source__source_type=SourceType.DEMO_SEED)
    ).delete()
    blk_deleted, _ = DevelopmentBlock.objects.filter(
        Q(visibility=VisibilityLevel.DEMO) | Q(source__source_type=SourceType.DEMO_SEED)
    ).delete()

    audits_deleted, _ = AuditEvent.objects.filter(
        metadata__seed_tag__in=["DEMO_WF_AUDIT", "DEMO_BULK_AUDIT"]
    ).delete()

    user_filter = (
        Q(username__startswith="demo_op_")
        | Q(username__startswith="demo_blk_")
        | Q(username="demo_district_2")
    )
    if remove_base_demo_accounts:
        user_filter |= Q(
            username__in=["demo_superadmin", "demo_district", "demo_block", "demo_panchayat"]
        )
    demo_users_qs = User.objects.filter(user_filter)
    JurisdictionAssignment.objects.filter(user__in=demo_users_qs).delete()
    users_deleted, _ = demo_users_qs.delete()

    return {
        "reviews_deleted": reviews_deleted,
        "submissions_deleted": subs_deleted,
        "versions_deleted": versions_deleted,
        "announcements_deleted": ann_deleted,
        "works_deleted": wrk_deleted,
        "facilities_deleted": fac_deleted,
        "schemes_deleted": sch_deleted,
        "panchayats_deleted": vp_deleted,
        "blocks_deleted": blk_deleted,
        "audits_deleted": audits_deleted,
        "users_deleted": users_deleted,
    }


def validate_enriched_dataset(*, strict_demo_targets: bool = True) -> dict:
    """Validate referential integrity, strict PUBLIC/DEMO separation, and dataset counts."""
    errors: list[str] = []

    districts = District.objects.count()
    public_blocks = DevelopmentBlock.objects.filter(visibility=VisibilityLevel.PUBLIC).count()
    public_vps = VillagePanchayat.objects.filter(visibility=VisibilityLevel.PUBLIC).count()
    demo_vps = VillagePanchayat.objects.filter(visibility=VisibilityLevel.DEMO).count()
    public_schemes = GovernmentSchemeReference.objects.filter(visibility=VisibilityLevel.PUBLIC).count()

    demo_facilities = PublicFacility.objects.filter(visibility=VisibilityLevel.DEMO).count()
    demo_works = DevelopmentWork.objects.filter(visibility=VisibilityLevel.DEMO).count()
    demo_announcements = Announcement.objects.filter(visibility=VisibilityLevel.DEMO).count()
    demo_users = User.objects.filter(username__startswith="demo_").count()
    review_requests = ReviewRequest.objects.count()
    audit_events = AuditEvent.objects.count()

    if districts != 1:
        errors.append(f"Expected 1 District, found {districts}.")
    if public_blocks != 11:
        errors.append(f"Expected 11 PUBLIC DevelopmentBlocks, found {public_blocks}.")
    if public_vps != 333:
        errors.append(f"Expected 333 PUBLIC VillagePanchayats, found {public_vps}.")
    if public_schemes < 20:
        errors.append(f"Expected at least 20 PUBLIC schemes, found {public_schemes}.")

    # Strict provenance isolation: DEMO_SEED must never have visibility=PUBLIC
    for model_cls in (
        DevelopmentBlock,
        VillagePanchayat,
        PublicFacility,
        DevelopmentWork,
        Announcement,
        GovernmentSchemeReference,
    ):
        leaked = model_cls.objects.filter(
            source__source_type=SourceType.DEMO_SEED,
            visibility=VisibilityLevel.PUBLIC,
        ).count()
        if leaked:
            errors.append(f"{model_cls.__name__} has {leaked} DEMO_SEED records marked PUBLIC!")

    # Official LGD code fields must never store KDP-* internal identifiers
    bad_blk_lgd = DevelopmentBlock.objects.filter(official_lgd_code__startswith="KDP-").count()
    bad_vp_lgd = VillagePanchayat.objects.filter(official_lgd_code__startswith="KDP-").count()
    if bad_blk_lgd or bad_vp_lgd:
        errors.append(
            f"Internal KDP code found in official_lgd_code (blocks={bad_blk_lgd}, vps={bad_vp_lgd})."
        )

    # Work logic checks (using existing schema fields: work_status, start_date, completion_date)
    bad_dates = DevelopmentWork.objects.filter(
        completion_date__isnull=False,
        start_date__isnull=False,
        completion_date__lt=F("start_date"),
    ).count()
    invalid_status = DevelopmentWork.objects.exclude(
        work_status__in=WorkStatus.values
    ).count()
    if bad_dates or invalid_status:
        errors.append(
            f"DevelopmentWork consistency failure: bad_dates({bad_dates}), invalid_status({invalid_status})."
        )

    # Unlabelled DEMO announcements check
    unlabelled_demo_ann = Announcement.objects.filter(
        visibility=VisibilityLevel.DEMO
    ).exclude(
        Q(title_en__icontains="DEMO")
        | Q(title_en__icontains="SIMULATED")
        | Q(summary_en__icontains="DEMO")
        | Q(summary_en__icontains="SIMULATED")
    ).count()
    if unlabelled_demo_ann:
        errors.append(f"{unlabelled_demo_ann} DEMO Announcements lack visible DEMO/SIMULATED label.")

    # Duplicate codes check
    dup_works = (
        DevelopmentWork.objects.exclude(work_code="")
        .values("work_code")
        .annotate(c=Count("id"))
        .filter(c__gt=1)
        .count()
    )
    if dup_works:
        errors.append(f"Found {dup_works} duplicate work_code values.")

    # Separation of duties & role checks
    self_reviews = ReviewRequest.objects.filter(
        reviewer__isnull=False,
        reviewer_id=F("submission__submitted_by_id"),
    ).count()
    superadmin_reviews = ReviewRequest.objects.filter(
        reviewer__jurisdictions__role__code=RoleCode.PLATFORM_ADMIN
    ).count()
    if self_reviews:
        errors.append(f"Found {self_reviews} self-reviewed ReviewRequests.")
    if superadmin_reviews:
        errors.append(f"Found {superadmin_reviews} ReviewRequests assigned to PLATFORM_ADMIN.")

    # Orphaned submissions check
    existing_ids = {
        EntityType.VILLAGE_PANCHAYAT: set(VillagePanchayat.objects.values_list("id", flat=True)),
        EntityType.PUBLIC_FACILITY: set(PublicFacility.objects.values_list("id", flat=True)),
        EntityType.DEVELOPMENT_WORK: set(DevelopmentWork.objects.values_list("id", flat=True)),
        EntityType.ANNOUNCEMENT: set(Announcement.objects.values_list("id", flat=True)),
    }
    orphaned = 0
    for etype, eid in RecordSubmission.objects.values_list("entity_type", "entity_id"):
        if eid not in existing_ids.get(etype, set()):
            orphaned += 1
    if orphaned:
        errors.append(f"Found {orphaned} orphaned RecordSubmission entries.")

    if strict_demo_targets:
        if demo_facilities < 4000:
            errors.append(f"Expected >= 4,000 DEMO facilities, found {demo_facilities}.")
        if demo_works < 2000:
            errors.append(f"Expected >= 2,000 DEMO works, found {demo_works}.")
        if demo_announcements < 1000:
            errors.append(f"Expected >= 1,000 DEMO announcements, found {demo_announcements}.")
        if demo_users < 50:
            errors.append(f"Expected >= 50 demo users, found {demo_users}.")
        if review_requests < 150:
            errors.append(f"Expected >= 150 review requests, found {review_requests}.")
        if audit_events < 2000:
            errors.append(f"Expected >= 2,000 audit events, found {audit_events}.")

    summary = {
        "districts": districts,
        "public_blocks": public_blocks,
        "public_panchayats": public_vps,
        "demo_panchayats": demo_vps,
        "public_schemes": public_schemes,
        "demo_facilities": demo_facilities,
        "demo_works": demo_works,
        "demo_announcements": demo_announcements,
        "demo_users": demo_users,
        "review_requests": review_requests,
        "audit_events": audit_events,
        "errors": errors,
        "valid": len(errors) == 0,
    }
    return summary
