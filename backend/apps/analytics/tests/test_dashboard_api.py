"""Tests verifying DB-computed dashboard KPIs, stale-record detection, RBAC, and CSV export."""
from datetime import timedelta
import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.civic.models import FacilityCategory, PublicFacility
from apps.core.models import (
    JurisdictionAssignment,
    Role,
    RoleCode,
    ScopeLevel,
    User,
)
from apps.governance.models import (
    DataSource,
    SourceType,
    VerificationStatus,
    VisibilityLevel,
)
from apps.locations.models import DevelopmentBlock, District, State, VillagePanchayat


@pytest.fixture
def analytics_fixture(db):
    now = timezone.now()
    op_role = Role.objects.create(code=RoleCode.PANCHAYAT_OPERATOR, name="Operator")
    blk_role = Role.objects.create(
        code=RoleCode.BLOCK_REVIEWER, name="Block Reviewer", can_approve_records=True
    )
    dist_role = Role.objects.create(
        code=RoleCode.DISTRICT_REVIEWER, name="District Reviewer", can_approve_records=True
    )
    adm_role = Role.objects.create(
        code=RoleCode.PLATFORM_ADMIN, name="Platform Admin", can_approve_records=False
    )

    op = User.objects.create_user(username="an_op", email="op@an.local", full_name="Op")
    blk_rev = User.objects.create_user(username="an_blk", email="blk@an.local", full_name="Blk")
    dist_rev = User.objects.create_user(username="an_dist", email="dist@an.local", full_name="Dist")
    superadmin = User.objects.create_user(username="an_adm", email="adm@an.local", full_name="Adm")

    state = State.objects.create(lgd_code="33", name_en="Tamil Nadu")
    src = DataSource.objects.create(
        name="Official Src", publisher="TNRD", source_type=SourceType.OFFICIAL_PORTAL
    )
    district = District.objects.create(state=state, lgd_code="612", name_en="Krishnagiri")
    blk1 = DevelopmentBlock.objects.create(
        district=district,
        lgd_code="BLK-1",
        name_en="Bargur",
        source=src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=dist_rev,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    blk2 = DevelopmentBlock.objects.create(
        district=district,
        lgd_code="BLK-2",
        name_en="Hosur",
        source=src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=dist_rev,
        verified_at=now,
        visibility=VisibilityLevel.DEMO,
    )
    vp1 = VillagePanchayat.objects.create(
        block=blk1,
        lgd_code="VP-1",
        name_en="VP One",
        overview_en="Verified overview",
        source=src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=blk_rev,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    vp2 = VillagePanchayat.objects.create(
        block=blk2,
        lgd_code="VP-2",
        name_en="VP Two",
        source=src,
        retrieved_at=now,
        verification_status=VerificationStatus.DRAFT,
        visibility=VisibilityLevel.DEMO,
    )
    # Force vp2 last_updated_at back 120 days to trigger stale check
    VillagePanchayat.objects.filter(id=vp2.id).update(
        last_updated_at=now - timedelta(days=120)
    )

    cat = FacilityCategory.objects.create(slug="water", name_en="Water")
    PublicFacility.objects.create(
        panchayat=vp1,
        category=cat,
        name_en="Tank 1",
        source=src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=blk_rev,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )

    JurisdictionAssignment.objects.create(
        user=op, role=op_role, scope_level=ScopeLevel.PANCHAYAT, panchayat=vp1
    )
    JurisdictionAssignment.objects.create(
        user=blk_rev, role=blk_role, scope_level=ScopeLevel.BLOCK, block=blk1
    )
    JurisdictionAssignment.objects.create(
        user=dist_rev, role=dist_role, scope_level=ScopeLevel.DISTRICT, district=district
    )
    JurisdictionAssignment.objects.create(
        user=superadmin, role=adm_role, scope_level=ScopeLevel.DISTRICT, district=district
    )
    return {"op": op, "blk_rev": blk_rev, "dist_rev": dist_rev, "superadmin": superadmin}


@pytest.mark.django_db
def test_dashboard_rbac_and_exact_db_counts(analytics_fixture):
    client = APIClient()

    # Operators and Platform Admin without review rights are blocked
    client.force_authenticate(user=analytics_fixture["op"])
    assert client.get("/api/v1/admin/dashboard/summary/").status_code == 403

    client.force_authenticate(user=analytics_fixture["superadmin"])
    assert client.get("/api/v1/admin/dashboard/summary/").status_code == 403

    # Block reviewer sees only Bargur (1 block, 1 panchayat, 0 stale)
    client.force_authenticate(user=analytics_fixture["blk_rev"])
    blk_res = client.get("/api/v1/admin/dashboard/summary/")
    assert blk_res.status_code == 200
    assert blk_res.json()["totals"]["blocks_total"] == 1
    assert blk_res.json()["totals"]["panchayats_total"] == 1
    assert blk_res.json()["totals"]["stale_records_count"] == 0

    # District reviewer sees both blocks, 1 verified public, 1 stale record
    client.force_authenticate(user=analytics_fixture["dist_rev"])
    dist_res = client.get("/api/v1/admin/dashboard/summary/?stale_days=90")
    assert dist_res.status_code == 200
    body = dist_res.json()
    assert body["totals"]["blocks_total"] == 2
    assert body["totals"]["panchayats_total"] == 2
    assert body["totals"]["panchayats_verified_public"] == 1
    assert body["totals"]["facilities_verified"] == 1
    assert body["totals"]["stale_records_count"] == 1
    assert body["stale_records"][0]["title"] == "VP Two"


@pytest.mark.django_db
def test_dashboard_csv_export_contains_disclaimer_and_rows(analytics_fixture):
    client = APIClient()
    client.force_authenticate(user=analytics_fixture["dist_rev"])
    res = client.get("/api/v1/admin/dashboard/export/")
    assert res.status_code == 200
    assert res["Content-Type"].startswith("text/csv")
    assert res["X-Content-Type-Options"] == "nosniff"
    csv_text = res.content.decode("utf-8")
    assert "PROTOTYPE REPORT" in csv_text
    assert "Bargur" in csv_text
    assert "Hosur" in csv_text
