"""Serializers for authentication and user/jurisdiction payloads."""
from rest_framework import serializers
from apps.core.models import JurisdictionAssignment, User


class LoginRequestSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, trim_whitespace=False)


class JurisdictionSummarySerializer(serializers.ModelSerializer):
    role_code = serializers.CharField(source="role.code", read_only=True)
    role_name = serializers.CharField(source="role.name", read_only=True)
    can_approve_records = serializers.BooleanField(
        source="role.can_approve_records", read_only=True
    )
    target_name = serializers.SerializerMethodField()
    target_id = serializers.SerializerMethodField()

    class Meta:
        model = JurisdictionAssignment
        fields = [
            "id",
            "role_code",
            "role_name",
            "can_approve_records",
            "scope_level",
            "target_id",
            "target_name",
        ]

    def get_target_id(self, obj: JurisdictionAssignment) -> str | None:
        target = obj.panchayat_id or obj.block_id or obj.district_id
        return str(target) if target else None

    def get_target_name(self, obj: JurisdictionAssignment) -> str:
        target = obj.panchayat or obj.block or obj.district
        return target.name_en if target else ""


class UserProfileSerializer(serializers.ModelSerializer):
    roles = serializers.SerializerMethodField()
    jurisdictions = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "full_name",
            "designation",
            "roles",
            "jurisdictions",
        ]

    def get_roles(self, obj: User) -> list[str]:
        return sorted(
            {
                assignment.role.code
                for assignment in obj.jurisdictions.filter(is_active=True).select_related("role")
            }
        )

    def get_jurisdictions(self, obj: User) -> list[dict]:
        qs = obj.jurisdictions.filter(is_active=True).select_related(
            "role", "district", "block", "panchayat"
        )
        return JurisdictionSummarySerializer(qs, many=True).data


class CsrfTokenResponseSerializer(serializers.Serializer):
    detail = serializers.CharField()


class LogoutResponseSerializer(serializers.Serializer):
    detail = serializers.CharField()
