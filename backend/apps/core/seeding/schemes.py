"""Idempotent import for FacilityCategories, verified Public Schemes, and Official Public Notices."""
from django.db import transaction
from django.utils import timezone

from apps.civic.models import (
    Announcement,
    FacilityCategory,
    GovernmentSchemeReference,
)
from apps.governance.models import VerificationStatus, VisibilityLevel
from apps.locations.data.schemes_and_notices_data import (
    PUBLIC_NOTICES_DATA,
    PUBLIC_SCHEMES_DATA,
)
from apps.locations.models import District, State
from .public_directory import _get_or_create_system_verifier
from .sources import ensure_public_sources

FACILITY_CATEGORIES = [
    ("water-supply", "Water Supply", "குடிநீர் விநியோகம்", "droplets", 1),
    ("roads-streets", "Roads & Streets", "சாலைகள் மற்றும் தெருக்கள்", "route", 2),
    ("streetlights", "Streetlights", "தெருவிளக்குகள்", "lightbulb", 3),
    ("sanitation", "Sanitation", "சுகாதாரம்", "recycle", 4),
    ("schools", "Schools & Anganwadi", "பள்ளிகள் மற்றும் அங்கன்வாடி", "school", 5),
    ("public-buildings", "Public Buildings", "பொது கட்டிடங்கள்", "landmark", 6),
    ("healthcare", "Healthcare", "மருத்துவம் மற்றும் சுகாதாரம்", "heart-pulse", 7),
    ("agriculture-environment", "Agriculture & Environment", "வேளாண்மை மற்றும் சுற்றுச்சூழல்", "trees", 8),
]


def ensure_facility_categories() -> dict[str, FacilityCategory]:
    """Ensure all 8 standard civic facility categories exist."""
    cats: dict[str, FacilityCategory] = {}
    for slug, name_en, name_ta, icon_name, order in FACILITY_CATEGORIES:
        cat, _ = FacilityCategory.objects.update_or_create(
            slug=slug,
            defaults={
                "name_en": name_en,
                "name_ta": name_ta,
                "icon_name": icon_name,
                "display_order": order,
            },
        )
        cats[slug] = cat
    return cats


@transaction.atomic
def import_public_schemes_and_notices(now=None) -> dict:
    """Import 26 verified government scheme references and 4 district-level official notices."""
    now = now or timezone.now()
    verifier = _get_or_create_system_verifier()
    sources = ensure_public_sources(now)
    ensure_facility_categories()

    state = State.objects.filter(lgd_code="33").first()
    district = District.objects.filter(lgd_code="531").first() or District.objects.first()

    # Remove older combined/superseded titles so no near-duplicate PUBLIC schemes exist
    superseded_titles = [
        "Anaithu Grama Anna Marumalarchi Thittam (AGAMT-II)",
        "Jal Jeevan Mission (JJM) — Rural Drinking Water",
        "Tamil Nadu Rural Roads Improvement Scheme (TNRRIS) & PMGSY",
    ]
    GovernmentSchemeReference.objects.filter(
        title_en__in=superseded_titles, visibility=VisibilityLevel.PUBLIC
    ).delete()

    scheme_count = 0
    for scheme in PUBLIC_SCHEMES_DATA:
        src = sources[scheme["source_key"]]
        GovernmentSchemeReference.objects.update_or_create(
            title_en=scheme["title_en"],
            defaults={
                "state": state,
                "title_ta": scheme["title_ta"],
                "department_name": scheme["department_name"],
                "summary_en": scheme["summary_en"],
                "summary_ta": scheme["summary_ta"],
                "eligibility_notes_en": scheme["eligibility_notes_en"],
                "eligibility_notes_ta": scheme["eligibility_notes_ta"],
                "official_url": scheme["official_url"],
                "source": src,
                "source_url_or_ref": scheme["official_url"],
                "retrieved_at": now,
                "verification_status": VerificationStatus.VERIFIED,
                "verified_by": verifier,
                "verified_at": now,
                "visibility": VisibilityLevel.PUBLIC,
            },
        )
        scheme_count += 1

    notice_count = 0
    if district is not None:
        for notice in PUBLIC_NOTICES_DATA:
            src = sources[notice["source_key"]]
            Announcement.objects.update_or_create(
                district=district,
                panchayat=None,
                title_en=notice["title_en"],
                defaults={
                    "announcement_type": notice["announcement_type"],
                    "title_ta": notice["title_ta"],
                    "summary_en": notice["summary_en"],
                    "summary_ta": notice["summary_ta"],
                    "official_notice_url": notice["official_notice_url"],
                    "source": src,
                    "source_url_or_ref": notice["official_notice_url"],
                    "retrieved_at": now,
                    "verification_status": VerificationStatus.VERIFIED,
                    "verified_by": verifier,
                    "verified_at": now,
                    "visibility": VisibilityLevel.PUBLIC,
                },
            )
            notice_count += 1

    return {"schemes_imported": scheme_count, "public_notices_imported": notice_count}
