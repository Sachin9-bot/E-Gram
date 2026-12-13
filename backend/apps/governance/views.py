"""Governance public/admin attachment streaming, upload validation, and DataSource views."""
import hashlib
import json
import os
import uuid
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlparse
from urllib.request import Request, urlopen
import puremagic
from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse
from django.utils.http import content_disposition_header
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import generics, parsers, serializers, status
from rest_framework.exceptions import APIException
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.audit import record_audit_event
from apps.core.models import AuditAction
from apps.core.permissions import HasAnyAdminRole, IsPlatformAdmin, get_user_role_codes
from apps.governance.admin_mixins import ENTITY_MODEL_MAP, assert_user_can_access_entity
from apps.governance.models import Attachment, DataSource, EntityType
from apps.governance.querysets import filter_public_records
from apps.governance.serializers import AdminAttachmentSerializer, DataSourceSerializer

ALLOWED_UPLOAD_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".csv"}
ALLOWED_MIME_BY_EXT = {
    ".pdf": {"application/pdf"},
    ".png": {"image/png"},
    ".jpg": {"image/jpeg"},
    ".jpeg": {"image/jpeg"},
    ".csv": {"text/plain", "text/csv", "application/csv", "application/vnd.ms-excel"},
}
MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB


class AttachmentStorageError(APIException):
    """Raised when external private attachment storage fails."""

    status_code = status.HTTP_502_BAD_GATEWAY
    default_detail = "Private attachment storage request failed."
    default_code = "attachment_storage_error"


def _blob_token() -> str:
    return os.environ.get("BLOB_READ_WRITE_TOKEN", "").strip()


def _is_vercel_blob_url(url: str) -> bool:
    parsed = urlparse(url)
    hostname = (parsed.hostname or "").lower()
    return parsed.scheme == "https" and hostname.endswith(".blob.vercel-storage.com")


def _store_private_attachment(stored_filename: str, content: bytes, mime_type: str) -> str:
    token = _blob_token()
    if token:
        req = Request(
            f"https://blob.vercel-storage.com/attachments/{stored_filename}",
            data=content,
            method="PUT",
            headers={
                "Authorization": f"Bearer {token}",
                "x-vercel-access": "private",
                "x-content-type": mime_type or "application/octet-stream",
                "x-add-random-suffix": "0",
            },
        )
        try:
            with urlopen(req, timeout=20) as resp:  # noqa: S310
                payload = json.loads(resp.read().decode("utf-8"))
        except (HTTPError, URLError, json.JSONDecodeError) as exc:
            raise AttachmentStorageError() from exc
        blob_url = payload.get("url")
        if not isinstance(blob_url, str) or not _is_vercel_blob_url(blob_url):
            raise AttachmentStorageError()
        return blob_url

    storage_root = Path(settings.PRIVATE_STORAGE_ROOT).resolve()
    storage_root.mkdir(parents=True, exist_ok=True)
    dest_path = storage_root / stored_filename
    dest_path.write_bytes(content)
    return stored_filename


def _stream_private_attachment(attachment: Attachment) -> HttpResponse | FileResponse:
    if attachment.stored_path.startswith("https://"):
        token = _blob_token()
        if not token or not _is_vercel_blob_url(attachment.stored_path):
            raise Http404("Attachment file missing.")
        req = Request(
            attachment.stored_path,
            method="GET",
            headers={"Authorization": f"Bearer {token}"},
        )
        try:
            with urlopen(req, timeout=20) as resp:  # noqa: S310
                body = resp.read()
        except (HTTPError, URLError) as exc:
            raise Http404("Attachment file missing.") from exc

        response = HttpResponse(
            body,
            content_type=attachment.mime_type or "application/octet-stream",
        )
        response["Content-Disposition"] = content_disposition_header(
            as_attachment=True, filename=attachment.original_filename
        )
        response["X-Content-Type-Options"] = "nosniff"
        return response

    storage_root = Path(settings.PRIVATE_STORAGE_ROOT).resolve()
    candidate_path = (storage_root / attachment.stored_path).resolve()
    if not str(candidate_path).startswith(str(storage_root)) or not candidate_path.is_file():
        raise Http404("Attachment file missing.")

    response = FileResponse(
        candidate_path.open("rb"),
        content_type=attachment.mime_type or "application/octet-stream",
        as_attachment=True,
        filename=attachment.original_filename,
    )
    response["X-Content-Type-Options"] = "nosniff"
    return response


class PublicAttachmentDownloadView(APIView):
    """Streams publicly approved attachments belonging to visible verified records."""

    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(
        summary="Download a publicly approved attachment",
        tags=["Public Governance"],
        responses={(200, "application/octet-stream"): OpenApiTypes.BINARY},
    )
    def get(self, request, id):
        attachment = Attachment.objects.filter(id=id, is_public_approved=True).first()
        if attachment is None:
            raise Http404("Attachment not found.")

        model_cls = ENTITY_MODEL_MAP.get(attachment.entity_type)
        if model_cls is None:
            raise Http404("Attachment not found.")

        parent_exists = filter_public_records(
            model_cls.objects.filter(id=attachment.entity_id),
            request,
        ).exists()
        if not parent_exists:
            raise Http404("Attachment not found.")

        return _stream_private_attachment(attachment)


@extend_schema(tags=["Admin Governance"])
class AdminDataSourceListCreateView(generics.ListCreateAPIView):
    """List available DataSources; creation restricted to Platform Super Admin."""

    pagination_class = None
    serializer_class = DataSourceSerializer
    queryset = DataSource.objects.all()

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsPlatformAdmin()]
        return [HasAnyAdminRole()]


class AttachmentUploadInputSerializer(serializers.Serializer):
    entity_type = serializers.ChoiceField(choices=EntityType.choices)
    entity_id = serializers.UUIDField()
    file = serializers.FileField()


class AdminAttachmentListCreateView(APIView):
    """List or securely upload private supporting documents for an in-jurisdiction record."""

    permission_classes = [HasAnyAdminRole]
    parser_classes = [parsers.MultiPartParser, parsers.FormParser]
    serializer_class = AdminAttachmentSerializer

    @extend_schema(summary="List attachments for a record", tags=["Admin Governance"])
    def get(self, request):
        entity_type = request.query_params.get("entity_type", "")
        entity_id = request.query_params.get("entity_id", "")
        if not entity_type or not entity_id:
            return Response(
                {"error": {"code": "validation_error", "message": "entity_type and entity_id are required.", "details": None}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            parsed_id = uuid.UUID(entity_id)
        except ValueError:
            return Response(
                {"error": {"code": "validation_error", "message": "Invalid entity_id UUID.", "details": None}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        assert_user_can_access_entity(request.user, entity_type, parsed_id)
        qs = Attachment.objects.filter(entity_type=entity_type, entity_id=parsed_id)
        return Response(AdminAttachmentSerializer(qs, many=True).data)

    @extend_schema(
        summary="Upload a private supporting attachment",
        tags=["Admin Governance"],
        request=AttachmentUploadInputSerializer,
        responses={201: AdminAttachmentSerializer},
    )
    def post(self, request):
        serializer = AttachmentUploadInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        entity_type = serializer.validated_data["entity_type"]
        entity_id = serializer.validated_data["entity_id"]
        uploaded = serializer.validated_data["file"]

        assert_user_can_access_entity(request.user, entity_type, entity_id)

        original_name = Path(uploaded.name).name
        ext = Path(original_name).suffix.lower()
        if ext not in ALLOWED_UPLOAD_EXTENSIONS:
            return Response(
                {"error": {"code": "invalid_file_type", "message": f"File extension '{ext}' is not permitted.", "details": None}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if uploaded.size > MAX_UPLOAD_BYTES:
            return Response(
                {"error": {"code": "file_too_large", "message": "File exceeds 5 MB limit.", "details": None}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        content = uploaded.read()
        detected_mime = self._detect_mime(content, ext)
        if detected_mime not in ALLOWED_MIME_BY_EXT[ext]:
            return Response(
                {"error": {"code": "mime_mismatch", "message": "Uploaded file content does not match its extension.", "details": None}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        stored_filename = f"{uuid.uuid4().hex}{ext}"
        stored_path = _store_private_attachment(stored_filename, content, detected_mime)

        digest = hashlib.sha256(content).hexdigest()
        attachment = Attachment.objects.create(
            entity_type=entity_type,
            entity_id=entity_id,
            original_filename=original_name[:255],
            stored_path=stored_path,
            mime_type=detected_mime,
            file_size_bytes=len(content),
            sha256_checksum=digest,
            is_public_approved=False,
            uploaded_by=request.user,
        )
        record_audit_event(
            action=AuditAction.ATTACHMENT_UPLOAD,
            actor=request.user,
            actor_role=",".join(sorted(get_user_role_codes(request.user))),
            entity_type=entity_type,
            entity_id=entity_id,
            request=request,
            metadata={"attachment_id": str(attachment.id), "filename": original_name},
        )
        return Response(
            AdminAttachmentSerializer(attachment).data,
            status=status.HTTP_201_CREATED,
        )

    @staticmethod
    def _detect_mime(content: bytes, ext: str) -> str:
        if ext == ".csv":
            # Reject binary/HTML disguised as CSV
            if b"\x00" in content[:2048] or b"<html" in content[:1024].lower() or b"<script" in content[:1024].lower():
                return "application/octet-stream"
            try:
                content[:4096].decode("utf-8")
                return "text/csv"
            except UnicodeDecodeError:
                return "application/octet-stream"
        try:
            matches = puremagic.magic_string(content[:4096])
            if matches:
                return matches[0].mime_type
        except puremagic.PureError:
            pass
        return "application/octet-stream"


class AdminAttachmentDownloadView(APIView):
    """Download private attachment after verifying user jurisdiction."""

    permission_classes = [HasAnyAdminRole]

    @extend_schema(
        summary="Download private attachment (jurisdiction-checked)",
        tags=["Admin Governance"],
        responses={(200, "application/octet-stream"): OpenApiTypes.BINARY},
    )
    def get(self, request, id):
        attachment = Attachment.objects.filter(id=id).first()
        if attachment is None:
            raise Http404("Attachment not found.")

        assert_user_can_access_entity(
            request.user, attachment.entity_type, attachment.entity_id
        )
        record_audit_event(
            action=AuditAction.ATTACHMENT_ACCESS,
            actor=request.user,
            actor_role=",".join(sorted(get_user_role_codes(request.user))),
            entity_type=attachment.entity_type,
            entity_id=attachment.entity_id,
            request=request,
            metadata={"attachment_id": str(attachment.id)},
        )
        return _stream_private_attachment(attachment)
