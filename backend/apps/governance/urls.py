from django.urls import path
from apps.governance.models import ReviewDecision
from .csv_import import AdminCsvImportView
from .views import (
    AdminAttachmentDownloadView,
    AdminAttachmentListCreateView,
    AdminDataSourceListCreateView,
    PublicAttachmentDownloadView,
)
from .workflow_views import (
    AuditEventListView,
    RecordVersionListView,
    ReviewClaimView,
    ReviewDecideView,
    ReviewQueueListView,
    SubmitRecordView,
)

urlpatterns = [
    path(
        "public/attachments/<uuid:id>/download/",
        PublicAttachmentDownloadView.as_view(),
        name="public-attachment-download",
    ),
    path("admin/sources/", AdminDataSourceListCreateView.as_view(), name="admin-source-list"),
    path(
        "admin/attachments/",
        AdminAttachmentListCreateView.as_view(),
        name="admin-attachment-list-create",
    ),
    path(
        "admin/attachments/<uuid:id>/download/",
        AdminAttachmentDownloadView.as_view(),
        name="admin-attachment-download",
    ),
    path(
        "admin/records/<str:entity_type>/<uuid:id>/submit/",
        SubmitRecordView.as_view(),
        name="admin-record-submit",
    ),
    path("admin/reviews/", ReviewQueueListView.as_view(), name="admin-review-list"),
    path(
        "admin/reviews/<uuid:id>/claim/",
        ReviewClaimView.as_view(),
        name="admin-review-claim",
    ),
    path(
        "admin/reviews/<uuid:id>/approve/",
        ReviewDecideView.as_view(target_decision=ReviewDecision.APPROVED),
        name="admin-review-approve",
    ),
    path(
        "admin/reviews/<uuid:id>/request-correction/",
        ReviewDecideView.as_view(target_decision=ReviewDecision.CORRECTION_REQUIRED),
        name="admin-review-request-correction",
    ),
    path(
        "admin/reviews/<uuid:id>/reject/",
        ReviewDecideView.as_view(target_decision=ReviewDecision.REJECTED),
        name="admin-review-reject",
    ),
    path(
        "admin/versions/<str:entity_type>/<uuid:id>/",
        RecordVersionListView.as_view(),
        name="admin-record-versions",
    ),
    path("admin/audit-logs/", AuditEventListView.as_view(), name="admin-audit-logs"),
    path("admin/imports/csv/", AdminCsvImportView.as_view(), name="admin-csv-import"),
]
