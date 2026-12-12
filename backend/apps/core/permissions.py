"""Role-based and jurisdiction-based authorization helpers."""
from uuid import UUID
from rest_framework.permissions import BasePermission
from apps.core.models import JurisdictionAssignment, RoleCode, ScopeLevel
from apps.locations.models import DevelopmentBlock, VillagePanchayat


def get_active_assignments(user) -> list[JurisdictionAssignment]:
    """Return active jurisdiction assignments for an authenticated user."""
    if not user or not user.is_authenticated:
        return []
    return list(
        JurisdictionAssignment.objects.filter(user=user, is_active=True).select_related(
            "role", "district", "block", "panchayat"
        )
    )


def get_user_role_codes(user) -> set[str]:
    """Return active role codes held by the user."""
    return {assignment.role.code for assignment in get_active_assignments(user)}


def get_allowed_block_ids(user) -> set[UUID]:
    """Return all DevelopmentBlock IDs within the user's assigned jurisdictions."""
    assignments = get_active_assignments(user)
    block_ids: set[UUID] = set()
    district_ids: set[UUID] = set()
    for assignment in assignments:
        if assignment.scope_level == ScopeLevel.BLOCK and assignment.block_id:
            block_ids.add(assignment.block_id)
        elif assignment.scope_level == ScopeLevel.DISTRICT and assignment.district_id:
            district_ids.add(assignment.district_id)

    if district_ids:
        block_ids.update(
            DevelopmentBlock.objects.filter(district_id__in=district_ids).values_list(
                "id", flat=True
            )
        )
    return block_ids


def get_allowed_panchayat_ids(user) -> set[UUID]:
    """Return all VillagePanchayat IDs within the user's assigned jurisdictions."""
    assignments = get_active_assignments(user)
    panchayat_ids: set[UUID] = set()
    block_ids: set[UUID] = set()
    district_ids: set[UUID] = set()

    for assignment in assignments:
        if assignment.scope_level == ScopeLevel.PANCHAYAT and assignment.panchayat_id:
            panchayat_ids.add(assignment.panchayat_id)
        elif assignment.scope_level == ScopeLevel.BLOCK and assignment.block_id:
            block_ids.add(assignment.block_id)
        elif assignment.scope_level == ScopeLevel.DISTRICT and assignment.district_id:
            district_ids.add(assignment.district_id)

    if block_ids:
        panchayat_ids.update(
            VillagePanchayat.objects.filter(block_id__in=block_ids).values_list(
                "id", flat=True
            )
        )
    if district_ids:
        panchayat_ids.update(
            VillagePanchayat.objects.filter(block__district_id__in=district_ids).values_list(
                "id", flat=True
            )
        )
    return panchayat_ids


class HasAnyAdminRole(BasePermission):
    """Allows access only to authenticated users with at least one active jurisdiction role."""

    def has_permission(self, request, view) -> bool:
        return bool(get_active_assignments(request.user))


class IsPlatformAdmin(BasePermission):
    """Allows access strictly to users holding active PLATFORM_ADMIN assignment."""

    def has_permission(self, request, view) -> bool:
        return RoleCode.PLATFORM_ADMIN in get_user_role_codes(request.user)


class CanApproveRecords(BasePermission):
    """Allows record review/approval only for roles with explicit approval authority."""

    def has_permission(self, request, view) -> bool:
        assignments = get_active_assignments(request.user)
        return any(
            assignment.role.can_approve_records
            and assignment.role.code != RoleCode.PLATFORM_ADMIN
            for assignment in assignments
        )
