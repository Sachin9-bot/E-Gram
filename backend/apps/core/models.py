"""Core user, RBAC, jurisdiction, configuration, and immutable audit models."""
import uuid
from django.conf import settings
from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.contrib.auth.models import PermissionsMixin
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import Q


class RoleCode(models.TextChoices):
    PANCHAYAT_OPERATOR = "PANCHAYAT_OPERATOR", "Panchayat Operator"
    BLOCK_REVIEWER = "BLOCK_REVIEWER", "Block Reviewer"
    DISTRICT_REVIEWER = "DISTRICT_REVIEWER", "District Reviewer"
    PLATFORM_ADMIN = "PLATFORM_ADMIN", "Platform Super Admin"


class ScopeLevel(models.TextChoices):
    DISTRICT = "DISTRICT", "District"
    BLOCK = "BLOCK", "Development Block"
    PANCHAYAT = "PANCHAYAT", "Village Panchayat"


class AuditAction(models.TextChoices):
    LOGIN = "LOGIN", "User Login"
    LOGOUT = "LOGOUT", "User Logout"
    CREATE = "CREATE", "Record Created"
    UPDATE = "UPDATE", "Record Updated"
    SUBMIT = "SUBMIT", "Submitted for Verification"
    REVIEW_CLAIM = "REVIEW_CLAIM", "Review Claimed"
    APPROVE = "APPROVE", "Record Approved"
    REJECT = "REJECT", "Record Rejected"
    REQUEST_CORRECTION = "REQUEST_CORRECTION", "Correction Requested"
    ARCHIVE = "ARCHIVE", "Record Archived"
    IMPORT = "IMPORT", "CSV Import Executed"
    CONFIG_CHANGE = "CONFIG_CHANGE", "Configuration Changed"
    ROLE_CHANGE = "ROLE_CHANGE", "Role or Jurisdiction Changed"
    ATTACHMENT_UPLOAD = "ATTACHMENT_UPLOAD", "Attachment Uploaded"
    ATTACHMENT_ACCESS = "ATTACHMENT_ACCESS", "Attachment Accessed"


class UserManager(BaseUserManager):
    """Manager for custom UUID-keyed User model."""

    use_in_migrations = True

    def _create_user(self, username: str, email: str, password: str | None, **extra_fields):
        if not username:
            raise ValueError("Username is required.")
        if not email:
            raise ValueError("Email is required.")
        email = self.normalize_email(email)
        user = self.model(username=username, email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, username: str, email: str, password: str | None = None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(username, email, password, **extra_fields)

    def create_superuser(self, username: str, email: str, password: str | None = None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        if extra_fields.get("is_staff") is not True or extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_staff=True and is_superuser=True.")
        return self._create_user(username, email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Platform user account; never stores Aadhaar, bank, or sensitive citizen PII."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = models.CharField(max_length=150, unique=True)
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    designation = models.CharField(max_length=150, blank=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD = "username"
    REQUIRED_FIELDS = ["email", "full_name"]

    class Meta:
        ordering = ["username"]

    def __str__(self) -> str:
        return f"{self.full_name} ({self.username})"


class Permission(models.Model):
    """Granular capability permission code assigned to roles."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=100, unique=True)
    description = models.CharField(max_length=255)

    class Meta:
        ordering = ["code"]

    def __str__(self) -> str:
        return self.code


class Role(models.Model):
    """Role definition; PLATFORM_ADMIN is barred from automatic record approval rights."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    code = models.CharField(max_length=40, unique=True, choices=RoleCode.choices)
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    can_approve_records = models.BooleanField(default=False)
    permissions = models.ManyToManyField(Permission, blank=True, related_name="roles")

    class Meta:
        ordering = ["code"]
        constraints = [
            models.CheckConstraint(
                condition=~Q(code=RoleCode.PLATFORM_ADMIN, can_approve_records=True),
                name="core_role_platform_admin_cannot_approve",
            )
        ]

    def clean(self) -> None:
        if self.code == RoleCode.PLATFORM_ADMIN and self.can_approve_records:
            raise ValidationError(
                "Platform Super Admins cannot hold automatic record approval authority."
            )

    def __str__(self) -> str:
        return f"{self.name} ({self.code})"


class JurisdictionAssignment(models.Model):
    """Binds a user and role to a specific District, Development Block, or Village Panchayat."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="jurisdictions"
    )
    role = models.ForeignKey(Role, on_delete=models.PROTECT, related_name="assignments")
    scope_level = models.CharField(max_length=20, choices=ScopeLevel.choices)
    district = models.ForeignKey(
        "locations.District", null=True, blank=True, on_delete=models.CASCADE
    )
    block = models.ForeignKey(
        "locations.DevelopmentBlock", null=True, blank=True, on_delete=models.CASCADE
    )
    panchayat = models.ForeignKey(
        "locations.VillagePanchayat", null=True, blank=True, on_delete=models.CASCADE
    )
    is_active = models.BooleanField(default=True, db_index=True)
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="assigned_jurisdictions",
    )
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=["user", "is_active"]),
            models.Index(fields=["scope_level", "is_active"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(
                        scope_level=ScopeLevel.DISTRICT,
                        district__isnull=False,
                        block__isnull=True,
                        panchayat__isnull=True,
                    )
                    | Q(
                        scope_level=ScopeLevel.BLOCK,
                        district__isnull=True,
                        block__isnull=False,
                        panchayat__isnull=True,
                    )
                    | Q(
                        scope_level=ScopeLevel.PANCHAYAT,
                        district__isnull=True,
                        block__isnull=True,
                        panchayat__isnull=False,
                    )
                ),
                name="core_jurisdiction_exact_scope_target",
            )
        ]

    def clean(self) -> None:
        targets = {
            ScopeLevel.DISTRICT: (self.district_id, self.block_id, self.panchayat_id),
            ScopeLevel.BLOCK: (self.block_id, self.district_id, self.panchayat_id),
            ScopeLevel.PANCHAYAT: (self.panchayat_id, self.district_id, self.block_id),
        }
        if self.scope_level not in targets:
            raise ValidationError("Invalid scope level.")
        required, other_a, other_b = targets[self.scope_level]
        if required is None or other_a is not None or other_b is not None:
            raise ValidationError(
                "Jurisdiction target must match scope_level exclusively."
            )

    def __str__(self) -> str:
        target = self.panchayat or self.block or self.district
        return f"{self.user.username} -> {self.role.code} ({self.scope_level}: {target})"


class AuditEvent(models.Model):
    """Append-only audit trail for privileged actions and record transitions."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="audit_events",
    )
    actor_role = models.CharField(max_length=64, blank=True)
    action = models.CharField(max_length=40, choices=AuditAction.choices, db_index=True)
    entity_type = models.CharField(max_length=64, blank=True)
    entity_id = models.UUIDField(null=True, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["entity_type", "entity_id", "created_at"]),
            models.Index(fields=["actor", "created_at"]),
        ]

    def save(self, *args, **kwargs):
        if not self._state.adding:
            raise ValidationError("AuditEvent records are immutable and cannot be modified.")
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValidationError("AuditEvent records are immutable and cannot be deleted.")

    def __str__(self) -> str:
        return f"{self.action} by {self.actor_id} at {self.created_at}"


class AppConfig(models.Model):
    """Key-value platform configuration editable by Platform Super Admin."""

    key = models.CharField(max_length=100, primary_key=True)
    value = models.JSONField(default=dict)
    description = models.TextField(blank=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["key"]

    def __str__(self) -> str:
        return self.key
