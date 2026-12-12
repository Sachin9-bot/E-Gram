"""Seed [Sample]-prefixed DEMO civic records attached to real Krishnagiri Village Panchayats."""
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
    PublicFacility,
    WorkStatus,
)
from apps.core.models import (
    JurisdictionAssignment,
    Role,
    RoleCode,
    ScopeLevel,
    User,
)
from apps.governance.models import (
    DataSource,
    RecordSubmission,
    ReviewDecision,
    ReviewRequest,
    SourceType,
    VerificationStatus,
    VisibilityLevel,
)
from apps.locations.models import District, VillagePanchayat

SAMPLE_FACILITIES = [
    ("KDP-BLK-01", "Pochampalli", "water-supply", "[Sample] Pochampalli Overhead Water Tank — Main Road", "[Sample] போச்சம்பள்ளி மேல்நிலை குடிநீர் தொட்டி", FacilityOperationalStatus.FUNCTIONAL, "Main Road, Pochampalli"),
    ("KDP-BLK-01", "Kandhikuppam", "schools", "[Sample] Kandhikuppam Panchayat Union Primary School", "[Sample] கந்திகுப்பம் ஊராட்சி ஒன்றிய தொடக்கப் பள்ளி", FacilityOperationalStatus.FUNCTIONAL, "School Street, Kandhikuppam"),
    ("KDP-BLK-01", "Jagadevi", "public-buildings", "[Sample] Jagadevi Village Panchayat Service Centre (e-Sevai)", "[Sample] ஜகதேவி ஊராட்சி சேவை மையம்", FacilityOperationalStatus.FUNCTIONAL, "Panchayat Office Campus"),
    ("KDP-BLK-02", "Bagaloor", "water-supply", "[Sample] Bagaloor Drinking Water Borewell & OHT", "[Sample] பாகலூர் குடிநீர் ஆழ்துளை கிணறு", FacilityOperationalStatus.FUNCTIONAL, "Ward 2, Bagaloor"),
    ("KDP-BLK-02", "Onnalvadi", "streetlights", "[Sample] Onnalvadi LED Streetlight Feeder Zone A", "[Sample] ஒன்னல்வாடி எல்.இ.டி தெருவிளக்கு பகுதி அ", FacilityOperationalStatus.PARTIAL, "Main Bazaar Road"),
    ("KDP-BLK-03", "Barur", "public-buildings", "[Sample] Barur Rural Library & Reading Room", "[Sample] பாரூர் கிராமிய நூலகம்", FacilityOperationalStatus.FUNCTIONAL, "Near Panchayat Office, Barur"),
    ("KDP-BLK-03", "Penneswaramadam", "sanitation", "[Sample] Penneswaramadam Community Sanitary Complex", "[Sample] பெண்ணேஸ்வரமடம் பொது சுகாதார வளாகம்", FacilityOperationalStatus.FUNCTIONAL, "Temple East Street"),
    ("KDP-BLK-04", "Rayakottai", "roads-streets", "[Sample] Rayakottai Bus Stand Approach Road", "[Sample] ராயக்கோட்டை பேருந்து நிலைய இணைப்பு சாலை", FacilityOperationalStatus.FUNCTIONAL, "Rayakottai Town Junction"),
    ("KDP-BLK-04", "Bairamangalam", "schools", "[Sample] Bairamangalam Anganwadi Centre — Ward 3", "[Sample] பைரமங்கலம் அங்கன்வாடி மையம்", FacilityOperationalStatus.FUNCTIONAL, "Ward 3, Bairamangalam"),
    ("KDP-BLK-05", "Kattinayanapalli", "water-supply", "[Sample] Kattinayanapalli Mini Water Tank Unit", "[Sample] காட்டிநாயனப்பள்ளி சிறிய குடிநீர் தொட்டி", FacilityOperationalStatus.FUNCTIONAL, "North Colony"),
    ("KDP-BLK-05", "Periyamuthur", "sanitation", "[Sample] Periyamuthur Solid Waste Segregation Shed", "[Sample] பெரியமுத்தூர் திடக்கழிவு பிரிப்பு மையம்", FacilityOperationalStatus.FUNCTIONAL, "East Periyamuthur"),
    ("KDP-BLK-06", "Mathur", "public-buildings", "[Sample] Mathur Village Administrative & Panchayat Complex", "[Sample] மத்தூர் ஊராட்சி அலுவலக வளாகம்", FacilityOperationalStatus.FUNCTIONAL, "Mathur Main Road"),
    ("KDP-BLK-07", "Shoolagiri", "streetlights", "[Sample] Shoolagiri Solar High-Mast Light — Junction", "[Sample] சூளகிரி சூரிய ஒளி உயர்மட்ட விளக்கு", FacilityOperationalStatus.FUNCTIONAL, "NH Junction, Shoolagiri"),
    ("KDP-BLK-07", "Berigai", "schools", "[Sample] Berigai Panchayat Union Middle School", "[Sample] பேரிகை ஊராட்சி ஒன்றிய நடுநிலைப் பள்ளி", FacilityOperationalStatus.FUNCTIONAL, "Berigai"),
    ("KDP-BLK-08", "Thally", "water-supply", "[Sample] Thally Public Drinking Water Distribution Point", "[Sample] தளி பொது குடிநீர் விநியோக நிலையம்", FacilityOperationalStatus.FUNCTIONAL, "Thally Bazar"),
    ("KDP-BLK-08", "Anchetty", "public-buildings", "[Sample] Anchetty Rural Community Hall", "[Sample] அஞ்செட்டி கிராம சமுதாயக் கூடம்", FacilityOperationalStatus.PARTIAL, "Anchetty Main Road"),
    ("KDP-BLK-09", "Kallavi", "roads-streets", "[Sample] Kallavi Main Village Cement Concrete Street", "[Sample] கல்லாவி சிமெண்ட் சாலை", FacilityOperationalStatus.FUNCTIONAL, "Ward 1, Kallavi"),
    ("KDP-BLK-10", "Veppanapalli", "sanitation", "[Sample] Veppanapalli Greywater Drainage Channel", "[Sample] வேப்பனப்பள்ளி கழிவுநீர் வடிகால்", FacilityOperationalStatus.FUNCTIONAL, "Market Street"),
]

SAMPLE_WORKS = [
    ("KDP-BLK-01", "Pochampalli", "SMP-WRK-001", "[Sample] Pochampalli Panchayat Link Road Strengthening (TNRRIS)", "[Sample] போச்சம்பள்ளி இணைப்பு சாலை மேம்பாட்டுப் பணி", "Roads & Connectivity", "2026-27", WorkStatus.IN_PROGRESS, "TNRRIS"),
    ("KDP-BLK-01", "Kandhikuppam", "SMP-WRK-002", "[Sample] Kandhikuppam School Compound Wall & Toilet Renovation", "[Sample] கந்திகுப்பம் பள்ளி சுற்றுச்சுவர் பணி", "Education & Sanitation", "2025-26", WorkStatus.COMPLETED, "AGAMT-II"),
    ("KDP-BLK-02", "Bagaloor", "SMP-WRK-003", "[Sample] Bagaloor Household Tap Connection Extension (JJM)", "[Sample] பாகலூர் குடிநீர் குழாய் இணைப்புப் பணி", "Drinking Water", "2026-27", WorkStatus.IN_PROGRESS, "Jal Jeevan Mission"),
    ("KDP-BLK-03", "Barur", "SMP-WRK-004", "[Sample] Barur Lake Bund Desilting & Strengthening", "[Sample] பாரூர் ஏரி கரை தூர்வாரும் பணி", "Water Conservation", "2025-26", WorkStatus.COMPLETED, "MGNREGS"),
    ("KDP-BLK-04", "Rayakottai", "SMP-WRK-005", "[Sample] Rayakottai LED Streetlight Upgrade — Phase I", "[Sample] ராயக்கோட்டை தெருவிளக்கு மேம்பாடு", "Streetlights", "2026-27", WorkStatus.PLANNED, "15th Finance Commission"),
    ("KDP-BLK-05", "Kattinayanapalli", "SMP-WRK-006", "[Sample] Kattinayanapalli Rural Concrete Road Construction", "[Sample] காட்டிநாயனப்பள்ளி கான்கிரீட் சாலை அமைப்பு", "Roads & Connectivity", "2024-25", WorkStatus.COMPLETED, "PMGSY / TNRRIS"),
    ("KDP-BLK-06", "Mathur", "SMP-WRK-007", "[Sample] Mathur Solid Waste Collection Tricycle & Compost Pit", "[Sample] மத்தூர் திடக்கழிவு உரக்குழி பணி", "Sanitation", "2025-26", WorkStatus.COMPLETED, "SBM-G"),
    ("KDP-BLK-07", "Berigai", "SMP-WRK-008", "[Sample] Berigai Anganwadi Building Maintenance", "[Sample] பேரிகை அங்கன்வாடி கட்டிட பராமரிப்பு", "Public Buildings", "2026-27", WorkStatus.IN_PROGRESS, "AGAMT-II"),
    ("KDP-BLK-08", "Anchetty", "SMP-WRK-009", "[Sample] Anchetty Culvert & Storm Drain Repair", "[Sample] அஞ்செட்டி சிறுபாலம் மற்றும் வடிகால் சீரமைப்பு", "Roads & Connectivity", "2026-27", WorkStatus.PLANNED, "MLACDS"),
    ("KDP-BLK-09", "Kallavi", "SMP-WRK-010", "[Sample] Kallavi Community Overhead Tank Desilting & Painting", "[Sample] கல்லாவி குடிநீர் தொட்டி பராமரிப்பு", "Drinking Water", "2025-26", WorkStatus.COMPLETED, "Jal Jeevan Mission"),
    ("KDP-BLK-10", "Veppanapalli", "SMP-WRK-011", "[Sample] Veppanapalli Village Pond Rejuvenation", "[Sample] வேப்பனப்பள்ளி குளம் புனரமைப்புப் பணி", "Water Conservation", "2026-27", WorkStatus.IN_PROGRESS, "MGNREGS"),
]

SAMPLE_NOTICES = [
    ("KDP-BLK-01", "Pochampalli", AnnouncementType.GRAMA_SABHA, "[Sample] Pochampalli Grama Sabha Meeting Agenda Preview", "[Sample] போச்சம்பள்ளி கிராம சபை கூட்ட முன்னோட்ட அறிவிப்பு", "Demonstration notice illustrating how Panchayat Grama Sabha date, venue, and agenda are published.", "Panchayat Office Courtyard, Pochampalli"),
    ("KDP-BLK-02", "Bagaloor", AnnouncementType.GRAMA_SABHA, "[Sample] Bagaloor Grama Sabha Drinking Water Review Notice", "[Sample] பாகலூர் கிராம சபை குடிநீர் ஆய்வு அறிவிப்பு", "Sample notice for reviewing household tap connections and sanitation works.", "Bagaloor Panchayat Union School Ground"),
    ("KDP-BLK-04", "Rayakottai", AnnouncementType.PUBLIC_NOTICE, "[Sample] Rayakottai Streetlight Maintenance Helplines Notice", "[Sample] ராயக்கோட்டை தெருவிளக்கு பராமரிப்பு மாதிரி அறிவிப்பு", "Demonstration notice showing ward-level public utility maintenance updates.", "Rayakottai Panchayat Office"),
    ("KDP-BLK-07", "Shoolagiri", AnnouncementType.GRAMA_SABHA, "[Sample] Shoolagiri Village Panchayat Grama Sabha Notice", "[Sample] சூளகிரி கிராம சபை கூட்ட அறிவிப்பு", "Sample Grama Sabha meeting preview for Shoolagiri Village Panchayat.", "Shoolagiri Community Hall"),
    ("KDP-BLK-09", "Kallavi", AnnouncementType.GENERAL, "[Sample] Kallavi Solid Waste Collection Schedule Notice", "[Sample] கல்லாவி திடக்கழிவு சேகரிப்பு அட்டவணை அறிவிப்பு", "Demonstration announcement showing weekly waste collection timings.", "Kallavi Main Bazaar"),
]


class Command(BaseCommand):
    help = (
        "Seeds [Sample]-prefixed DEMO facilities, development works, and notices "
        "across real Krishnagiri Village Panchayats (isolated as visibility=DEMO)."
    )

    @transaction.atomic
    def handle(self, *args, **options):
        now = timezone.now()
        demo_src = DataSource.objects.filter(source_type=SourceType.DEMO_SEED).first()
        if demo_src is None:
            demo_src = DataSource.objects.create(
                name="DEMO Seed Dataset — Prototype Planning Data",
                publisher="E Gram Prototype Seed",
                source_type=SourceType.DEMO_SEED,
                reuse_permitted=True,
                attribution_text="Synthetic demonstration records — not official government data.",
                default_retrieved_at=now,
            )

        op_user = User.objects.filter(username="demo_panchayat").first()
        blk_user = User.objects.filter(username="demo_block").first()
        dist_user = User.objects.filter(username="demo_district").first()
        reviewer = blk_user or dist_user

        categories = {c.slug: c for c in FacilityCategory.objects.all()}
        district = District.objects.filter(lgd_code="577").first() or District.objects.first()

        # Assign demo_panchayat to real Pochampalli VP (in Bargur Block) too so login demos show real VP names
        pochampalli_vp = VillagePanchayat.objects.filter(
            block__lgd_code="KDP-BLK-01", name_en="Pochampalli"
        ).first()
        if op_user and pochampalli_vp:
            op_role = Role.objects.filter(code=RoleCode.PANCHAYAT_OPERATOR).first()
            if op_role:
                JurisdictionAssignment.objects.get_or_create(
                    user=op_user,
                    role=op_role,
                    scope_level=ScopeLevel.PANCHAYAT,
                    panchayat=pochampalli_vp,
                )

        fac_count = 0
        for blk_code, vp_name, cat_slug, name_en, name_ta, op_status, loc in SAMPLE_FACILITIES:
            vp = VillagePanchayat.objects.filter(
                block__lgd_code=blk_code, name_en=vp_name
            ).first()
            cat = categories.get(cat_slug)
            if not vp or not cat:
                continue
            PublicFacility.objects.update_or_create(
                panchayat=vp,
                name_en=name_en,
                defaults={
                    "category": cat,
                    "name_ta": name_ta,
                    "operational_status": op_status,
                    "location_text": loc,
                    "description_en": f"Sample demonstration facility entry for {vp.name_en} Village Panchayat.",
                    "source": demo_src,
                    "retrieved_at": now,
                    "verification_status": VerificationStatus.VERIFIED,
                    "verified_by": reviewer,
                    "verified_at": now,
                    "visibility": VisibilityLevel.DEMO,
                    "created_by": op_user,
                },
            )
            fac_count += 1

        wrk_count = 0
        for blk_code, vp_name, work_code, title_en, title_ta, cat, fy, w_status, scheme in SAMPLE_WORKS:
            vp = VillagePanchayat.objects.filter(
                block__lgd_code=blk_code, name_en=vp_name
            ).first()
            if not vp:
                continue
            DevelopmentWork.objects.update_or_create(
                panchayat=vp,
                work_code=work_code,
                defaults={
                    "title_en": title_en,
                    "title_ta": title_ta,
                    "category": cat,
                    "financial_year": fy,
                    "work_status": w_status,
                    "sanctioned_amount_inr": None,  # Never fabricate funding amounts
                    "scheme_name": scheme,
                    "source": demo_src,
                    "retrieved_at": now,
                    "verification_status": VerificationStatus.VERIFIED,
                    "verified_by": reviewer,
                    "verified_at": now,
                    "visibility": VisibilityLevel.DEMO,
                    "created_by": op_user,
                },
            )
            wrk_count += 1

        ann_count = 0
        if district:
            for idx, (blk_code, vp_name, ann_type, title_en, title_ta, summary, venue) in enumerate(
                SAMPLE_NOTICES, start=1
            ):
                vp = VillagePanchayat.objects.filter(
                    block__lgd_code=blk_code, name_en=vp_name
                ).first()
                if not vp:
                    continue
                Announcement.objects.update_or_create(
                    district=district,
                    panchayat=vp,
                    title_en=title_en,
                    defaults={
                        "announcement_type": ann_type,
                        "title_ta": title_ta,
                        "summary_en": summary,
                        "event_date": date.today() + timedelta(days=7 * idx),
                        "event_venue": venue,
                        "source": demo_src,
                        "retrieved_at": now,
                        "verification_status": VerificationStatus.VERIFIED,
                        "verified_by": reviewer,
                        "verified_at": now,
                        "visibility": VisibilityLevel.DEMO,
                        "created_by": op_user,
                    },
                )
                ann_count += 1

        # Create one pending submission in Bargur block so demo_block has an immediate live review item
        if pochampalli_vp and op_user and "water-supply" in categories:
            pending_fac, created = PublicFacility.objects.get_or_create(
                panchayat=pochampalli_vp,
                name_en="[Sample] Pochampalli Ward 4 Solar Pump (Pending Review)",
                defaults={
                    "category": categories["water-supply"],
                    "name_ta": "[Sample] போச்சம்பள்ளி வார்டு 4 சூரிய ஒளி பம்ப்",
                    "operational_status": FacilityOperationalStatus.FUNCTIONAL,
                    "location_text": "Ward 4, Pochampalli",
                    "source": demo_src,
                    "retrieved_at": now,
                    "verification_status": VerificationStatus.SUBMITTED,
                    "visibility": VisibilityLevel.DEMO,
                    "created_by": op_user,
                },
            )
            if created:
                sub = RecordSubmission.objects.create(
                    entity_type="PUBLIC_FACILITY",
                    entity_id=pending_fac.id,
                    submitted_by=op_user,
                    submission_notes="[Sample] Submitted for Block Reviewer demonstration.",
                    current_status=VerificationStatus.SUBMITTED,
                    proposed_visibility=VisibilityLevel.DEMO,
                    snapshot_data={"name_en": pending_fac.name_en, "location_text": "Ward 4, Pochampalli"},
                )
                ReviewRequest.objects.create(submission=sub, decision=ReviewDecision.PENDING)

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded [Sample] DEMO records: {fac_count} facilities, {wrk_count} works, {ann_count} notices."
            )
        )
