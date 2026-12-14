import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Calendar,
  Check,
  Layers,
  LayoutGrid,
  List,
  MapPin,
  Search,
  Wrench,
} from "lucide-react";
import {
  usePublicFacilities,
  usePublicWorks,
  type PublicDevelopmentWorkItem,
  type WorkStatus,
} from "@/api/civic";
import { usePublicBlocks, usePublicMeta } from "@/api/directory";
import { useDemoMode } from "@/app/demoMode";
import { AttachmentList } from "@/components/common/AttachmentList";
import { DemoBadge } from "@/components/common/DemoBadge";
import {
  MobileFilterDrawer,
  type ActiveFilterChip,
} from "@/components/common/MobileFilterDrawer";
import { NotAvailableText } from "@/components/common/NotAvailableText";
import { PaginationBar } from "@/components/common/PaginationBar";
import { SourceCitation } from "@/components/common/SourceCitation";
import { EmptyState, ErrorState } from "@/components/common/StateView";
import { VerificationBadge } from "@/components/common/VerificationBadge";
import { DistrictOverviewStats } from "@/components/home/DistrictOverviewStats";
import { WorkIllustrationIcon } from "@/components/home/WorkIllustrationIcon";
import { SubpageHeroBanner } from "@/components/layout/SubpageHeroBanner";
import { Alert } from "@/components/ui/Alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { pickLocalized } from "@/lib/i18nHelpers";

const PAGE_SIZE = 20;

type ViewMode = "grid" | "list";

const WORK_STATUS_STYLES: Record<WorkStatus, string> = {
  planned: "border-slate-200 bg-slate-100 text-slate-700",
  in_progress: "border-sky-200 bg-sky-50 text-sky-800",
  completed: "border-[#B0E4D2] bg-[#E5F6F0] text-[#0B6B52]",
  halted: "border-red-200 bg-red-50 text-red-800",
  not_available: "border-slate-200 bg-slate-100 text-slate-700",
};

export function WorksPage() {
  const { t, i18n } = useTranslation();
  const { demoMode } = useDemoMode();
  const [search, setSearch] = useState("");
  const [block, setBlock] = useState("");
  const [workStatus, setWorkStatus] = useState("");
  const [financialYear, setFinancialYear] = useState("");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedWork, setSelectedWork] =
    useState<PublicDevelopmentWorkItem | null>(null);

  const metaQuery = usePublicMeta();
  const blocksQuery = usePublicBlocks({ includeDemo: demoMode });
  const facilitiesQuery = usePublicFacilities({ includeDemo: demoMode });
  const worksQuery = usePublicWorks({
    includeDemo: demoMode,
    search,
    block,
    workStatus,
    financialYear,
    page,
  });

  const totalCount = worksQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const items = worksQuery.data?.results ?? [];

  const renderHeaderBadges = (work: PublicDevelopmentWorkItem) => (
    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
      {work.visibility === "DEMO" && <DemoBadge />}
      {work.verification_status === "verified" && work.visibility !== "DEMO" ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#B0E4D2] bg-[#E5F6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B6B52]">
          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{t("blocksPage.verifiedPill")}</span>
        </span>
      ) : (
        <VerificationBadge
          status={work.verification_status}
          visibility={work.visibility}
        />
      )}
    </div>
  );

  const renderWorkStatusPill = (status: WorkStatus) => (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        WORK_STATUS_STYLES[status] ?? WORK_STATUS_STYLES.not_available
      }`}
    >
      {t(`civic.workStatus.${status}`, { defaultValue: status })}
    </span>
  );

  const formatAmount = (amount: string | null) =>
    amount ? (
      `₹${Number(amount).toLocaleString("en-IN")}`
    ) : (
      <NotAvailableText />
    );

  const activeChips: ActiveFilterChip[] = [];
  if (block) {
    const matched = blocksQuery.data?.results.find((b) => b.lgd_code === block);
    activeChips.push({
      key: "block",
      label: matched
        ? pickLocalized(matched.name_en, matched.name_ta, i18n.language)
        : block,
      onRemove: () => {
        setBlock("");
        setPage(1);
      },
    });
  }
  if (workStatus) {
    activeChips.push({
      key: "workStatus",
      label: t(`civic.workStatus.${workStatus}`, { defaultValue: workStatus }),
      onRemove: () => {
        setWorkStatus("");
        setPage(1);
      },
    });
  }
  if (financialYear) {
    activeChips.push({
      key: "fy",
      label: `FY ${financialYear}`,
      onRemove: () => {
        setFinancialYear("");
        setPage(1);
      },
    });
  }

  return (
    <div className="pb-12">
      <SubpageHeroBanner
        icon={Wrench}
        title={t("civic.worksTitle")}
        subtitle={t("civic.worksSubtitle")}
        breadcrumbs={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.works") },
        ]}
      />

      <DistrictOverviewStats
        meta={metaQuery.data}
        metaLoading={metaQuery.isLoading}
        metaError={metaQuery.isError}
        facilitiesCount={facilitiesQuery.data?.count}
        facilitiesLoading={facilitiesQuery.isLoading}
        facilitiesError={facilitiesQuery.isError}
        worksCount={worksQuery.data?.count}
        worksLoading={worksQuery.isLoading}
        worksError={worksQuery.isError}
        demoMode={demoMode}
      />

      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 pt-5 sm:pt-6 space-y-5">
        {/* Search, block, status, financial year, and view mode toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="relative w-full xl:max-w-[360px]">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t("worksPage.searchPlaceholder")}
              aria-label={t("worksPage.searchPlaceholder")}
              className="h-11 sm:h-10 w-full rounded-xl border border-[#DCE5EC] bg-white pl-10 pr-4 text-base sm:text-sm text-[#102438] placeholder:text-slate-400 shadow-[0_1px_2px_rgba(6,40,59,0.03)] focus:outline-none focus:ring-2 focus:ring-[#087F80]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
            <MobileFilterDrawer
              open={filtersOpen}
              onOpenChange={setFiltersOpen}
              activeCount={activeChips.length}
              chips={activeChips}
              onClearAll={() => {
                setBlock("");
                setWorkStatus("");
                setFinancialYear("");
                setPage(1);
              }}
            >
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#102438]">
                  {t("common.allBlocks")}
                </label>
                <Select
                  value={block || "__ALL__"}
                  onValueChange={(val) => {
                    setBlock(val === "__ALL__" ? "" : val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label={t("common.allBlocks")}>
                    <SelectValue placeholder={t("common.allBlocks")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">
                      {t("common.allBlocks")}
                    </SelectItem>
                    {blocksQuery.data?.results.map((b) => (
                      <SelectItem key={b.id} value={b.lgd_code}>
                        {pickLocalized(b.name_en, b.name_ta, i18n.language)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#102438]">
                  {t("civic.allStatuses")}
                </label>
                <Select
                  value={workStatus || "__ALL__"}
                  onValueChange={(val) => {
                    setWorkStatus(val === "__ALL__" ? "" : val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label={t("civic.allStatuses")}>
                    <SelectValue placeholder={t("civic.allStatuses")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">
                      {t("civic.allStatuses")}
                    </SelectItem>
                    <SelectItem value="planned">
                      {t("civic.workStatus.planned")}
                    </SelectItem>
                    <SelectItem value="in_progress">
                      {t("civic.workStatus.in_progress")}
                    </SelectItem>
                    <SelectItem value="completed">
                      {t("civic.workStatus.completed")}
                    </SelectItem>
                    <SelectItem value="halted">
                      {t("civic.workStatus.halted")}
                    </SelectItem>
                    <SelectItem value="not_available">
                      {t("civic.workStatus.not_available")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#102438]">
                  {t("civic.allYears")}
                </label>
                <Select
                  value={financialYear || "__ALL__"}
                  onValueChange={(val) => {
                    setFinancialYear(val === "__ALL__" ? "" : val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label={t("civic.allYears")}>
                    <SelectValue placeholder={t("civic.allYears")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">{t("civic.allYears")}</SelectItem>
                    <SelectItem value="2026-27">2026-27</SelectItem>
                    <SelectItem value="2025-26">2025-26</SelectItem>
                    <SelectItem value="2024-25">2024-25</SelectItem>
                    <SelectItem value="2023-24">2023-24</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </MobileFilterDrawer>

            {/* Development Block filter (desktop) */}
            <div className="hidden lg:block w-auto min-w-[200px]">
              <Select
                value={block || "__ALL__"}
                onValueChange={(val) => {
                  setBlock(val === "__ALL__" ? "" : val);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label={t("common.allBlocks")}
                  className="h-10 rounded-xl border-[#DCE5EC] bg-white text-xs sm:text-[13px] font-medium text-[#102438] shadow-[0_1px_2px_rgba(6,40,59,0.03)]"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <LayoutGrid
                      className="h-4 w-4 text-[#087F80] shrink-0"
                      aria-hidden="true"
                    />
                    <SelectValue placeholder={t("common.allBlocks")} />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__ALL__">
                    {t("common.allBlocks")}
                  </SelectItem>
                  {blocksQuery.data?.results.map((b) => (
                    <SelectItem key={b.id} value={b.lgd_code}>
                      {pickLocalized(b.name_en, b.name_ta, i18n.language)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Work status filter (desktop) */}
            <div className="hidden lg:block w-auto min-w-[175px]">
              <Select
                value={workStatus || "__ALL__"}
                onValueChange={(val) => {
                  setWorkStatus(val === "__ALL__" ? "" : val);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label={t("civic.allStatuses")}
                  className="h-10 rounded-xl border-[#DCE5EC] bg-white text-xs sm:text-[13px] font-medium text-[#102438] shadow-[0_1px_2px_rgba(6,40,59,0.03)]"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Layers
                      className="h-4 w-4 text-[#64748B] shrink-0"
                      aria-hidden="true"
                    />
                    <SelectValue placeholder={t("civic.allStatuses")} />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__ALL__">
                    {t("civic.allStatuses")}
                  </SelectItem>
                  <SelectItem value="planned">
                    {t("civic.workStatus.planned")}
                  </SelectItem>
                  <SelectItem value="in_progress">
                    {t("civic.workStatus.in_progress")}
                  </SelectItem>
                  <SelectItem value="completed">
                    {t("civic.workStatus.completed")}
                  </SelectItem>
                  <SelectItem value="halted">
                    {t("civic.workStatus.halted")}
                  </SelectItem>
                  <SelectItem value="not_available">
                    {t("civic.workStatus.not_available")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Financial Year filter (desktop) */}
            <div className="hidden lg:block w-auto min-w-[185px]">
              <Select
                value={financialYear || "__ALL__"}
                onValueChange={(val) => {
                  setFinancialYear(val === "__ALL__" ? "" : val);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label={t("civic.allYears")}
                  className="h-10 rounded-xl border-[#DCE5EC] bg-white text-xs sm:text-[13px] font-medium text-[#102438] shadow-[0_1px_2px_rgba(6,40,59,0.03)]"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Calendar
                      className="h-4 w-4 text-[#64748B] shrink-0"
                      aria-hidden="true"
                    />
                    <SelectValue placeholder={t("civic.allYears")} />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__ALL__">{t("civic.allYears")}</SelectItem>
                  <SelectItem value="2026-27">2026-27</SelectItem>
                  <SelectItem value="2025-26">2025-26</SelectItem>
                  <SelectItem value="2024-25">2024-25</SelectItem>
                  <SelectItem value="2023-24">2023-24</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Grid / List segmented switcher */}
            <div
              role="group"
              aria-label="Development works view mode"
              className="inline-flex items-center rounded-xl border border-[#DCE5EC] bg-white p-1 shadow-[0_1px_2px_rgba(6,40,59,0.03)]"
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-pressed={viewMode === "grid"}
                className={`inline-flex min-h-[38px] sm:min-h-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "grid"
                    ? "bg-[#004D60] text-white shadow-sm"
                    : "text-[#334155] hover:bg-slate-100"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("blocksPage.viewGrid")}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-pressed={viewMode === "list"}
                className={`inline-flex min-h-[38px] sm:min-h-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "list"
                    ? "bg-[#004D60] text-white shadow-sm"
                    : "text-[#334155] hover:bg-slate-100"
                }`}
              >
                <List className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("blocksPage.viewList")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Works results */}
        {worksQuery.isLoading ? (
          <CardGridSkeleton count={6} />
        ) : worksQuery.isError ? (
          <ErrorState onRetry={() => worksQuery.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState description={t("worksPage.noMatchingWorks")} />
        ) : (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {items.map((work) => {
                  const title = pickLocalized(
                    work.title_en,
                    work.title_ta,
                    i18n.language,
                  );
                  const panchayatName = pickLocalized(
                    work.panchayat_name_en,
                    work.panchayat_name_ta,
                    i18n.language,
                  );

                  return (
                    <article
                      key={work.id}
                      className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft hover:border-[#087F80] hover:shadow-md transition-all flex flex-col justify-between gap-3.5"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <WorkIllustrationIcon
                              category={work.category}
                              title={work.title_en}
                              className="h-12 w-12 rounded-xl shrink-0"
                            />
                            <div className="min-w-0">
                              <h3 className="font-bold text-base sm:text-[17px] text-[#06283B] leading-tight">
                                {title}
                              </h3>
                              <p className="text-xs text-[#64748B] mt-0.5 flex flex-wrap items-center gap-1.5">
                                <MapPin
                                  className="h-3.5 w-3.5 text-[#64748B] shrink-0"
                                  aria-hidden="true"
                                />
                                <Link
                                  to={`/panchayats/${work.panchayat_id}`}
                                  className="text-[#087F80] font-medium hover:underline"
                                >
                                  {panchayatName}
                                </Link>
                                <span>•</span>
                                <span>{work.category || <NotAvailableText />}</span>
                                {work.financial_year && (
                                  <>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-1">
                                      <Calendar
                                        className="h-3 w-3 text-[#64748B]"
                                        aria-hidden="true"
                                      />
                                      FY {work.financial_year}
                                    </span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>
                          {renderHeaderBadges(work)}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-3 gap-y-1.5 text-xs text-[#64748B]">
                          <div>{renderWorkStatusPill(work.work_status)}</div>
                          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                            |
                          </span>
                          <span>
                            <span className="font-semibold text-[#102438]">
                              {t("civic.workCodeLabel")}:
                            </span>{" "}
                            <span className="font-mono text-[#102438]">
                              {work.work_code || <NotAvailableText />}
                            </span>
                          </span>
                          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                            |
                          </span>
                          <span>
                            <span className="font-semibold text-[#102438]">
                              {t("civic.sanctionedAmount")}:
                            </span>{" "}
                            <span className="font-semibold text-[#102438]">
                              {formatAmount(work.sanctioned_amount_inr)}
                            </span>
                          </span>
                        </div>

                        <div className="text-xs text-[#475569]">
                          <span className="font-semibold text-[#102438]">
                            {t("civic.schemeLabel")}:
                          </span>{" "}
                          {work.scheme_name || <NotAvailableText />}
                        </div>

                        <AttachmentList
                          attachments={work.attachments}
                          includeDemo={demoMode}
                        />
                      </div>

                      <div className="space-y-3">
                        <SourceCitation
                          sourceName={work.source_name}
                          sourceUrl={work.source_url}
                          retrievedAt={work.retrieved_at}
                          lastUpdatedAt={work.last_updated_at}
                        />

                        <div>
                          <button
                            type="button"
                            onClick={() => setSelectedWork(work)}
                            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#087F80] hover:text-[#004D60] hover:underline transition-colors"
                          >
                            <span>{t("worksPage.viewDetails")}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((work) => {
                  const title = pickLocalized(
                    work.title_en,
                    work.title_ta,
                    i18n.language,
                  );
                  const panchayatName = pickLocalized(
                    work.panchayat_name_en,
                    work.panchayat_name_ta,
                    i18n.language,
                  );

                  return (
                    <article
                      key={work.id}
                      className="rounded-2xl border border-[#DCE5EC] bg-white p-4 sm:p-5 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <WorkIllustrationIcon
                          category={work.category}
                          title={work.title_en}
                          className="h-12 w-12 rounded-xl shrink-0"
                        />
                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-base text-[#06283B]">
                              {title}
                            </h3>
                            {renderHeaderBadges(work)}
                            {renderWorkStatusPill(work.work_status)}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                            <Link
                              to={`/panchayats/${work.panchayat_id}`}
                              className="text-[#087F80] font-medium hover:underline"
                            >
                              {panchayatName}
                            </Link>
                            <span>{work.category}</span>
                            {work.financial_year && (
                              <span>FY {work.financial_year}</span>
                            )}
                            <span>
                              {t("civic.workCodeLabel")}:{" "}
                              {work.work_code || <NotAvailableText />}
                            </span>
                            <span>
                              {t("civic.sanctionedAmount")}:{" "}
                              {formatAmount(work.sanctioned_amount_inr)}
                            </span>
                            <span>
                              {t("civic.schemeLabel")}:{" "}
                              {work.scheme_name || <NotAvailableText />}
                            </span>
                          </div>

                          <AttachmentList
                            attachments={work.attachments}
                            includeDemo={demoMode}
                          />

                          <SourceCitation
                            sourceName={work.source_name}
                            sourceUrl={work.source_url}
                            retrievedAt={work.retrieved_at}
                            lastUpdatedAt={work.last_updated_at}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedWork(work)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C2EAE6] bg-[#E7F6F5] py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#004D60] hover:bg-[#087F80] hover:border-[#087F80] hover:text-white transition-colors shrink-0"
                      >
                        <span>{t("worksPage.viewDetails")}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </article>
                  );
                })}
              </div>
            )}

            <PaginationBar
              currentPage={page}
              totalPages={totalPages}
              hasPrevious={Boolean(worksQuery.data?.previous)}
              hasNext={Boolean(worksQuery.data?.next)}
              onPageChange={setPage}
              ariaLabel="Development works pagination"
            />
          </>
        )}

        {demoMode && (
          <Alert variant="demo">{t("directory.demoNoticeWarning")}</Alert>
        )}
      </div>

      {/* Work details modal */}
      <Dialog
        open={Boolean(selectedWork)}
        onOpenChange={(open) => {
          if (!open) setSelectedWork(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          {selectedWork && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  {renderHeaderBadges(selectedWork)}
                  {renderWorkStatusPill(selectedWork.work_status)}
                </div>
                <DialogTitle className="text-lg font-bold text-[#06283B]">
                  {pickLocalized(
                    selectedWork.title_en,
                    selectedWork.title_ta,
                    i18n.language,
                  )}
                </DialogTitle>
                <DialogDescription>
                  {pickLocalized(
                    selectedWork.panchayat_name_en,
                    selectedWork.panchayat_name_ta,
                    i18n.language,
                  )}{" "}
                  • {selectedWork.category}
                  {selectedWork.financial_year
                    ? ` • FY ${selectedWork.financial_year}`
                    : ""}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-4 text-xs sm:text-sm">
                  <div>
                    <div className="text-[#64748B]">
                      {t("civic.workCodeLabel")}
                    </div>
                    <div className="font-mono font-semibold text-[#06283B] mt-0.5">
                      {selectedWork.work_code || <NotAvailableText />}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">
                      {t("civic.sanctionedAmount")}
                    </div>
                    <div className="font-semibold text-[#06283B] mt-0.5">
                      {formatAmount(selectedWork.sanctioned_amount_inr)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">{t("civic.schemeLabel")}</div>
                    <div className="font-semibold text-[#06283B] mt-0.5">
                      {selectedWork.scheme_name || <NotAvailableText />}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">
                      {t("civic.timelineLabel")}
                    </div>
                    <div className="font-medium text-[#06283B] mt-0.5">
                      {t("worksPage.startDateLabel")}:{" "}
                      {selectedWork.start_date || <NotAvailableText />} ·{" "}
                      {t("worksPage.completionDateLabel")}:{" "}
                      {selectedWork.completion_date || <NotAvailableText />}
                    </div>
                  </div>
                </div>

                <AttachmentList
                  attachments={selectedWork.attachments}
                  includeDemo={demoMode}
                />

                <SourceCitation
                  sourceName={selectedWork.source_name}
                  sourceUrl={selectedWork.source_url}
                  retrievedAt={selectedWork.retrieved_at}
                  lastUpdatedAt={selectedWork.last_updated_at}
                />

                <div className="flex justify-end">
                  <Link
                    to={`/panchayats/${selectedWork.panchayat_id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#087F80] hover:bg-[#004D60] px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-colors"
                  >
                    <span>{t("facilitiesPage.viewProfile")}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
