"""Deterministic synthetic administration accounts & jurisdiction assignments (58 users)."""
import os
from django.db import transaction
from django.utils import timezone

from apps.core.models import (
    AppConfig,
    JurisdictionAssignment,
    Permission,
    Role,
    RoleCode,
    ScopeLevel,
    User,
)
from apps.governance.models import VerificationStatus, VisibilityLevel
from apps.locations.models import DevelopmentBlock, District, VillagePanchayat
from .sources import ensure_demo_source

DEMO_SAMPLE_PANCHAYATS = [
    ("6510", "DEMO-VP-001", "Bargur Sample Panchayat A", "பர்கூர் மாதிரி ஊராட்சி அ", True),
    ("6510", "DEMO-VP-002", "Bargur Sample Panchayat B", "பர்கூர் மாதிரி ஊராட்சி ஆ", False),
    ("6511", "DEMO-VP-003", "Hosur Sample Panchayat A", "ஓசூர் மாதிரி ஊராட்சி அ", True),
    ("6512", "DEMO-VP-004", "Kaveripattinam Sample Panchayat A", "காவேரிப்பட்டினம் மாதிரி ஊராட்சி அ", True),
    ("6513", "DEMO-VP-005", "Kelamangalam Sample Panchayat A", "கெலமங்கலம் மாதிரி ஊராட்சி அ", False),
    ("6514", "DEMO-VP-006", "Krishnagiri Sample Panchayat A", "கிருஷ்ணகிரி மாதிரி ஊராட்சி அ", True),
    ("6514", "DEMO-VP-007", "Krishnagiri Sample Panchayat B", "கிருஷ்ணகிரி மாதிரி ஊராட்சி ஆ", True),
    ("6515", "DEMO-VP-008", "Mathur Sample Panchayat A", "மத்தூர் மாதிரி ஊராட்சி அ", True),
    ("6516", "DEMO-VP-009", "Shoolagiri Sample Panchayat A", "சூளகிரி மாதிரி ஊராட்சி அ", True),
    ("6517", "DEMO-VP-010", "Thally Sample Panchayat A", "தளி மாதிரி ஊராட்சி அ", True),
    ("6518", "DEMO-VP-011", "Uthangarai Sample Panchayat A", "ஊத்தங்கரை மாதிரி ஊராட்சி அ", True),
    ("6519", "DEMO-VP-012", "Veppanapalli Sample Panchayat A", "வேப்பனப்பள்ளி மாதிரி ஊராட்சி அ", True),
    ("306216", "DEMO-VP-013", "Anchetty Sample Panchayat A", "அஞ்செட்டி மாதிரி ஊராட்சி அ", True),
]

FICTIONAL_FIRST_NAMES = [
    "Arjun", "Kavitha", "Senthil", "Meenakshi", "Prakash", "Deepa", "Karthik", "Revathi",
    "Vignesh", "Nandhini", "Suresh", "Anitha", "Manoj", "Priya", "Ramesh", "Divya",
    "Bala", "Lakshmi", "Murali", "Saranya", "Sathish", "Geetha", "Dinesh", "Vasantha",
    "Aravind", "Kalai", "Naveen", "Bhavani", "Gopinath", "Uma", "Harish", "Jayanthi",
    "Kishore", "Shanthi", "Madhan", "Nirmala", "Rajesh", "Suganya", "Velu", "Padma",
    "Vikram", "Mythili", "Selvam", "Chitra", "Ashok", "Radha",
]

FICTIONAL_LAST_NAMES = [
    "K.", "M.", "R.", "S.", "V.", "P.", "N.", "T.", "G.", "B.",
]


def ensure_roles_and_permissions() -> dict[str, Role]:
    """Ensure standard RBAC Permissions and Roles exist (PLATFORM_ADMIN never approves)."""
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
        (RoleCode.PANCHAYAT_OPERATOR, "Panchayat Operator", False, ["record.create", "record.update", "record.submit"]),
        (RoleCode.BLOCK_REVIEWER, "Block Reviewer", True, ["record.review", "dashboard.view", "audit.view"]),
        (RoleCode.DISTRICT_REVIEWER, "District Reviewer", True, ["record.review", "dashboard.view", "audit.view"]),
        (RoleCode.PLATFORM_ADMIN, "Platform Super Admin", False, ["system.admin", "audit.view"]),
    ]
    roles = {}
    for code, name, can_approve, p_codes in role_specs:
        role, _ = Role.objects.get_or_create(
            code=code,
            defaults={"name": name, "can_approve_records": can_approve},
        )
        role.permissions.set([perms[c] for c in p_codes])
        roles[code] = role
    return roles


@transaction.atomic
def seed_demo_users_and_sample_panchayats(now=None) -> dict:
    """Create 58 synthetic admin accounts + 13 DEMO sample Panchayats with jurisdictions."""
    now = now or timezone.now()
    demo_password = os.environ.get("DEMO_USER_PASSWORD", "DemoEgram#2026")
    roles = ensure_roles_and_permissions()
    demo_source = ensure_demo_source(now)

    district = District.objects.filter(lgd_code="531").first() or District.objects.first()
    if district is None:
        raise RuntimeError("District must be loaded before seeding demo users.")

    blocks = list(DevelopmentBlock.objects.filter(district=district).order_by("name_en"))
    blocks_by_code = {b.lgd_code: b for b in blocks}

    # Preserve core 4 demo accounts first
    core_specs = [
        ("demo_panchayat", "demo_panchayat@egram.local", "Demo Panchayat Operator", "Panchayat Secretary (Demo)"),
        ("demo_block", "demo_block@egram.local", "Demo Block Reviewer", "Block Reviewer (Demo)"),
        ("demo_district", "demo_district@egram.local", "Demo District Reviewer", "District Reviewer (Demo)"),
        ("demo_superadmin", "demo_superadmin@egram.local", "Demo Platform Admin", "Platform Super Admin (Demo)"),
        ("demo_district_2", "demo_district_2@egram.local", "Anandhi S. (Demo)", "Additional District Reviewer (Demo)"),
    ]
    users: dict[str, User] = {}
    for username, email, full_name, designation in core_specs:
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

    # Ensure 13 DEMO sample Panchayats (including incomplete scenarios for Section 14)
    sample_vps: dict[str, VillagePanchayat] = {}
    for blk_code, vp_code, name_en, name_ta, has_overview in DEMO_SAMPLE_PANCHAYATS:
        blk = blocks_by_code.get(blk_code)
        if blk is None:
            continue
        overview_en = (
            f"DEMO sample Panchayat profile in {blk.name_en} Block used for prototype workflow and completeness testing."
            if has_overview
            else ""
        )
        overview_ta = (
            f"{blk.name_ta} வட்டாரத்தில் உள்ள செயல்முறை மாதிரி ஊராட்சி சுயவிவரம்."
            if has_overview
            else ""
        )
        office_address = (
            f"DEMO Sample Panchayat Office, {blk.name_en} Block, Krishnagiri District"
            if has_overview
            else ""
        )
        vp, _ = VillagePanchayat.objects.update_or_create(
            lgd_code=vp_code,
            defaults={
                "block": blk,
                "internal_code": vp_code,
                "official_lgd_code": "",
                "name_en": name_en,
                "name_ta": name_ta,
                "overview_en": overview_en,
                "overview_ta": overview_ta,
                "office_address": office_address,
                "source": demo_source,
                "retrieved_at": now,
                "verification_status": (
                    VerificationStatus.VERIFIED if has_overview else VerificationStatus.DRAFT
                ),
                "verified_by": users["demo_block"] if has_overview else None,
                "verified_at": now if has_overview else None,
                "visibility": VisibilityLevel.DEMO,
                "created_by": users["demo_panchayat"],
            },
        )
        sample_vps[vp_code] = vp

    # District-level & SuperAdmin jurisdictions
    JurisdictionAssignment.objects.get_or_create(
        user=users["demo_superadmin"],
        role=roles[RoleCode.PLATFORM_ADMIN],
        scope_level=ScopeLevel.DISTRICT,
        district=district,
        defaults={"assigned_by": users["demo_superadmin"]},
    )
    for d_user in (users["demo_district"], users["demo_district_2"]):
        JurisdictionAssignment.objects.get_or_create(
            user=d_user,
            role=roles[RoleCode.DISTRICT_REVIEWER],
            scope_level=ScopeLevel.DISTRICT,
            district=district,
            defaults={"assigned_by": users["demo_superadmin"]},
        )

    # 11 Block Reviewers (1 per confirmed block; demo_block owns Bargur 6510)
    block_reviewers: dict[str, User] = {}
    name_idx = 0
    for blk in blocks:
        if blk.lgd_code == "6510":
            rev_user = users["demo_block"]
        else:
            slug = blk.name_en.lower().replace(" ", "_")
            uname = f"demo_blk_{slug}"
            fname = f"{FICTIONAL_FIRST_NAMES[name_idx % len(FICTIONAL_FIRST_NAMES)]} {FICTIONAL_LAST_NAMES[name_idx % len(FICTIONAL_LAST_NAMES)]}"
            name_idx += 1
            rev_user, created = User.objects.get_or_create(
                username=uname,
                defaults={
                    "email": f"{uname}@egram.local",
                    "full_name": f"{fname} (Demo)",
                    "designation": f"Block Reviewer — {blk.name_en} (Demo)",
                    "is_active": True,
                },
            )
            if created:
                rev_user.set_password(demo_password)
                rev_user.save()
            users[uname] = rev_user
        JurisdictionAssignment.objects.get_or_create(
            user=rev_user,
            role=roles[RoleCode.BLOCK_REVIEWER],
            scope_level=ScopeLevel.BLOCK,
            block=blk,
            defaults={"assigned_by": users["demo_superadmin"]},
        )
        block_reviewers[blk.lgd_code] = rev_user

    # 44 Panchayat Operators (4 per block across all 11 blocks)
    operators_by_block: dict[str, list[tuple[User, list[VillagePanchayat]]]] = {}
    for blk in blocks:
        blk_vps = list(
            VillagePanchayat.objects.filter(block=blk, visibility=VisibilityLevel.PUBLIC).order_by(
                "name_en"
            )
        )
        chunk_size = max(1, (len(blk_vps) + 3) // 4)
        blk_ops: list[tuple[User, list[VillagePanchayat]]] = []
        slug = blk.name_en.lower().replace(" ", "_")

        for slot in range(4):
            assigned_vps = blk_vps[slot * chunk_size : (slot + 1) * chunk_size]
            if blk.lgd_code == "6510" and slot == 0:
                op_user = users["demo_panchayat"]
                # Preserve DEMO-VP-001 and Pochampalli + assigned slice
                pochampalli = next((v for v in blk_vps if v.name_en == "Pochampalli"), None)
                demo_vp_1 = sample_vps.get("DEMO-VP-001")
                for target_vp in [demo_vp_1, pochampalli]:
                    if target_vp is not None:
                        JurisdictionAssignment.objects.get_or_create(
                            user=op_user,
                            role=roles[RoleCode.PANCHAYAT_OPERATOR],
                            scope_level=ScopeLevel.PANCHAYAT,
                            panchayat=target_vp,
                            defaults={"assigned_by": users["demo_superadmin"]},
                        )
            else:
                uname = f"demo_op_{slug}_{slot + 1}"
                fname = f"{FICTIONAL_FIRST_NAMES[name_idx % len(FICTIONAL_FIRST_NAMES)]} {FICTIONAL_LAST_NAMES[name_idx % len(FICTIONAL_LAST_NAMES)]}"
                name_idx += 1
                op_user, created = User.objects.get_or_create(
                    username=uname,
                    defaults={
                        "email": f"{uname}@egram.local",
                        "full_name": f"{fname} (Demo)",
                        "designation": f"Panchayat Operator — {blk.name_en} (Demo)",
                        "is_active": True,
                    },
                )
                if created:
                    op_user.set_password(demo_password)
                    op_user.save()
                users[uname] = op_user

            # Assign primary 2 Panchayats per operator (plus Pochampalli for demo_panchayat)
            for tvp in assigned_vps[:2]:
                JurisdictionAssignment.objects.get_or_create(
                    user=op_user,
                    role=roles[RoleCode.PANCHAYAT_OPERATOR],
                    scope_level=ScopeLevel.PANCHAYAT,
                    panchayat=tvp,
                    defaults={"assigned_by": users["demo_superadmin"]},
                )
            blk_ops.append((op_user, assigned_vps))
        operators_by_block[blk.lgd_code] = blk_ops

    # Default AppConfig entries
    AppConfig.objects.get_or_create(
        key="stale_record_days",
        defaults={"value": {"days": 90}, "description": "Threshold for flagging stale records."},
    )
    AppConfig.objects.get_or_create(
        key="demo_mode_enabled",
        defaults={"value": {"enabled": True}, "description": "Displays clearly labelled DEMO data banner."},
    )

    return {
        "users": users,
        "district_reviewers": [users["demo_district"], users["demo_district_2"]],
        "block_reviewers": block_reviewers,
        "operators_by_block": operators_by_block,
        "sample_vps": sample_vps,
        "total_demo_users": len(users),
    }
