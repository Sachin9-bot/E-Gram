"""Verified Central and Tamil Nadu Rural Development Schemes & Official Public Notices.

Every entry is sourced from authoritative government portals:
- Tamil Nadu RDPR Dept: https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/StateSchemes.php
- TNRD Central Schemes: https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/CentralSchemes.php
- Krishnagiri District Administration: https://krishnagiri.nic.in/
- Ministry of Panchayati Raj / Rural Development / Jal Shakti portals.
"""

PUBLIC_SCHEMES_DATA = [
    {
        "title_en": "Mahatma Gandhi National Rural Employment Guarantee Scheme (MGNREGS)",
        "title_ta": "மகாத்மா காந்தி தேசிய ஊரக வேலை உறுதித் திட்டம் (MGNREGS)",
        "department_name": "Ministry of Rural Development / TNRD",
        "summary_en": (
            "Active demand-driven wage employment scheme guaranteeing at least 100 days of "
            "unskilled manual work per financial year to rural households while creating durable "
            "community assets such as ponds, check dams, and rural connectivity works."
        ),
        "summary_ta": (
            "கிராமப்புற குடும்பங்களுக்கு நிதியாண்டிற்கு குறைந்தபட்சம் 100 நாட்கள் வேலைவாய்ப்பு "
            "வழங்கி நீர்நிலைகள் மற்றும் பொதுச் சொத்துகளை உருவாக்கும் ஒன்றிய-மாநில திட்டம்."
        ),
        "eligibility_notes_en": "Adult members of rural households holding a valid Job Card issued by the Village Panchayat.",
        "eligibility_notes_ta": "கிராம ஊராட்சியில் வேலை அட்டை பெற்ற கிராமப்புற வயது வந்தோர்.",
        "official_url": "https://nrega.nic.in/",
        "source_key": "mord",
    },
    {
        "title_en": "Pradhan Mantri Awaas Yojana – Gramin (PMAY-G)",
        "title_ta": "பிரதமர் ஊரக வீட்டு வசதித் திட்டம் (PMAY-G)",
        "department_name": "Ministry of Rural Development / DRDA Krishnagiri",
        "summary_en": (
            "Active rural housing assistance scheme supporting construction of pucca houses with "
            "basic amenities for eligible houseless and kutcha-dwelling households."
        ),
        "summary_ta": (
            "கிராம ஊராட்சிகளில் வீடற்ற மற்றும் குடிசை வீடுகளில் வசிக்கும் தகுதியான "
            "குடும்பங்களுக்கு கான்கிரீட் வீடு கட்ட நிதியுதவி வழங்கும் திட்டம்."
        ),
        "eligibility_notes_en": "Beneficiaries identified via SECC / Awaas+ permanent waitlist and verified by Grama Sabha.",
        "eligibility_notes_ta": "SECC / Awaas+ பட்டியல் மற்றும் கிராம சபை ஒப்புதலின் அடிப்படையில் தேர்வு.",
        "official_url": "https://pmayg.nic.in/",
        "source_key": "pmayg",
    },
    {
        "title_en": "PM-JANMAN — Tribal Housing & Habitation Development (PMAY-G Convergence)",
        "title_ta": "பி.எம்-ஜன்மன் (PM-JANMAN) — பழங்குடியினர் வீட்டு வசதி & குடியிருப்பு மேம்பாடு",
        "department_name": "Ministry of Rural Development / Ministry of Tribal Affairs / TNRD",
        "summary_en": (
            "Active targeted mission for Particularly Vulnerable Tribal Groups (PVTGs) providing "
            "safe housing, clean drinking water, road connectivity, and basic community amenities."
        ),
        "summary_ta": (
            "பழங்குடியினர் குடியிருப்புகளில் பாதுகாப்பான வீடுகள், குடிநீர், சாலை இணைப்பு மற்றும் "
            "அடிப்படை வசதிகளை நிறைவு செய்யும் சிறப்புத் திட்டம்."
        ),
        "eligibility_notes_en": "Implemented for notified PVTG households and habitations via District Administration / DRDA.",
        "eligibility_notes_ta": "மாவட்ட நிர்வாகம் மற்றும் ஊரக வளர்ச்சி முகமை மூலம் தகுதியான பழங்குடியினர் குடியிருப்புகளில் செயல்படுத்தப்படுகிறது.",
        "official_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/CentralSchemes.php",
        "source_key": "tnrd",
    },
    {
        "title_en": "Jal Jeevan Mission (JJM) — Har Ghar Jal",
        "title_ta": "ஜல் ஜீவன் இயக்கம் (JJM) — வீடு தோறும் குடிநீர் இணைப்பு",
        "department_name": "Department of Drinking Water & Sanitation / TWAD / TNRD",
        "summary_en": (
            "Active national drinking water mission aimed at providing safe and adequate water "
            "through Functional Household Tap Connections (FHTC) to every rural household."
        ),
        "summary_ta": (
            "கிராமப்புற வீடுகளுக்கு குழாய் மூலம் பாதுகாப்பான குடிநீர் இணைப்பு "
            "வழங்குவதற்கான தேசிய மற்றும் மாநில கூட்டுத் திட்டம்."
        ),
        "eligibility_notes_en": "Planned at Village Panchayat level through Village Water and Sanitation Committees (VWSC).",
        "eligibility_notes_ta": "கிராம குடிநீர் மற்றும் சுகாதாரக் குழுக்கள் மூலம் ஊராட்சி அளவில் செயல்படுத்தப்படுகிறது.",
        "official_url": "https://jaljeevanmission.gov.in/",
        "source_key": "jjm",
    },
    {
        "title_en": "Swachh Bharat Mission – Gramin (SBM-G)",
        "title_ta": "தூய்மை பாரத இயக்கம் – ஊரகம் (SBM-G)",
        "department_name": "Department of Drinking Water & Sanitation / DRDA Krishnagiri",
        "summary_en": (
            "Active rural sanitation programme covering solid and liquid waste management, "
            "community sanitary complexes, greywater treatment, and ODF Plus sustainability."
        ),
        "summary_ta": (
            "திட மற்றும் திரவக் கழிவு மேலாண்மை, பொது சுகாதார வளாகங்கள் மற்றும் "
            "தூய்மை கிராம ஊராட்சி பராமரிப்புத் திட்டம்."
        ),
        "eligibility_notes_en": "Executed across all Village Panchayats via Block Development Offices and DRDA.",
        "eligibility_notes_ta": "வட்டார வளர்ச்சி அலுவலகம் மற்றும் ஊராட்சிகள் மூலம் செயல்படுத்தப்படுகிறது.",
        "official_url": "https://swachhbharatmission.ddws.gov.in/",
        "source_key": "ddws",
    },
    {
        "title_en": "Pradhan Mantri Gram Sadak Yojana (PMGSY)",
        "title_ta": "பிரதமர் கிராம சாலைத் திட்டம் (PMGSY)",
        "department_name": "Ministry of Rural Development / TNRD",
        "summary_en": (
            "Active central rural road connectivity scheme providing all-weather road access "
            "to eligible unconnected rural habitations and upgrading major rural through-routes."
        ),
        "summary_ta": (
            "கிராமப்புற குடியிருப்புகளுக்கு அனைத்துப் பருவ சாலை இணைப்பு வழங்கும் "
            "ஒன்றிய-மாநில சாலை மேம்பாட்டுத் திட்டம்."
        ),
        "eligibility_notes_en": "Works prioritized via District Rural Roads Plan (DRRP) and sanctioned by MoRD / TNRD.",
        "eligibility_notes_ta": "மாவட்ட ஊரக சாலைத் திட்டத்தின் கீழ் துறை ஒப்புதலின் மூலம் செயல்படுத்தப்படுகிறது.",
        "official_url": "https://omms.nic.in/",
        "source_key": "tnrd",
    },
    {
        "title_en": "Rashtriya Gram Swaraj Abhiyan (RGSA)",
        "title_ta": "ராஷ்டிரிய கிராம் ஸ்வராஜ் அபியான் (RGSA)",
        "department_name": "Ministry of Panchayati Raj / TNRD",
        "summary_en": (
            "Active governance strengthening scheme supporting Panchayat Bhavan construction, "
            "e-enablement, elected representative training, and Gram Panchayat Development Plan (GPDP) capacity."
        ),
        "summary_ta": (
            "ஊராட்சி மன்றக் கட்டிடங்கள், மின்-ஆளுமை மற்றும் ஊராட்சி நிர்வாகத் திறன் மேம்பாட்டிற்கான "
            "மத்திய பஞ்சாயத்து ராஜ் அமைச்சகத் திட்டம்."
        ),
        "eligibility_notes_en": "Implemented for Panchayati Raj Institutions through SIRD / DRDA.",
        "eligibility_notes_ta": "ஊராட்சி அமைப்புகள் மற்றும் மாவட்ட ஊரக வளர்ச்சி முகமை மூலம் செயல்படுத்தப்படுகிறது.",
        "official_url": "https://panchayat.gov.in/",
        "source_key": "lgd",
    },
    {
        "title_en": "Saansad Adarsh Gram Yojana (SAGY)",
        "title_ta": "நாடாளுமன்ற உறுப்பினர் மாதிரி கிராமத் திட்டம் (SAGY)",
        "department_name": "Ministry of Rural Development / District Administration",
        "summary_en": (
            "Active convergence initiative where Members of Parliament adopt Village Panchayats "
            "to develop holistic Adarsh Gram infrastructure through scheme convergence."
        ),
        "summary_ta": (
            "நாடாளுமன்ற உறுப்பினர்களால் தத்தெடுக்கப்படும் கிராம ஊராட்சிகளில் பல்வேறு திட்டங்களை "
            "ஒருங்கிணைத்து மாதிரி கிராமமாக மேம்படுத்தும் திட்டம்."
        ),
        "eligibility_notes_en": "Village Panchayats identified by Members of Parliament via District Collectorate.",
        "eligibility_notes_ta": "மாவட்ட ஆட்சியர் அலுவலகம் வழியாக நாடாளுமன்ற உறுப்பினரால் தேர்வு செய்யப்படும் ஊராட்சிகள்.",
        "official_url": "https://saanjhi.gov.in/",
        "source_key": "tnrd",
    },
    {
        "title_en": "Member of Parliament Local Area Development Scheme (MPLADS)",
        "title_ta": "நாடாளுமன்ற உறுப்பினர் தொகுதி மேம்பாட்டுத் திட்டம் (MPLADS)",
        "department_name": "Ministry of Statistics & Programme Implementation / DRDA",
        "summary_en": (
            "Active constituency asset creation scheme enabling Members of Parliament to recommend "
            "durable community works such as school classrooms, drinking water, and roads."
        ),
        "summary_ta": (
            "நாடாளுமன்ற உறுப்பினர்களின் பரிந்துரையின் அடிப்படையில் குடிநீர், பள்ளிகள் மற்றும் "
            "சாலைகள் போன்ற நிரந்தர பொதுச் சொத்துகளை உருவாக்கும் திட்டம்."
        ),
        "eligibility_notes_en": "Works recommended by Hon'ble MPs and executed by District Collectorate / DRDA.",
        "eligibility_notes_ta": "மாவட்ட ஆட்சியர் / DRDA மூலம் நாடாளுமன்ற உறுப்பினர் பரிந்துரைக்கும் பணிகள்.",
        "official_url": "https://mplads.gov.in/",
        "source_key": "tnrd",
    },
    {
        "title_en": "15th Finance Commission Grants to Rural Local Bodies (XV FC)",
        "title_ta": "15-வது நிதிக்குழு ஊரக உள்ளாட்சி மானியங்கள்",
        "department_name": "Ministry of Finance / Ministry of Panchayati Raj / TNRD",
        "summary_en": (
            "Active constitutional devolution grants (tied and untied) to Village Panchayats, "
            "Panchayat Unions, and District Panchayats for sanitation, drinking water, and civic services."
        ),
        "summary_ta": (
            "குடிநீர், சுகாதாரம் மற்றும் அடிப்படை ஊராட்சி சேவைகளுக்காக கிராம ஊராட்சிகளுக்கு "
            "நேரடியாக வழங்கப்படும் 15-வது நிதிக்குழு மானியங்கள்."
        ),
        "eligibility_notes_en": "Planned annually by each Village Panchayat in GPDP and approved by Grama Sabha.",
        "eligibility_notes_ta": "கிராம ஊராட்சி வளர்ச்சித் திட்டத்தில் (GPDP) கிராம சபை ஒப்புதலுடன் செயல்படுத்தப்படுகிறது.",
        "official_url": "https://egramswaraj.gov.in/",
        "source_key": "lgd",
    },
    {
        "title_en": "DAY-NRLM / Tamil Nadu State Rural Livelihoods Mission (TNSRLM)",
        "title_ta": "தீனதயாள் அந்த்யோதயா திட்டம் – தமிழ்நாடு மாநில ஊரக வாழ்வாதார இயக்கம்",
        "department_name": "Tamil Nadu Corporation for Development of Women (TNCDW) / DRDA",
        "summary_en": (
            "Active women's empowerment and livelihood mission strengthening Self-Help Groups (SHGs), "
            "Panchayat Level Federations (PLFs), skill training, and rural micro-enterprises."
        ),
        "summary_ta": (
            "மகளிர் சுயஉதவிக் குழுக்கள், ஊராட்சி அளவிலான கூட்டமைப்புகள் மற்றும் கிராமப்புற "
            "வாழ்வாதார மேம்பாட்டிற்கான தேசிய-மாநில கூட்டு இயக்கம்."
        ),
        "eligibility_notes_en": "Implemented through Panchayat Level Federations and Village Poverty Reduction Committees.",
        "eligibility_notes_ta": "ஊராட்சி அளவிலான மகளிர் கூட்டமைப்புகள் மற்றும் வறுமை ஒழிப்புக் குழுக்கள் மூலம் செயல்படுத்தப்படுகிறது.",
        "official_url": "https://www.tncdw.org/",
        "source_key": "tnrd",
    },
    {
        "title_en": "Anaithu Grama Anna Marumalarchi Thittam II (AGAMT-II)",
        "title_ta": "அனைத்து கிராம அண்ணா மறுமலர்ச்சி திட்டம் - II (AGAMT-II)",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "Active Tamil Nadu flagship rural infrastructure scheme bridging critical gaps in "
            "Village Panchayats including libraries, ponds, streets, markets, and community infrastructure."
        ),
        "summary_ta": (
            "கிராம ஊராட்சிகளில் நூலகங்கள், குளங்கள், தெருக்கள் மற்றும் அடிப்படை வசதி இடைவெளிகளை "
            "நிரப்பும் தமிழ்நாடு அரசின் முதன்மை ஊரக வளர்ச்சித் திட்டம்."
        ),
        "eligibility_notes_en": "Implemented across all Village Panchayats in phases through District Collectorate / DRDA.",
        "eligibility_notes_ta": "மாவட்ட ஆட்சியர் மற்றும் ஊரக வளர்ச்சி முகமை வழியாக கட்டம் கட்டமாக செயல்படுத்தப்படுகிறது.",
        "official_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/StateSchemes.php",
        "source_key": "tnrd",
    },
    {
        "title_en": "Kalaignarin Kanavu Illam (KKI)",
        "title_ta": "கலைஞரின் கனவு இல்லம் திட்டம்",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "Active Tamil Nadu state rural housing mission aimed at making rural Tamil Nadu hut-free "
            "by constructing permanent concrete (pucca) houses for eligible hut-dwelling families."
        ),
        "summary_ta": (
            "குடிசை இல்லாத தமிழ்நாடு என்ற இலக்குடன் கிராமப்புற ஏழை குடும்பங்களுக்கு "
            "நிரந்தர கான்கிரீட் வீடுகள் கட்டித் தரும் தமிழ்நாடு அரசுத் திட்டம்."
        ),
        "eligibility_notes_en": "Beneficiaries selected through Grama Sabha verification of eligible hut-dwelling households.",
        "eligibility_notes_ta": "கிராம சபை சரிபார்ப்பின் அடிப்படையில் தகுதியான குடிசை வீட்டுக் குடும்பங்கள் தேர்வு செய்யப்படுகின்றன.",
        "official_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/StateSchemes.php",
        "source_key": "tnrd",
    },
    {
        "title_en": "Namakku Naame Thittam (NNT)",
        "title_ta": "நமக்கு நாமே திட்டம் (NNT)",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "Active participatory community development scheme combining voluntary public/donor "
            "contributions with matching State Government grants to build schools, libraries, and civic assets."
        ),
        "summary_ta": (
            "பொதுமக்கள் மற்றும் கொடையாளர்களின் பங்களிப்புடன் அரசு நிதியையும் இணைத்து "
            "பள்ளிகள், நூலகங்கள் மற்றும் பொது வசதிகளை உருவாக்கும் மக்கள் பங்கேற்புத் திட்டம்."
        ),
        "eligibility_notes_en": "Proposals submitted by local communities, institutions, or donors with required public share to DRDA.",
        "eligibility_notes_ta": "உள்ளூர் மக்கள் அல்லது நன்கொடையாளர்கள் நிர்ணயிக்கப்பட்ட பங்குத் தொகையுடன் DRDA-வில் விண்ணப்பிக்கலாம்.",
        "official_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/StateSchemes.php",
        "source_key": "tnrd",
    },
    {
        "title_en": "Mudalvarin Grama Saalaigal Membattu Thittam (MGSMT)",
        "title_ta": "முதல்வரின் கிராம சாலைகள் மேம்பாட்டுத் திட்டம் (MGSMT)",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "Active state rural roads upgradation scheme strengthening and black-topping worn-out "
            "Panchayat Union and Village Panchayat roads for reliable habitation and market connectivity."
        ),
        "summary_ta": (
            "பழுதடைந்த ஊராட்சி மற்றும் ஊராட்சி ஒன்றிய சாலைகளைத் தரம் உயர்த்தி தார் மற்றும் "
            "கான்கிரீட் சாலைகளாக மேம்படுத்தும் மாநிலத் திட்டம்."
        ),
        "eligibility_notes_en": "Roads selected based on condition assessment and technical approval through DRDA / TNRD.",
        "eligibility_notes_ta": "சாலைகளின் நிலை மதிப்பீடு மற்றும் DRDA தொழில்நுட்ப ஒப்புதலின் அடிப்படையில் தேர்வு செய்யப்படும்.",
        "official_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/StateSchemes.php",
        "source_key": "tnrd",
    },
    {
        "title_en": "Member of Legislative Assembly Constituency Development Scheme (MLACDS)",
        "title_ta": "சட்டமன்ற உறுப்பினர் தொகுதி மேம்பாட்டுத் திட்டம் (MLACDS)",
        "department_name": "Rural Development & Panchayat Raj Department / DRDA Krishnagiri",
        "summary_en": (
            "Active state constituency development scheme under which MLAs propose critical local "
            "infrastructure works such as culverts, classrooms, community halls, and drinking water."
        ),
        "summary_ta": (
            "சட்டமன்ற உறுப்பினர்களின் தொகுதி நிதியிலிருந்து சிறுபாலங்கள், வகுப்பறைகள், "
            "சமுதாயக் கூடங்கள் மற்றும் குடிநீர் பணிகள் மேற்கொள்ளப்படும் திட்டம்."
        ),
        "eligibility_notes_en": "Works recommended by Hon'ble MLAs and sanctioned by District Collectorate / DRDA.",
        "eligibility_notes_ta": "சட்டமன்ற உறுப்பினர் பரிந்துரையின் பேரில் மாவட்ட ஆட்சியர் அனுமதியுடன் செயல்படுத்தப்படுகிறது.",
        "official_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/StateSchemes.php",
        "source_key": "tnrd",
    },
    {
        "title_en": "School Infrastructure Development Scheme (SIDS)",
        "title_ta": "பள்ளி உட்கட்டமைப்பு மேம்பாட்டுத் திட்டம் (SIDS)",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "Active state programme dedicated to repairing, renovating, and upgrading Panchayat Union "
            "Primary and Middle School buildings, compound walls, and sanitation facilities."
        ),
        "summary_ta": (
            "ஊராட்சி ஒன்றிய தொடக்க மற்றும் நடுநிலைப் பள்ளிகளின் கட்டிடங்கள், சுற்றுச்சுவர் "
            "மற்றும் கழிப்பறை வசதிகளைப் புதுப்பிக்கும் தமிழ்நாடு அரசுத் திட்டம்."
        ),
        "eligibility_notes_en": "Covers Panchayat Union Primary and Middle Schools prioritized by School Education & RDPR.",
        "eligibility_notes_ta": "பள்ளிக் கல்வி மற்றும் ஊரக வளர்ச்சித் துறைகள் இணைந்து தேர்வு செய்யும் பள்ளிகளில் செயல்படுத்தப்படும்.",
        "official_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/StateSchemes.php",
        "source_key": "tnrd",
    },
    {
        "title_en": "Child Friendly School Infrastructure Development Scheme (CFSIDS)",
        "title_ta": "குழந்தை நேய பள்ளி உட்கட்டமைப்பு மேம்பாட்டுத் திட்டம் (CFSIDS)",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "Active state initiative creating safe, child-friendly classrooms, toilets, drinking "
            "water, and mid-day meal kitchen sheds in rural government schools."
        ),
        "summary_ta": (
            "கிராமப்புற அரசுப் பள்ளிகளில் குழந்தைகளுக்கு ஏற்ற வகுப்பறைகள், கழிப்பறைகள் மற்றும் "
            "சத்துணவு சமையல் கூடங்களை உருவாக்கும் மாநிலத் திட்டம்."
        ),
        "eligibility_notes_en": "Implemented in eligible Panchayat Union schools through Block Development Offices.",
        "eligibility_notes_ta": "வட்டார வளர்ச்சி அலுவலகங்கள் மூலம் தகுதியான ஊராட்சி ஒன்றிய பள்ளிகளில் செயல்படுத்தப்படும்.",
        "official_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/StateSchemes.php",
        "source_key": "tnrd",
    },
    {
        "title_en": "Repairs to Rural Houses (Constructed before 2001)",
        "title_ta": "ஊரக வீடுகள் பழுதுபார்த்தல் திட்டம் (2001-க்கு முன் கட்டப்பட்டவை)",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "Active Tamil Nadu state assistance programme for repairing and rehabilitating ageing "
            "rural concrete houses originally constructed under government housing schemes prior to 2001."
        ),
        "summary_ta": (
            "2001-ஆம் ஆண்டிற்கு முன்பு அரசுத் திட்டங்களில் கட்டப்பட்ட பழுதடைந்த கிராமப்புற "
            "வீடுகளைச் சீரமைத்துப் பாதுகாப்பதற்கான மாநில அரசுத் திட்டம்."
        ),
        "eligibility_notes_en": "Identified through field verification of pre-2001 government-allotted rural houses.",
        "eligibility_notes_ta": "2001-க்கு முன் அரசு ஒதுக்கீடு செய்த வீடுகளை கள ஆய்வு மூலம் கண்டறிந்து செயல்படுத்தப்படும்.",
        "official_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/StateSchemes.php",
        "source_key": "tnrd",
    },
    {
        "title_en": "Periyar Memorial Samathuvapuram Scheme",
        "title_ta": "தந்தை பெரியார் நினைவு சமத்துவபுரம் திட்டம்",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "State social-harmony rural housing and infrastructure initiative establishing integrated "
            "residential habitations with roads, water supply, library, and community amenities."
        ),
        "summary_ta": (
            "சமூக நல்லிணக்கத்துடன் கூடிய ஒருங்கிணைந்த கிராமப்புற குடியிருப்புகள் மற்றும் "
            "அடிப்படை வசதிகளை உருவாக்கிப் பராமரிக்கும் மாநில அரசுத் திட்டம்."
        ),
        "eligibility_notes_en": "Existing Samathuvapurams receive periodic infrastructure renovation grants via DRDA.",
        "eligibility_notes_ta": "ஏற்கனவே உள்ள சமத்துவபுரங்களில் பராமரிப்பு மற்றும் மேம்பாட்டுப் பணிகள் DRDA மூலம் மேற்கொள்ளப்படுகின்றன.",
        "official_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/StateSchemes.php",
        "source_key": "tnrd",
    },
    {
        "title_en": "Tamil Nadu Rural Roads Improvement Scheme (TNRRIS)",
        "title_ta": "தமிழ்நாடு ஊரக சாலைகள் மேம்பாட்டுத் திட்டம் (TNRRIS)",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "State rural road upgradation programme improving Panchayat Union and Village Panchayat "
            "roads, cross-drainage works, and village link corridors."
        ),
        "summary_ta": (
            "ஊராட்சி மற்றும் ஊராட்சி ஒன்றிய சாலைகள், சிறுபாலங்கள் மற்றும் கிராம இணைப்புச் "
            "சாலைகளைத் தரம் உயர்த்தும் தமிழ்நாடு அரசுத் திட்டம்."
        ),
        "eligibility_notes_en": "Prioritized via DRDA / TNRD road inventory and technical sanctions.",
        "eligibility_notes_ta": "DRDA சாலைப் பதிவேடு மற்றும் தொழில்நுட்ப அனுமதியின் அடிப்படையில் செயல்படுத்தப்படும்.",
        "official_url": "https://krishnagiri.nic.in/",
        "source_key": "krishnagiri",
    },
    {
        "title_en": "Kalaignarin All Village Integrated Agricultural Development Programme (KAVIADP)",
        "title_ta": "கலைஞரின் அனைத்து கிராம ஒருங்கிணைந்த வேளாண் வளர்ச்சித் திட்டம்",
        "department_name": "Agriculture & Farmers Welfare / RDPR Convergence, Tamil Nadu",
        "summary_en": (
            "Active convergence scheme coordinated with AGAMT-II Panchayats to bring fallow lands "
            "under cultivation, desilt farm ponds, expand micro-irrigation, and boost rural farm incomes."
        ),
        "summary_ta": (
            "தரிசு நிலங்களை சாகுபடிக்கு கொண்டு வருதல், பண்ணைக் குட்டைகள் அமைத்தல் மற்றும் "
            "நுண்ணீர் பாசனத்தை விரிவுபடுத்தும் ஒருங்கிணைந்த வேளாண் வளர்ச்சித் திட்டம்."
        ),
        "eligibility_notes_en": "Implemented in selected Village Panchayats through Agriculture & RDPR convergence.",
        "eligibility_notes_ta": "வேளாண்மை மற்றும் ஊரக வளர்ச்சித் துறைகள் இணைந்து தேர்வு செய்யப்பட்ட ஊராட்சிகளில் செயல்படுத்துகின்றன.",
        "official_url": "https://tnrd.tn.gov.in/",
        "source_key": "tnrd",
    },
    {
        "title_en": "Vazhndhu Kaattuvom Project (Tamil Nadu Rural Transformation Project – TNRTP)",
        "title_ta": "வாழ்ந்து காட்டுவோம் திட்டம் (தமிழ்நாடு ஊரக புத்தாக்கத் திட்டம்)",
        "department_name": "Tamil Nadu Rural Transformation Society / RDPR",
        "summary_en": (
            "Active rural enterprise and livelihoods transformation project supporting farmer "
            "producer collectives, micro-enterprises, and rural youth skill placement across blocks."
        ),
        "summary_ta": (
            "கிராமப்புற தொழில் முனைவோர், உழவர் உற்பத்தியாளர் குழுக்கள் மற்றும் இளைஞர் "
            "திறன் மேம்பாட்டை ஊக்குவிக்கும் தமிழ்நாடு ஊரக புத்தாக்கத் திட்டம்."
        ),
        "eligibility_notes_en": "Operates through block-level Enterprise Facilitation Centres and Producer Collectives.",
        "eligibility_notes_ta": "வட்டார அளவிலான தொழில் மேம்பாட்டு மையங்கள் வழியாக செயல்படுத்தப்படுகிறது.",
        "official_url": "https://www.tnrtp.org/",
        "source_key": "tnrtp",
    },
    {
        "title_en": "Tamil Nadu Village Habitations Improvement Scheme (THAI) [Historical Reference]",
        "title_ta": "தமிழ்நாடு குக்கிராமங்கள் மேம்பாட்டுத் திட்டம் (தாய்) [வரலாற்றுக் குறிப்பு]",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "Historical habitation-level infrastructure programme (2011–2021 cycle) focused on "
            "providing minimum basic amenities to all habitations; succeeded by AGAMT-II."
        ),
        "summary_ta": (
            "அனைத்து குக்கிராமங்களுக்கும் அடிப்படை வசதிகளை வழங்க செயல்படுத்தப்பட்ட முன்னோடித் திட்டம் "
            "(தற்போது AGAMT-II மூலம் தொடரப்படுகிறது)."
        ),
        "eligibility_notes_en": "Historical scheme reference retained for tracking legacy habitation assets.",
        "eligibility_notes_ta": "முந்தைய கால ஊராட்சி சொத்துகளைப் பதிவு செய்ய வரலாற்றுக் குறிப்பாகப் பராமரிக்கப்படுகிறது.",
        "official_url": "https://tnrd.tn.gov.in/",
        "source_key": "tnrd",
    },
    {
        "title_en": "Chief Minister's Solar Powered Green House Scheme (CMSPGHS) [Restructured Reference]",
        "title_ta": "முதலமைச்சரின் சூரிய சக்தி பசுமை வீடு திட்டம் [மாற்றம் செய்யப்பட்ட குறிப்பு]",
        "department_name": "Rural Development & Panchayat Raj Department, Tamil Nadu",
        "summary_en": (
            "Earlier state rural green-housing scheme providing concrete houses with solar lighting "
            "to BPL households; subsequently succeeded by Kalaignarin Kanavu Illam."
        ),
        "summary_ta": (
            "வறுமைக் கோட்டிற்கு கீழுள்ள கிராமப்புற குடும்பங்களுக்கு சூரிய ஒளி விளக்கு வசதியுடன் "
            "பசுமை வீடுகள் வழங்கிய திட்டம் (தற்போது கலைஞரின் கனவு இல்லம் திட்டமாகத் தொடர்கிறது)."
        ),
        "eligibility_notes_en": "Historical / restructured scheme reference; active rural housing is under PMAY-G and KKI.",
        "eligibility_notes_ta": "தற்போதைய புதிய வீட்டு வசதித் திட்டங்கள் PMAY-G மற்றும் கலைஞரின் கனவு இல்லம் கீழ் செயல்படுகின்றன.",
        "official_url": "https://tnrd.tn.gov.in/",
        "source_key": "tnrd",
    },
    {
        "title_en": "e-Sevai & Village Panchayat Citizen Service Centres (TNeGA / RDPR)",
        "title_ta": "இ-சேவை மற்றும் கிராம ஊராட்சி குடிமக்கள் சேவை மையங்கள்",
        "department_name": "Tamil Nadu e-Governance Agency (TNeGA) / RDPR",
        "summary_en": (
            "Active citizen service delivery network operating through Village Panchayat offices and "
            "Panchayat Level Federations for certificates, utility payments, and welfare applications."
        ),
        "summary_ta": (
            "கிராம ஊராட்சி அலுவலகங்கள் மற்றும் மகளிர் கூட்டமைப்புகள் மூலம் சான்றிதழ்கள் மற்றும் "
            "அரசு சேவைகளை வழங்கும் இ-சேவை மையங்கள்."
        ),
        "eligibility_notes_en": "Accessible to all citizens at Village Panchayat e-Sevai centres and online portal.",
        "eligibility_notes_ta": "கிராம ஊராட்சி இ-சேவை மையங்கள் மற்றும் இணையதளம் மூலம் அனைத்து குடிமக்களும் அணுகலாம்.",
        "official_url": "https://www.tnesevai.tn.gov.in/",
        "source_key": "tnrd",
    },
]

PUBLIC_NOTICES_DATA = [
    {
        "title_en": "Krishnagiri District Official Local Bodies & DRDA Directory",
        "title_ta": "கிருஷ்ணகிரி மாவட்ட உள்ளாட்சி மற்றும் ஊரக வளர்ச்சித் துறை அதிகாரப்பூர்வ பக்கம்",
        "announcement_type": "public_notice",
        "summary_en": (
            "Official district portal listing Krishnagiri District Collectorate, DRDA (04343-230022), "
            "Block Development Offices, and administrative circulars."
        ),
        "summary_ta": (
            "கிருஷ்ணகிரி மாவட்ட ஆட்சியர் அலுவலகம், DRDA (04343-230022) மற்றும் வட்டார வளர்ச்சி "
            "அலுவலகங்களின் அதிகாரப்பூர்வ இணையதள இணைப்பு."
        ),
        "official_notice_url": "https://krishnagiri.nic.in/departments/rural-development/",
        "source_key": "krishnagiri",
    },
    {
        "title_en": "Statutory Tamil Nadu Grama Sabha Meeting Observance Days",
        "title_ta": "தமிழ்நாடு கிராம சபை கூட்டங்கள் நடைபெறும் முக்கிய நாட்கள்",
        "announcement_type": "grama_sabha",
        "summary_en": (
            "In Tamil Nadu, Village Panchayats regularly convene Grama Sabha meetings on statutory "
            "dates including Republic Day (Jan 26), May Day (May 1), Independence Day (Aug 15), "
            "Gandhi Jayanti (Oct 2), and notified special dates. Confirm exact local venue and timing "
            "from your Panchayat notice board or District Administration."
        ),
        "summary_ta": (
            "தமிழ்நாட்டில் குடியரசு தினம் (ஜன 26), மே தினம் (மே 1), சுதந்திர தினம் (ஆக 15), "
            "காந்தி ஜெயந்தி (அக் 2) மற்றும் அறிவிக்கப்பட்ட சிறப்பு நாட்களில் கிராம சபை கூட்டங்கள் "
            "நடைபெறுகின்றன. உள்ளூர் நேரம் மற்றும் இடத்தை ஊராட்சி அறிவிப்புப் பலகையில் உறுதிப்படுத்தவும்."
        ),
        "official_notice_url": "https://tnrd.tn.gov.in/",
        "source_key": "tnrd",
    },
    {
        "title_en": "eGramSwaraj — Ministry of Panchayati Raj Public Monitoring Portal",
        "title_ta": "இ-கிராம் ஸ்வராஜ் (eGramSwaraj) — பஞ்சாயத்து ராஜ் பொது கண்காணிப்பு தளம்",
        "announcement_type": "public_notice",
        "summary_en": (
            "Authoritative national portal for Panchayat Development Plans (GPDP), "
            "verified asset registers, and financial accounting reports."
        ),
        "summary_ta": (
            "கிராம ஊராட்சி வளர்ச்சித் திட்டங்கள் (GPDP) மற்றும் நிதி அறிக்கைகளுக்கான "
            "மத்திய பஞ்சாயத்து ராஜ் அமைச்சகத்தின் அதிகாரப்பூர்வ தளம்."
        ),
        "official_notice_url": "https://egramswaraj.gov.in/",
        "source_key": "lgd",
    },
    {
        "title_en": "TNRD Know Your Village & Panchayat Public Database",
        "title_ta": "தமிழ்நாடு ஊரக வளர்ச்சித் துறை — உங்கள் கிராமத்தை அறிந்து கொள்ளுங்கள்",
        "announcement_type": "public_notice",
        "summary_en": (
            "Official Tamil Nadu RDPR database providing district abstract (11 Blocks, 333 Village "
            "Panchayats, 3,983 habitations in Krishnagiri), habitation profiles, and public works status."
        ),
        "summary_ta": (
            "கிருஷ்ணகிரி மாவட்டத்தின் 11 வட்டாரங்கள், 333 கிராம ஊராட்சிகள் மற்றும் 3,983 குக்கிராமங்களின் "
            "அதிகாரப்பூர்வ புள்ளிவிவரங்களைக் காணும் TNRD தளம்."
        ),
        "official_notice_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/know_your_village.php",
        "source_key": "tnrd",
    },
]
