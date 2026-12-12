"""Deterministic synthetic verification workflow requests and audit history."""
import random
from datetime import timedelta
from decimal import Decimal
from django.db import transaction
from django.utils import timezone

from apps.civic.models import (
    Announcement,
    AnnouncementType,
    DevelopmentWork,
    FacilityOperationalStatus,
    GovernmentSchemeReference,
    PublicFacility,
    WorkStatus,
)
from apps.core.models import (
    AuditAction,
    AuditEvent,
    RoleCode,
    User,
)
from apps.governance.models import (
    EntityType,
    RecordSubmission,
    RecordVersion,
    ReviewDecision,
    ReviewRequest,
    VerificationStatus,
    VisibilityLevel,
)
from apps.locations.models import VillagePanchayat
from .schemes import ensure_facility_categories
from .sources import ensure_demo_source

REVIEW_COMMENT_TEMPLATES = {
    ReviewDecision.PENDING: [
        "Submitted by Panchayat Operator with ward-level location details and photo checklist pending verification.",
        "Submitted for Block Reviewer verification under DEMO workflow demonstration.",
    ],
    ReviewDecision.UNDER_REVIEW: [
        "Claimed by Block Reviewer; verifying habitation boundary and estimated budget consistency.",
        "Field checklist cross-check initiated against Panchayat register.",
    ],
    ReviewDecision.APPROVED: [
        "Verified against DEMO checklist and approved for Demonstration Portal display (Approved – Demo).",
        "Details validated by reviewer; marked Approved – Demo with version snapshot archived.",
    ],
    ReviewDecision.CORRECTION_REQUIRED: [
        "Please include exact Tamil title and ward/habitation location before resubmission.",
        "Estimated cost exceeds typical micro-work band; attach breakdown note or revise work scope description.",
        "Event venue and expected participant note missing in announcement body; please update and resubmit.",
    ],
    ReviewDecision.REJECTED: [
        "Duplicate entry detected for the same habitation and financial year; existing work record retained.",
        "Proposed notice falls outside assigned Panchayat jurisdiction or lacks scheme linkage.",
    ],
}

AUDIT_DESCRIPTIONS = {
    AuditAction.CREATE: "Created draft demonstration record",
    AuditAction.UPDATE: "Updated demonstration record attributes and bilingual summary",
    AuditAction.SUBMIT: "Submitted demonstration record to verification queue",
    AuditAction.REVIEW_CLAIM: "Claimed review request in Block/District queue",
    AuditAction.APPROVE: "Approved demonstration record (Approved – Demo)",
    AuditAction.REQUEST_CORRECTION: "Returned demonstration record for corrections",
    AuditAction.REJECT: "Rejected demonstration record after queue inspection",
    AuditAction.LOGIN: "Authenticated administrative session",
    AuditAction.ROLE_CHANGE: "Confirmed jurisdiction assignment for demonstration role",
    AuditAction.CONFIG_CHANGE: "Reviewed application governance configuration",
}


def _build_snapshot(entity_type: str, obj) -> dict:
    if entity_type == EntityType.PUBLIC_FACILITY:
        return {
            "name_en": obj.name_en,
            "name_ta": obj.name_ta,
            "operational_status": obj.operational_status,
            "location_text": obj.location_text,
            "panchayat": obj.panchayat.name_en,
        }
    if entity_type == EntityType.DEVELOPMENT_WORK:
        return {
            "work_code": obj.work_code,
            "title_en": obj.title_en,
            "financial_year": obj.financial_year,
            "work_status": obj.work_status,
            "sanctioned_amount_inr": str(obj.sanctioned_amount_inr or ""),
            "scheme_name": obj.scheme_name,
            "panchayat": obj.panchayat.name_en,
        }
    if entity_type == EntityType.ANNOUNCEMENT:
        return {
            "title_en": obj.title_en,
            "announcement_type": obj.announcement_type,
            "event_date": obj.event_date.isoformat() if obj.event_date else None,
            "event_venue": obj.event_venue,
            "panchayat": obj.panchayat.name_en,
        }
    return {
        "lgd_code": obj.lgd_code,
        "name_en": obj.name_en,
        "name_ta": obj.name_ta,
        "office_address": obj.office_address,
    }


@transaction.atomic
def seed_demo_workflows_and_audits(
    *,
    seed_value: int = 20261212,
    demo_users: dict | None = None,
    now=None,
) -> dict:
    """Create ~240 workflow items across all statuses and ~3,000 chronological AuditEvents."""
    rng = random.Random(seed_value + 101)
    now = now or timezone.now()
    demo_source = ensure_demo_source(now)
    categories = ensure_facility_categories()
    schemes = list(GovernmentSchemeReference.objects.filter(visibility=VisibilityLevel.PUBLIC))

    if demo_users is None:
        from .demo_users import seed_demo_users_and_sample_panchayats
        demo_users = seed_demo_users_and_sample_panchayats(now=now)

    block_reviewers: dict[str, User] = demo_users["block_reviewers"]
    district_reviewers: list[User] = demo_users["district_reviewers"]
    operators_by_block: dict[str, list[tuple[User, list[VillagePanchayat]]]] = demo_users[
        "operators_by_block"
    ]
    superadmin: User = demo_users["users"]["demo_superadmin"]

    existing_fac_keys = set(
        PublicFacility.objects.filter(source=demo_source).values_list("panchayat_id", "name_en")
    )
    existing_work_codes = set(
        DevelopmentWork.objects.filter(source=demo_source).values_list("work_code", flat=True)
    )
    existing_ann_keys = set(
        Announcement.objects.filter(source=demo_source).values_list("panchayat_id", "title_en")
    )
    existing_sub_notes = set(
        RecordSubmission.objects.filter(submission_notes__startswith="[DEMO-WF-").values_list(
            "submission_notes", flat=True
        )
    )

    # 21 workflow slots per block across 11 blocks = 231 workflow items + 13 sample VP reviews = 244 items
    # Status plan per block (excludes draft from review queue):
    # 3 draft (civic only), 5 submitted/pending, 4 under_review, 5 approved, 2 correction_required, 2 rejected = 18 review requests/block = 198 + 13 VP reviews = 211+ reviews!
    block_plan = [
        (VerificationStatus.DRAFT, None, EntityType.PUBLIC_FACILITY),
        (VerificationStatus.DRAFT, None, EntityType.DEVELOPMENT_WORK),
        (VerificationStatus.DRAFT, None, EntityType.ANNOUNCEMENT),
        (VerificationStatus.SUBMITTED, ReviewDecision.PENDING, EntityType.PUBLIC_FACILITY),
        (VerificationStatus.SUBMITTED, ReviewDecision.PENDING, EntityType.DEVELOPMENT_WORK),
        (VerificationStatus.SUBMITTED, ReviewDecision.PENDING, EntityType.ANNOUNCEMENT),
        (VerificationStatus.SUBMITTED, ReviewDecision.PENDING, EntityType.PUBLIC_FACILITY),
        (VerificationStatus.SUBMITTED, ReviewDecision.PENDING, EntityType.DEVELOPMENT_WORK),
        (VerificationStatus.UNDER_REVIEW, ReviewDecision.UNDER_REVIEW, EntityType.PUBLIC_FACILITY),
        (VerificationStatus.UNDER_REVIEW, ReviewDecision.UNDER_REVIEW, EntityType.DEVELOPMENT_WORK),
        (VerificationStatus.UNDER_REVIEW, ReviewDecision.UNDER_REVIEW, EntityType.ANNOUNCEMENT),
        (VerificationStatus.UNDER_REVIEW, ReviewDecision.UNDER_REVIEW, EntityType.DEVELOPMENT_WORK),
        (VerificationStatus.VERIFIED, ReviewDecision.APPROVED, EntityType.PUBLIC_FACILITY),
        (VerificationStatus.VERIFIED, ReviewDecision.APPROVED, EntityType.DEVELOPMENT_WORK),
        (VerificationStatus.VERIFIED, ReviewDecision.APPROVED, EntityType.ANNOUNCEMENT),
        (VerificationStatus.VERIFIED, ReviewDecision.APPROVED, EntityType.PUBLIC_FACILITY),
        (VerificationStatus.VERIFIED, ReviewDecision.APPROVED, EntityType.DEVELOPMENT_WORK),
        (VerificationStatus.CORRECTION_REQUIRED, ReviewDecision.CORRECTION_REQUIRED, EntityType.PUBLIC_FACILITY),
        (VerificationStatus.CORRECTION_REQUIRED, ReviewDecision.CORRECTION_REQUIRED, EntityType.DEVELOPMENT_WORK),
        (VerificationStatus.REJECTED, ReviewDecision.REJECTED, EntityType.DEVELOPMENT_WORK),
        (VerificationStatus.REJECTED, ReviewDecision.REJECTED, EntityType.ANNOUNCEMENT),
    ]

    wf_seq = 1
    submissions_created = 0
    reviews_created = 0
    versions_created = 0
    audit_payloads: list[tuple[User, str, str, str, object, dict, object]] = []

    cat_keys = list(categories.keys())

    for blk_code in sorted(operators_by_block.keys()):
        ops = operators_by_block[blk_code]
        blk_reviewer = block_reviewers[blk_code]

        for slot_idx, (ver_status, rev_decision, entity_type) in enumerate(block_plan):
            op_user, assigned_vps = ops[slot_idx % len(ops)]
            # Prefer operator's assigned jurisdiction slice
            primary_vps = assigned_vps[:2] or assigned_vps
            vp = primary_vps[slot_idx % len(primary_vps)]

            wf_tag = f"DEMO-WF-{blk_code}-{slot_idx + 1:02d}"
            created_ts = now - timedelta(days=rng.randint(2, 120), hours=rng.randint(1, 20))
            reviewer = blk_reviewer if slot_idx % 5 != 0 else district_reviewers[slot_idx % len(district_reviewers)]
            if reviewer.id == op_user.id:
                reviewer = district_reviewers[0]

            entity_obj = None
            if entity_type == EntityType.PUBLIC_FACILITY:
                cat_slug = cat_keys[(slot_idx + wf_seq) % len(cat_keys)]
                name_en = f"DEMO [{wf_tag}] {cat_slug.replace('-', ' ').title()} Unit — {vp.name_en}"[:200]
                if (vp.id, name_en) in existing_fac_keys:
                    wf_seq += 1
                    continue
                existing_fac_keys.add((vp.id, name_en))
                entity_obj = PublicFacility.objects.create(
                    panchayat=vp,
                    category=categories[cat_slug],
                    name_en=name_en,
                    name_ta=f"மாதிரி [{wf_tag}] {categories[cat_slug].name_ta} — {vp.name_ta or vp.name_en}"[:200],
                    description_en=(
                        f"Synthetic workflow demonstration record ({ver_status}) for {vp.name_en} "
                        f"in {vp.block.name_en} Block."
                    ),
                    description_ta=(
                        f"{vp.block.name_en} ஒன்றியம் {vp.name_ta or vp.name_en} ஊராட்சிக்கான "
                        f"மாதிரி சரிபார்ப்புப் பணி ({ver_status})."
                    ),
                    operational_status=FacilityOperationalStatus.FUNCTIONAL
                    if ver_status == VerificationStatus.VERIFIED
                    else FacilityOperationalStatus.PARTIAL,
                    location_text=f"Ward {(slot_idx % 9) + 1}, {vp.name_en}",
                    source=demo_source,
                    retrieved_at=created_ts,
                    verification_status=ver_status,
                    verified_by=reviewer if ver_status == VerificationStatus.VERIFIED else None,
                    verified_at=created_ts + timedelta(days=2) if ver_status == VerificationStatus.VERIFIED else None,
                    visibility=VisibilityLevel.DEMO,
                    created_by=op_user,
                    updated_by=op_user,
                )
            elif entity_type == EntityType.DEVELOPMENT_WORK:
                work_code = f"DEMO-KDP-WF-{wf_seq:04d}"
                if work_code in existing_work_codes:
                    wf_seq += 1
                    continue
                existing_work_codes.add(work_code)
                scheme = schemes[(slot_idx + wf_seq) % len(schemes)] if schemes else None
                est = Decimal(rng.randint(4, 22) * 100000)
                entity_obj = DevelopmentWork.objects.create(
                    panchayat=vp,
                    work_code=work_code,
                    title_en=f"DEMO [{wf_tag}] Rural Infrastructure Improvement — {vp.name_en}"[:250],
                    title_ta=f"மாதிரி [{wf_tag}] ஊரக உள்கட்டமைப்பு மேம்பாட்டுப் பணி — {vp.name_ta or vp.name_en}"[:250],
                    category="Roads & Civic Works" if slot_idx % 2 == 0 else "Water & Sanitation",
                    financial_year="2025-26" if slot_idx % 2 == 0 else "2024-25",
                    work_status=WorkStatus.COMPLETED if ver_status == VerificationStatus.VERIFIED else WorkStatus.IN_PROGRESS,
                    sanctioned_amount_inr=est,
                    scheme_name=scheme.title_en[:200] if scheme else "MGNREGS",
                    start_date=created_ts.date() - timedelta(days=45),
                    completion_date=created_ts.date()
                    if ver_status == VerificationStatus.VERIFIED
                    else None,
                    source=demo_source,
                    retrieved_at=created_ts,
                    verification_status=ver_status,
                    verified_by=reviewer if ver_status == VerificationStatus.VERIFIED else None,
                    verified_at=created_ts + timedelta(days=3) if ver_status == VerificationStatus.VERIFIED else None,
                    visibility=VisibilityLevel.DEMO,
                    created_by=op_user,
                    updated_by=op_user,
                )
            else:
                title_en = f"DEMO / SIMULATED [{wf_tag}]: Ward Sanitation & Grama Sabha Consultation — {vp.name_en}"[:250]
                if (vp.id, title_en) in existing_ann_keys:
                    wf_seq += 1
                    continue
                existing_ann_keys.add((vp.id, title_en))
                entity_obj = Announcement.objects.create(
                    district=vp.block.district,
                    panchayat=vp,
                    announcement_type=AnnouncementType.GRAMA_SABHA
                    if slot_idx % 2 == 0
                    else AnnouncementType.PUBLIC_NOTICE,
                    title_en=title_en,
                    title_ta=f"மாதிரி அறிவிப்பு [{wf_tag}]: கிராம சபை மற்றும் சுகாதார ஆலோசனை — {vp.name_ta or vp.name_en}"[:250],
                    summary_en=(
                        f"[DEMO / SIMULATED EVENT] Synthetic notice workflow entry ({ver_status}) "
                        f"for {vp.name_en} Village Panchayat. Not an actual official announcement."
                    ),
                    summary_ta=(
                        f"[மாதிரி நிகழ்வு] {vp.name_ta or vp.name_en} ஊராட்சிக்கான மாதிரி சரிபார்ப்பு அறிவிப்பு."
                    ),
                    event_date=created_ts.date() + timedelta(days=14),
                    event_venue=f"Panchayat Office Courtyard, {vp.name_en}",
                    source=demo_source,
                    retrieved_at=created_ts,
                    verification_status=ver_status,
                    verified_by=reviewer if ver_status == VerificationStatus.VERIFIED else None,
                    verified_at=created_ts + timedelta(days=1) if ver_status == VerificationStatus.VERIFIED else None,
                    visibility=VisibilityLevel.DEMO,
                    created_by=op_user,
                    updated_by=op_user,
                )

            wf_seq += 1
            audit_payloads.append(
                (
                    op_user,
                    RoleCode.PANCHAYAT_OPERATOR,
                    AuditAction.CREATE,
                    entity_type,
                    entity_obj.id,
                    {"seed_tag": "DEMO_WF_AUDIT", "wf_tag": wf_tag, "panchayat": vp.name_en},
                    created_ts,
                )
            )

            if rev_decision is None:
                continue

            sub_note = f"[{wf_tag}] Synthetic workflow submission ({rev_decision}) for {vp.name_en}"
            if sub_note in existing_sub_notes:
                continue
            existing_sub_notes.add(sub_note)

            sub_ts = created_ts + timedelta(hours=6)
            snapshot = _build_snapshot(entity_type, entity_obj)
            submission = RecordSubmission.objects.create(
                entity_type=entity_type,
                entity_id=entity_obj.id,
                submitted_by=op_user,
                submission_notes=sub_note,
                current_status=ver_status,
                proposed_visibility=VisibilityLevel.DEMO,
                snapshot_data=snapshot,
            )
            RecordSubmission.objects.filter(id=submission.id).update(submitted_at=sub_ts)
            submissions_created += 1

            review_ts = None if rev_decision == ReviewDecision.PENDING else (sub_ts + timedelta(days=1))
            reason_pool = REVIEW_COMMENT_TEMPLATES[rev_decision]
            reason = reason_pool[wf_seq % len(reason_pool)]
            assigned_reviewer = None if rev_decision == ReviewDecision.PENDING else reviewer

            review = ReviewRequest.objects.create(
                submission=submission,
                reviewer=assigned_reviewer,
                decision=rev_decision,
                decision_reason=reason,
                reviewed_at=review_ts if rev_decision in {ReviewDecision.APPROVED, ReviewDecision.CORRECTION_REQUIRED, ReviewDecision.REJECTED} else None,
            )
            ReviewRequest.objects.filter(id=review.id).update(created_at=sub_ts)
            reviews_created += 1

            audit_payloads.append(
                (
                    op_user,
                    RoleCode.PANCHAYAT_OPERATOR,
                    AuditAction.SUBMIT,
                    entity_type,
                    entity_obj.id,
                    {"seed_tag": "DEMO_WF_AUDIT", "wf_tag": wf_tag, "submission_id": str(submission.id)},
                    sub_ts,
                )
            )

            if rev_decision != ReviewDecision.PENDING and assigned_reviewer is not None:
                rev_role = (
                    RoleCode.DISTRICT_REVIEWER
                    if assigned_reviewer in district_reviewers
                    else RoleCode.BLOCK_REVIEWER
                )
                audit_payloads.append(
                    (
                        assigned_reviewer,
                        rev_role,
                        AuditAction.REVIEW_CLAIM,
                        entity_type,
                        entity_obj.id,
                        {"seed_tag": "DEMO_WF_AUDIT", "wf_tag": wf_tag, "review_id": str(review.id)},
                        sub_ts + timedelta(hours=12),
                    )
                )
                decision_action = {
                    ReviewDecision.APPROVED: AuditAction.APPROVE,
                    ReviewDecision.CORRECTION_REQUIRED: AuditAction.REQUEST_CORRECTION,
                    ReviewDecision.REJECTED: AuditAction.REJECT,
                }.get(rev_decision)
                if decision_action:
                    audit_payloads.append(
                        (
                            assigned_reviewer,
                            rev_role,
                            decision_action,
                            entity_type,
                            entity_obj.id,
                            {
                                "seed_tag": "DEMO_WF_AUDIT",
                                "wf_tag": wf_tag,
                                "reason": reason,
                                "label": "Approved – Demo" if rev_decision == ReviewDecision.APPROVED else rev_decision,
                            },
                            review_ts or (sub_ts + timedelta(days=1)),
                        )
                    )

            if ver_status == VerificationStatus.VERIFIED:
                RecordVersion.objects.create(
                    entity_type=entity_type,
                    entity_id=entity_obj.id,
                    version_number=1,
                    data_snapshot=snapshot,
                    verification_status=VerificationStatus.VERIFIED,
                    visibility=VisibilityLevel.DEMO,
                    created_by=reviewer,
                    change_summary=f"Approved – Demo ({wf_tag})",
                )
                versions_created += 1

    # Add Panchayat Profile review requests on the 13 DEMO-VP-* sample Panchayats (never PUBLIC VPs)
    sample_vps = list(
        VillagePanchayat.objects.filter(visibility=VisibilityLevel.DEMO).select_related("block").order_by("lgd_code")
    )
    vp_decisions = [
        (VerificationStatus.VERIFIED, ReviewDecision.APPROVED),
        (VerificationStatus.SUBMITTED, ReviewDecision.PENDING),
        (VerificationStatus.UNDER_REVIEW, ReviewDecision.UNDER_REVIEW),
        (VerificationStatus.CORRECTION_REQUIRED, ReviewDecision.CORRECTION_REQUIRED),
        (VerificationStatus.REJECTED, ReviewDecision.REJECTED),
    ]
    for idx, svp in enumerate(sample_vps):
        sub_note = f"[DEMO-WF-VP-{svp.lgd_code}] Synthetic sample Panchayat profile update review"
        if sub_note in existing_sub_notes:
            continue
        existing_sub_notes.add(sub_note)
        ver_status, rev_decision = vp_decisions[idx % len(vp_decisions)]
        blk_code = svp.block.lgd_code
        blk_ops = operators_by_block.get(blk_code) or []
        op_user = blk_ops[0][0] if blk_ops else demo_users["users"]["demo_panchayat"]
        reviewer = block_reviewers.get(blk_code) or district_reviewers[0]
        if reviewer.id == op_user.id:
            reviewer = district_reviewers[0]
        snap = _build_snapshot(EntityType.VILLAGE_PANCHAYAT, svp)
        sub_ts = now - timedelta(days=rng.randint(3, 45))
        sub = RecordSubmission.objects.create(
            entity_type=EntityType.VILLAGE_PANCHAYAT,
            entity_id=svp.id,
            submitted_by=op_user,
            submission_notes=sub_note,
            current_status=ver_status,
            proposed_visibility=VisibilityLevel.DEMO,
            snapshot_data=snap,
        )
        RecordSubmission.objects.filter(id=sub.id).update(submitted_at=sub_ts)
        submissions_created += 1
        ReviewRequest.objects.create(
            submission=sub,
            reviewer=None if rev_decision == ReviewDecision.PENDING else reviewer,
            decision=rev_decision,
            decision_reason=REVIEW_COMMENT_TEMPLATES[rev_decision][0],
            reviewed_at=(sub_ts + timedelta(days=1))
            if rev_decision in {ReviewDecision.APPROVED, ReviewDecision.CORRECTION_REQUIRED, ReviewDecision.REJECTED}
            else None,
        )
        reviews_created += 1

    # Generate bulk chronological AuditEvents up to ~3,200 total audit logs across seeded DEMO entities
    existing_bulk_count = AuditEvent.objects.filter(
        metadata__seed_tag="DEMO_BULK_AUDIT"
    ).count()
    audits_created = 0
    if existing_bulk_count == 0:
        demo_fac_ids = list(
            PublicFacility.objects.filter(source=demo_source).values_list("id", "panchayat__block__lgd_code")[:1200]
        )
        demo_wrk_ids = list(
            DevelopmentWork.objects.filter(source=demo_source).values_list("id", "panchayat__block__lgd_code")[:900]
        )
        demo_ann_ids = list(
            Announcement.objects.filter(source=demo_source).values_list("id", "panchayat__block__lgd_code")[:600]
        )

        # Workflow events first
        workflow_audits = []
        wf_ts_map: dict = {}
        for actor, role_code, action, e_type, e_id, meta, ts in audit_payloads:
            evt = AuditEvent(
                actor=actor,
                actor_role=role_code,
                action=action,
                entity_type=e_type,
                entity_id=e_id,
                metadata=meta,
            )
            workflow_audits.append((evt, ts))

        for eid, bcode in demo_fac_ids:
            ops = operators_by_block.get(bcode) or []
            op_user = ops[0][0] if ops else demo_users["users"]["demo_panchayat"]
            rev_user = block_reviewers.get(bcode) or district_reviewers[0]
            ts_create = now - timedelta(days=rng.randint(15, 220), hours=rng.randint(1, 22))
            workflow_audits.append(
                (
                    AuditEvent(
                        actor=op_user,
                        actor_role=RoleCode.PANCHAYAT_OPERATOR,
                        action=AuditAction.CREATE,
                        entity_type=EntityType.PUBLIC_FACILITY,
                        entity_id=eid,
                        metadata={"seed_tag": "DEMO_BULK_AUDIT", "summary": AUDIT_DESCRIPTIONS[AuditAction.CREATE]},
                    ),
                    ts_create,
                )
            )
            workflow_audits.append(
                (
                    AuditEvent(
                        actor=rev_user,
                        actor_role=RoleCode.BLOCK_REVIEWER,
                        action=AuditAction.APPROVE,
                        entity_type=EntityType.PUBLIC_FACILITY,
                        entity_id=eid,
                        metadata={"seed_tag": "DEMO_BULK_AUDIT", "summary": AUDIT_DESCRIPTIONS[AuditAction.APPROVE]},
                    ),
                    ts_create + timedelta(days=rng.randint(1, 5)),
                )
            )

        for eid, bcode in demo_wrk_ids:
            ops = operators_by_block.get(bcode) or []
            op_user = ops[0][0] if ops else demo_users["users"]["demo_panchayat"]
            ts_upd = now - timedelta(days=rng.randint(5, 180), hours=rng.randint(1, 22))
            workflow_audits.append(
                (
                    AuditEvent(
                        actor=op_user,
                        actor_role=RoleCode.PANCHAYAT_OPERATOR,
                        action=AuditAction.UPDATE,
                        entity_type=EntityType.DEVELOPMENT_WORK,
                        entity_id=eid,
                        metadata={"seed_tag": "DEMO_BULK_AUDIT", "summary": AUDIT_DESCRIPTIONS[AuditAction.UPDATE]},
                    ),
                    ts_upd,
                )
            )

        for eid, bcode in demo_ann_ids:
            ops = operators_by_block.get(bcode) or []
            op_user = ops[0][0] if ops else demo_users["users"]["demo_panchayat"]
            ts_sub = now - timedelta(days=rng.randint(4, 150), hours=rng.randint(1, 22))
            workflow_audits.append(
                (
                    AuditEvent(
                        actor=op_user,
                        actor_role=RoleCode.PANCHAYAT_OPERATOR,
                        action=AuditAction.SUBMIT,
                        entity_type=EntityType.ANNOUNCEMENT,
                        entity_id=eid,
                        metadata={"seed_tag": "DEMO_BULK_AUDIT", "summary": AUDIT_DESCRIPTIONS[AuditAction.SUBMIT]},
                    ),
                    ts_sub,
                )
            )

        # User admin & login events
        all_demo_users = list(demo_users["users"].values())
        for idx, u in enumerate(all_demo_users):
            workflow_audits.append(
                (
                    AuditEvent(
                        actor=superadmin,
                        actor_role=RoleCode.PLATFORM_ADMIN,
                        action=AuditAction.ROLE_CHANGE,
                        entity_type="User",
                        entity_id=u.id,
                        metadata={"seed_tag": "DEMO_BULK_AUDIT", "username": u.username, "summary": AUDIT_DESCRIPTIONS[AuditAction.ROLE_CHANGE]},
                    ),
                    now - timedelta(days=200 - (idx % 30)),
                )
            )
            workflow_audits.append(
                (
                    AuditEvent(
                        actor=u,
                        actor_role="ADMIN",
                        action=AuditAction.LOGIN,
                        entity_type="User",
                        entity_id=u.id,
                        metadata={"seed_tag": "DEMO_BULK_AUDIT", "summary": AUDIT_DESCRIPTIONS[AuditAction.LOGIN]},
                    ),
                    now - timedelta(days=rng.randint(0, 14), hours=rng.randint(1, 20)),
                )
            )

        objs = [pair[0] for pair in workflow_audits]
        created_objs = AuditEvent.objects.bulk_create(objs, batch_size=500)
        for obj, (_, ts) in zip(created_objs, workflow_audits):
            obj.created_at = ts
            wf_ts_map[obj.id] = ts
        # bulk_update writes SQL directly without calling AuditEvent.save()
        AuditEvent.objects.bulk_update(created_objs, ["created_at"], batch_size=500)
        audits_created = len(created_objs)

    return {
        "submissions_created": submissions_created,
        "reviews_created": reviews_created,
        "versions_created": versions_created,
        "audits_created": audits_created,
        "total_review_requests": ReviewRequest.objects.count(),
        "total_audit_events": AuditEvent.objects.count(),
    }
