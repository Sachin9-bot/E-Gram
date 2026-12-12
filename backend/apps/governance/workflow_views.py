"""Workflow submission, reviewer queue, version history, and audit log REST views."""
import uuid
from django.core.exceptions import PermissionDenied, ValidationError as DjangoValidationError
from drf_spectacular.utils import extend_schema
from rest_framework import generics, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.models import AuditEvent, RoleCode
from apps.core.permissions import (
    CanApproveRecords,
    HasAnyAdminRole,
    get_allowed_panchayat_ids,
    get_user_role_codes,
)
from apps.governance.admin_mixins import (
    assert_user_can_access_entity,
    resolve_entity_panchayat_map,
)
from apps.governance.models import (
    EntityType,
    RecordSubmission,
    RecordVersion,
    ReviewDecision,
    ReviewRequest,
    VisibilityLevel,
)
from apps.governance.workflow import (
    claim_review_request,
    decide_review_request,
    submit_record_for_review,
)


class SubmitRecordSerializer(serializers.Serializer):
    proposed_visibility = serializers.ChoiceField(
        choices=VisibilityLevel.choices, default=VisibilityLevel.PUBLIC
    )
    submission_notes = serializers.CharField(required=False, allow_blank=True, default="")


class ReviewDecisionSerializer(serializers.Serializer):
    reason = serializers.CharField(required=False, allow_blank=True, default="")
    approve_public_attachments = serializers.BooleanField(required=False, default=False)


class RecordSubmissionSerializer(serializers.ModelSerializer):
    submitted_by_username = serializers.CharField(
        source="submitted_by.username", read_only=True
    )

    class Meta:
        model = RecordSubmission
        fields = [
            "id",
            "entity_type",
            "entity_id",
            "submitted_by_username",
            "submitted_at",
            "submission_notes",
            "current_status",
            "proposed_visibility",
            "snapshot_data",
        ]


class ReviewRequestSerializer(serializers.ModelSerializer):
    submission = RecordSubmissionSerializer(read_only=True)
    reviewer_username = serializers.CharField(
        source="reviewer.username", read_only=True, allow_null=True
    )

    class Meta:
        model = ReviewRequest
        fields = [
            "id",
            "submission",
            "reviewer_username",
            "decision",
            "decision_reason",
            "reviewed_at",
            "created_at",
        ]


class RecordVersionSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(
        source="created_by.username", read_only=True, allow_null=True
    )

    class Meta:
        model = RecordVersion
        fields = [
            "id",
            "entity_type",
            "entity_id",
            "version_number",
            "data_snapshot",
            "verification_status",
            "visibility",
            "created_by_username",
            "created_at",
            "change_summary",
        ]


class AuditEventSerializer(serializers.ModelSerializer):
    actor_username = serializers.CharField(
        source="actor.username", read_only=True, allow_null=True
    )

    class Meta:
        model = AuditEvent
        fields = [
            "id",
            "actor_username",
            "actor_role",
            "action",
            "entity_type",
            "entity_id",
            "metadata",
            "created_at",
        ]


def _handle_workflow_errors(fn):
    try:
        return fn()
    except PermissionDenied as exc:
        return Response(
            {"error": {"code": "permission_denied", "message": str(exc), "details": None}},
            status=status.HTTP_403_FORBIDDEN,
        )
    except DjangoValidationError as exc:
        msg = "; ".join(exc.messages) if hasattr(exc, "messages") else str(exc)
        return Response(
            {"error": {"code": "validation_error", "message": msg, "details": None}},
            status=status.HTTP_400_BAD_REQUEST,
        )


class SubmitRecordView(APIView):
    """Submit a draft or correction-required record for review."""

    permission_classes = [HasAnyAdminRole]
    serializer_class = SubmitRecordSerializer

    @extend_schema(
        summary="Submit record for verification",
        tags=["Admin Workflow"],
        request=SubmitRecordSerializer,
        responses={201: RecordSubmissionSerializer},
    )
    def post(self, request, entity_type: str, id: uuid.UUID):
        if entity_type not in EntityType.values:
            return Response(
                {"error": {"code": "invalid_entity_type", "message": "Unsupported entity type.", "details": None}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = SubmitRecordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        def _run():
            sub = submit_record_for_review(
                user=request.user,
                entity_type=entity_type,
                entity_id=id,
                proposed_visibility=serializer.validated_data["proposed_visibility"],
                submission_notes=serializer.validated_data["submission_notes"],
                request=request,
            )
            return Response(RecordSubmissionSerializer(sub).data, status=status.HTTP_201_CREATED)

        return _handle_workflow_errors(_run)


@extend_schema(tags=["Admin Workflow"])
class ReviewQueueListView(generics.ListAPIView):
    """List review requests scoped strictly to the reviewer's assigned jurisdiction."""

    permission_classes = [HasAnyAdminRole, CanApproveRecords]
    serializer_class = ReviewRequestSerializer
    filterset_fields = ["decision"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ReviewRequest.objects.none()
        roles = get_user_role_codes(self.request.user)
        qs = ReviewRequest.objects.select_related(
            "submission", "submission__submitted_by", "reviewer"
        ).order_by("-created_at")

        decision = self.request.query_params.get("decision", "").strip()
        if decision:
            qs = qs.filter(decision=decision)

        if RoleCode.DISTRICT_REVIEWER in roles:
            return qs

        allowed_panchayats = get_allowed_panchayat_ids(self.request.user)
        rows = list(qs.values_list("id", "submission__entity_type", "submission__entity_id"))
        panchayat_map = resolve_entity_panchayat_map([(et, eid) for _, et, eid in rows])
        matching_ids = [
            rid
            for rid, et, eid in rows
            if panchayat_map.get((et, eid)) in allowed_panchayats
        ]
        return qs.filter(id__in=matching_ids)


class ReviewClaimView(APIView):
    permission_classes = [HasAnyAdminRole, CanApproveRecords]
    serializer_class = ReviewRequestSerializer

    @extend_schema(
        summary="Claim a pending review request",
        tags=["Admin Workflow"],
        request=None,
        responses={200: ReviewRequestSerializer},
    )
    def post(self, request, id: uuid.UUID):
        def _run():
            rev = claim_review_request(user=request.user, review_id=id, request=request)
            return Response(ReviewRequestSerializer(rev).data)

        return _handle_workflow_errors(_run)


class ReviewDecideView(APIView):
    """Parameterized view handling approve, request-correction, and reject transitions."""

    permission_classes = [HasAnyAdminRole, CanApproveRecords]
    serializer_class = ReviewDecisionSerializer
    target_decision: str = ReviewDecision.APPROVED

    @extend_schema(
        summary="Decide on a review request",
        tags=["Admin Workflow"],
        request=ReviewDecisionSerializer,
        responses={200: ReviewRequestSerializer},
    )
    def post(self, request, id: uuid.UUID):
        serializer = ReviewDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        def _run():
            rev = decide_review_request(
                user=request.user,
                review_id=id,
                decision=self.target_decision,
                reason=serializer.validated_data["reason"],
                approve_public_attachments=serializer.validated_data[
                    "approve_public_attachments"
                ],
                request=request,
            )
            return Response(ReviewRequestSerializer(rev).data)

        return _handle_workflow_errors(_run)


class RecordVersionListView(APIView):
    permission_classes = [HasAnyAdminRole]
    serializer_class = RecordVersionSerializer

    @extend_schema(
        summary="List retained approved versions for a record",
        tags=["Admin Workflow"],
        responses={200: RecordVersionSerializer(many=True)},
    )
    def get(self, request, entity_type: str, id: uuid.UUID):
        def _run():
            assert_user_can_access_entity(request.user, entity_type, id)
            versions = RecordVersion.objects.filter(
                entity_type=entity_type, entity_id=id
            ).select_related("created_by")
            return Response(RecordVersionSerializer(versions, many=True).data)

        return _handle_workflow_errors(_run)


@extend_schema(tags=["Admin Workflow"])
class AuditEventListView(generics.ListAPIView):
    """Read-only audit event stream scoped by role and jurisdiction."""

    permission_classes = [HasAnyAdminRole]
    serializer_class = AuditEventSerializer
    filterset_fields = ["action", "entity_type"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return AuditEvent.objects.none()
        roles = get_user_role_codes(self.request.user)
        qs = AuditEvent.objects.select_related("actor").order_by("-created_at")
        if roles & {RoleCode.PLATFORM_ADMIN, RoleCode.DISTRICT_REVIEWER}:
            return qs

        allowed_panchayats = get_allowed_panchayat_ids(self.request.user)
        recent = list(qs[:500].values_list("id", "actor_id", "entity_type", "entity_id"))
        panchayat_map = resolve_entity_panchayat_map(
            [(et, eid) for _, _, et, eid in recent if eid and et in EntityType.values]
        )
        allowed_ids = []
        for ev_id, actor_id, et, eid in recent:
            if actor_id == self.request.user.id:
                allowed_ids.append(ev_id)
                continue
            if eid and et in EntityType.values and panchayat_map.get((et, eid)) in allowed_panchayats:
                allowed_ids.append(ev_id)
        return qs.filter(id__in=allowed_ids)
