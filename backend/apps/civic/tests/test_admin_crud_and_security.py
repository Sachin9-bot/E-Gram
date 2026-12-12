"""Security & functional tests for jurisdiction-scoped admin CRUD and private file uploads."""
import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework.test import APIClient

from apps.civic.models import FacilityCategory, PublicFacility
from apps.core.models import (
    AuditAction,
    AuditEvent,
    JurisdictionAssignment,
    Role,
    RoleCode,
    ScopeLevel,
    User,
)
from apps.governance.models import (
    DataSource,
    EntityType,
    SourceType,
    VerificationStatus,
    VisibilityLevel,
)
from apps.locations.models import DevelopmentBlock, District, State, VillagePanchayat


@pytest.fixture
def admin_security_fixture(db, tmp_path, settings):
    settings.PRIVATE_STORAGE_ROOT = tmp_path
    now = timezone.now()

    op_role = Role.objects.create(code=RoleCode.PANCHAYAT_OPERATOR, name="Operator")
    block_role = Role.objects.create(
        code=RoleCode.BLOCK_REVIEWER, name="Block Reviewer", can_approve_records=True
    )

    op_a = User.objects.create_user(
        username="op_a", email="opa@egram.local", full_name="Op A", password="StrongPassword#1"
    )
    op_b = User.objects.create_user(
        username="op_b", email="opb@egram.local", full_name="Op B", password="StrongPassword#1"
    )
    blk_rev = User.objects.create_user(
        username="blk_rev", email="blk@egram.local", full_name="Block Rev", password="StrongPassword#1"
    )

    state = State.objects.create(lgd_code="33", name_en="Tamil Nadu")
    src = DataSource.objects.create(
        name="Field Source", publisher="DRDA", source_type=SourceType.FIELD_RECORD
    )
    district = District.objects.create(state=state, lgd_code="612", name_en="Krishnagiri")
    blk_1 = DevelopmentBlock.objects.create(district=district, lgd_code="BLK-1", name_en="Bargur")
    blk_2 = DevelopmentBlock.objects.create(district=district, lgd_code="BLK-2", name_en="Hosur")

    vp_a = VillagePanchayat.objects.create(block=blk_1, lgd_code="VP-A", name_en="VP A")
    vp_b = VillagePanchayat.objects.create(block=blk_2, lgd_code="VP-B", name_en="VP B")

    JurisdictionAssignment.objects.create(
        user=op_a, role=op_role, scope_level=ScopeLevel.PANCHAYAT, panchayat=vp_a
    )
    JurisdictionAssignment.objects.create(
        user=op_b, role=op_role, scope_level=ScopeLevel.PANCHAYAT, panchayat=vp_b
    )
    JurisdictionAssignment.objects.create(
        user=blk_rev, role=block_role, scope_level=ScopeLevel.BLOCK, block=blk_1
    )

    cat = FacilityCategory.objects.create(slug="water", name_en="Water")
    fac_b = PublicFacility.objects.create(
        panchayat=vp_b,
        category=cat,
        name_en="VP B Tank",
        source=src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=blk_rev,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    return {
        "op_a": op_a,
        "op_b": op_b,
        "blk_rev": blk_rev,
        "vp_a": vp_a,
        "vp_b": vp_b,
        "cat": cat,
        "src": src,
        "fac_b": fac_b,
    }


@pytest.mark.django_db
def test_operator_cannot_access_or_edit_outside_jurisdiction_idor(admin_security_fixture):
    client = APIClient()
    client.force_authenticate(user=admin_security_fixture["op_a"])

    # Listing only returns op_a's panchayat
    vp_list = client.get("/api/v1/admin/panchayats/")
    assert vp_list.status_code == 200
    assert [v["lgd_code"] for v in vp_list.json()] == ["VP-A"]

    # Attempting to retrieve or update VP B returns 404 (not in queryset)
    assert (
        client.get(f"/api/v1/admin/panchayats/{admin_security_fixture['vp_b'].id}/").status_code
        == 404
    )
    assert (
        client.patch(
            f"/api/v1/admin/facilities/{admin_security_fixture['fac_b'].id}/",
            {"name_en": "Hijacked"},
            format="json",
        ).status_code
        == 404
    )

    # Attempting to create a facility inside VP B returns 403
    create_b = client.post(
        "/api/v1/admin/facilities/",
        {
            "panchayat": str(admin_security_fixture["vp_b"].id),
            "category": str(admin_security_fixture["cat"].id),
            "name_en": "Unauthorized Facility",
            "source": str(admin_security_fixture["src"].id),
        },
        format="json",
    )
    assert create_b.status_code == 403


@pytest.mark.django_db
def test_operator_cannot_self_verify_and_edit_demotes_verified_record(admin_security_fixture):
    client = APIClient()
    client.force_authenticate(user=admin_security_fixture["op_a"])

    # Even if client sends verification_status='verified' & visibility='PUBLIC', server enforces draft/INTERNAL
    res = client.post(
        "/api/v1/admin/facilities/",
        {
            "panchayat": str(admin_security_fixture["vp_a"].id),
            "category": str(admin_security_fixture["cat"].id),
            "name_en": "New Ward Borewell",
            "source": str(admin_security_fixture["src"].id),
            "verification_status": "verified",
            "visibility": "PUBLIC",
        },
        format="json",
    )
    assert res.status_code == 201
    body = res.json()
    assert body["verification_status"] == VerificationStatus.DRAFT
    assert body["visibility"] == VisibilityLevel.INTERNAL
    assert AuditEvent.objects.filter(action=AuditAction.CREATE, entity_id=body["id"]).exists()

    # Block reviewer cannot create operator drafts here
    client.force_authenticate(user=admin_security_fixture["blk_rev"])
    blk_post = client.post(
        "/api/v1/admin/facilities/",
        {
            "panchayat": str(admin_security_fixture["vp_a"].id),
            "category": str(admin_security_fixture["cat"].id),
            "name_en": "Reviewer Bypass",
        },
        format="json",
    )
    assert blk_post.status_code == 403


@pytest.mark.django_db
def test_attachment_upload_validates_extension_magic_bytes_and_idor(admin_security_fixture):
    client = APIClient()
    client.force_authenticate(user=admin_security_fixture["op_a"])

    # Create a facility in VP A
    fac_res = client.post(
        "/api/v1/admin/facilities/",
        {
            "panchayat": str(admin_security_fixture["vp_a"].id),
            "category": str(admin_security_fixture["cat"].id),
            "name_en": "Tank with Doc",
            "source": str(admin_security_fixture["src"].id),
        },
        format="json",
    )
    fac_id = fac_res.json()["id"]

    # Spoofed HTML bytes disguised as .pdf must fail MIME inspection
    spoofed = SimpleUploadedFile("fake.pdf", b"<html><script>alert(1)</script></html>", content_type="application/pdf")
    bad_res = client.post(
        "/api/v1/admin/attachments/",
        {"entity_type": EntityType.PUBLIC_FACILITY, "entity_id": fac_id, "file": spoofed},
        format="multipart",
    )
    assert bad_res.status_code == 400
    assert bad_res.json()["error"]["code"] == "mime_mismatch"

    # Disallowed extension .exe must fail
    exe_file = SimpleUploadedFile("run.exe", b"MZ\x90\x00", content_type="application/octet-stream")
    exe_res = client.post(
        "/api/v1/admin/attachments/",
        {"entity_type": EntityType.PUBLIC_FACILITY, "entity_id": fac_id, "file": exe_file},
        format="multipart",
    )
    assert exe_res.status_code == 400

    # Valid minimal PDF bytes succeed
    valid_pdf = SimpleUploadedFile("report.pdf", b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF", content_type="application/pdf")
    ok_res = client.post(
        "/api/v1/admin/attachments/",
        {"entity_type": EntityType.PUBLIC_FACILITY, "entity_id": fac_id, "file": valid_pdf},
        format="multipart",
    )
    assert ok_res.status_code == 201
    att_id = ok_res.json()["id"]
    assert ok_res.json()["is_public_approved"] is False

    # Operator B cannot download Operator A's private attachment
    client.force_authenticate(user=admin_security_fixture["op_b"])
    idor_dl = client.get(f"/api/v1/admin/attachments/{att_id}/download/")
    assert idor_dl.status_code == 403

    # Operator A can download their own attachment with nosniff
    client.force_authenticate(user=admin_security_fixture["op_a"])
    ok_dl = client.get(f"/api/v1/admin/attachments/{att_id}/download/")
    assert ok_dl.status_code == 200
    assert ok_dl["X-Content-Type-Options"] == "nosniff"
