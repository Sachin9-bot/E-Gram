"""Tests for record verification workflow, separation of duties, versioning, audit, and CSV import."""
import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone
from rest_framework.test import APIClient

from apps.civic.models import FacilityCategory, PublicFacility
from apps.core.models import (
    AppConfig,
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
    RecordVersion,
    SourceType,
    VerificationStatus,
    VisibilityLevel,
)
from apps.locations.models import DevelopmentBlock, District, State, VillagePanchayat


@pytest.fixture
def workflow_fixture(db):
    now = timezone.now()
    op_role = Role.objects.create(code=RoleCode.PANCHAYAT_OPERATOR, name="Operator")
    blk_role = Role.objects.create(
        code=RoleCode.BLOCK_REVIEWER, name="Block Reviewer", can_approve_records=True
    )
    adm_role = Role.objects.create(
        code=RoleCode.PLATFORM_ADMIN, name="Platform Admin", can_approve_records=False
    )

    op = User.objects.create_user(username="wf_op", email="op@wf.local", full_name="Op")
    rev = User.objects.create_user(username="wf_rev", email="rev@wf.local", full_name="Rev")
    other_rev = User.objects.create_user(
        username="wf_other_rev", email="orev@wf.local", full_name="Other Rev"
    )
    superadmin = User.objects.create_user(
        username="wf_admin", email="adm@wf.local", full_name="Admin"
    )

    state = State.objects.create(lgd_code="33", name_en="Tamil Nadu")
    official_src = DataSource.objects.create(
        name="TNRD WF", publisher="TNRD", source_type=SourceType.OFFICIAL_PORTAL, reuse_permitted=True
    )
    district = District.objects.create(state=state, lgd_code="612", name_en="Krishnagiri")
    blk1 = DevelopmentBlock.objects.create(district=district, lgd_code="BLK-WF-1", name_en="Bargur")
    blk2 = DevelopmentBlock.objects.create(district=district, lgd_code="BLK-WF-2", name_en="Hosur")
    vp1 = VillagePanchayat.objects.create(
        block=blk1,
        lgd_code="VP-WF-1",
        name_en="Sample VP 1",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=rev,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    cat = FacilityCategory.objects.create(slug="water", name_en="Water")

    JurisdictionAssignment.objects.create(
        user=op, role=op_role, scope_level=ScopeLevel.PANCHAYAT, panchayat=vp1
    )
    JurisdictionAssignment.objects.create(
        user=rev, role=blk_role, scope_level=ScopeLevel.BLOCK, block=blk1
    )
    JurisdictionAssignment.objects.create(
        user=other_rev, role=blk_role, scope_level=ScopeLevel.BLOCK, block=blk2
    )
    JurisdictionAssignment.objects.create(
        user=superadmin, role=adm_role, scope_level=ScopeLevel.DISTRICT, district=district
    )
    AppConfig.objects.create(key="stale_record_days", value={"days": 90})

    return {
        "op": op,
        "rev": rev,
        "other_rev": other_rev,
        "superadmin": superadmin,
        "vp1": vp1,
        "cat": cat,
        "official_src": official_src,
        "blk1": blk1,
    }


@pytest.mark.django_db
def test_full_submission_correction_approval_and_public_publish_flow(workflow_fixture):
    client = APIClient()
    client.force_authenticate(user=workflow_fixture["op"])

    # 1. Create draft facility
    create_res = client.post(
        "/api/v1/admin/facilities/",
        {
            "panchayat": str(workflow_fixture["vp1"].id),
            "category": str(workflow_fixture["cat"].id),
            "name_en": "Ward 3 Handpump",
            "source": str(workflow_fixture["official_src"].id),
        },
        format="json",
    )
    assert create_res.status_code == 201
    fac_id = create_res.json()["id"]

    # Not visible on public API yet
    assert client.get("/api/v1/public/facilities/").json()["count"] == 0

    # 2. Submit for review
    sub_res = client.post(
        f"/api/v1/admin/records/{EntityType.PUBLIC_FACILITY}/{fac_id}/submit/",
        {"proposed_visibility": "PUBLIC", "submission_notes": "Initial record"},
        format="json",
    )
    assert sub_res.status_code == 201

    # 3. Platform Super Admin MUST be blocked from approving records
    client.force_authenticate(user=workflow_fixture["superadmin"])
    assert client.get("/api/v1/admin/reviews/").status_code == 403

    # 4. Out-of-jurisdiction reviewer sees empty queue & cannot approve
    client.force_authenticate(user=workflow_fixture["other_rev"])
    assert client.get("/api/v1/admin/reviews/").json()["count"] == 0

    # 5. Authorized Block Reviewer claims & requests correction (reason mandatory)
    client.force_authenticate(user=workflow_fixture["rev"])
    queue = client.get("/api/v1/admin/reviews/?decision=pending").json()["results"]
    assert len(queue) == 1
    review_id = queue[0]["id"]

    assert client.post(f"/api/v1/admin/reviews/{review_id}/claim/").status_code == 200
    assert (
        client.post(
            f"/api/v1/admin/reviews/{review_id}/request-correction/",
            {"reason": ""},
            format="json",
        ).status_code
        == 400
    )
    corr_res = client.post(
        f"/api/v1/admin/reviews/{review_id}/request-correction/",
        {"reason": "Add ward details"},
        format="json",
    )
    assert corr_res.status_code == 200
    assert PublicFacility.objects.get(id=fac_id).verification_status == VerificationStatus.CORRECTION_REQUIRED

    # 6. Operator edits and resubmits, Reviewer approves -> RecordVersion v1 & visible publicly
    client.force_authenticate(user=workflow_fixture["op"])
    client.patch(
        f"/api/v1/admin/facilities/{fac_id}/",
        {"location_text": "Ward 3 Main Road"},
        format="json",
    )
    client.post(
        f"/api/v1/admin/records/{EntityType.PUBLIC_FACILITY}/{fac_id}/submit/",
        {"proposed_visibility": "PUBLIC", "submission_notes": "Added ward"},
        format="json",
    )

    client.force_authenticate(user=workflow_fixture["rev"])
    new_rev_id = client.get("/api/v1/admin/reviews/?decision=pending").json()["results"][0]["id"]
    app_res = client.post(
        f"/api/v1/admin/reviews/{new_rev_id}/approve/",
        {"reason": "Verified against field register"},
        format="json",
    )
    assert app_res.status_code == 200
    assert RecordVersion.objects.filter(entity_id=fac_id, version_number=1).exists()
    assert AuditEvent.objects.filter(action=AuditAction.APPROVE, entity_id=fac_id).exists()

    # Now publicly visible!
    pub_list = APIClient().get("/api/v1/public/facilities/").json()["results"]
    assert [f["id"] for f in pub_list] == [fac_id]


@pytest.mark.django_db
def test_csv_import_validation_report_and_draft_creation(workflow_fixture):
    client = APIClient()
    client.force_authenticate(user=workflow_fixture["superadmin"])

    bad_csv = SimpleUploadedFile(
        "bad.csv",
        b"block_lgd_code,lgd_code,name_en,name_ta\nUNKNOWN-BLK,VP-99,Test VP,\n",
        content_type="text/csv",
    )
    dry_res = client.post(
        "/api/v1/admin/imports/csv/",
        {
            "import_type": "panchayats",
            "source": str(workflow_fixture["official_src"].id),
            "visibility": "INTERNAL",
            "dry_run": "true",
            "file": bad_csv,
        },
        format="multipart",
    )
    assert dry_res.status_code == 200
    assert dry_res.json()["error_rows"] == 1
    assert dry_res.json()["committed"] is False

    good_csv = SimpleUploadedFile(
        "good.csv",
        b"block_lgd_code,lgd_code,name_en,name_ta\nBLK-WF-1,VP-IMP-1,Imported VP,\n",
        content_type="text/csv",
    )
    commit_res = client.post(
        "/api/v1/admin/imports/csv/",
        {
            "import_type": "panchayats",
            "source": str(workflow_fixture["official_src"].id),
            "visibility": "INTERNAL",
            "dry_run": "false",
            "file": good_csv,
        },
        format="multipart",
    )
    assert commit_res.status_code == 200
    assert commit_res.json()["committed"] is True
    assert commit_res.json()["created_count"] == 1
    imported = VillagePanchayat.objects.get(lgd_code="VP-IMP-1")
    assert imported.verification_status == VerificationStatus.DRAFT
    assert imported.visibility == VisibilityLevel.INTERNAL
