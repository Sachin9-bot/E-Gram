"""Shared queryset helpers enforcing public visibility and verification isolation."""
import uuid
from django.conf import settings
from django.db.models import Q, QuerySet
from apps.governance.models import VerificationStatus, VisibilityLevel


def apply_uuid_or_code_filter(
    queryset: QuerySet,
    raw_value: str,
    uuid_field: str,
    code_field: str,
    fallback_code_field: str | None = None,
) -> QuerySet:
    """Filter by UUID column when valid UUID, otherwise case-insensitive code field(s)."""
    cleaned = raw_value.strip()
    if not cleaned:
        return queryset
    try:
        parsed_uuid = uuid.UUID(cleaned)
        return queryset.filter(**{uuid_field: parsed_uuid})
    except ValueError:
        cond = Q(**{f"{code_field}__iexact": cleaned})
        if fallback_code_field:
            cond |= Q(**{f"{fallback_code_field}__iexact": cleaned})
        return queryset.filter(cond)


def filter_public_records(queryset: QuerySet, request) -> QuerySet:
    """
    Restrict public API querysets strictly to verified PUBLIC records.
    DEMO records are included only when explicitly requested via ?include_demo=true
    and DEMO_MODE_ENABLED is True. INTERNAL and unverified records are never returned.
    """
    include_demo = (
        getattr(settings, "DEMO_MODE_ENABLED", False)
        and request.query_params.get("include_demo", "").lower() == "true"
    )
    allowed_visibilities = [VisibilityLevel.PUBLIC]
    if include_demo:
        allowed_visibilities.append(VisibilityLevel.DEMO)

    return queryset.filter(
        verification_status=VerificationStatus.VERIFIED,
        visibility__in=allowed_visibilities,
    )
