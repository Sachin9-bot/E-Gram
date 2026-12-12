"""Platform Super Admin views for users, roles, jurisdictions, master data, and config."""
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from drf_spectacular.utils import extend_schema
from rest_framework import generics, mixins, serializers, viewsets

from apps.core.audit import record_audit_event
from apps.core.models import (
    AppConfig,
    AuditAction,
    JurisdictionAssignment,
    Role,
    User,
)
from apps.core.permissions import IsPlatformAdmin, get_user_role_codes
from apps.core.serializers import JurisdictionSummarySerializer, UserProfileSerializer


class SuperAdminUserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=10, trim_whitespace=False)

    class Meta:
        model = User
        fields = ["id", "username", "email", "full_name", "designation", "is_active", "password"]
        read_only_fields = ["id"]

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, **validated_data)


class SuperAdminUserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "full_name", "designation", "is_active"]
        read_only_fields = ["id", "username"]


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = ["id", "code", "name", "description", "can_approve_records"]


class JurisdictionWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = JurisdictionAssignment
        fields = [
            "id",
            "user",
            "role",
            "scope_level",
            "district",
            "block",
            "panchayat",
            "is_active",
        ]
        read_only_fields = ["id"]

    def validate(self, attrs):
        instance = JurisdictionAssignment(**attrs)
        try:
            instance.clean()
        except DjangoValidationError as exc:
            raise serializers.ValidationError("; ".join(exc.messages))
        return attrs


class AppConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppConfig
        fields = ["key", "value", "description", "updated_at"]
        read_only_fields = ["key", "updated_at"]


@extend_schema(tags=["Platform Super Admin"])
class AdminUserViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    permission_classes = [IsPlatformAdmin]
    queryset = User.objects.prefetch_related(
        "jurisdictions",
        "jurisdictions__role",
        "jurisdictions__district",
        "jurisdictions__block",
        "jurisdictions__panchayat",
    ).order_by("username")
    http_method_names = ["get", "post", "patch", "head", "options"]
    pagination_class = None

    def get_serializer_class(self):
        if self.action == "create":
            return SuperAdminUserCreateSerializer
        if self.action in {"partial_update", "update"}:
            return SuperAdminUserUpdateSerializer
        return UserProfileSerializer

    def perform_create(self, serializer):
        created = serializer.save()
        record_audit_event(
            action=AuditAction.ROLE_CHANGE,
            actor=self.request.user,
            actor_role=",".join(sorted(get_user_role_codes(self.request.user))),
            entity_type="USER",
            entity_id=created.id,
            request=self.request,
            metadata={"event": "user_created", "username": created.username},
        )

    def perform_update(self, serializer):
        updated = serializer.save()
        record_audit_event(
            action=AuditAction.ROLE_CHANGE,
            actor=self.request.user,
            actor_role=",".join(sorted(get_user_role_codes(self.request.user))),
            entity_type="USER",
            entity_id=updated.id,
            request=self.request,
            metadata={"event": "user_updated", "is_active": updated.is_active},
        )


@extend_schema(tags=["Platform Super Admin"])
class AdminRoleListView(generics.ListAPIView):
    permission_classes = [IsPlatformAdmin]
    pagination_class = None
    serializer_class = RoleSerializer
    queryset = Role.objects.all()


@extend_schema(tags=["Platform Super Admin"])
class AdminJurisdictionViewSet(
    mixins.ListModelMixin,
    mixins.CreateModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    permission_classes = [IsPlatformAdmin]
    pagination_class = None
    queryset = JurisdictionAssignment.objects.select_related(
        "user", "role", "district", "block", "panchayat"
    ).order_by("-assigned_at")

    def get_serializer_class(self):
        if self.action == "create":
            return JurisdictionWriteSerializer
        return JurisdictionSummarySerializer

    def perform_create(self, serializer):
        assignment = serializer.save(assigned_by=self.request.user)
        record_audit_event(
            action=AuditAction.ROLE_CHANGE,
            actor=self.request.user,
            actor_role=",".join(sorted(get_user_role_codes(self.request.user))),
            entity_type="JURISDICTION",
            entity_id=assignment.id,
            request=self.request,
            metadata={
                "target_user": assignment.user.username,
                "role": assignment.role.code,
                "scope_level": assignment.scope_level,
            },
        )

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active"])
        record_audit_event(
            action=AuditAction.ROLE_CHANGE,
            actor=self.request.user,
            actor_role=",".join(sorted(get_user_role_codes(self.request.user))),
            entity_type="JURISDICTION",
            entity_id=instance.id,
            request=self.request,
            metadata={"event": "jurisdiction_deactivated"},
        )


@extend_schema(tags=["Platform Super Admin"])
class AdminAppConfigViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    permission_classes = [IsPlatformAdmin]
    pagination_class = None
    serializer_class = AppConfigSerializer
    queryset = AppConfig.objects.all()
    http_method_names = ["get", "patch", "head", "options"]

    def perform_update(self, serializer):
        cfg = serializer.save(updated_by=self.request.user)
        record_audit_event(
            action=AuditAction.CONFIG_CHANGE,
            actor=self.request.user,
            actor_role=",".join(sorted(get_user_role_codes(self.request.user))),
            entity_type="APP_CONFIG",
            request=self.request,
            metadata={"key": cfg.key, "value": cfg.value},
        )
