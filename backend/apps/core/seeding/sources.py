"""Idempotent DataSource registry setup for public and DEMO datasets."""
from django.utils import timezone
from apps.governance.models import DataSource, SourceType

PUBLIC_SOURCE_SPECS = [
    (
        "krishnagiri",
        "Krishnagiri District Administration (krishnagiri.nic.in)",
        "Krishnagiri District Administration / NIC",
        SourceType.OFFICIAL_PORTAL,
        "https://krishnagiri.nic.in/",
        "NIC / GoI Open Reproduction Policy with Attribution",
        "Authoritative district block/panchayat directory and DRDA/BDO contact directory.",
    ),
    (
        "tnrd",
        "Tamil Nadu Rural Development & Panchayat Raj Dept (tnrd.tn.gov.in)",
        "Rural Development & Panchayat Raj Department, Govt. of Tamil Nadu",
        SourceType.OFFICIAL_PORTAL,
        "https://tnrd.tn.gov.in/",
        "Govt. of Tamil Nadu Portal Attribution Policy",
        "Official TNRD LGD reports, District Abstract (11 Blocks / 333 VPs), Know Your Village, and State Schemes.",
    ),
    (
        "lgd",
        "Local Government Directory — Ministry of Panchayati Raj (lgdirectory.gov.in)",
        "Ministry of Panchayati Raj, Government of India",
        SourceType.OPEN_DATASET,
        "https://lgdirectory.gov.in/",
        "GODL-India",
        "National LGD codes for States, Districts (531), Development Blocks (6510-6519, 306216), and Gram Panchayats.",
    ),
    (
        "mord",
        "Ministry of Rural Development — MGNREGA Portal (nrega.nic.in)",
        "Ministry of Rural Development, Government of India",
        SourceType.OFFICIAL_PORTAL,
        "https://nrega.nic.in/",
        "GoI Open Attribution Policy",
        "Official MGNREGS guidelines and public reference portal.",
    ),
    (
        "jjm",
        "Jal Jeevan Mission — Dept. of Drinking Water & Sanitation (jaljeevanmission.gov.in)",
        "Ministry of Jal Shakti, Government of India",
        SourceType.OFFICIAL_PORTAL,
        "https://jaljeevanmission.gov.in/",
        "GoI Open Attribution Policy",
        "Official Jal Jeevan Mission rural tap water scheme reference.",
    ),
    (
        "pmayg",
        "Pradhan Mantri Awaas Yojana – Gramin (pmayg.nic.in)",
        "Ministry of Rural Development, Government of India",
        SourceType.OFFICIAL_PORTAL,
        "https://pmayg.nic.in/",
        "GoI Open Attribution Policy",
        "Official PMAY-G rural housing scheme portal.",
    ),
    (
        "ddws",
        "Swachh Bharat Mission – Gramin (swachhbharatmission.ddws.gov.in)",
        "Department of Drinking Water & Sanitation, Govt. of India",
        SourceType.OFFICIAL_PORTAL,
        "https://swachhbharatmission.ddws.gov.in/",
        "GoI Open Attribution Policy",
        "Official SBM-G rural sanitation reference portal.",
    ),
    (
        "tnrtp",
        "Vazhndhu Kaattuvom Project — Tamil Nadu Rural Transformation Society (tnrtp.org)",
        "Tamil Nadu Rural Transformation Society / RDPR",
        SourceType.OFFICIAL_PORTAL,
        "https://www.tnrtp.org/",
        "Govt. of Tamil Nadu Portal Attribution Policy",
        "Official Tamil Nadu Rural Transformation Project portal.",
    ),
]


def ensure_public_sources(now=None) -> dict[str, DataSource]:
    """Create or update all authoritative PUBLIC DataSource records."""
    now = now or timezone.now()
    sources: dict[str, DataSource] = {}
    for key, name, publisher, stype, base_url, lic, notes in PUBLIC_SOURCE_SPECS:
        src, _ = DataSource.objects.update_or_create(
            name=name,
            defaults={
                "publisher": publisher,
                "source_type": stype,
                "base_url": base_url,
                "license_name": lic,
                "reuse_permitted": True,
                "attribution_text": f"Source: {publisher}",
                "default_retrieved_at": now,
                "notes": notes,
            },
        )
        sources[key] = src
    return sources


def ensure_demo_source(now=None) -> DataSource:
    """Create or update the isolated DEMO_SEED DataSource for synthetic records."""
    now = now or timezone.now()
    src, _ = DataSource.objects.update_or_create(
        name="DEMO Seed Dataset — Prototype Planning Data",
        defaults={
            "publisher": "E Gram Prototype Seed (Synthetic)",
            "source_type": SourceType.DEMO_SEED,
            "base_url": "",
            "license_name": "Prototype Demonstration Dataset",
            "reuse_permitted": True,
            "attribution_text": "Synthetic demonstration records — not official government data.",
            "default_retrieved_at": now,
            "notes": (
                "All records linked to this source are synthetic demonstration entries "
                "generated strictly for prototype evaluation and are excluded when Demo Mode is OFF."
            ),
        },
    )
    return src
