"""Tests for public civic APIs (visibility isolation, filtering, and safe attachment streaming)."""
import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.civic.models import (
    Announcement,
    AnnouncementType,
    DevelopmentWork,
    FacilityCategory,
    FacilityOperationalStatus,
    GovernmentSchemeReference,
    PublicFacility,
    WorkStatus,
)
from apps.core.models import User
from apps.governance.models import (
    Attachment,
    DataSource,
    EntityType,
    SourceType,
    VerificationStatus,
    VisibilityLevel,
)
from apps.locations.models import DevelopmentBlock, District, State, VillagePanchayat


@pytest.fixture
def civic_fixture(db, tmp_path, settings):
    settings.PRIVATE_STORAGE_ROOT = tmp_path
    now = timezone.now()
    reviewer = User.objects.create_user(
        username="civic_rev", email="civic_rev@example.com", full_name="Reviewer"
    )
    official_src = DataSource.objects.create(
        name="TNRD Official Civic",
        publisher="TNRD",
        source_type=SourceType.OFFICIAL_PORTAL,
        reuse_permitted=True,
    )
    demo_src = DataSource.objects.create(
        name="Demo Civic Source",
        publisher="Demo",
        source_type=SourceType.DEMO_SEED,
        reuse_permitted=True,
    )
    state = State.objects.create(lgd_code="33", name_en="Tamil Nadu")
    district = District.objects.create(
        state=state,
        lgd_code="612",
        name_en="Krishnagiri",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    block = DevelopmentBlock.objects.create(
        district=district,
        lgd_code="BLK-1",
        name_en="Bargur",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    vp = VillagePanchayat.objects.create(
        block=block,
        lgd_code="VP-1",
        name_en="Sample Verified VP",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    cat = FacilityCategory.objects.create(slug="water-supply", name_en="Water Supply")

    pub_facility = PublicFacility.objects.create(
        panchayat=vp,
        category=cat,
        name_en="Public Overhead Tank",
        operational_status=FacilityOperationalStatus.FUNCTIONAL,
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    PublicFacility.objects.create(
        panchayat=vp,
        category=cat,
        name_en="Draft Water Tank",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.DRAFT,
        visibility=VisibilityLevel.PUBLIC,
    )
    demo_facility = PublicFacility.objects.create(
        panchayat=vp,
        category=cat,
        name_en="Demo Water Tank",
        source=demo_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.DEMO,
    )

    pub_work = DevelopmentWork.objects.create(
        panchayat=vp,
        work_code="WRK-1",
        title_en="Verified Road Repair",
        category="Roads",
        financial_year="2026-27",
        work_status=WorkStatus.IN_PROGRESS,
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    DevelopmentWork.objects.create(
        panchayat=vp,
        work_code="WRK-INT",
        title_en="Internal Unreleased Work",
        category="Roads",
        financial_year="2026-27",
        work_status=WorkStatus.PLANNED,
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.INTERNAL,
    )

    Announcement.objects.create(
        district=district,
        panchayat=vp,
        announcement_type=AnnouncementType.GRAMA_SABHA,
        title_en="Grama Sabha Verified Meeting",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )
    GovernmentSchemeReference.objects.create(
        state=state,
        title_en="Verified Official Scheme",
        department_name="TNRD",
        summary_en="Official scheme reference.",
        official_url="https://tnrd.tn.gov.in/",
        source=official_src,
        retrieved_at=now,
        verification_status=VerificationStatus.VERIFIED,
        verified_by=reviewer,
        verified_at=now,
        visibility=VisibilityLevel.PUBLIC,
    )

    public_file = tmp_path / "approved.pdf"
    public_file.write_bytes(b"%PDF-1.4 test")
    approved_att = Attachment.objects.create(
        entity_type=EntityType.PUBLIC_FACILITY,
        entity_id=pub_facility.id,
        original_filename="approved.pdf",
        stored_path="approved.pdf",
        mime_type="application/pdf",
        file_size_bytes=13,
        sha256_checksum="a" * 64,
        is_public_approved=True,
        uploaded_by=reviewer,
    )
    private_file = tmp_path / "private.pdf"
    private_file.write_bytes(b"%PDF-1.4 private")
    private_att = Attachment.objects.create(
        entity_type=EntityType.PUBLIC_FACILITY,
        entity_id=pub_facility.id,
        original_filename="private.pdf",
        stored_path="private.pdf",
        mime_type="application/pdf",
        file_size_bytes=16,
        sha256_checksum="b" * 64,
        is_public_approved=False,
        uploaded_by=reviewer,
    )
    return {
        "vp": vp,
        "pub_work": pub_work,
        "demo_facility": demo_facility,
        "approved_att": approved_att,
        "private_att": private_att,
    }


@pytest.mark.django_db
def test_public_civic_endpoints_isolate_unapproved_internal_and_demo(civic_fixture):
    client = APIClient()

    fac_res = client.get("/api/v1/public/facilities/")
    assert fac_res.status_code == 200
    assert [f["name_en"] for f in fac_res.json()["results"]] == ["Public Overhead Tank"]

    demo_fac_res = client.get("/api/v1/public/facilities/?include_demo=true")
    assert {f["name_en"] for f in demo_fac_res.json()["results"]} == {
        "Public Overhead Tank",
        "Demo Water Tank",
    }

    works_res = client.get("/api/v1/public/works/?financial_year=2026-27&work_status=in_progress")
    assert works_res.status_code == 200
    assert [w["work_code"] for w in works_res.json()["results"]] == ["WRK-1"]

    ann_res = client.get("/api/v1/public/announcements/?announcement_type=grama_sabha")
    assert ann_res.status_code == 200
    assert [a["title_en"] for a in ann_res.json()["results"]] == ["Grama Sabha Verified Meeting"]

    sch_res = client.get("/api/v1/public/schemes/")
    assert sch_res.status_code == 200
    assert [s["title_en"] for s in sch_res.json()["results"]] == ["Verified Official Scheme"]


@pytest.mark.django_db
def test_public_attachment_download_blocks_unapproved_and_streams_approved(civic_fixture):
    client = APIClient()

    # Unapproved attachment must return 404
    private_res = client.get(
        f"/api/v1/public/attachments/{civic_fixture['private_att'].id}/download/"
    )
    assert private_res.status_code == 404

    # Publicly approved attachment on verified PUBLIC parent succeeds with nosniff
    approved_res = client.get(
        f"/api/v1/public/attachments/{civic_fixture['approved_att'].id}/download/"
    )
    assert approved_res.status_code == 200
    assert approved_res["X-Content-Type-Options"] == "nosniff"
    assert b"%PDF-1.4 test" in b"".join(approved_res.streaming_content)
