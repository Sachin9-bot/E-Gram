"""Comprehensive tests for public reconciliation, deterministic demo seeding, Demo Mode isolation, and dashboards."""
import pytest
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import override_settings
from rest_framework.test import APIClient

from apps.civic.models import (
    Announcement,
    DevelopmentWork,
    GovernmentSchemeReference,
    PublicFacility,
)
from apps.core.models import AuditEvent, User
from apps.core.seeding.demo_civic import seed_district_demo_civic_data
from apps.core.seeding.demo_users import seed_demo_users_and_sample_panchayats
from apps.core.seeding.demo_workflows import seed_demo_workflows_and_audits
from apps.core.seeding.public_directory import import_reconciled_public_directory
from apps.core.seeding.schemes import import_public_schemes_and_notices
from apps.core.seeding.validation import (
    clear_generated_demo_data,
    validate_enriched_dataset,
)
from apps.governance.models import ReviewDecision, ReviewRequest, VisibilityLevel
from apps.locations.models import DevelopmentBlock, VillagePanchayat


@pytest.mark.django_db
def test_reconciled_public_directory_and_schemes_idempotent():
    stat1 = import_reconciled_public_directory()
    sch1 = import_public_schemes_and_notices()
    assert stat1["blocks_total"] == 11
    assert stat1["panchayats_total"] == 333
    assert sch1["schemes_imported"] == 26

    # Re-run: zero new creations
    stat2 = import_reconciled_public_directory()
    import_public_schemes_and_notices()
    assert stat2["blocks_created"] == 0
    assert stat2["panchayats_created"] == 0
    assert DevelopmentBlock.objects.filter(visibility=VisibilityLevel.PUBLIC).count() == 11
    assert VillagePanchayat.objects.filter(visibility=VisibilityLevel.PUBLIC).count() == 333
    assert GovernmentSchemeReference.objects.filter(visibility=VisibilityLevel.PUBLIC).count() == 26

    # Verify Anchetty (306216), Thally (6517), Kelamangalam (6513) VP reconciliation
    assert VillagePanchayat.objects.filter(block__lgd_code="306216", visibility=VisibilityLevel.PUBLIC).count() == 18
    assert VillagePanchayat.objects.filter(block__lgd_code="6517", visibility=VisibilityLevel.PUBLIC).count() == 36
    assert VillagePanchayat.objects.filter(block__lgd_code="6513", visibility=VisibilityLevel.PUBLIC).count() == 24
    # Official LGD codes must never store KDP-* internal identifiers
    assert not DevelopmentBlock.objects.filter(official_lgd_code__startswith="KDP-").exists()
    assert not VillagePanchayat.objects.filter(official_lgd_code__startswith="KDP-").exists()


@pytest.mark.django_db
def test_production_environment_blocks_demo_seed():
    with override_settings(DEBUG=False):
        with pytest.raises(CommandError):
            call_command("seed_district_demo")


@pytest.mark.django_db
def test_full_demo_pipeline_idempotency_validation_and_clear_demo():
    import_reconciled_public_directory()
    import_public_schemes_and_notices()
    demo_users = seed_demo_users_and_sample_panchayats()

    first_civic = seed_district_demo_civic_data(seed_value=20261212, demo_users=demo_users)
    first_wf = seed_demo_workflows_and_audits(seed_value=20261212, demo_users=demo_users)
    assert first_civic["facilities_created"] >= 4000
    assert first_civic["works_created"] >= 2000
    assert first_civic["announcements_created"] >= 1000
    assert first_wf["reviews_created"] >= 150
    assert first_wf["audits_created"] >= 2000

    # Run second time: must be 100% idempotent (0 new duplicates created)
    second_civic = seed_district_demo_civic_data(seed_value=20261212, demo_users=demo_users)
    second_wf = seed_demo_workflows_and_audits(seed_value=20261212, demo_users=demo_users)
    assert second_civic["facilities_created"] == 0
    assert second_civic["works_created"] == 0
    assert second_civic["announcements_created"] == 0
    assert second_wf["submissions_created"] == 0
    assert second_wf["reviews_created"] == 0
    assert second_wf["audits_created"] == 0

    summary = validate_enriched_dataset(strict_demo_targets=True)
    assert summary["valid"], f"Validation errors: {summary['errors']}"
    assert AuditEvent.objects.count() >= 2000

    # Verify all review decisions are represented
    decisions = set(ReviewRequest.objects.values_list("decision", flat=True))
    assert {
        ReviewDecision.PENDING,
        ReviewDecision.UNDER_REVIEW,
        ReviewDecision.APPROVED,
        ReviewDecision.CORRECTION_REQUIRED,
        ReviewDecision.REJECTED,
    }.issubset(decisions)

    # Clear ONLY generated demo data and ensure PUBLIC directory & schemes stay intact
    clear_generated_demo_data(remove_base_demo_accounts=False)
    assert DevelopmentBlock.objects.filter(visibility=VisibilityLevel.PUBLIC).count() == 11
    assert VillagePanchayat.objects.filter(visibility=VisibilityLevel.PUBLIC).count() == 333
    assert GovernmentSchemeReference.objects.filter(visibility=VisibilityLevel.PUBLIC).count() == 26
    assert PublicFacility.objects.filter(visibility=VisibilityLevel.DEMO).count() == 0
    assert DevelopmentWork.objects.filter(visibility=VisibilityLevel.DEMO).count() == 0
    assert Announcement.objects.filter(visibility=VisibilityLevel.DEMO).count() == 0
    assert ReviewRequest.objects.count() == 0


@pytest.mark.django_db
def test_demo_mode_off_isolation_and_dashboard_filters(monkeypatch):
    monkeypatch.setenv("DEMO_USER_PASSWORD", "DemoEgram#2026")
    import_reconciled_public_directory()
    import_public_schemes_and_notices()
    demo_users = seed_demo_users_and_sample_panchayats()
    seed_district_demo_civic_data(seed_value=20261212, demo_users=demo_users)
    seed_demo_workflows_and_audits(seed_value=20261212, demo_users=demo_users)

    client = APIClient()

    # Demo Mode OFF (?include_demo=false): 0 DEMO items may appear anywhere
    for url in [
        "/api/v1/public/blocks/?include_demo=false",
        "/api/v1/public/panchayats/?include_demo=false",
        "/api/v1/public/facilities/?include_demo=false",
        "/api/v1/public/works/?include_demo=false",
        "/api/v1/public/announcements/?include_demo=false",
        "/api/v1/public/schemes/?include_demo=false",
    ]:
        res = client.get(url)
        assert res.status_code == 200
        for row in res.data["results"]:
            assert row["visibility"] == VisibilityLevel.PUBLIC

    # Detail route for a DEMO sample VP must return 404 when include_demo=false
    demo_vp = VillagePanchayat.objects.filter(visibility=VisibilityLevel.DEMO).first()
    assert demo_vp is not None
    assert client.get(f"/api/v1/public/panchayats/{demo_vp.id}/?include_demo=false").status_code == 404
    assert client.get(f"/api/v1/public/panchayats/{demo_vp.id}/?include_demo=true").status_code == 200

    # Global DEMO_MODE_ENABLED=False overrides include_demo=true
    with override_settings(DEMO_MODE_ENABLED=False):
        fac_res = client.get("/api/v1/public/facilities/?include_demo=true")
        assert fac_res.status_code == 200
        assert fac_res.data["count"] == 0

    # District Reviewer dashboard filters, dynamic stale threshold & CSV export
    client.force_authenticate(user=User.objects.get(username="demo_district"))
    all_dash = client.get("/api/v1/admin/dashboard/summary/?stale_days=30").data
    relaxed_dash = client.get("/api/v1/admin/dashboard/summary/?stale_days=180").data
    assert all_dash["totals"]["stale_records_count"] > relaxed_dash["totals"]["stale_records_count"]

    fy_dash = client.get("/api/v1/admin/dashboard/summary/?financial_year=2024-25").data
    assert fy_dash["totals"]["works_total"] < all_dash["totals"]["works_total"]
    assert len(all_dash["distributions"]["facility_categories"]) == 8
    assert len(all_dash["distributions"]["work_statuses"]) >= 3

    pub_only_dash = client.get("/api/v1/admin/dashboard/summary/?visibility=PUBLIC").data
    assert pub_only_dash["totals"]["panchayats_total"] == 333
    assert pub_only_dash["totals"]["panchayats_demo"] == 0

    export_res = client.get("/api/v1/admin/dashboard/export/?visibility=PUBLIC")
    assert export_res.status_code == 200
    assert "text/csv" in export_res["Content-Type"]

    # Block Reviewer scoping: Anchetty reviewer only sees Anchetty review requests (306216)
    client.force_authenticate(user=User.objects.get(username="demo_blk_anchetty"))
    blk_res = client.get("/api/v1/admin/blocks/")
    assert blk_res.status_code == 200
    assert len(blk_res.data) == 1
    assert blk_res.data[0]["lgd_code"] == "306216"
