import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  BarChart2,
  Calendar,
  Clock,
  Database,
  Download,
  Filter,
  Info,
  Landmark,
  Layers,
  Printer,
  Table2,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAdminBlocks } from "@/api/admin";
import { getDashboardExportUrl, useDashboardSummary } from "@/api/analytics";
import type { VerificationStatus, VisibilityLevel } from "@/api/types";
import { DemoBadge } from "@/components/common/DemoBadge";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/StateView";
import { VerificationBadge } from "@/components/common/VerificationBadge";
import { AdminPageBanner } from "@/components/layout/AdminPageBanner";
import { Badge } from "@/components/ui/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";

export function DistrictDashboardPage() {
  const { t } = useTranslation();
  const [blockFilter, setBlockFilter] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("");
  const [financialYear, setFinancialYear] = useState("");
  const [staleDays, setStaleDays] = useState(90);

  const blocksQuery = useAdminBlocks();
  const dashboardQuery = useDashboardSummary({
    block: blockFilter || undefined,
    visibility: visibilityFilter || undefined,
    financialYear: financialYear || undefined,
    staleDays,
  });

  if (dashboardQuery.isLoading) return <LoadingState />;
  if (dashboardQuery.isError || !dashboardQuery.data) {
    return <ErrorState onRetry={() => dashboardQuery.refetch()} />;
  }

  const data = dashboardQuery.data;
  const exportUrl = getDashboardExportUrl({
    block: blockFilter || undefined,
    visibility: visibilityFilter || undefined,
    financialYear: financialYear || undefined,
    staleDays,
  });

  const kpis = [
    {
      label: "Blocks in Scope (Public / Demo)",
      value: `${data.totals.blocks_total} (${data.totals.blocks_verified_public} Public / ${data.totals.blocks_demo} Demo)`,
      icon: Layers,
      cardClassName: "border-[#C7DCFC] bg-[#F1F6FE]",
      iconBoxClassName: "bg-[#DCEAFE] text-[#1D5FB8]",
    },
    {
      label: "Panchayats in DB",
      value: `${data.totals.panchayats_total} (${data.totals.panchayats_verified_public} Public / ${data.totals.panchayats_demo} Demo)`,
      icon: Users,
      cardClassName: "border-[#BCE8CA] bg-[#EFFAF3]",
      iconBoxClassName: "bg-[#D5F2DF] text-[#146C43]",
    },
    {
      label: "Pending Review Queue",
      value: String(data.totals.pending_reviews_count),
      icon: Clock,
      cardClassName: "border-[#F6E4B4] bg-[#FFFDF3]",
      iconBoxClassName: "bg-[#FEF2CC] text-[#B47B17]",
    },
    {
      label: `Stale Records (>${data.stale_threshold_days}d)`,
      value: String(data.totals.stale_records_count),
      icon: AlertTriangle,
      cardClassName: "border-[#DBCEF9] bg-[#F6F3FE]",
      iconBoxClassName: "bg-[#EAE2FD] text-[#5B35B5]",
    },
  ];

  const secondaryMetrics = [
    { label: "Total Facilities", value: String(data.totals.facilities_total) },
    { label: "Total Development Works", value: String(data.totals.works_total) },
    {
      label: t("adminPortal.approvedCount"),
      value: String(data.totals.approved_records_count ?? 0),
    },
    {
      label: t("adminPortal.correctionRequiredCount"),
      value: String(data.totals.correction_required_count ?? 0),
    },
    {
      label: t("adminPortal.rejectedCount"),
      value: String(data.totals.rejected_records_count ?? 0),
    },
    {
      label: t("adminPortal.completenessScore"),
      value: `${data.totals.data_completeness_pct ?? 0}%`,
    },
  ];

  const facCats = data.distributions?.facility_categories ?? [];
  const workStatuses = data.distributions?.work_statuses ?? [];
  const fyDist = data.distributions?.financial_years ?? [];
  const recentActivity = data.distributions?.recent_activity ?? [];

  return (
    <div className="space-y-5">
      <AdminPageBanner
        title={t("adminPortal.districtTitle")}
        subtitle={t("adminPortal.districtSubtitle")}
        actions={
          <>
            <a
              href={exportUrl}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#004D60] hover:bg-[#087F80] px-3.5 text-xs font-semibold text-white shadow-sm transition-colors"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("adminPortal.exportCsv")}</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#DCE5EC] bg-white hover:bg-slate-50 px-3.5 text-xs font-semibold text-[#102438] shadow-sm transition-colors"
            >
              <Printer className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
              <span>{t("adminPortal.printSummary")}</span>
            </button>
          </>
        }
      />

      <div
        role="status"
        className="flex items-start gap-2.5 rounded-xl border border-[#C6E6E9] bg-[#ECF7F9] px-4 py-3 text-xs sm:text-sm text-[#0F394A]"
      >
        <Info
          className="h-4 w-4 text-[#087F80] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <span>{data.disclaimer}</span>
      </div>

      {/* Filters toolbar */}
      <section className="rounded-2xl border border-[#DCE5EC] bg-white p-4 shadow-soft print:hidden">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 items-end">
          <div className="lg:col-span-3">
            <label
              htmlFor="dash-block-filter"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#102438] mb-1.5"
            >
              <Landmark className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
              <span>Development Block</span>
            </label>
            <select
              id="dash-block-filter"
              value={blockFilter}
              onChange={(e) => setBlockFilter(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#CBD8E4] bg-[#FAFBFD] px-3 text-xs sm:text-sm text-[#102438] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F80]"
            >
              <option value="">All Blocks in Scope</option>
              {blocksQuery.data?.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name_en} ({b.lgd_code})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="dash-vis-filter"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#102438] mb-1.5"
            >
              <Layers className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
              <span>Visibility</span>
            </label>
            <select
              id="dash-vis-filter"
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#CBD8E4] bg-[#FAFBFD] px-3 text-xs sm:text-sm text-[#102438] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F80]"
            >
              <option value="">All</option>
              <option value="PUBLIC">PUBLIC</option>
              <option value="DEMO">DEMO</option>
              <option value="INTERNAL">INTERNAL</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="dash-fy-filter"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#102438] mb-1.5"
            >
              <Calendar className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
              <span>{t("adminPortal.financialYearFilter")}</span>
            </label>
            <select
              id="dash-fy-filter"
              value={financialYear}
              onChange={(e) => setFinancialYear(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#CBD8E4] bg-[#FAFBFD] px-3 text-xs sm:text-sm text-[#102438] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F80]"
            >
              <option value="">{t("adminPortal.allYears")}</option>
              <option value="2026-27">2026-27</option>
              <option value="2025-26">2025-26</option>
              <option value="2024-25">2024-25</option>
              <option value="2023-24">2023-24</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="dash-stale-days"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#102438] mb-1.5"
            >
              <Calendar className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
              <span>Stale Threshold (Days)</span>
            </label>
            <input
              id="dash-stale-days"
              type="number"
              min={1}
              max={3650}
              value={staleDays}
              onChange={(e) =>
                setStaleDays(Math.max(1, Number(e.target.value) || 90))
              }
              className="h-10 w-full rounded-xl border border-[#CBD8E4] bg-[#FAFBFD] px-3 text-xs sm:text-sm text-[#102438] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F80]"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <button
              type="button"
              onClick={() => dashboardQuery.refetch()}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#004D60] hover:bg-[#087F80] px-3 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors"
            >
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Apply Filters</span>
            </button>
          </div>
        </div>
      </section>

      {/* KPI summary cards */}
      <section
        aria-label="District KPI summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`rounded-2xl border p-4 shadow-soft flex items-center gap-3.5 ${kpi.cardClassName}`}
            >
              <div
                className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 ${kpi.iconBoxClassName}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[#475569] leading-snug">
                  {kpi.label}
                </div>
                <div className="text-sm sm:text-base font-extrabold text-[#06283B] mt-0.5 leading-snug">
                  {kpi.value}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Secondary workflow & completeness strip */}
      <section className="grid gap-3 grid-cols-2 sm:grid-cols-3 xl:grid-cols-6">
        {secondaryMetrics.map((m) => (
          <div
            key={m.label}
            className="rounded-xl border border-[#DCE5EC] bg-white px-3.5 py-2.5 shadow-soft"
          >
            <div className="text-[11px] font-medium text-[#64748B] truncate">
              {m.label}
            </div>
            <div className="text-base font-bold text-[#06283B] mt-0.5">
              {m.value}
            </div>
          </div>
        ))}
      </section>

      {/* Chart + Block-Wise Completeness Summary */}
      <div className="grid gap-5 xl:grid-cols-12">
        {data.block_summaries.length > 0 && (
          <section className="xl:col-span-6 rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-4">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
              <h2 className="text-sm sm:text-base font-bold text-[#06283B]">
                Verified Civic Records by Block (Factual Coverage — Alphabetical)
              </h2>
            </div>

            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.block_summaries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name_en" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar
                    dataKey="panchayats_verified"
                    name="Verified Panchayats"
                    fill="#06283B"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="facilities_verified"
                    name="Verified Facilities"
                    fill="#087F80"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="works_verified"
                    name="Verified Works"
                    fill="#64748B"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        <section
          className={`${
            data.block_summaries.length > 0 ? "xl:col-span-6" : "xl:col-span-12"
          } rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-4`}
        >
          <div className="flex items-center gap-2">
            <Table2 className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-bold text-[#06283B]">
              Block-Wise Completeness Summary
            </h2>
          </div>

          {!data.block_summaries.length ? (
            <EmptyState />
          ) : (
            <Table className="text-xs">
              <TableHeader>
                <TableRow>
                  <TableHead>Block</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead className="text-right">Panchayats</TableHead>
                  <TableHead className="text-right">Verified</TableHead>
                  <TableHead className="text-right">With Overview</TableHead>
                  <TableHead className="text-right">Facilities</TableHead>
                  <TableHead className="text-right">Works</TableHead>
                  <TableHead className="text-right">Notices</TableHead>
                  <TableHead className="text-right">Stale</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.block_summaries.map((b) => (
                  <TableRow key={b.block_id}>
                    <TableCell className="font-semibold text-[#06283B]">
                      {b.name_en} ({b.lgd_code})
                    </TableCell>
                    <TableCell>
                      {b.visibility === "DEMO" ? (
                        <DemoBadge />
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-[#B0E4D2] bg-[#E5F6F0] px-2 py-0.5 text-[10px] font-semibold text-[#0B6B52]">
                          {b.visibility}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">{b.panchayats_total}</TableCell>
                    <TableCell className="text-right font-semibold text-[#0B6B52]">
                      {b.panchayats_verified}
                    </TableCell>
                    <TableCell className="text-right">
                      {b.panchayats_with_overview}
                    </TableCell>
                    <TableCell className="text-right">{b.facilities_verified}</TableCell>
                    <TableCell className="text-right">{b.works_verified}</TableCell>
                    <TableCell className="text-right">
                      {b.announcements_verified}
                    </TableCell>
                    <TableCell className="text-right">{b.stale_panchayats}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      </div>

      {/* Stale Records + Data Source Monitoring */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-bold text-[#06283B]">
              Stale Records (&gt;{data.stale_threshold_days} days since update)
            </h2>
          </div>

          {!data.stale_records.length ? (
            <EmptyState
              title="No stale records"
              description="All records in scope have been updated within the threshold."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#DCE5EC]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#DCE5EC] bg-[#F4F8FB] uppercase text-[#64748B]">
                  <tr>
                    <th className="px-3.5 py-2.5">Record</th>
                    <th className="px-3.5 py-2.5">Block / Panchayat</th>
                    <th className="px-3.5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.stale_records.map((rec) => (
                    <tr key={`${rec.entity_type}-${rec.id}`}>
                      <td className="px-3.5 py-2.5 font-semibold text-[#06283B]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{rec.title}</span>
                          {rec.visibility === "DEMO" && <DemoBadge />}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 text-[#64748B]">
                        {rec.block_name} / {rec.panchayat_name}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <VerificationBadge
                          status={rec.verification_status as VerificationStatus}
                          visibility={rec.visibility as VisibilityLevel}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-4">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-bold text-[#06283B]">
              Data Source Monitoring
            </h2>
          </div>

          {!data.source_coverage.length ? (
            <EmptyState />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#DCE5EC]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#DCE5EC] bg-[#F4F8FB] uppercase text-[#64748B]">
                  <tr>
                    <th className="px-3.5 py-2.5">Data Source</th>
                    <th className="px-3.5 py-2.5">Type</th>
                    <th className="px-3.5 py-2.5 text-right">Records</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.source_coverage.map((src) => (
                    <tr key={src.id}>
                      <td className="px-3.5 py-2.5 font-semibold text-[#06283B]">
                        {src.name}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <Badge
                          variant={
                            src.source_type === "demo_seed" ? "demo" : "teal"
                          }
                        >
                          {src.source_type}
                        </Badge>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-bold text-[#06283B]">
                        {src.record_count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Category, Status & Financial Year Distributions */}
      {(facCats.length > 0 || workStatuses.length > 0 || fyDist.length > 0) && (
        <div className="grid gap-5 lg:grid-cols-3">
          {facCats.length > 0 && (
            <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-3">
              <h2 className="text-sm font-bold text-[#06283B]">
                {t("adminPortal.facilityCategoryChartTitle")}
              </h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={facCats} layout="vertical" margin={{ left: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis dataKey="name_en" type="category" width={115} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#087F80" radius={[0, 3, 3, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {workStatuses.length > 0 && (
            <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-3">
              <h2 className="text-sm font-bold text-[#06283B]">
                {t("adminPortal.workStatusChartTitle")}
              </h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={workStatuses}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="work_status" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#06283B" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {fyDist.length > 0 && (
            <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-3">
              <h2 className="text-sm font-bold text-[#06283B]">
                {t("adminPortal.financialYearChartTitle")}
              </h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={fyDist}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="financial_year" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#D97706" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </div>
      )}

      {recentActivity.length > 0 && (
        <section className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft space-y-3">
          <h2 className="text-sm font-bold text-[#06283B]">
            {t("adminPortal.recentActivityTitle")}
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            {recentActivity.slice(0, 8).map((act) => (
              <div
                key={act.id}
                className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] px-3 py-2"
              >
                <div className="font-semibold text-[#06283B] flex items-center justify-between gap-2">
                  <span>{act.action}</span>
                  <span className="text-[10px] font-mono text-[#64748B]">
                    {act.entity_type}
                  </span>
                </div>
                <div className="text-[11px] text-[#475569] mt-0.5 truncate">
                  {act.actor_username || "system"} ({act.actor_role})
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="text-xs text-[#64748B]">
        Report generated at: {new Date(data.generated_at).toLocaleString()}
      </p>
    </div>
  );
}
