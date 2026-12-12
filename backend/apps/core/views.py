"""Core system health and session authentication endpoints."""
from django.contrib.auth import authenticate, login, logout
from django.db import connections
from django.db.utils import OperationalError
from django.middleware.csrf import get_token
from drf_spectacular.utils import extend_schema
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from apps.core.audit import record_audit_event
from apps.core.models import AuditAction
from apps.core.permissions import get_user_role_codes
from apps.core.serializers import (
    CsrfTokenResponseSerializer,
    LoginRequestSerializer,
    LogoutResponseSerializer,
    UserProfileSerializer,
)


class LoginRateThrottle(AnonRateThrottle):
    scope = "login"


class HealthCheckResponseSerializer(serializers.Serializer):
    """Schema serializer for the system health check response."""

    status = serializers.ChoiceField(choices=["ok", "degraded"])
    service = serializers.CharField()
    database = serializers.ChoiceField(choices=["connected", "unavailable"])
    prototype_notice = serializers.CharField()


class HealthCheckView(APIView):
    """Lightweight health check confirming API and database reachability."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = HealthCheckResponseSerializer

    @extend_schema(
        summary="API and database health check",
        tags=["System"],
        responses={200: HealthCheckResponseSerializer, 503: HealthCheckResponseSerializer},
    )
    def get(self, request):
        db_ok = True
        try:
            with connections["default"].cursor() as cursor:
                cursor.execute("SELECT 1;")
        except OperationalError:
            db_ok = False

        status_code = 200 if db_ok else 503
        return Response(
            {
                "status": "ok" if db_ok else "degraded",
                "service": "e-gram-backend",
                "database": "connected" if db_ok else "unavailable",
                "prototype_notice": (
                    "Independent demonstration prototype — not an official government portal."
                ),
            },
            status=status_code,
        )


class CsrfInitView(APIView):
    """Issues CSRF cookie for browser-based SPA session requests."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = CsrfTokenResponseSerializer

    @extend_schema(summary="Initialize CSRF cookie", tags=["Auth"], responses=CsrfTokenResponseSerializer)
    def get(self, request):
        get_token(request)
        return Response({"detail": "CSRF cookie set."})


class LoginView(APIView):
    """Session-based login endpoint with rate limiting and audit logging."""

    permission_classes = [AllowAny]
    throttle_classes = [LoginRateThrottle]
    serializer_class = LoginRequestSerializer

    @extend_schema(
        summary="Sign in with username and password",
        tags=["Auth"],
        request=LoginRequestSerializer,
        responses={200: UserProfileSerializer},
    )
    def post(self, request):
        serializer = LoginRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = authenticate(
            request,
            username=serializer.validated_data["username"],
            password=serializer.validated_data["password"],
        )
        if user is None or not user.is_active:
            return Response(
                {
                    "error": {
                        "code": "authentication_failed",
                        "message": "Invalid credentials or inactive account.",
                        "details": None,
                    }
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )

        login(request, user)
        roles = sorted(get_user_role_codes(user))
        record_audit_event(
            action=AuditAction.LOGIN,
            actor=user,
            actor_role=",".join(roles),
            entity_type="USER",
            entity_id=user.id,
            request=request,
        )
        return Response(UserProfileSerializer(user).data, status=status.HTTP_200_OK)


class LogoutView(APIView):
    """Ends current authenticated session and logs audit event."""

    permission_classes = [IsAuthenticated]
    serializer_class = LogoutResponseSerializer

    @extend_schema(
        summary="Sign out current session",
        tags=["Auth"],
        responses=LogoutResponseSerializer,
    )
    def post(self, request):
        user = request.user
        roles = sorted(get_user_role_codes(user))
        record_audit_event(
            action=AuditAction.LOGOUT,
            actor=user,
            actor_role=",".join(roles),
            entity_type="USER",
            entity_id=user.id,
            request=request,
        )
        logout(request)
        return Response({"detail": "Signed out successfully."}, status=status.HTTP_200_OK)


class CurrentUserView(APIView):
    """Returns authenticated user profile, roles, and active jurisdictions."""

    permission_classes = [IsAuthenticated]
    serializer_class = UserProfileSerializer

    @extend_schema(summary="Get current authenticated user", tags=["Auth"], responses=UserProfileSerializer)
    def get(self, request):
        return Response(UserProfileSerializer(request.user).data, status=status.HTTP_200_OK)
