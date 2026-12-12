"""Shared backend helpers for jurisdiction scoping, admin CRUD, and entity resolution."""
from uuid import UUID
from django.core.exceptions import PermissionDenied
from django.utils import timezone
from rest_framework import serializers

from apps.civic.models import (
    Announcement,
    DevelopmentWork,
    GovernmentSchemeReference,
    PublicFacility,
)
from apps.core.audit import record_audit_event
from apps.core.models import AuditAction, RoleCode
from apps.core.permissions import get_allowed_panchayat_ids, get_user_role_codes
from apps.governance.models import EntityType, VerificationStatus, VisibilityLevel
from apps.locations.models import DevelopmentBlock, District, VillagePanchayat

ENTITY_MODEL_MAP = {
    EntityType.DISTRICT: District,
    EntityType.DEVELOPMENT_BLOCK: DevelopmentBlock,
    EntityType.VILLAGE_PANCHAYAT: VillagePanchayat,
    EntityType.PUBLIC_FACILITY: PublicFacility,
    EntityType.DEVELOPMENT_WORK: DevelopmentWork,
    EntityType.ANNOUNCEMENT: Announcement,
    EntityType.GOVERNMENT_SCHEME: GovernmentSchemeReference,
}


def resolve_entity_panchayat_id(entity_type: str, entity_id: UUID) -> UUID | None:
    """Resolve the owning VillagePanchayat ID for a target record (None if district/state-level)."""
    model_cls = ENTITY_MODEL_MAP.get(entity_type)
    if model_cls is None:
        return None
    obj = model_cls.objects.filter(id=entity_id).first()
    if obj is None:
        return None
    if entity_type == EntityType.VILLAGE_PANCHAYAT:
        return obj.id
    return getattr(obj, "panchayat_id", None)


def resolve_entity_panchayat_map(pairs: list[tuple[str, UUID]]) -> dict[tuple[str, UUID], UUID | None]:
    """Batch-resolve (entity_type, entity_id) -> panchayat_id without N+1 queries."""
    grouped: dict[str, set[UUID]] = {}
    for etype, eid in pairs:
        if eid is not None and etype in ENTITY_MODEL_MAP:
            grouped.setdefault(etype, set()).add(eid)

    result: dict[tuple[str, UUID], UUID | None] = {}
    for etype, ids in grouped.items():
        if etype == EntityType.VILLAGE_PANCHAYAT:
            existing = VillagePanchayat.objects.filter(id__in=ids).values_list("id", flat=True)
            for pid in existing:
                result[(etype, pid)] = pid
        elif etype in {
            EntityType.PUBLIC_FACILITY,
            EntityType.DEVELOPMENT_WORK,
            EntityType.ANNOUNCEMENT,
        }:
            model_cls = ENTITY_MODEL_MAP[etype]
            for oid, pid in model_cls.objects.filter(id__in=ids).values_list("id", "panchayat_id"):
                result[(etype, oid)] = pid
    return result


def assert_user_can_access_entity(user, entity_type: str, entity_id: UUID) -> object:
    """Ensure the entity exists and falls within the user's active jurisdiction."""
    model_cls = ENTITY_MODEL_MAP.get(entity_type)
    if model_cls is None:
        raise PermissionDenied("Unsupported entity type.")
    obj = model_cls.objects.filter(id=entity_id).first()
    if obj is None:
        raise PermissionDenied("Target record not found or inaccessible.")

    roles = get_user_role_codes(user)
    if RoleCode.PLATFORM_ADMIN in roles:
        return obj

    allowed_panchayats = get_allowed_panchayat_ids(user)
    if entity_type == EntityType.VILLAGE_PANCHAYAT:
        if obj.id not in allowed_panchayats:
            raise PermissionDenied("Outside assigned Panchayat jurisdiction.")
        return obj

    panchayat_id = getattr(obj, "panchayat_id", None)
    if panchayat_id is not None:
        if panchayat_id not in allowed_panchayats:
            raise PermissionDenied("Outside assigned Panchayat jurisdiction.")
        return obj

    if RoleCode.DISTRICT_REVIEWER in roles:
        return obj
    raise PermissionDenied("Outside assigned jurisdiction.")


class JurisdictionScopedRecordMixin:
    """
    Mixin for admin ViewSets managing Panchayat-scoped SourceGovernedModel records.
    Enforces jurisdiction scoping, prevents self-approval, demotes edited verified
    records back to draft, and logs immutable AuditEvent entries.
    """

    audit_entity_type: str = ""
    panchayat_lookup_field: str = "panchayat_id"

    def get_queryset(self):
        allowed_ids = get_allowed_panchayat_ids(self.request.user)
        return self.queryset.filter(**{f"{self.panchayat_lookup_field}__in": allowed_ids})

    def _assert_panchayat_allowed(self, panchayat_id: UUID) -> None:
        if panchayat_id not in get_allowed_panchayat_ids(self.request.user):
            raise PermissionDenied("You are not authorized for this Village Panchayat.")

    def _require_operator_role(self) -> None:
        roles = get_user_role_codes(self.request.user)
        if RoleCode.PANCHAYAT_OPERATOR not in roles:
            raise PermissionDenied("Only Panchayat Operators may create or edit drafts here.")

    def perform_create(self, serializer):
        self._require_operator_role()
        panchayat = serializer.validated_data.get("panchayat")
        if panchayat is None:
            raise serializers.ValidationError({"panchayat": "Village Panchayat is required."})
        self._assert_panchayat_allowed(panchayat.id)

        instance = serializer.save(
            created_by=self.request.user,
            updated_by=self.request.user,
            verification_status=VerificationStatus.DRAFT,
            verified_by=None,
            verified_at=None,
            visibility=VisibilityLevel.INTERNAL,
            retrieved_at=serializer.validated_data.get("retrieved_at") or timezone.now(),
        )
        record_audit_event(
            action=AuditAction.CREATE,
            actor=self.request.user,
            actor_role=",".join(sorted(get_user_role_codes(self.request.user))),
            entity_type=self.audit_entity_type,
            entity_id=instance.id,
            request=self.request,
            metadata={"panchayat_id": str(panchayat.id)},
        )

    def perform_update(self, serializer):
        self._require_operator_role()
        instance = serializer.instance
        target_panchayat_id = (
            instance.id
            if self.audit_entity_type == EntityType.VILLAGE_PANCHAYAT
            else instance.panchayat_id
        )
        self._assert_panchayat_allowed(target_panchayat_id)

        # Any operator edit requires fresh verification before public visibility.
        updated = serializer.save(
            updated_by=self.request.user,
            verification_status=VerificationStatus.DRAFT,
            verified_by=None,
            verified_at=None,
            visibility=(
                VisibilityLevel.DEMO
                if instance.visibility == VisibilityLevel.DEMO
                else VisibilityLevel.INTERNAL
            ),
        )
        record_audit_event(
            action=AuditAction.UPDATE,
            actor=self.request.user,
            actor_role=",".join(sorted(get_user_role_codes(self.request.user))),
            entity_type=self.audit_entity_type,
            entity_id=updated.id,
            request=self.request,
        )
