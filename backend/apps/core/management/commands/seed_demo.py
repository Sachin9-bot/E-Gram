"""Idempotent management command to seed DEMO Krishnagiri data and demo accounts."""
import os
from datetime import date, timedelta
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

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
from apps.core.models import (
    AppConfig,
    JurisdictionAssignment,
    Permission,
    Role,
    RoleCode,
    ScopeLevel,
    User,
)
from apps.governance.models import DataSource, SourceType, VerificationStatus, VisibilityLevel
from apps.locations.models import DevelopmentBlock, District, State, VillagePanchayat


WORKING_BLOCKS = [
    ("DEMO-BLK-01", "Bargur", "பர்கூர்", "Bargur", "பர்கூர்"),
    ("DEMO-BLK-02", "Hosur", "ஓசூர்", "Hosur", "ஓசூர்"),
    ("DEMO-BLK-03", "Kaveripattinam", "காவேரிப்பட்டினம்", "Kaveripattinam", "காவேரிப்பட்டினம்"),
    ("DEMO-BLK-04", "Kelamangalam", "கெலமங்கலம்", "Kelamangalam", "கெலமங்கலம்"),
    ("DEMO-BLK-05", "Krishnagiri", "கிருஷ்ணகிரி", "Krishnagiri", "கிருஷ்ணகிரி"),
    ("DEMO-BLK-06", "Mathur", "மத்தூர்", "Mathur", "மத்தூர்"),
    ("DEMO-BLK-07", "Shoolagiri", "சூளகிரி", "Shoolagiri", "சூளகிரி"),
    ("DEMO-BLK-08", "Thally", "தளி", "Thally", "தளி"),
    ("DEMO-BLK-09", "Uthangarai", "ஊத்தங்கரை", "Uthangarai", "ஊத்தங்கரை"),
    ("DEMO-BLK-10", "Veppanapalli", "வேப்பனப்பள்ளி", "Veppanapalli", "வேப்பனப்பள்ளி"),
]

SAMPLE_PANCHAYATS = [
    ("DEMO-BLK-01", "DEMO-VP-001", "Bargur Sample Panchayat A", "பர்கூர் மாதிரி ஊராட்சி அ"),
    ("DEMO-BLK-01", "DEMO-VP-002", "Bargur Sample Panchayat B", "பர்கூர் மாதிரி ஊராட்சி ஆ"),
    ("DEMO-BLK-02", "DEMO-VP-003", "Hosur Sample Panchayat A", "ஓசூர் மாதிரி ஊராட்சி அ"),
    ("DEMO-BLK-03", "DEMO-VP-004", "Kaveripattinam Sample Panchayat A", "காவேரிப்பட்டினம் மாதிரி ஊராட்சி அ"),
    ("DEMO-BLK-04", "DEMO-VP-005", "Kelamangalam Sample Panchayat A", "கெலமங்கலம் மாதிரி ஊராட்சி அ"),
    ("DEMO-BLK-05", "DEMO-VP-006", "Krishnagiri Sample Panchayat A", "கிருஷ்ணகிரி மாதிரி ஊராட்சி அ"),
    ("DEMO-BLK-05", "DEMO-VP-007", "Krishnagiri Sample Panchayat B", "கிருஷ்ணகிரி மாதிரி ஊராட்சி ஆ"),
    ("DEMO-BLK-06", "DEMO-VP-008", "Mathur Sample Panchayat A", "மத்தூர் மாதிரி ஊராட்சி அ"),
    ("DEMO-BLK-07", "DEMO-VP-009", "Shoolagiri Sample Panchayat A", "சூளகிரி மாதிரி ஊராட்சி அ"),
    ("DEMO-BLK-08", "DEMO-VP-010", "Thally Sample Panchayat A", "தளி மாதிரி ஊராட்சி அ"),
    ("DEMO-BLK-09", "DEMO-VP-011", "Uthangarai Sample Panchayat A", "ஊத்தங்கரை மாதிரி ஊராட்சி அ"),
    ("DEMO-BLK-10", "DEMO-VP-012", "Veppanapalli Sample Panchayat A", "வேப்பனப்பள்ளி மாதிரி ஊராட்சி அ"),
]

FACILITY_CATEGORIES = [
    ("water-supply", "Water Supply", "குடிநீர் விநியோகம்", "droplets", 1),
    ("roads-streets", "Roads & Streets", "சாலைகள் மற்றும் தெருக்கள்", "route", 2),
    ("streetlights", "Streetlights", "தெருவிளக்குகள்", "lightbulb", 3),
    ("sanitation", "Sanitation", "சுகாதாரம்", "recycle", 4),
    ("schools", "Schools & Anganwadi", "பள்ளிகள் மற்றும் அங்கன்வாடி", "school", 5),
    ("public-buildings", "Public Buildings", "பொது கட்டிடங்கள்", "landmark", 6),
]


class Command(BaseCommand):
    help = "Seeds clearly labelled DEMO Krishnagiri data, roles, and local demonstration accounts."

    @transaction.atomic
    def handle(self, *args, **options):
        now = timezone.now()
        demo_password = os.environ.get("DEMO_USER_PASSWORD", "DemoEgram#2026")

        # 1. Permissions & Roles
        perm_codes = [
            ("record.create", "Create draft civic and Panchayat records"),
            ("record.update", "Edit draft or correction-required records"),
            ("record.submit", "Submit records for block/district verification"),
            ("record.review", "Approve, reject, or request corrections"),
            ("dashboard.view", "View block and district completeness dashboards"),
            ("audit.view", "Read audit history logs"),
            ("system.admin", "Manage users, roles, master data, and configuration"),
        ]
        perms = {
            code: Permission.objects.get_or_create(code=code, defaults={"description": desc})[0]
            for code, desc in perm_codes
        }

        role_specs = [
            (
                RoleCode.PANCHAYAT_OPERATOR,
                "Panchayat Operator",
                False,
                ["record.create", "record.update", "record.submit"],
            ),
            (
                RoleCode.BLOCK_REVIEWER,
                "Block Reviewer",
                True,
                ["record.review", "dashboard.view", "audit.view"],
            ),
            (
                RoleCode.DISTRICT_REVIEWER,
                "District Reviewer",
                True,
                ["record.review", "dashboard.view", "audit.view"],
            ),
            (
                RoleCode.PLATFORM_ADMIN,
                "Platform Super Admin",
                False,
                ["system.admin", "audit.view"],
            ),
        ]
        roles = {}
        for code, name, can_approve, p_codes in role_specs:
            role, _ = Role.objects.get_or_create(
                code=code,
                defaults={"name": name, "can_approve_records": can_approve},
            )
            role.permissions.set([perms[c] for c in p_codes])
            roles[code] = role

        # 2. Demo Users
        user_specs = [
            ("demo_panchayat", "demo_panchayat@egram.local", "Demo Panchayat Operator", "Panchayat Secretary (Demo)"),
            ("demo_block", "demo_block@egram.local", "Demo Block Reviewer", "Block Reviewer (Demo)"),
            ("demo_district", "demo_district@egram.local", "Demo District Reviewer", "District Reviewer (Demo)"),
            ("demo_superadmin", "demo_superadmin@egram.local", "Demo Platform Admin", "Platform Operator (Demo)"),
        ]
        users = {}
        for username, email, full_name, designation in user_specs:
            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    "email": email,
                    "full_name": full_name,
                    "designation": designation,
                    "is_active": True,
                },
            )
            if created:
                user.set_password(demo_password)
                user.save()
            users[username] = user

        # 3. Demo Data Source (strictly isolated from PUBLIC)
        demo_source, _ = DataSource.objects.get_or_create(
            name="DEMO Seed Dataset — Prototype Planning Data",
            defaults={
                "publisher": "E Gram Prototype Seed",
                "source_type": SourceType.DEMO_SEED,
                "reuse_permitted": True,
                "attribution_text": "Synthetic demonstration records — not official government data.",
                "default_retrieved_at": now,
            },
        )

        # 4. State -> District -> Blocks -> Sample Panchayats
        state, _ = State.objects.get_or_create(
            lgd_code="33",
            defaults={"name_en": "Tamil Nadu", "name_ta": "தமிழ்நாடு", "is_active": True},
        )
        district, _ = District.objects.get_or_create(
            lgd_code="612",
            defaults={
                "state": state,
                "name_en": "Krishnagiri",
                "name_ta": "கிருஷ்ணகிரி",
                "expected_block_count": 10,
                "expected_panchayat_count": 333,
                "counts_verified": False,
                "source": demo_source,
                "retrieved_at": now,
                "verification_status": VerificationStatus.VERIFIED,
                "verified_by": users["demo_district"],
                "verified_at": now,
                "visibility": VisibilityLevel.DEMO,
                "created_by": users["demo_superadmin"],
            },
        )

        blocks = {}
        for lgd, name_en, name_ta, hq_en, hq_ta in WORKING_BLOCKS:
            block, _ = DevelopmentBlock.objects.get_or_create(
                lgd_code=lgd,
                defaults={
                    "district": district,
                    "name_en": name_en,
                    "name_ta": name_ta,
                    "headquarters_en": hq_en,
                    "headquarters_ta": hq_ta,
                    "counts_verified": False,
                    "source": demo_source,
                    "retrieved_at": now,
                    "verification_status": VerificationStatus.VERIFIED,
                    "verified_by": users["demo_district"],
                    "verified_at": now,
                    "visibility": VisibilityLevel.DEMO,
                    "created_by": users["demo_superadmin"],
                },
            )
            blocks[lgd] = block

        panchayats = {}
        for blk_lgd, vp_lgd, name_en, name_ta in SAMPLE_PANCHAYATS:
            vp, _ = VillagePanchayat.objects.get_or_create(
                lgd_code=vp_lgd,
                defaults={
                    "block": blocks[blk_lgd],
                    "name_en": name_en,
                    "name_ta": name_ta,
                    "overview_en": "DEMO profile — awaiting verified Panchayat overview.",
                    "overview_ta": "மாதிரி விவரம் — சரிபார்க்கப்பட்ட ஊராட்சி தகவல் நிலுவையில் உள்ளது.",
                    "source": demo_source,
                    "retrieved_at": now,
                    "verification_status": VerificationStatus.VERIFIED,
                    "verified_by": users["demo_block"],
                    "verified_at": now,
                    "visibility": VisibilityLevel.DEMO,
                    "created_by": users["demo_panchayat"],
                },
            )
            panchayats[vp_lgd] = vp

        # 5. Facility Categories & Sample Civic Records (all DEMO)
        categories = {}
        for slug, name_en, name_ta, icon_name, order in FACILITY_CATEGORIES:
            cat, _ = FacilityCategory.objects.get_or_create(
                slug=slug,
                defaults={
                    "name_en": name_en,
                    "name_ta": name_ta,
                    "icon_name": icon_name,
                    "display_order": order,
                },
            )
            categories[slug] = cat

        first_vp = panchayats["DEMO-VP-001"]
        PublicFacility.objects.get_or_create(
            panchayat=first_vp,
            category=categories["water-supply"],
            name_en="DEMO Overhead Water Tank — Ward 1",
            defaults={
                "name_ta": "மாதிரி மேல்நிலை குடிநீர் தொட்டி — வார்டு 1",
                "operational_status": FacilityOperationalStatus.NOT_AVAILABLE,
                "source": demo_source,
                "retrieved_at": now,
                "verification_status": VerificationStatus.VERIFIED,
                "verified_by": users["demo_block"],
                "verified_at": now,
                "visibility": VisibilityLevel.DEMO,
                "created_by": users["demo_panchayat"],
            },
        )

        DevelopmentWork.objects.get_or_create(
            panchayat=first_vp,
            work_code="DEMO-WRK-001",
            defaults={
                "title_en": "DEMO Sample Rural Road Improvement Work",
                "title_ta": "மாதிரி கிராமப்புற சாலை மேம்பாட்டுப் பணி",
                "category": "Roads & Connectivity",
                "financial_year": "2026-27",
                "work_status": WorkStatus.PLANNED,
                "sanctioned_amount_inr": None,
                "source": demo_source,
                "retrieved_at": now,
                "verification_status": VerificationStatus.VERIFIED,
                "verified_by": users["demo_block"],
                "verified_at": now,
                "visibility": VisibilityLevel.DEMO,
                "created_by": users["demo_panchayat"],
            },
        )

        Announcement.objects.get_or_create(
            district=district,
            panchayat=first_vp,
            title_en="DEMO Grama Sabha Sample Notice",
            defaults={
                "announcement_type": AnnouncementType.GRAMA_SABHA,
                "title_ta": "மாதிரி கிராம சபை அறிவிப்பு",
                "summary_en": "Demonstration placeholder for Grama Sabha schedule notice.",
                "summary_ta": "கிராம சபை கூட்ட அட்டவணைக்கான மாதிரி அறிவிப்பு.",
                "event_date": date.today() + timedelta(days=14),
                "source": demo_source,
                "retrieved_at": now,
                "verification_status": VerificationStatus.VERIFIED,
                "verified_by": users["demo_block"],
                "verified_at": now,
                "visibility": VisibilityLevel.DEMO,
                "created_by": users["demo_panchayat"],
            },
        )

        GovernmentSchemeReference.objects.get_or_create(
            title_en="TNRD Rural Development Portal Reference (Demo Entry)",
            defaults={
                "state": state,
                "title_ta": "தமிழ்நாடு ஊரக வளர்ச்சித் துறை இணையதளம் (மாதிரி)",
                "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
                "summary_en": "Authoritative department portal for Tamil Nadu Panchayat schemes and circulars.",
                "official_url": "https://tnrd.tn.gov.in/",
                "source": demo_source,
                "retrieved_at": now,
                "verification_status": VerificationStatus.VERIFIED,
                "verified_by": users["demo_district"],
                "verified_at": now,
                "visibility": VisibilityLevel.DEMO,
                "created_by": users["demo_superadmin"],
            },
        )

        # 6. Jurisdictions
        JurisdictionAssignment.objects.get_or_create(
            user=users["demo_panchayat"],
            role=roles[RoleCode.PANCHAYAT_OPERATOR],
            scope_level=ScopeLevel.PANCHAYAT,
            panchayat=first_vp,
            defaults={"assigned_by": users["demo_superadmin"]},
        )
        JurisdictionAssignment.objects.get_or_create(
            user=users["demo_block"],
            role=roles[RoleCode.BLOCK_REVIEWER],
            scope_level=ScopeLevel.BLOCK,
            block=blocks["DEMO-BLK-01"],
            defaults={"assigned_by": users["demo_superadmin"]},
        )
        JurisdictionAssignment.objects.get_or_create(
            user=users["demo_district"],
            role=roles[RoleCode.DISTRICT_REVIEWER],
            scope_level=ScopeLevel.DISTRICT,
            district=district,
            defaults={"assigned_by": users["demo_superadmin"]},
        )
        JurisdictionAssignment.objects.get_or_create(
            user=users["demo_superadmin"],
            role=roles[RoleCode.PLATFORM_ADMIN],
            scope_level=ScopeLevel.DISTRICT,
            district=district,
            defaults={"assigned_by": users["demo_superadmin"]},
        )

        # 7. Default AppConfig
        AppConfig.objects.get_or_create(
            key="stale_record_days",
            defaults={"value": {"days": 90}, "description": "Threshold for flagging stale records."},
        )
        AppConfig.objects.get_or_create(
            key="demo_mode_enabled",
            defaults={"value": {"enabled": True}, "description": "Displays clearly labelled DEMO data banner."},
        )

        self.stdout.write(self.style.SUCCESS("Seeded DEMO Krishnagiri dataset and demo accounts successfully."))
