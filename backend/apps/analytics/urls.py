from django.urls import path
from .views import DashboardCsvExportView, DashboardSummaryView

urlpatterns = [
    path("admin/dashboard/summary/", DashboardSummaryView.as_view(), name="admin-dashboard-summary"),
    path("admin/dashboard/export/", DashboardCsvExportView.as_view(), name="admin-dashboard-export"),
]
