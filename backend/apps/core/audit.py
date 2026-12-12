"""Audit logging utilities for recording immutable governance events."""
from uuid import UUID
from django.http import HttpRequest
from apps.core.models import AuditAction, AuditEvent


def _get_client_ip(request: HttpRequest | None) -> str | None:
    if request is None:
        return None
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def record_audit_event(
    *,
    action: AuditAction | str,
    actor=None,
    actor_role: str = "",
    entity_type: str = "",
    entity_id: UUID | None = None,
    request: HttpRequest | None = None,
    metadata: dict | None = None,
) -> AuditEvent:
    """Persist an immutable AuditEvent for privileged or workflow actions."""
    user = actor
    if user is not None and not getattr(user, "is_authenticated", False):
        user = None

    return AuditEvent.objects.create(
        actor=user,
        actor_role=actor_role,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        ip_address=_get_client_ip(request),
        metadata=metadata or {},
    )
