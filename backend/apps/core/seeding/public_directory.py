"""Reconciled public Krishnagiri directory import (1 District, 11 Blocks, 333 Village Panchayats)."""
from datetime import date
from django.db import transaction
from django.utils import timezone

from apps.core.models import Role, RoleCode, User
from apps.governance.models import VerificationStatus, VisibilityLevel
from apps.locations.data.krishnagiri_public_data import PANCHAYAT_COORDINATES
from apps.locations.data.krishnagiri_reconciled_data import (
    DISTRICT_INFO,
    RECONCILED_BLOCKS_DATA,
)
from apps.locations.models import DevelopmentBlock, District, State, VillagePanchayat
from .sources import ensure_public_sources


def _get_or_create_system_verifier() -> User:
    reviewer = User.objects.filter(username="demo_district").first()
    if reviewer is not None:
        return reviewer
    verifier, _ = User.objects.get_or_create(
        username="system_verifier",
        defaults={
            "email": "verifier@egram.local",
            "full_name": "Public Source Verifier",
            "designation": "System Source Importer",
            "is_active": False,
        },
    )
    Role.objects.get_or_create(
        code=RoleCode.DISTRICT_REVIEWER,
        defaults={"name": "District Reviewer", "can_approve_records": True},
    )
    return verifier


def _build_bilingual_vp_overview(vp: dict, block: dict) -> tuple[str, str]:
    """Compose factual, Panchayat-specific English & Tamil overviews from TNRD & NIC records."""
    habs_en = ", ".join(vp["habs_en"][:5]) if vp["habs_en"] else "documented habitations"
    habs_ta = ", ".join(vp["habs_ta"][:5]) if vp["habs_ta"] else "பதிவு செய்யப்பட்ட குடியிருப்புகள்"
    hab_cnt = vp.get("hab_cnt") or 0
    ward_cnt = vp.get("ward_cnt") or 0
    road_km = vp.get("road_km") or "0"
    tanks = (vp.get("mi_tank_cnt") or 0) + (vp.get("oorani_cnt") or 0)
    pop_2011 = vp.get("pop_2011") or 0

    reconcile_note_en = ""
    reconcile_note_ta = ""
    if vp["nic_parent_block"] != block["name_en"]:
        reconcile_note_en = (
            f" Reassigned to newly constituted {block['name_en']} Block (LGD {block['official_lgd_code']}) "
            f"from {vp['nic_parent_block']} Block per TNRD directory reconciliation."
        )
        reconcile_note_ta = (
            f" தமிழ்நாடு ஊரக வளர்ச்சித் துறை மறுசீரமைப்பின்படி {vp['nic_parent_block']} "
            f"வட்டாரத்திலிருந்து புதிய {block['name_ta']} வட்டாரத்திற்கு மாற்றப்பட்டது."
        )

    overview_en = (
        f"{vp['name_en']} Village Panchayat is a rural local body in {block['name_en']} "
        f"Development Block (LGD Block Code: {block['official_lgd_code']}), Krishnagiri District "
        f"(LGD District Code: {DISTRICT_INFO['official_lgd_code']}), Tamil Nadu.{reconcile_note_en} "
        f"Per TNRD Know Your Village records, it comprises {hab_cnt} habitations across {ward_cnt} wards "
        f"(key habitations: {habs_en}), with a recorded population of {pop_2011:,} (Census 2011 / TNRD), "
        f"{road_km} km of rural road network, and {tanks} registered minor irrigation tanks/ooranies."
    )

    overview_ta = (
        f"{vp['name_ta']} ({vp['name_en']}) கிராம ஊராட்சி தமிழ்நாட்டின் கிருஷ்ணகிரி மாவட்டத்தில் "
        f"(மாவட்ட LGD குறியீடு: {DISTRICT_INFO['official_lgd_code']}) உள்ள {block['name_ta']} "
        f"வளர்ச்சி வட்டாரத்தில் (LGD குறியீடு: {block['official_lgd_code']}) அமைந்துள்ளது.{reconcile_note_ta} "
        f"TNRD கிராமத் தரவுகளின்படி, இவ்வூராட்சி {ward_cnt} வார்டுகள் மற்றும் {hab_cnt} குடியிருப்புகளைக் "
        f"கொண்டுள்ளது (முக்கிய குடியிருப்புகள்: {habs_ta}). மக்கள் தொகை {pop_2011:,} (2011 கணக்கெடுப்பு / TNRD), "
        f"சாலை நீளம் {road_km} கி.மீ மற்றும் {tanks} நீர்நிலைகள் (ஏரி/ஊரணி) பதிவு செய்யப்பட்டுள்ளன."
    )
    return overview_en, overview_ta


def _build_office_address(vp: dict, block: dict) -> str:
    contact_bits = []
    if block.get("phone"):
        contact_bits.append(f"BDO Ph: {block['phone']}")
    if block.get("email"):
        contact_bits.append(f"Email: {block['email']}")
    suffix = f" ({', '.join(contact_bits)})" if contact_bits else ""
    return (
        f"{vp['name_en']} Village Panchayat Office, {block['name_en']} Block Panchayat Union, "
        f"Krishnagiri District, Tamil Nadu{suffix}"
    )


@transaction.atomic
def import_reconciled_public_directory(now=None) -> dict:
    """Import/reconcile State -> Krishnagiri District -> 11 Blocks -> 333 Village Panchayats."""
    now = now or timezone.now()
    verifier = _get_or_create_system_verifier()
    sources = ensure_public_sources(now)

    state, _ = State.objects.update_or_create(
        lgd_code="33",
        defaults={"name_en": "Tamil Nadu", "name_ta": "தமிழ்நாடு", "is_active": True},
    )

    # Migrate any legacy District code ('577' or '612') cleanly in-place to LGD '531'
    existing_dist = (
        District.objects.filter(lgd_code="531").first()
        or District.objects.filter(lgd_code__in=["577", "612"], state=state).first()
    )
    dist_defaults = {
        "state": state,
        "lgd_code": DISTRICT_INFO["official_lgd_code"],
        "official_lgd_code": DISTRICT_INFO["official_lgd_code"],
        "internal_code": DISTRICT_INFO["internal_code"],
        "effective_date": date.fromisoformat(DISTRICT_INFO["effective_date"]),
        "name_en": DISTRICT_INFO["name_en"],
        "name_ta": DISTRICT_INFO["name_ta"],
        "expected_block_count": DISTRICT_INFO["expected_block_count"],
        "expected_panchayat_count": DISTRICT_INFO["expected_panchayat_count"],
        "counts_verified": True,
        "source": sources["tnrd"],
        "source_url_or_ref": "https://tnrd.tn.gov.in/rdweb_newsite/project/admin/district_lgd_dcode.php",
        "retrieved_at": now,
        "verification_status": VerificationStatus.VERIFIED,
        "verified_by": verifier,
        "verified_at": now,
        "visibility": VisibilityLevel.PUBLIC,
    }
    if existing_dist is not None:
        for k, v in dist_defaults.items():
            setattr(existing_dist, k, v)
        existing_dist.save()
        district = existing_dist
    else:
        district = District.objects.create(**dist_defaults)

    block_objs: dict[str, DevelopmentBlock] = {}
    blocks_created = 0
    blocks_updated = 0

    for blk in RECONCILED_BLOCKS_DATA:
        # Match existing block by official LGD code, internal code, legacy DEMO code, or name
        existing_blk = (
            DevelopmentBlock.objects.filter(lgd_code=blk["official_lgd_code"]).first()
            or DevelopmentBlock.objects.filter(lgd_code=blk["internal_code"]).first()
            or DevelopmentBlock.objects.filter(internal_code=blk["internal_code"]).first()
            or DevelopmentBlock.objects.filter(district=district, name_en__iexact=blk["name_en"]).first()
        )
        blk_defaults = {
            "district": district,
            "lgd_code": blk["official_lgd_code"],
            "official_lgd_code": blk["official_lgd_code"],
            "internal_code": blk["internal_code"],
            "effective_date": date.fromisoformat(blk["effective_date"]),
            "name_en": blk["name_en"],
            "name_ta": blk["name_ta"],
            "headquarters_en": blk["hq_en"],
            "headquarters_ta": blk["hq_ta"],
            "expected_panchayat_count": blk["expected_panchayats"],
            "counts_verified": True,
            "source": sources["tnrd"],
            "source_url_or_ref": "https://tnrd.tn.gov.in/rdweb_newsite/project/admin/block_lgd_bcode.php",
            "retrieved_at": now,
            "verification_status": VerificationStatus.VERIFIED,
            "verified_by": verifier,
            "verified_at": now,
            "visibility": VisibilityLevel.PUBLIC,
        }
        if existing_blk is not None:
            for k, v in blk_defaults.items():
                setattr(existing_blk, k, v)
            existing_blk.save()
            block_obj = existing_blk
            blocks_updated += 1
        else:
            block_obj = DevelopmentBlock.objects.create(**blk_defaults)
            blocks_created += 1
        block_objs[blk["name_en"]] = block_obj

    # Preload existing PUBLIC VPs for fast deterministic matching without duplicates
    existing_public_vps = list(
        VillagePanchayat.objects.filter(visibility=VisibilityLevel.PUBLIC).select_related("block")
    )
    vp_by_code = {vp.lgd_code: vp for vp in existing_public_vps}
    vp_by_internal = {vp.internal_code: vp for vp in existing_public_vps if vp.internal_code}
    vp_by_block_and_name = {
        (vp.block.name_en.lower(), vp.name_en.lower()): vp for vp in existing_public_vps
    }

    # Phase 1: Temporarily park existing PUBLIC VP lgd_codes inside this atomic transaction
    # so block reassignments (e.g., Kelamangalam/Thally -> Anchetty) never collide on unique lgd_code.
    for evp in existing_public_vps:
        evp.lgd_code = f"TMP-{evp.id.hex[:14]}"
    if existing_public_vps:
        VillagePanchayat.objects.bulk_update(existing_public_vps, ["lgd_code"], batch_size=200)

    vps_created = 0
    vps_updated = 0
    reassigned_to_anchetty = 0
    matched_vp_ids: set = set()

    for blk in RECONCILED_BLOCKS_DATA:
        block_obj = block_objs[blk["name_en"]]
        for vp in blk["panchayats"]:
            existing_vp = (
                vp_by_internal.get(vp["internal_code"])
                or vp_by_block_and_name.get((blk["name_en"].lower(), vp["name_en"].lower()))
                or vp_by_block_and_name.get((vp["nic_parent_block"].lower(), vp["name_en"].lower()))
                or vp_by_block_and_name.get((vp["nic_parent_block"].lower(), vp["nic_name"].lower()))
                or vp_by_code.get(vp["internal_code"])
            )

            overview_en, overview_ta = _build_bilingual_vp_overview(vp, blk)
            office_address = _build_office_address(vp, blk)

            is_hq = vp["name_en"].lower() == blk["hq_en"].lower()
            extra_coords = PANCHAYAT_COORDINATES.get(vp["name_en"])
            lat = blk["lat"] if is_hq else (extra_coords[0] if extra_coords else None)
            lng = blk["lng"] if is_hq else (extra_coords[1] if extra_coords else None)

            # Use verified official LGD code when confirmed; keep internal_code distinct
            official_lgd = vp.get("official_lgd_code", "")
            code_key = official_lgd if official_lgd else vp["internal_code"]
            if code_key in vp_by_code and vp_by_code[code_key] != existing_vp:
                code_key = vp["internal_code"]

            vp_defaults = {
                "block": block_obj,
                "lgd_code": code_key,
                "official_lgd_code": official_lgd,
                "internal_code": vp["internal_code"],
                "effective_date": date.fromisoformat(blk["effective_date"]),
                "name_en": vp["name_en"],
                "name_ta": vp["name_ta"],
                "overview_en": overview_en,
                "overview_ta": overview_ta,
                "office_address": office_address,
                "habitations_count": vp["hab_cnt"],
                "wards_count": vp["ward_cnt"],
                "latitude": lat,
                "longitude": lng,
                "official_portal_url": "https://tnrd.tn.gov.in/rdweb_newsite/project/reports/Public/know_your_village.php",
                "source": sources["tnrd"],
                "source_url_or_ref": "https://krishnagiri.nic.in/about-district/administrative-setup/development/",
                "retrieved_at": now,
                "verification_status": VerificationStatus.VERIFIED,
                "verified_by": verifier,
                "verified_at": now,
                "visibility": VisibilityLevel.PUBLIC,
            }

            if existing_vp is not None:
                if existing_vp.block_id != block_obj.id and blk["name_en"] == "Anchetty":
                    reassigned_to_anchetty += 1
                for k, v in vp_defaults.items():
                    setattr(existing_vp, k, v)
                existing_vp.save()
                matched_vp_ids.add(existing_vp.id)
                vps_updated += 1
            else:
                created_vp = VillagePanchayat.objects.create(**vp_defaults)
                matched_vp_ids.add(created_vp.id)
                vps_created += 1

    return {
        "district_lgd_code": district.lgd_code,
        "blocks_total": len(RECONCILED_BLOCKS_DATA),
        "blocks_created": blocks_created,
        "blocks_updated": blocks_updated,
        "panchayats_total": sum(len(b["panchayats"]) for b in RECONCILED_BLOCKS_DATA),
        "panchayats_created": vps_created,
        "panchayats_updated": vps_updated,
        "reassigned_to_anchetty": reassigned_to_anchetty,
    }
