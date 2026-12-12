"""Deterministic district-wide synthetic DEMO facilities, development works, and announcements."""
import random
from datetime import date, timedelta
from decimal import Decimal
from django.db import transaction
from django.utils import timezone

from apps.civic.models import (
    Announcement,
    AnnouncementType,
    DevelopmentWork,
    FacilityOperationalStatus,
    GovernmentSchemeReference,
    PublicFacility,
    WorkStatus,
)
from apps.core.models import User
from apps.governance.models import VerificationStatus, VisibilityLevel
from apps.locations.data.krishnagiri_reconciled_data import RECONCILED_BLOCKS_DATA
from apps.locations.models import District, VillagePanchayat
from .schemes import ensure_facility_categories
from .sources import ensure_demo_source

# (category_slug, en_template, ta_template, desc_en_template, desc_ta_template)
FACILITY_TEMPLATES = [
    (
        "water-supply",
        "Overhead Water Tank (OHT) — {hab_en}",
        "மேல்நிலை குடிநீர் தொட்டி — {hab_ta}",
        "60,000-litre RCC overhead drinking water storage tank serving {hab_en} habitation in {vp_en} Panchayat.",
        "{vp_ta} ஊராட்சியின் {hab_ta} குடியிருப்பிற்கு குடிநீர் வழங்கும் 60,000 லிட்டர் மேல்நிலை நீர்த்தேக்கத் தொட்டி.",
    ),
    (
        "water-supply",
        "Drinking Water Borewell & Mini Power Pump — {hab_en}",
        "குடிநீர் ஆழ்துளை கிணறு மற்றும் மின்மோட்டார் — {hab_ta}",
        "Deep borewell with submersible pump and distribution standpost serving Ward {ward} in {vp_en}.",
        "{vp_ta} ஊராட்சி வார்டு {ward} மக்களுக்கு குடிநீர் வழங்கும் ஆழ்துளை கிணறு மற்றும் மின்மோட்டார்.",
    ),
    (
        "water-supply",
        "Public Tap & RO Drinking Water Unit — {hab_en}",
        "பொது குடிநீர் குழாய் & சுத்திகரிப்பு நிலையம் — {hab_ta}",
        "Community drinking water RO kiosk and public tap cluster located near {hab_en} main street.",
        "{hab_ta} பிரதான தெரு அருகே அமைந்துள்ள பொது சுத்திகரிக்கப்பட்ட குடிநீர் நிலையம்.",
    ),
    (
        "roads-streets",
        "Cement Concrete Internal Road — {hab_en}",
        "சிமெண்ட் கான்கிரீட் உள்சாலை — {hab_ta}",
        "Paved cement concrete internal street connecting {hab_en} households to the main panchayat road.",
        "{hab_ta} குடியிருப்பை பிரதான ஊராட்சி சாலையுடன் இணைக்கும் சிமெண்ட் கான்கிரீட் தெரு.",
    ),
    (
        "roads-streets",
        "Village Main Link Road & Culvert — {hab_en}",
        "கிராம பிரதான இணைப்பு சாலை & சிறுபாலம் — {hab_ta}",
        "All-weather black-topped link road with box culvert drainage serving {hab_en} and adjoining hamlets.",
        "{hab_ta} மற்றும் அருகிலுள்ள குக்கிராமங்களை இணைக்கும் தார் சாலை மற்றும் சிறுபாலம்.",
    ),
    (
        "streetlights",
        "LED Streetlight Feeder Zone — Ward {ward} ({hab_en})",
        "எல்.இ.டி தெருவிளக்கு மின்பாதை — வார்டு {ward} ({hab_ta})",
        "Automated timer-controlled LED streetlight network illuminating public pathways in Ward {ward} of {vp_en}.",
        "{vp_ta} ஊராட்சி வார்டு {ward} பகுதிகளில் பொருத்தப்பட்டுள்ள எல்.இ.டி தெருவிளக்கு அமைப்பு.",
    ),
    (
        "streetlights",
        "Solar Streetlight & High-Mast Unit — {hab_en}",
        "சூரிய ஒளி தெருவிளக்கு மற்றும் உயர்மட்ட விளக்கு — {hab_ta}",
        "Standalone solar LED lighting installation at {hab_en} bus stop and junction.",
        "{hab_ta} பேருந்து நிறுத்தம் மற்றும் சந்திப்பில் நிறுவப்பட்டுள்ள சூரிய ஒளி விளக்கு.",
    ),
    (
        "sanitation",
        "Community Sanitary Complex — {hab_en}",
        "பொது சுகாதார வளாகம் — {hab_ta}",
        "Panchayat community toilet and bathing facility with water storage serving {hab_en} residents.",
        "{hab_ta} பொதுமக்கள் பயன்பாட்டிற்கான குடிநீர் வசதியுடன் கூடிய பொது சுகாதார வளாகம்.",
    ),
    (
        "sanitation",
        "Solid Waste Segregation & Compost Shed — {vp_en}",
        "திடக்கழிவு பிரிப்பு மற்றும் உரக்குழி மையம் — {vp_ta}",
        "Clean village resource recovery shed for biodegradable composting and dry waste sorting in {vp_en}.",
        "{vp_ta} ஊராட்சியில் மக்கும் மற்றும் மக்காத குப்பைகளைப் பிரித்து உரம் தயாரிக்கும் மையம்.",
    ),
    (
        "sanitation",
        "Stormwater & Greywater Drainage Channel — Ward {ward}",
        "மழைநீர் மற்றும் கழிவுநீர் வடிகால் — வார்டு {ward}",
        "Covered masonry stormwater and greywater drain along {hab_en} street in {vp_en}.",
        "{vp_ta} ஊராட்சி {hab_ta} தெருவில் அமைக்கப்பட்டுள்ள கழிவுநீர் வடிகால் அமைப்பு.",
    ),
    (
        "schools",
        "Panchayat Union Primary School — {hab_en}",
        "ஊராட்சி ஒன்றிய தொடக்கப் பள்ளி — {hab_ta}",
        "Government primary school campus with classrooms, drinking water, and mid-day meal kitchen in {hab_en}.",
        "{hab_ta} குடியிருப்பில் உள்ள ஊராட்சி ஒன்றிய தொடக்கப் பள்ளி மற்றும் சத்துணவுக் கூடம்.",
    ),
    (
        "schools",
        "Anganwadi Child Nutrition Centre — Ward {ward} ({hab_en})",
        "அங்கன்வாடி குழந்தைகள் மையம் — வார்டு {ward} ({hab_ta})",
        "ICDS Anganwadi centre providing early childhood care and nutrition support in {hab_en}.",
        "{hab_ta} பகுதியில் செயல்படும் ஒருங்கிணைந்த குழந்தைகள் வளர்ச்சி அங்கன்வாடி மையம்.",
    ),
    (
        "schools",
        "Rural Public Library & Reading Room — {vp_en}",
        "கிராமப்புற பொது நூலகம் — {vp_ta}",
        "Village Panchayat library and study centre stocked with Tamil/English newspapers and reference books.",
        "{vp_ta} ஊராட்சி பொது நூலகம் மற்றும் மாணவர்கள் வாசிப்பு மையம்.",
    ),
    (
        "public-buildings",
        "Village Panchayat Office & e-Sevai Centre — {vp_en}",
        "கிராம ஊராட்சி அலுவலகம் & இ-சேவை மையம் — {vp_ta}",
        "Main Panchayat Secretariat building housing administrative records, Grama Sabha notice board, and e-Sevai desk.",
        "{vp_ta} கிராம ஊராட்சி மன்ற அலுவலகம் மற்றும் இ-சேவை குடிமக்கள் சேவை மையம்.",
    ),
    (
        "public-buildings",
        "Rural Community Hall & PDS Fair Price Shop — {hab_en}",
        "சமுதாயக் கூடம் & நியாய விலைக் கடை — {hab_ta}",
        "Multi-purpose Panchayat community hall and public distribution outlet serving {hab_en}.",
        "{hab_ta} பகுதியில் அமைந்துள்ள சமுதாயக் கூடம் மற்றும் பொது விநியோக நியாய விலைக் கடை.",
    ),
    (
        "healthcare",
        "Health & Wellness Sub-Centre — {vp_en}",
        "கிராம நலவாழ்வு துணை சுகாதார நிலையம் — {vp_ta}",
        "Village Health Sub-Centre providing primary maternal, child immunization, and basic OPD checkups in {vp_en}.",
        "{vp_ta} ஊராட்சியில் தாய்-சேய் நலம் மற்றும் முதலுதவி மருத்துவ சேவை வழங்கும் துணை சுகாதார நிலையம்.",
    ),
    (
        "agriculture-environment",
        "Village Pond / Oorani & Rainwater Harvesting — {hab_en}",
        "கிராமக் குளம் / ஊரணி & மழைநீர் சேகரிப்பு — {hab_ta}",
        "Traditional village water storage pond and groundwater recharge bund serving {hab_en} ayacut and cattle.",
        "{hab_ta} பகுதியில் நிலத்தடி நீர் செறிவூட்டல் மற்றும் கால்நடைகளுக்கான கிராம ஊரணி.",
    ),
    (
        "agriculture-environment",
        "Panchayat Tree Plantation & Nursery Block — {vp_en}",
        "ஊராட்சி மரக்கன்று நடுகை மற்றும் நாற்றங்கால் — {vp_ta}",
        "Community avenue plantation and native shade-tree greenbelt maintained under rural employment convergence.",
        "{vp_ta} ஊராட்சியில் ஊரக வேலை உறுதித் திட்டம் மூலம் பராமரிக்கப்படும் பசுமை மரக்கன்று தோட்டம்.",
    ),
]

WORK_TEMPLATES = [
    ("Roads & Connectivity", "Concrete Street Pavement in Ward {ward} of {vp_en}", "{vp_ta} வார்டு {ward}-ல் சிமெண்ட் சாலை அமைத்தல்", "MGSMT", 350000, 1400000),
    ("Roads & Connectivity", "Village Link Road Strengthening & Black-Topping — {hab_en}", "{hab_ta} இணைப்பு தார் சாலை மேம்பாட்டுப் பணி", "TNRRIS", 800000, 3200000),
    ("Roads & Connectivity", "Box Culvert & Cross-Drainage Construction at {hab_en}", "{hab_ta} பகுதியில் சிறுபாலம் மற்றும் வடிகால் அமைத்தல்", "MLACDS", 250000, 950000),
    ("Drinking Water", "Household Tap Connection & Pipeline Extension — {hab_en}", "{hab_ta} குடியிருப்பில் குடிநீர் குழாய் இணைப்பு விரிவாக்கம்", "Jal Jeevan Mission", 400000, 1800000),
    ("Drinking Water", "Overhead Water Tank Repair & Chlorination Unit — {vp_en}", "{vp_ta} மேல்நிலை குடிநீர் தொட்டி சீரமைப்புப் பணி", "15th Finance Commission", 180000, 650000),
    ("Water Conservation", "Village Pond / Oorani Desilting & Bund Strengthening — {hab_en}", "{hab_ta} கிராமக் குளம் / ஊரணி தூர்வாரும் பணி", "MGNREGS", 300000, 1100000),
    ("Water Conservation", "Rainwater Harvesting & Recharge Shafts — {vp_en}", "{vp_ta} மழைநீர் சேகரிப்பு மற்றும் நிலத்தடி நீர் செறிவூட்டல்", "KAVIADP", 150000, 520000),
    ("Education & Sanitation", "Anganwadi Building Renovation & Child-Friendly Play Area — {hab_en}", "{hab_ta} அங்கன்வாடி கட்டிடப் பராமரிப்புப் பணி", "AGAMT-II", 220000, 750000),
    ("Education & Sanitation", "Panchayat Union School Toilet & Drinking Water Block — {vp_en}", "{vp_ta} பள்ளி கழிப்பறை மற்றும் குடிநீர் வசதிப் பணி", "CFSIDS", 280000, 880000),
    ("Education & Sanitation", "School Compound Wall & Classroom Repair — {hab_en}", "{hab_ta} அரசுப் பள்ளி சுற்றுச்சுவர் மற்றும் வகுப்பறை சீரமைப்பு", "SIDS", 320000, 1250000),
    ("Sanitation", "Solid Waste Management Tricycle & Compost Pit Upgrade — {vp_en}", "{vp_ta} திடக்கழிவு மேலாண்மை மற்றும் உரக்குழி அமைத்தல்", "SBM-G", 160000, 540000),
    ("Sanitation", "Greywater Drainage Channel Construction — Ward {ward}", "வார்டு {ward} கழிவுநீர் வடிகால் கட்டுமானப் பணி", "15th Finance Commission", 210000, 790000),
    ("Streetlights", "Energy-Efficient LED Streetlight Installation — {hab_en}", "{hab_ta} பகுதியில் எல்.இ.டி தெருவிளக்குகள் பொருத்துதல்", "AGAMT-II", 140000, 480000),
    ("Public Buildings", "Community Hall & Rural Library Renovation — {vp_en}", "{vp_ta} சமுதாயக் கூடம் & கிராம நூலகம் புனரமைப்பு", "Namakku Naame Thittam", 350000, 1500000),
    ("Rural Housing", "Cluster Rural Housing Infrastructure Support — {hab_en}", "{hab_ta} ஊரக வீட்டு வசதி அடிப்படை கட்டமைப்புப் பணி", "PMAY-G / KKI", 450000, 2200000),
    ("Environment", "Avenue Tree Plantation & Irrigation Channel Desilting — {vp_en}", "{vp_ta} சாலையோர மரக்கன்று நடுகை & பாசன கால்வாய் தூர்வாருதல்", "MGNREGS", 175000, 620000),
]

ANNOUNCEMENT_TEMPLATES = [
    (
        AnnouncementType.GRAMA_SABHA,
        "[DEMO / SIMULATED] {vp_en} Grama Sabha Meeting — GPDP & Works Review",
        "[மாதிரி நிகழ்வு] {vp_ta} கிராம சபை கூட்டம் — வளர்ச்சித் திட்ட ஆய்வு",
        "Simulated Grama Sabha notice for {vp_en} Village Panchayat covering annual GPDP review, drinking water maintenance, and beneficiary list verification.",
        "{vp_ta} கிராம ஊராட்சியின் ஆண்டு வளர்ச்சித் திட்டம் (GPDP), குடிநீர் பராமரிப்பு மற்றும் பயனாளிகள் பட்டியல் சரிபார்ப்பு குறித்த மாதிரி கிராம சபை அறிவிப்பு.",
        "Panchayat Office Courtyard, {vp_en}",
    ),
    (
        AnnouncementType.GRAMA_SABHA,
        "[DEMO / SIMULATED] {vp_en} Special Grama Sabha — Water & Sanitation Consultation",
        "[மாதிரி நிகழ்வு] {vp_ta} சிறப்பு கிராம சபை — குடிநீர் & சுகாதார ஆலோசனை",
        "Demonstration consultation notice for {hab_en} and {vp_en} residents on household tap connections and solid waste collection.",
        "{vp_ta} மற்றும் {hab_ta} குடியிருப்புகளில் குழாய் குடிநீர் இணைப்பு மற்றும் திடக்கழிவு சேகரிப்பு குறித்த மாதிரி சிறப்பு கிராம சபை அறிவிப்பு.",
        "Panchayat Union Primary School Ground, {hab_en}",
    ),
    (
        AnnouncementType.PUBLIC_NOTICE,
        "[DEMO / SIMULATED] {vp_en} Overhead Tank Cleaning & Pipeline Maintenance Notice",
        "[மாதிரி நிகழ்வு] {vp_ta} மேல்நிலை குடிநீர் தொட்டி சுத்தம் மற்றும் பராமரிப்பு அறிவிப்பு",
        "Simulated utility maintenance notice informing {hab_en} wards about scheduled chlorination and pipeline valve inspection.",
        "{hab_ta} வார்டுகளில் குடிநீர் தொட்டி குளோரினேஷன் மற்றும் குழாய் பராமரிப்பு பணிகள் குறித்த மாதிரி அறிவிப்பு.",
        "Water Supply Pump House, {hab_en}",
    ),
    (
        AnnouncementType.PUBLIC_NOTICE,
        "[DEMO / SIMULATED] {vp_en} MGNREGS & Housing Beneficiary Awareness Camp",
        "[மாதிரி நிகழ்வு] {vp_ta} 100 நாள் வேலை & வீட்டு வசதி விழிப்புணர்வு முகாம்",
        "Simulated awareness camp notice for job card renewal, PMAY-G / Kalaignarin Kanavu Illam verification, and SHG livelihood support.",
        "வேலை அட்டை புதுப்பித்தல், ஊரக வீட்டு வசதி மற்றும் மகளிர் சுயஉதவிக்குழு திட்டங்கள் குறித்த மாதிரி விழிப்புணர்வு முகாம்.",
        "Rural Community Hall, {vp_en}",
    ),
    (
        AnnouncementType.GENERAL,
        "[DEMO / SIMULATED] {vp_en} Sanitation Drive, Health Camp & Tree Plantation",
        "[மாதிரி நிகழ்வு] {vp_ta} தூய்மைப் பணி, மருத்துவ முகாம் & மரக்கன்று நடுகை",
        "Simulated community drive combining village sanitation awareness, primary health screening, and native sapling planting at {hab_en}.",
        "{hab_ta} பகுதியில் தூய்மை விழிப்புணர்வு, ஆரம்ப மருத்துவ பரிசோதனை மற்றும் மரக்கன்று நடுகை குறித்த மாதிரி அறிவிப்பு.",
        "Health Sub-Centre & Panchayat Campus, {vp_en}",
    ),
    (
        AnnouncementType.GENERAL,
        "[DEMO / SIMULATED] {vp_en} School Infrastructure & FY Planning Review",
        "[மாதிரி நிகழ்வு] {vp_ta} பள்ளி உட்கட்டமைப்பு & நிதியாண்டு திட்டமிடல் அறிவிப்பு",
        "Simulated public update on Panchayat Union school repairs and upcoming financial year development proposals in {vp_en}.",
        "{vp_ta} ஊராட்சி ஒன்றிய பள்ளிப் பராமரிப்பு மற்றும் எதிர்வரும் நிதியாண்டு வளர்ச்சிப் பணிகள் குறித்த மாதிரி அறிவிப்பு.",
        "Panchayat e-Sevai & Library Complex, {vp_en}",
    ),
]


def _pick_weighted_status(rng: random.Random, choices: list[tuple[str, float]]) -> str:
    r = rng.random()
    acc = 0.0
    for val, weight in choices:
        acc += weight
        if r <= acc:
            return val
    return choices[-1][0]


@transaction.atomic
def seed_district_demo_civic_data(
    *,
    seed_value: int = 20261212,
    demo_users: dict,
    now=None,
) -> dict:
    """Deterministically populate ~4,700+ facilities, ~2,400+ works, and ~1,200+ notices."""
    now = now or timezone.now()
    today = now.date()
    rng = random.Random(seed_value)
    demo_source = ensure_demo_source(now)
    categories = ensure_facility_categories()

    district = District.objects.filter(lgd_code="531").first() or District.objects.first()
    if district is None:
        raise RuntimeError("District missing.")

    # Ensure 1 DEMO GovernmentSchemeReference note exists
    GovernmentSchemeReference.objects.update_or_create(
        title_en="TNRD Rural Development Portal Reference (Demo Entry)",
        defaults={
            "state": district.state,
            "title_ta": "தமிழ்நாடு ஊரக வளர்ச்சித் துறை இணையதளம் (மாதிரி)",
            "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
            "summary_en": "Demonstration reference entry illustrating how scheme links are indexed and isolated when Demo Mode is OFF.",
            "summary_ta": "மாதிரி பயன்முறை இயக்கத்தில் இருக்கும்போது காட்டப்படும் திட்ட மாதிரிப் பதிவு.",
            "official_url": "https://tnrd.tn.gov.in/",
            "source": demo_source,
            "retrieved_at": now,
            "verification_status": VerificationStatus.VERIFIED,
            "verified_by": demo_users["district_reviewers"][0],
            "verified_at": now,
            "visibility": VisibilityLevel.DEMO,
            "created_by": demo_users["users"]["demo_superadmin"],
        },
    )

    # Index habitation metadata by (block_name, vp_name)
    hab_lookup: dict[tuple[str, str], dict] = {}
    for blk in RECONCILED_BLOCKS_DATA:
        for vp_meta in blk["panchayats"]:
            hab_lookup[(blk["name_en"], vp_meta["name_en"])] = vp_meta

    # Remove previously generated synthetic bulk records on rebuild/rerun?
    # Better: use stable unique keys (work_code for works; (panchayat_id, name_en) for facilities;
    # (panchayat_id, title_en) for announcements) and bulk_create missing ones for idempotency!
    existing_fac_keys = set(
        PublicFacility.objects.filter(source=demo_source).values_list("panchayat_id", "name_en")
    )
    existing_wrk_codes = set(
        DevelopmentWork.objects.filter(source=demo_source).values_list("work_code", flat=True)
    )
    existing_ann_keys = set(
        Announcement.objects.filter(source=demo_source).values_list("panchayat_id", "title_en")
    )

    all_vps = list(
        VillagePanchayat.objects.select_related("block").order_by("block__name_en", "name_en")
    )
    block_reviewers = demo_users["block_reviewers"]
    operators_by_block = demo_users["operators_by_block"]

    facilities_to_create: list[PublicFacility] = []
    works_to_create: list[DevelopmentWork] = []
    announcements_to_create: list[Announcement] = []

    work_seq = 1
    for vp in all_vps:
        vp_rng = random.Random(f"{seed_value}:{vp.lgd_code}")
        blk_code = vp.block.lgd_code
        blk_reviewer = block_reviewers.get(blk_code) or demo_users["district_reviewers"][0]
        blk_ops = operators_by_block.get(blk_code) or []
        op_user: User = blk_ops[0][0] if blk_ops else demo_users["users"]["demo_panchayat"]

        meta = hab_lookup.get((vp.block.name_en, vp.name_en))
        habs_en = (meta["habs_en"] if meta and meta["habs_en"] else [vp.name_en])
        habs_ta = (meta["habs_ta"] if meta and meta["habs_ta"] else [vp.name_ta or vp.name_en])
        ward_cnt = max(6, (meta["ward_cnt"] if meta and meta["ward_cnt"] else 9))

        is_demo_sample_vp = vp.visibility == VisibilityLevel.DEMO

        # 1. Facilities: 14-15 for every PUBLIC VP (~4,800), 6 for each DEMO sample VP (~78)
        fac_target = 6 if is_demo_sample_vp else vp_rng.randint(13, 16)
        chosen_facs = vp_rng.sample(FACILITY_TEMPLATES, k=min(fac_target, len(FACILITY_TEMPLATES)))
        for f_idx, (cat_slug, en_tpl, ta_tpl, desc_en_tpl, desc_ta_tpl) in enumerate(chosen_facs):
            h_idx = f_idx % len(habs_en)
            hab_en = habs_en[h_idx]
            hab_ta = habs_ta[h_idx] if h_idx < len(habs_ta) else hab_en
            ward = (f_idx % ward_cnt) + 1
            vp_ta = vp.name_ta or vp.name_en
            name_en = f"DEMO {en_tpl.format(hab_en=hab_en, vp_en=vp.name_en, ward=ward)}"[:200]
            op_status = _pick_weighted_status(
                vp_rng,
                [
                    (FacilityOperationalStatus.FUNCTIONAL, 0.62),
                    (FacilityOperationalStatus.PARTIAL, 0.18),
                    (FacilityOperationalStatus.NON_FUNCTIONAL, 0.12),
                    (FacilityOperationalStatus.NOT_AVAILABLE, 0.08),
                ],
            )
            if (vp.id, name_en) in existing_fac_keys:
                continue
            existing_fac_keys.add((vp.id, name_en))

            facilities_to_create.append(
                PublicFacility(
                    panchayat=vp,
                    category=categories[cat_slug],
                    name_en=name_en,
                    name_ta=f"மாதிரி {ta_tpl.format(hab_ta=hab_ta, vp_ta=vp_ta, ward=ward)}"[:200],
                    description_en=desc_en_tpl.format(hab_en=hab_en, vp_en=vp.name_en, ward=ward),
                    description_ta=desc_ta_tpl.format(hab_ta=hab_ta, vp_ta=vp_ta, ward=ward),
                    operational_status=op_status,
                    location_text=f"Ward {ward}, {hab_en}, {vp.name_en}",
                    source=demo_source,
                    retrieved_at=now,
                    verification_status=VerificationStatus.VERIFIED,
                    verified_by=blk_reviewer,
                    verified_at=now,
                    visibility=VisibilityLevel.DEMO,
                    created_by=op_user,
                    updated_by=op_user,
                )
            )

        # 2. Development Works: 7-8 for every PUBLIC VP (~2,450), 3 for each DEMO sample VP (~39)
        wrk_target = 3 if is_demo_sample_vp else vp_rng.randint(6, 9)
        chosen_wrks = vp_rng.sample(WORK_TEMPLATES, k=min(wrk_target, len(WORK_TEMPLATES)))
        for w_idx, (w_cat, en_tpl, ta_tpl, scheme, min_amt, max_amt) in enumerate(chosen_wrks):
            h_idx = w_idx % len(habs_en)
            hab_en = habs_en[h_idx]
            hab_ta = habs_ta[h_idx] if h_idx < len(habs_ta) else hab_en
            ward = ((w_idx + 2) % ward_cnt) + 1
            vp_ta = vp.name_ta or vp.name_en

            fy = _pick_weighted_status(
                vp_rng, [("2026-27", 0.35), ("2025-26", 0.35), ("2024-25", 0.20), ("2023-24", 0.10)]
            )
            fy_short = fy.replace("-", "")
            work_code = f"DEMO-{fy_short}-{work_seq:05d}"
            work_seq += 1

            w_status = _pick_weighted_status(
                vp_rng,
                [
                    (WorkStatus.COMPLETED, 0.40),
                    (WorkStatus.IN_PROGRESS, 0.35),
                    (WorkStatus.PLANNED, 0.20),
                    (WorkStatus.HALTED, 0.03),
                    (WorkStatus.NOT_AVAILABLE, 0.02),
                ],
            )
            # Logical date consistency per status
            fy_start_year = int(fy.split("-")[0])
            base_start = date(fy_start_year, vp_rng.randint(4, 11), vp_rng.randint(1, 28))
            if w_status == WorkStatus.COMPLETED:
                start_date = min(base_start, today - timedelta(days=30))
                completion_date = min(today - timedelta(days=vp_rng.randint(1, 20)), start_date + timedelta(days=vp_rng.randint(45, 210)))
                if completion_date < start_date:
                    completion_date = start_date + timedelta(days=30)
            elif w_status == WorkStatus.IN_PROGRESS:
                start_date = min(base_start, today - timedelta(days=10))
                completion_date = None
            elif w_status == WorkStatus.PLANNED:
                start_date = today + timedelta(days=vp_rng.randint(15, 120))
                completion_date = None
            else:
                start_date = min(base_start, today - timedelta(days=60))
                completion_date = None

            # ~10% missing budget for realistic completeness variation (Section 14)
            if vp_rng.random() < 0.10:
                sanctioned_amt = None
            else:
                raw_amt = vp_rng.randint(min_amt // 10000, max_amt // 10000) * 10000
                sanctioned_amt = Decimal(f"{raw_amt}.00")

            if work_code in existing_wrk_codes:
                continue
            existing_wrk_codes.add(work_code)

            works_to_create.append(
                DevelopmentWork(
                    panchayat=vp,
                    work_code=work_code,
                    title_en=f"DEMO {en_tpl.format(hab_en=hab_en, vp_en=vp.name_en, ward=ward)}"[:255],
                    title_ta=f"மாதிரி {ta_tpl.format(hab_ta=hab_ta, vp_ta=vp_ta, ward=ward)}"[:255],
                    category=w_cat,
                    financial_year=fy,
                    work_status=w_status,
                    sanctioned_amount_inr=sanctioned_amt,
                    scheme_name=scheme,
                    start_date=start_date,
                    completion_date=completion_date,
                    source=demo_source,
                    retrieved_at=now,
                    verification_status=VerificationStatus.VERIFIED,
                    verified_by=blk_reviewer,
                    verified_at=now,
                    visibility=VisibilityLevel.DEMO,
                    created_by=op_user,
                    updated_by=op_user,
                )
            )

        # 3. Announcements: 3-4 for every PUBLIC VP (~1,150), 2 for each DEMO sample VP (~26)
        ann_target = 2 if is_demo_sample_vp else vp_rng.randint(3, 4)
        chosen_anns = vp_rng.sample(ANNOUNCEMENT_TEMPLATES, k=min(ann_target, len(ANNOUNCEMENT_TEMPLATES)))
        for a_idx, (a_type, title_en_tpl, title_ta_tpl, sum_en_tpl, sum_ta_tpl, venue_tpl) in enumerate(chosen_anns):
            hab_en = habs_en[a_idx % len(habs_en)]
            hab_ta = habs_ta[a_idx % len(habs_ta)] if (a_idx % len(habs_ta)) < len(habs_ta) else hab_en
            vp_ta = vp.name_ta or vp.name_en
            title_en = title_en_tpl.format(vp_en=vp.name_en, hab_en=hab_en)[:255]

            # Mix past (-120d to -5d), current (-4d to +5d), and future (+6d to +75d) events
            bucket = vp_rng.random()
            if bucket < 0.40:
                ev_date = today - timedelta(days=vp_rng.randint(5, 120))
            elif bucket < 0.55:
                ev_date = today + timedelta(days=vp_rng.randint(-4, 5))
            else:
                ev_date = today + timedelta(days=vp_rng.randint(6, 75))

            if (vp.id, title_en) in existing_ann_keys:
                continue
            existing_ann_keys.add((vp.id, title_en))

            announcements_to_create.append(
                Announcement(
                    district=district,
                    panchayat=vp,
                    announcement_type=a_type,
                    title_en=title_en,
                    title_ta=title_ta_tpl.format(vp_ta=vp_ta, hab_ta=hab_ta)[:255],
                    summary_en=sum_en_tpl.format(vp_en=vp.name_en, hab_en=hab_en),
                    summary_ta=sum_ta_tpl.format(vp_ta=vp_ta, hab_ta=hab_ta),
                    event_date=ev_date,
                    event_venue=venue_tpl.format(vp_en=vp.name_en, hab_en=hab_en)[:255],
                    source=demo_source,
                    retrieved_at=now,
                    verification_status=VerificationStatus.VERIFIED,
                    verified_by=blk_reviewer,
                    verified_at=now,
                    visibility=VisibilityLevel.DEMO,
                    created_by=op_user,
                    updated_by=op_user,
                )
            )

    if facilities_to_create:
        PublicFacility.objects.bulk_create(facilities_to_create, batch_size=500)
    if works_to_create:
        DevelopmentWork.objects.bulk_create(works_to_create, batch_size=500)
    if announcements_to_create:
        Announcement.objects.bulk_create(announcements_to_create, batch_size=500)

    # Apply realistic staleness distribution across DEMO records only (Section 14)
    # 65% <= 30d, 18% 31-90d, 10% 91-180d, 7% 181-365d
    for model_cls in (PublicFacility, DevelopmentWork, Announcement):
        all_demo_ids = list(
            model_cls.objects.filter(visibility=VisibilityLevel.DEMO).values_list("id", flat=True)
        )
        rng.shuffle(all_demo_ids)
        n = len(all_demo_ids)
        if n == 0:
            continue
        i1 = int(n * 0.65)
        i2 = int(n * 0.83)
        i3 = int(n * 0.93)
        model_cls.objects.filter(id__in=all_demo_ids[:i1]).update(
            last_updated_at=now - timedelta(days=rng.randint(1, 28))
        )
        model_cls.objects.filter(id__in=all_demo_ids[i1:i2]).update(
            last_updated_at=now - timedelta(days=rng.randint(32, 85))
        )
        model_cls.objects.filter(id__in=all_demo_ids[i2:i3]).update(
            last_updated_at=now - timedelta(days=rng.randint(95, 175))
        )
        model_cls.objects.filter(id__in=all_demo_ids[i3:]).update(
            last_updated_at=now - timedelta(days=rng.randint(185, 340))
        )

    # Also vary timestamps on DEMO sample Panchayats (never PUBLIC Panchayats!)
    sample_vp_ids = list(
        VillagePanchayat.objects.filter(visibility=VisibilityLevel.DEMO)
        .order_by("lgd_code")
        .values_list("id", flat=True)
    )
    if len(sample_vp_ids) >= 5:
        VillagePanchayat.objects.filter(id__in=sample_vp_ids[-2:]).update(
            last_updated_at=now - timedelta(days=210)
        )
        VillagePanchayat.objects.filter(id__in=sample_vp_ids[-4:-2]).update(
            last_updated_at=now - timedelta(days=115)
        )
        VillagePanchayat.objects.filter(id__in=sample_vp_ids[-6:-4]).update(
            last_updated_at=now - timedelta(days=48)
        )

    return {
        "facilities_created": len(facilities_to_create),
        "works_created": len(works_to_create),
        "announcements_created": len(announcements_to_create),
        "facilities_total_demo": PublicFacility.objects.filter(visibility=VisibilityLevel.DEMO).count(),
        "works_total_demo": DevelopmentWork.objects.filter(visibility=VisibilityLevel.DEMO).count(),
        "announcements_total_demo": Announcement.objects.filter(visibility=VisibilityLevel.DEMO).count(),
    }
