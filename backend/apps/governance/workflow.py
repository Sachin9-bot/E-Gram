"""Transactional verification workflow, versioning, and separation-of-duties enforcement."""
import json
from django.core.exceptions import PermissionDenied, ValidationError
from django.core.serializers.json import DjangoJSONEncoder
from django.db import transaction
from django.forms.models import model_to_dict
from django.utils import timezone

from apps.core.audit import record_audit_event
from apps.core.models import AuditAction, RoleCode
from apps.core.permissions import get_user_role_codes
from apps.governance.admin_mixins import assert_user_can_access_entity
from apps.governance.models import (
    Attachment,
    RecordSubmission,
    RecordVersion,
    ReviewDecision,
    ReviewRequest,
    SourceType,
    VerificationStatus,
    VisibilityLevel,
)


def serialize_entity_snapshot(instance) -> dict:
    """Create a JSON-safe snapshot dict of a governed model instance."""
    raw = model_to_dict(instance)
    return json.loads(json.dumps(raw, cls=DjangoJSONEncoder))


@transaction.atomic
def submit_record_for_review(
    *,
    user,
    entity_type: str,
    entity_id,
    proposed_visibility: str = VisibilityLevel.PUBLIC,
    submission_notes: str = "",
    request=None,
) -> RecordSubmission:
    """Submit a draft/correction-required record for authorized review."""
    roles = get_user_role_codes(user)
    if RoleCode.PANCHAYAT_OPERATOR not in roles:
        raise PermissionDenied("Only Panchayat Operators can submit records for review.")

    obj = assert_user_can_access_entity(user, entity_type, entity_id)
    if obj.verification_status not in {
        VerificationStatus.DRAFT,
        VerificationStatus.CORRECTION_REQUIRED,
    }:
        raise ValidationError(
            f"Cannot submit record in '{obj.verification_status}' status."
        )

    if obj.source_id is None or obj.retrieved_at is None:
        raise ValidationError(
            "Attach a DataSource and retrieval timestamp before submitting for review."
        )

    if (
        proposed_visibility == VisibilityLevel.PUBLIC
        and obj.source.source_type == SourceType.DEMO_SEED
    ):
        raise ValidationError(
            "Records backed by a DEMO_SEED source cannot be proposed for PUBLIC visibility."
        )

    obj.verification_status = VerificationStatus.SUBMITTED
    obj.updated_by = user
    obj.save()

    snapshot = serialize_entity_snapshot(obj)
    submission = RecordSubmission.objects.create(
        entity_type=entity_type,
        entity_id=obj.id,
        submitted_by=user,
        submission_notes=submission_notes.strip(),
        current_status=VerificationStatus.SUBMITTED,
        proposed_visibility=proposed_visibility,
        snapshot_data=snapshot,
    )
    ReviewRequest.objects.create(
        submission=submission,
        decision=ReviewDecision.PENDING,
    )
    record_audit_event(
        action=AuditAction.SUBMIT,
        actor=user,
        actor_role=",".join(sorted(roles)),
        entity_type=entity_type,
        entity_id=obj.id,
        request=request,
        metadata={
            "submission_id": str(submission.id),
            "proposed_visibility": proposed_visibility,
        },
    )
    return submission


def _assert_reviewer_authority(user, review_request: ReviewRequest) -> object:
    roles = get_user_role_codes(user)
    if RoleCode.PLATFORM_ADMIN in roles and not (
        roles & {RoleCode.BLOCK_REVIEWER, RoleCode.DISTRICT_REVIEWER}
    ):
        raise PermissionDenied(
            "Platform Super Admins do not hold authority to review or approve records."
        )

    if not any(
        assignment.role.can_approve_records
        and assignment.role.code != RoleCode.PLATFORM_ADMIN
        for assignment in user.jurisdictions.filter(is_active=True).select_related("role")
    ):
        raise PermissionDenied("Your role does not have record review authority.")

    submission = review_request.submission
    if submission.submitted_by_id == user.id:
        raise PermissionDenied("Separation of duties: you cannot review your own submission.")

    return assert_user_can_access_entity(
        user, submission.entity_type, submission.entity_id
    )


@transaction.atomic
def claim_review_request(*, user, review_id, request=None) -> ReviewRequest:
    """Assign an open ReviewRequest to the authorized reviewer."""
    review_req = (
        ReviewRequest.objects.select_related("submission")
        .filter(id=review_id)
        .first()
    )
    if review_req is None:
        raise ValidationError("Review request not found.")
    if review_req.decision != ReviewDecision.PENDING:
        raise ValidationError("Only pending reviews can be claimed.")

    obj = _assert_reviewer_authority(user, review_req)

    review_req.reviewer = user
    review_req.decision = ReviewDecision.UNDER_REVIEW
    review_req.save(update_fields=["reviewer", "decision"])

    review_req.submission.current_status = VerificationStatus.UNDER_REVIEW
    review_req.submission.save(update_fields=["current_status"])

    obj.verification_status = VerificationStatus.UNDER_REVIEW
    obj.save(update_fields=["verification_status", "last_updated_at"])

    record_audit_event(
        action=AuditAction.REVIEW_CLAIM,
        actor=user,
        actor_role=",".join(sorted(get_user_role_codes(user))),
        entity_type=review_req.submission.entity_type,
        entity_id=obj.id,
        request=request,
        metadata={"review_request_id": str(review_req.id)},
    )
    return review_req


@transaction.atomic
def decide_review_request(
    *,
    user,
    review_id,
    decision: str,
    reason: str = "",
    approve_public_attachments: bool = False,
    request=None,
) -> ReviewRequest:
    """Approve, request correction, or reject a submitted record with full audit & versioning."""
    review_req = (
        ReviewRequest.objects.select_related("submission")
        .filter(id=review_id)
        .first()
    )
    if review_req is None:
        raise ValidationError("Review request not found.")

    if review_req.decision not in {
        ReviewDecision.PENDING,
        ReviewDecision.UNDER_REVIEW,
    }:
        raise ValidationError("This review request has already been decided.")

    obj = _assert_reviewer_authority(user, review_req)
    cleaned_reason = reason.strip()

    if decision in {
        ReviewDecision.CORRECTION_REQUIRED,
        ReviewDecision.REJECTED,
    } and not cleaned_reason:
        raise ValidationError("A written reason is required for rejection or correction requests.")

    now = timezone.now()
    submission = review_req.submission
    roles = ",".join(sorted(get_user_role_codes(user)))

    review_req.reviewer = user
    review_req.decision = decision
    review_req.decision_reason = cleaned_reason
    review_req.reviewed_at = now
    review_req.save()

    if decision == ReviewDecision.APPROVED:
        target_visibility = submission.proposed_visibility
        if (
            target_visibility == VisibilityLevel.PUBLIC
            and obj.source
            and obj.source.source_type == SourceType.DEMO_SEED
        ):
            target_visibility = VisibilityLevel.DEMO

        obj.verification_status = VerificationStatus.VERIFIED
        obj.visibility = target_visibility
        obj.verified_by = user
        obj.verified_at = now
        obj.full_clean()
        obj.save()

        if approve_public_attachments and target_visibility == VisibilityLevel.PUBLIC:
            Attachment.objects.filter(
                entity_type=submission.entity_type,
                entity_id=obj.id,
            ).update(is_public_approved=True)

        submission.current_status = VerificationStatus.VERIFIED
        submission.save(update_fields=["current_status"])

        last_version = (
            RecordVersion.objects.filter(
                entity_type=submission.entity_type, entity_id=obj.id
            )
            .order_by("-version_number")
            .first()
        )
        next_num = (last_version.version_number + 1) if last_version else 1
        RecordVersion.objects.create(
            entity_type=submission.entity_type,
            entity_id=obj.id,
            version_number=next_num,
            data_snapshot=serialize_entity_snapshot(obj),
            verification_status=obj.verification_status,
            visibility=obj.visibility,
            created_by=user,
            change_summary=cleaned_reason or "Approved by reviewer",
        )
        audit_action = AuditAction.APPROVE
    elif decision == ReviewDecision.CORRECTION_REQUIRED:
        obj.verification_status = VerificationStatus.CORRECTION_REQUIRED
        obj.save(update_fields=["verification_status", "last_updated_at"])
        submission.current_status = VerificationStatus.CORRECTION_REQUIRED
        submission.save(update_fields=["current_status"])
        audit_action = AuditAction.REQUEST_CORRECTION
    else:
        obj.verification_status = VerificationStatus.REJECTED
        obj.save(update_fields=["verification_status", "last_updated_at"])
        submission.current_status = VerificationStatus.REJECTED
        submission.save(update_fields=["current_status"])
        audit_action = AuditAction.REJECT

    record_audit_event(
        action=audit_action,
        actor=user,
        actor_role=roles,
        entity_type=submission.entity_type,
        entity_id=obj.id,
        request=request,
        metadata={
            "review_request_id": str(review_req.id),
            "decision": decision,
            "reason": cleaned_reason,
        },
    )
    return review_req
