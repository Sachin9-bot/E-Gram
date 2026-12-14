import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowUpDown,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Download,
  Eye,
  History,
  Landmark,
  Layers,
  LayoutGrid,
  Network,
  RefreshCw,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";
import { useAdminBlocks, useAdminPanchayats } from "@/api/admin";
import { ApiError } from "@/api/client";
import {
  useAuditLogs,
  useClaimReview,
  useDecideReview,
  useReviewQueue,
} from "@/api/governance";
import { DemoBadge } from "@/components/common/DemoBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/StateView";
import { VerificationBadge } from "@/components/common/VerificationBadge";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";

type CoverageSortKey =
  | "name"
  | "code"
  | "status"
  | "drafts"
  | "submitted"
  | "verified";

function escapeCsvCell(value: string | number): string {
  const s = String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function BlockAdminPage() {
  const { t } = useTranslation();
  const [decisionFilter, setDecisionFilter] = useState("pending");
  const [selectedBlockName, setSelectedBlockName] = useState<string>("");
  const [coverageSearch, setCoverageSearch] = useState("");
  const [sortKey, setSortKey] = useState<CoverageSortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [reasonMap, setReasonMap] = useState<Record<string, string>>({});
  const [approveAttMap, setApproveAttMap] = useState<Record<string, boolean>>({});
  const [actionMsg, setActionMsg] = useState<{
    type: "info" | "danger";
    text: string;
  } | null>(null);

  const blocksQuery = useAdminBlocks();
  const panchayatsQuery = useAdminPanchayats();
  const reviewsQuery = useReviewQueue(decisionFilter);
  const auditQuery = useAuditLogs();
  const claimMutation = useClaimReview();
  const decideMutation = useDecideReview();

  const filteredCoverage = useMemo(() => {
    const items = panchayatsQuery.data ?? [];
    const q = coverageSearch.trim().toLowerCase();

    const filtered = items.filter((vp) => {
      if (selectedBlockName && vp.block_name_en !== selectedBlockName) {
        return false;
      }
      if (!q) return true;
      return (
        vp.name_en.toLowerCase().includes(q) ||
        vp.lgd_code.toLowerCase().includes(q) ||
        vp.block_name_en.toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "code":
          cmp = a.lgd_code.localeCompare(b.lgd_code);
          break;
        case "status":
          cmp = a.verification_status.localeCompare(b.verification_status);
          break;
        case "drafts":
          cmp = a.draft_count - b.draft_count;
          break;
        case "submitted":
          cmp = a.submitted_count - b.submitted_count;
          break;
        case "verified":
          cmp = a.verified_count - b.verified_count;
          break;
        case "name":
        default:
          cmp = a.name_en.localeCompare(b.name_en);
      }
      return sortAsc ? cmp : -cmp;
    });

    return sorted;
  }, [
    panchayatsQuery.data,
    selectedBlockName,
    coverageSearch,
    sortKey,
    sortAsc,
  ]);

  if (blocksQuery.isLoading || panchayatsQuery.isLoading) {
    return <LoadingState />;
  }
  if (blocksQuery.isError || panchayatsQuery.isError) {
    return (
      <ErrorState
        onRetry={() => {
          blocksQuery.refetch();
          panchayatsQuery.refetch();
        }}
      />
    );
  }

  const handleSort = (key: CoverageSortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === "name" || key === "code" || key === "status");
    }
  };

  const handleExportCoverageCsv = () => {
    const headers = [
      "Panchayat",
      "Code",
      "Block",
      "Visibility",
      "Status",
      "Drafts",
      "Pending Review",
      "Verified",
    ];
    const rows = filteredCoverage.map((vp) => [
      vp.name_en,
      vp.lgd_code,
      vp.block_name_en,
      vp.visibility,
      vp.verification_status,
      vp.draft_count,
      vp.submitted_count,
      vp.verified_count,
    ]);
    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "panchayat-record-coverage.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDecision = async (
    reviewId: string,
    action: "approve" | "request-correction" | "reject",
  ) => {
    setActionMsg(null);
    try {
      await decideMutation.mutateAsync({
        reviewId,
        action,
        reason: reasonMap[reviewId] ?? "",
        approvePublicAttachments: Boolean(approveAttMap[reviewId]),
      });
      setActionMsg({
        type: "info",
        text: `Review decision '${action}' recorded successfully.`,
      });
    } catch (err) {
      setActionMsg({
        type: "danger",
        text: err instanceof ApiError ? err.message : "Review action failed.",
      });
    }
  };

  const statusTabs = [
    { key: "pending", label: "Pending", icon: Clock },
    { key: "under_review", label: "Under Review", icon: Layers },
    { key: "approved", label: "Approved", icon: CheckCircle2 },
    { key: "correction_required", label: "Correction Required", icon: RefreshCw },
    { key: "rejected", label: "Rejected", icon: XCircle },
    { key: "", label: "All", icon: LayoutGrid },
  ];

  return (
    <div className="space-y-5">
      <AdminPageBanner
        title={t("adminPortal.blockTitle")}
        subtitle={t("adminPortal.blockSubtitle")}
      />

      {actionMsg && (
        <Alert variant={actionMsg.type === "danger" ? "danger" : "info"}>
          {actionMsg.text}
        </Alert>
      )}

      {/* Verification Review Queue */}
      <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck
              className="h-5 w-5 text-[#087F80]"
              aria-hidden="true"
            />
            <h2 className="text-base sm:text-lg font-bold text-[#06283B]">
              Verification Review Queue
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0 sm:flex-wrap">
            {statusTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = decisionFilter === tab.key;
              return (
                <button
                  key={tab.key || "all"}
                  type="button"
                  onClick={() => setDecisionFilter(tab.key)}
                  aria-pressed={isActive}
                  className={`inline-flex min-h-[44px] sm:min-h-0 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? "border-[#004D60] bg-[#004D60] text-white shadow-sm"
                      : "border-[#DCE5EC] bg-white text-[#102438] hover:bg-slate-50"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${isActive ? "text-white" : "text-[#64748B]"}`}
                    aria-hidden="true"
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {reviewsQuery.isLoading ? (
          <LoadingState />
        ) : !reviewsQuery.data?.results?.length ? (
          <EmptyState
            title="No review requests"
            description="No submissions match the selected review status in your jurisdiction."
          />
        ) : (
          <div className="space-y-3">
            {reviewsQuery.data.results.map((rev) => {
              const isOpen =
                rev.decision === "pending" || rev.decision === "under_review";
              const snap = rev.submission.snapshot_data;
              const title = String(
                snap.name_en ?? snap.title_en ?? rev.submission.entity_id,
              );
              return (
                <div
                  key={rev.id}
                  className="rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-4 space-y-3 text-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="navy">{rev.submission.entity_type}</Badge>
                        {rev.submission.proposed_visibility === "DEMO" ? (
                          <DemoBadge />
                        ) : (
                          <Badge variant="teal">
                            Proposed: {rev.submission.proposed_visibility}
                          </Badge>
                        )}
                        <span className="font-bold text-[#06283B]">{title}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#64748B]">
                        Submitted by{" "}
                        <span className="font-semibold text-[#102438]">
                          {rev.submission.submitted_by_username}
                        </span>{" "}
                        on {new Date(rev.submission.submitted_at).toLocaleString()}
                        {rev.submission.submission_notes &&
                          ` — "${rev.submission.submission_notes}"`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button size="sm" variant="outline">
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Inspect</span>
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Submission Snapshot — {title}</DialogTitle>
                            <DialogDescription>
                              {rev.submission.entity_type} • Submitted by{" "}
                              {rev.submission.submitted_by_username}
                            </DialogDescription>
                          </DialogHeader>
                          <pre className="mt-3 max-h-96 overflow-auto rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800">
                            {JSON.stringify(rev.submission.snapshot_data, null, 2)}
                          </pre>
                        </DialogContent>
                      </Dialog>
                      <Badge
                        variant={
                          rev.decision === "approved"
                            ? "verified"
                            : rev.decision === "rejected" ||
                                rev.decision === "correction_required"
                              ? "danger"
                              : "pending"
                        }
                      >
                        {rev.decision}
                      </Badge>
                    </div>
                  </div>

                  {rev.decision_reason && (
                    <p className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700">
                      <strong>Reviewer note:</strong> {rev.decision_reason}
                    </p>
                  )}

                  {isOpen && (
                    <div className="border-t border-slate-200 pt-3 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3">
                        <Input
                          value={reasonMap[rev.id] ?? ""}
                          onChange={(e) =>
                            setReasonMap((prev) => ({
                              ...prev,
                              [rev.id]: e.target.value,
                            }))
                          }
                          placeholder="Review reason (required for Reject / Correction)"
                          className="w-full sm:max-w-md min-h-[44px] sm:min-h-0 sm:h-9 text-base sm:text-xs"
                        />
                        <label className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-slate-300 text-[#087F80] focus:ring-[#087F80]"
                            checked={Boolean(approveAttMap[rev.id])}
                            onChange={(e) =>
                              setApproveAttMap((prev) => ({
                                ...prev,
                                [rev.id]: e.target.checked,
                              }))
                            }
                          />
                          <span>Approve attachments for PUBLIC view</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
                        {rev.decision === "pending" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={claimMutation.isPending}
                            onClick={async () => {
                              setActionMsg(null);
                              try {
                                await claimMutation.mutateAsync(rev.id);
                              } catch (err) {
                                setActionMsg({
                                  type: "danger",
                                  text:
                                    err instanceof ApiError
                                      ? err.message
                                      : "Claim failed.",
                                });
                              }
                            }}
                          >
                            Claim for Review
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={decideMutation.isPending}
                          onClick={() => handleDecision(rev.id, "approve")}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Approve</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={decideMutation.isPending}
                          onClick={() =>
                            handleDecision(rev.id, "request-correction")
                          }
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Request Correction</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={decideMutation.isPending}
                          onClick={() => handleDecision(rev.id, "reject")}
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reject</span>
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Assigned Development Blocks */}
      <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
            <h2 className="text-base sm:text-lg font-bold text-[#06283B]">
              {t("adminPortal.assignedBlocks")}
            </h2>
          </div>

          {selectedBlockName && (
            <button
              type="button"
              onClick={() => setSelectedBlockName("")}
              className="rounded-lg border border-[#BCE5E2] bg-[#E7F6F5] px-2.5 py-1 text-xs font-semibold text-[#004D60] hover:bg-[#D5EFEC] transition-colors"
            >
              Filter: {selectedBlockName} ×
            </button>
          )}
        </div>

        {!blocksQuery.data?.length ? (
          <EmptyState />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {blocksQuery.data.map((b) => {
              const isSelected = selectedBlockName === b.name_en;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() =>
                    setSelectedBlockName((prev) =>
                      prev === b.name_en ? "" : b.name_en,
                    )
                  }
                  className={`text-left rounded-xl border p-3.5 transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? "border-[#087F80] bg-[#E7F6F5]/60 shadow-sm"
                      : "border-[#DCE5EC] bg-[#FAFBFD] hover:border-[#087F80] hover:bg-white"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-10 w-10 rounded-xl bg-[#E4F6EE] border border-[#BDE5CF] text-[#087F80] flex items-center justify-center shrink-0">
                      <Network className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#06283B]">
                          {b.name_en} ({b.lgd_code})
                        </span>
                        {b.visibility === "DEMO" && <DemoBadge />}
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        Total Panchayats in DB:{" "}
                        <span className="font-bold text-[#06283B]">
                          {b.panchayat_count}
                        </span>{" "}
                        <span className="text-slate-300 mx-1">|</span> Verified:{" "}
                        <span className="font-bold text-[#0B6B52]">
                          {b.verified_panchayat_count}
                        </span>
                      </p>
                    </div>
                  </div>
                  <ChevronRight
                    className="h-4 w-4 text-[#64748B] shrink-0"
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Panchayat Record Coverage */}
      <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
            <h2 className="text-base sm:text-lg font-bold text-[#06283B]">
              {t("adminPortal.panchayatCoverage")}
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search
                className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={coverageSearch}
                onChange={(e) => setCoverageSearch(e.target.value)}
                placeholder="Search Panchayat or Code..."
                aria-label="Search Panchayat or Code"
                className="h-11 sm:h-9 w-full rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] pl-9 pr-3 text-base sm:text-xs text-[#102438] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F80]"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCoverageCsv}
              disabled={!filteredCoverage.length}
              className="inline-flex min-h-[44px] sm:min-h-0 sm:h-9 items-center justify-center gap-1.5 rounded-xl border border-[#DCE5EC] bg-white hover:bg-slate-50 px-3 text-xs font-semibold text-[#102438] disabled:opacity-45 transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {!filteredCoverage.length ? (
          <EmptyState />
        ) : (
          <div className="w-full md:overflow-x-auto md:rounded-lg md:border md:border-slate-200 md:bg-white">
            <table className="w-full caption-bottom text-sm block md:table">
              <thead className="hidden md:table-header-group border-b border-slate-200 bg-slate-50">
                <tr className="md:table-row">
                  <th className="h-10 px-4 text-left align-middle text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <button
                      type="button"
                      onClick={() => handleSort("name")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[#087F80]"
                    >
                      <span>PANCHAYAT</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="h-10 px-4 text-left align-middle text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <button
                      type="button"
                      onClick={() => handleSort("code")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[#087F80]"
                    >
                      <span>CODE</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="h-10 px-4 text-left align-middle text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <button
                      type="button"
                      onClick={() => handleSort("status")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[#087F80]"
                    >
                      <span>STATUS</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="h-10 px-4 text-right align-middle text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <button
                      type="button"
                      onClick={() => handleSort("drafts")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[#087F80]"
                    >
                      <span>{t("adminPortal.drafts")}</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="h-10 px-4 text-right align-middle text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <button
                      type="button"
                      onClick={() => handleSort("submitted")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[#087F80]"
                    >
                      <span>{t("adminPortal.pendingReview")}</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="h-10 px-4 text-right align-middle text-xs font-semibold uppercase tracking-wider text-slate-600">
                    <button
                      type="button"
                      onClick={() => handleSort("verified")}
                      className="inline-flex items-center gap-1 font-semibold hover:text-[#087F80]"
                    >
                      <span>{t("adminPortal.verifiedRecords")}</span>
                      <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="block md:table-row-group space-y-2.5 md:space-y-0 md:divide-y md:divide-slate-100">
                {filteredCoverage.map((vp) => (
                  <tr
                    key={vp.id}
                    className="block md:table-row rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-3.5 md:p-0 md:rounded-none md:border-0 md:bg-transparent transition-colors md:hover:bg-slate-50/80"
                  >
                    <td className="flex items-center justify-between gap-2 pb-1.5 md:pb-3 md:px-4 md:py-3 md:table-cell align-middle font-semibold text-[#06283B]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{vp.name_en}</span>
                        {vp.visibility === "DEMO" && <DemoBadge />}
                      </div>
                    </td>
                    <td className="flex items-center justify-between gap-2 py-1 md:px-4 md:py-3 md:table-cell align-middle font-mono text-xs text-[#64748B]">
                      <span className="font-sans text-[11px] font-semibold uppercase text-[#64748B] md:hidden">
                        Code
                      </span>
                      <span>{vp.lgd_code}</span>
                    </td>
                    <td className="flex items-center justify-between gap-2 py-1 md:px-4 md:py-3 md:table-cell align-middle">
                      <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">
                        Status
                      </span>
                      {vp.verification_status === "verified" && vp.visibility !== "DEMO" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#B0E4D2] bg-[#E5F6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B6B52]">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>{t("blocksPage.verifiedPill")}</span>
                        </span>
                      ) : (
                        <VerificationBadge
                          status={vp.verification_status}
                          visibility={vp.visibility}
                        />
                      )}
                    </td>
                    <td className="flex items-center justify-between gap-2 py-1 md:px-4 md:py-3 md:table-cell md:text-right align-middle text-xs sm:text-sm">
                      <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">
                        {t("adminPortal.drafts")}
                      </span>
                      <span>{vp.draft_count}</span>
                    </td>
                    <td className="flex items-center justify-between gap-2 py-1 md:px-4 md:py-3 md:table-cell md:text-right align-middle text-xs sm:text-sm">
                      <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">
                        {t("adminPortal.pendingReview")}
                      </span>
                      <span>{vp.submitted_count}</span>
                    </td>
                    <td className="flex items-center justify-between gap-2 pt-1 md:pt-3 md:px-4 md:py-3 md:table-cell md:text-right align-middle font-bold text-[#0B6B52] text-xs sm:text-sm">
                      <span className="font-semibold text-[11px] uppercase text-[#64748B] md:hidden">
                        {t("adminPortal.verifiedRecords")}
                      </span>
                      <span>{vp.verified_count}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Audit Trail */}
      <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-4">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
          <h2 className="text-base sm:text-lg font-bold text-[#06283B]">
            Recent Audit Trail
          </h2>
        </div>

        {!auditQuery.data?.results?.length ? (
          <EmptyState
            title="No audit events"
            description="Actions will appear here."
          />
        ) : (
          <div className="w-full md:overflow-x-auto md:rounded-lg md:border md:border-slate-200 md:bg-white">
            <table className="w-full caption-bottom text-xs block md:table">
              <thead className="hidden md:table-header-group border-b border-slate-200 bg-slate-50">
                <tr className="md:table-row">
                  <th className="h-10 px-4 text-left align-middle text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Timestamp
                  </th>
                  <th className="h-10 px-4 text-left align-middle text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Actor
                  </th>
                  <th className="h-10 px-4 text-left align-middle text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Action
                  </th>
                  <th className="h-10 px-4 text-left align-middle text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Entity
                  </th>
                </tr>
              </thead>
              <tbody className="block md:table-row-group space-y-2 md:space-y-0 md:divide-y md:divide-slate-100">
                {auditQuery.data.results.slice(0, 15).map((ev) => (
                  <tr
                    key={ev.id}
                    className="block md:table-row rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-3 md:p-0 md:rounded-none md:border-0 md:bg-transparent transition-colors md:hover:bg-slate-50/80"
                  >
                    <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell align-middle text-[#64748B]">
                      <span className="text-[11px] font-semibold uppercase md:hidden">
                        Timestamp
                      </span>
                      <span>{new Date(ev.created_at).toLocaleString()}</span>
                    </td>
                    <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell align-middle font-semibold text-[#06283B]">
                      <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">
                        Actor
                      </span>
                      <span>{ev.actor_username ?? "System"}</span>
                    </td>
                    <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell align-middle">
                      <span className="text-[11px] font-semibold uppercase text-[#64748B] md:hidden">
                        Action
                      </span>
                      <Badge variant="neutral">{ev.action}</Badge>
                    </td>
                    <td className="flex items-center justify-between gap-2 py-0.5 md:px-4 md:py-3 md:table-cell align-middle text-[#64748B]">
                      <span className="text-[11px] font-semibold uppercase md:hidden">
                        Entity
                      </span>
                      <span>
                        {ev.entity_type}{" "}
                        {ev.entity_id ? `(${ev.entity_id.slice(0, 8)})` : ""}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
