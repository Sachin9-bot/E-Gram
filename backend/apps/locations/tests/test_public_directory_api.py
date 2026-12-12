"""Tests proving public directory visibility isolation, DEMO gating, search, and pagination."""
import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.core.models import User
from apps.governance.models import DataSource, SourceType, VerificationStatus, VisibilityLevel
from apps.locations.models import DevelopmentBlock, District, State, VillagePanchayat


@pytest.fixture
def directory_fixture(db):
    now = timezone.now()
    reviewer = User.objects.create_user(
        username="dir_rev", email="dir_rev@example.com", full_name="Reviewer"
    )
    official_src = DataSource.objects.create(
        name="TNRD Official Test",
        publisher="TNRD",
        source_type=SourceType.OFFICIAL_PORTAL,
        base_url="https://tnrd.tn.gov.in/",
        reuse_permitted=True,
    )
    demo_src = DataSource.objects.create(
        name="Demo Seed Test",
        publisher="Demo",
        source_type=SourceType.DEMO_SEED,
        reuse_permitted=True,
    )
    state = State.objects.create(lgd_code="33", name_en="Tamil Nadu", name_ta="தமிழ்நாடு")
    district = District.objects.create(
        state=state,
        lgd_code="612",
        name_en="Krishnagiri",
        name_ta="கிருஷ்ணகிரி",
        counts_verified=False,
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    pub_block = DevelopmentBlock.objects.create(
        district=district,
        lgd_code="BLK-PUB",
        name_en="Bargur",
        name_ta="பர்கூர்",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    demo_block = DevelopmentBlock.objects.create(
        district=district,
        lgd_code="DEMO-BLK-02",
        name_en="Hosur Demo",
        source=demo_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.DEMO,
    )
    pub_vp = VillagePanchayat.objects.create(
        block=pub_block,
        lgd_code="VP-PUB-1",
        name_en="Public Verified Panchayat",
        name_ta="சரிபார்க்கப்பட்ட ஊராட்சி",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    draft_vp = VillagePanchayat.objects.create(
        block=pub_block,
        lgd_code="VP-DRAFT-1",
        name_en="Unapproved Draft Panchayat",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.DRAFT,
        visibility=VisibilityLevel.PUBLIC,
    )
    internal_vp = VillagePanchayat.objects.create(
        block=pub_block,
        lgd_code="VP-INT-1",
        name_en="Internal Restricted Panchayat",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.INTERNAL,
    )
    demo_vp = VillagePanchayat.objects.create(
        block=demo_block,
        lgd_code="DEMO-VP-001",
        name_en="Demo Sample Panchayat",
        source=demo_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.DEMO,
    )
    return {
        "pub_block": pub_block,
        "demo_block": demo_block,
        "pub_vp": pub_vp,
        "draft_vp": draft_vp,
        "internal_vp": internal_vp,
        "demo_vp": demo_vp,
    }


@pytest.mark.django_db
def test_public_endpoints_never_leak_draft_internal_or_unrequested_demo(directory_fixture):
    client = APIClient()

    res = client.get("/api/v1/public/panchayats/")
    assert res.status_code == 200
    codes = [item["lgd_code"] for item in res.json()["results"]]
    assert codes == ["VP-PUB-1"]

    # Direct detail lookup for draft, internal, or unrequested demo must 404
    assert (
        client.get(f"/api/v1/public/panchayats/{directory_fixture['draft_vp'].id}/").status_code
        == 404
    )
    assert (
        client.get(f"/api/v1/public/panchayats/{directory_fixture['internal_vp'].id}/").status_code
        == 404
    )
    assert (
        client.get(f"/api/v1/public/panchayats/{directory_fixture['demo_vp'].id}/").status_code
        == 404
    )

    # Verified PUBLIC profile succeeds
    detail_res = client.get(
        f"/api/v1/public/panchayats/{directory_fixture['pub_vp'].id}/"
    )
    assert detail_res.status_code == 200
    assert detail_res.json()["source_name"] == "TNRD Official Test"


@pytest.mark.django_db
def test_public_endpoints_include_demo_only_when_explicitly_requested(settings, directory_fixture):
    settings.DEMO_MODE_ENABLED = True
    client = APIClient()

    res = client.get("/api/v1/public/panchayats/?include_demo=true")
    assert res.status_code == 200
    codes = {item["lgd_code"] for item in res.json()["results"]}
    assert codes == {"VP-PUB-1", "DEMO-VP-001"}

    # Even with include_demo=true, draft and internal never appear
    assert "VP-DRAFT-1" not in codes
    assert "VP-INT-1" not in codes

    # Filter by block LGD code
    filtered = client.get("/api/v1/public/panchayats/?include_demo=true&block=DEMO-BLK-02")
    assert filtered.status_code == 200
    assert [i["lgd_code"] for i in filtered.json()["results"]] == ["DEMO-VP-001"]

    # Search by name
    searched = client.get("/api/v1/public/blocks/?include_demo=true&search=Hosur")
    assert searched.status_code == 200
    assert [i["lgd_code"] for i in searched.json()["results"]] == ["DEMO-BLK-02"]

    # When DEMO_MODE_ENABLED is False, include_demo=true is ignored
    settings.DEMO_MODE_ENABLED = False
    disabled_res = client.get("/api/v1/public/panchayats/?include_demo=true")
    assert [i["lgd_code"] for i in disabled_res.json()["results"]] == ["VP-PUB-1"]


@pytest.mark.django_db
def test_public_meta_returns_real_db_counts(directory_fixture):
    client = APIClient()
    res = client.get("/api/v1/public/meta/")
    assert res.status_code == 200
    body = res.json()
    assert body["verified_public_blocks"] == 1
    assert body["verified_public_panchayats"] == 1
    assert body["counts_verified"] is False
