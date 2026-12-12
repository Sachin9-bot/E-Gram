"""Model constraints, governance validation, and session auth API tests."""
import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.utils import timezone
from rest_framework.test import APIClient

from apps.core.models import (
    AuditAction,
    AuditEvent,
    JurisdictionAssignment,
    Role,
    RoleCode,
    ScopeLevel,
    User,
)
from apps.governance.models import DataSource, SourceType, VerificationStatus, VisibilityLevel
from apps.locations.models import DevelopmentBlock, District, State, VillagePanchayat


@pytest.mark.django_db
def test_platform_admin_role_cannot_approve_records():
    role = Role(
        code=RoleCode.PLATFORM_ADMIN,
        name="Platform Super Admin",
        can_approve_records=True,
    )
    with pytest.raises(ValidationError):
        role.full_clean()
    with pytest.raises(IntegrityError):
        role.save()


@pytest.mark.django_db
def test_audit_event_is_immutable():
    event = AuditEvent.objects.create(action=AuditAction.LOGIN, entity_type="USER")
    event.actor_role = "TAMPERED"
    with pytest.raises(ValidationError):
        event.save()
    with pytest.raises(ValidationError):
        event.delete()


@pytest.mark.django_db
def test_demo_source_cannot_be_marked_public_verified():
    user = User.objects.create_user(username="rev", email="rev@example.com", full_name="Reviewer")
    demo_src = DataSource.objects.create(
        name="Demo Source",
        publisher="Demo",
        source_type=SourceType.DEMO_SEED,
    )
    state = State.objects.create(lgd_code="33", name_en="Tamil Nadu")
    district = District(
        state=state,
        lgd_code="612",
        name_en="Krishnagiri",
        source=demo_src,
        retrieved_at=timezone.now(),
        verification_status=VerificationStatus.VERIFIED,
        verified_by=user,
        verified_at=timezone.now(),
        visibility=VisibilityLevel.PUBLIC,
    )
    with pytest.raises(ValidationError):
        district.full_clean()


@pytest.mark.django_db
def test_jurisdiction_scope_constraint_requires_exact_target():
    user = User.objects.create_user(username="op", email="op@example.com", full_name="Operator")
    role = Role.objects.create(code=RoleCode.PANCHAYAT_OPERATOR, name="Operator")
    state = State.objects.create(lgd_code="33", name_en="Tamil Nadu")
    district = District.objects.create(state=state, lgd_code="612", name_en="Krishnagiri")
    block = DevelopmentBlock.objects.create(district=district, lgd_code="B1", name_en="Bargur")

    bad_assignment = JurisdictionAssignment(
        user=user,
        role=role,
        scope_level=ScopeLevel.PANCHAYAT,
        block=block,
    )
    with pytest.raises(ValidationError):
        bad_assignment.full_clean()


@pytest.mark.django_db
def test_session_auth_login_me_logout_flow():
    user = User.objects.create_user(
        username="panchayat_op",
        email="op@egram.local",
        full_name="Test Operator",
        password="StrongPassword#2026",
    )
    role = Role.objects.create(code=RoleCode.PANCHAYAT_OPERATOR, name="Panchayat Operator")
    state = State.objects.create(lgd_code="33", name_en="Tamil Nadu")
    district = District.objects.create(state=state, lgd_code="612", name_en="Krishnagiri")
    block = DevelopmentBlock.objects.create(district=district, lgd_code="B1", name_en="Bargur")
    vp = VillagePanchayat.objects.create(block=block, lgd_code="VP1", name_en="Sample VP")
    JurisdictionAssignment.objects.create(
        user=user,
        role=role,
        scope_level=ScopeLevel.PANCHAYAT,
        panchayat=vp,
    )

    client = APIClient()
    assert client.get("/api/v1/auth/me/").status_code == 403

    csrf_res = client.get("/api/v1/auth/csrf/")
    assert csrf_res.status_code == 200

    login_res = client.post(
        "/api/v1/auth/login/",
        {"username": "panchayat_op", "password": "StrongPassword#2026"},
        format="json",
    )
    assert login_res.status_code == 200
    assert login_res.json()["roles"] == [RoleCode.PANCHAYAT_OPERATOR]

    me_res = client.get("/api/v1/auth/me/")
    assert me_res.status_code == 200
    assert len(me_res.json()["jurisdictions"]) == 1

    logout_res = client.post("/api/v1/auth/logout/")
    assert logout_res.status_code == 200
    assert client.get("/api/v1/auth/me/").status_code == 403
    assert AuditEvent.objects.filter(action=AuditAction.LOGIN).count() == 1
    assert AuditEvent.objects.filter(action=AuditAction.LOGOUT).count() == 1
