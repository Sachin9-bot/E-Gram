import { Suspense, lazy, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  ArrowUpDown,
  Check,
  ExternalLink,
  LayoutGrid,
  List,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { usePublicFacilities, usePublicWorks } from "@/api/civic";
import { usePublicBlocks, usePublicMeta, type PublicBlockItem } from "@/api/directory";
import { useDemoMode } from "@/app/demoMode";
import { DemoBadge } from "@/components/common/DemoBadge";
import {
  MobileFilterDrawer,
  type ActiveFilterChip,
} from "@/components/common/MobileFilterDrawer";
import { NotAvailableText } from "@/components/common/NotAvailableText";
import { SourceCitation } from "@/components/common/SourceCitation";
import { EmptyState, ErrorState } from "@/components/common/StateView";
import { VerificationBadge } from "@/components/common/VerificationBadge";
import { BlockIllustrationIcon } from "@/components/home/BlockIllustrationIcon";
import { DistrictOverviewStats } from "@/components/home/DistrictOverviewStats";
import { SubpageHeroBanner } from "@/components/layout/SubpageHeroBanner";
import { Alert } from "@/components/ui/Alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { pickLocalized } from "@/lib/i18nHelpers";

const DistrictLeafletMap = lazy(() =>
  import("@/components/home/DistrictLeafletMap").then((m) => ({
    default: m.DistrictLeafletMap,
  })),
);

type VerificationFilter = "all" | "verified" | "counts_verified" | "demo";
type SortOption = "name_asc" | "name_desc" | "panchayats_desc" | "panchayats_asc";
type ViewMode = "grid" | "list" | "map";

export function BlocksPage() {
  const { t, i18n } = useTranslation();
  const { demoMode } = useDemoMode();
  const [search, setSearch] = useState("");
  const [verificationFilter, setVerificationFilter] =
    useState<VerificationFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("name_asc");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeChips: ActiveFilterChip[] = [];
  if (verificationFilter !== "all") {
    activeChips.push({
      key: "verification",
      label:
        verificationFilter === "verified"
          ? t("blocksPage.verificationVerified")
          : verificationFilter === "counts_verified"
            ? t("blocksPage.verificationCountsVerified")
            : t("blocksPage.verificationDemo"),
      onRemove: () => setVerificationFilter("all"),
    });
  }
  if (sortBy !== "name_asc") {
    activeChips.push({
      key: "sort",
      label:
        sortBy === "name_desc"
          ? t("blocksPage.sortNameDesc")
          : sortBy === "panchayats_desc"
            ? t("blocksPage.sortCountDesc")
            : t("blocksPage.sortCountAsc"),
      onRemove: () => setSortBy("name_asc"),
    });
  }

  const metaQuery = usePublicMeta();
  const blocksQuery = usePublicBlocks({ includeDemo: demoMode, search });
  const facilitiesQuery = usePublicFacilities({ includeDemo: demoMode });
  const worksQuery = usePublicWorks({ includeDemo: demoMode });

  const filteredBlocks = useMemo(() => {
    const items = blocksQuery.data?.results ?? [];

    const filtered = items.filter((block) => {
      if (verificationFilter === "verified") {
        return block.verification_status === "verified";
      }
      if (verificationFilter === "counts_verified") {
        return block.counts_verified;
      }
      if (verificationFilter === "demo") {
        return block.visibility === "DEMO";
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      const nameA = pickLocalized(a.name_en, a.name_ta, i18n.language);
      const nameB = pickLocalized(b.name_en, b.name_ta, i18n.language);
      const countA = a.counts_verified ? a.panchayat_count : -1;
      const countB = b.counts_verified ? b.panchayat_count : -1;

      switch (sortBy) {
        case "name_desc":
          return nameB.localeCompare(nameA);
        case "panchayats_desc":
          return countB - countA || nameA.localeCompare(nameB);
        case "panchayats_asc":
          return countA - countB || nameA.localeCompare(nameB);
        case "name_asc":
        default:
          return nameA.localeCompare(nameB);
      }
    });

    return sorted;
  }, [blocksQuery.data?.results, verificationFilter, sortBy, i18n.language]);

  const isJsdom =
    typeof navigator !== "undefined" &&
    navigator.userAgent.toLowerCase().includes("jsdom");

  const renderStatusBadges = (block: PublicBlockItem) => (
    <div className="flex flex-wrap items-center justify-end gap-1 shrink-0">
      {block.visibility === "DEMO" && <DemoBadge />}
      {block.verification_status === "verified" && block.visibility !== "DEMO" ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#B0E4D2] bg-[#E5F6F0] px-2 py-0.5 text-[11px] font-semibold text-[#0B6B52]">
          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{t("blocksPage.verifiedPill")}</span>
        </span>
      ) : (
        <VerificationBadge
          status={block.verification_status}
          visibility={block.visibility}
        />
      )}
    </div>
  );

  return (
    <div className="pb-12">
      <SubpageHeroBanner
        title={t("directory.blockDirectoryTitle")}
        subtitle={t("directory.blockDirectorySubtitle")}
        breadcrumbs={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.blocks") },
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
        {/* Search, filter, sort, and view mode toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative w-full lg:max-w-[420px]">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("directory.searchBlocksPlaceholder")}
              aria-label={t("directory.searchBlocksPlaceholder")}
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
                setVerificationFilter("all");
                setSortBy("name_asc");
              }}
            >
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#102438]">
                  {t("blocksPage.verificationAll")}
                </label>
                <Select
                  value={verificationFilter}
                  onValueChange={(value) =>
                    setVerificationFilter(value as VerificationFilter)
                  }
                >
                  <SelectTrigger aria-label="Filter by verification status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">
                      {t("blocksPage.verificationAll")}
                    </SelectItem>
                    <SelectItem value="verified">
                      {t("blocksPage.verificationVerified")}
                    </SelectItem>
                    <SelectItem value="counts_verified">
                      {t("blocksPage.verificationCountsVerified")}
                    </SelectItem>
                    {demoMode && (
                      <SelectItem value="demo">
                        {t("blocksPage.verificationDemo")}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#102438]">
                  {t("blocksPage.sortNameAsc")}
                </label>
                <Select
                  value={sortBy}
                  onValueChange={(value) => setSortBy(value as SortOption)}
                >
                  <SelectTrigger aria-label="Sort development blocks">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name_asc">
                      {t("blocksPage.sortNameAsc")}
                    </SelectItem>
                    <SelectItem value="name_desc">
                      {t("blocksPage.sortNameDesc")}
                    </SelectItem>
                    <SelectItem value="panchayats_desc">
                      {t("blocksPage.sortCountDesc")}
                    </SelectItem>
                    <SelectItem value="panchayats_asc">
                      {t("blocksPage.sortCountAsc")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </MobileFilterDrawer>

            {/* Verification filter (desktop) */}
            <div className="hidden lg:block w-auto min-w-[190px]">
              <Select
                value={verificationFilter}
                onValueChange={(value) =>
                  setVerificationFilter(value as VerificationFilter)
                }
              >
                <SelectTrigger
                  aria-label="Filter by verification status"
                  className="h-10 rounded-xl border-[#DCE5EC] bg-white text-xs sm:text-[13px] font-medium text-[#102438] shadow-[0_1px_2px_rgba(6,40,59,0.03)]"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <ShieldCheck
                      className="h-4 w-4 text-[#087F80] shrink-0"
                      aria-hidden="true"
                    />
                    <SelectValue />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">
                    {t("blocksPage.verificationAll")}
                  </SelectItem>
                  <SelectItem value="verified">
                    {t("blocksPage.verificationVerified")}
                  </SelectItem>
                  <SelectItem value="counts_verified">
                    {t("blocksPage.verificationCountsVerified")}
                  </SelectItem>
                  {demoMode && (
                    <SelectItem value="demo">
                      {t("blocksPage.verificationDemo")}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Sort selector (desktop) */}
            <div className="hidden lg:block w-auto min-w-[215px]">
              <Select
                value={sortBy}
                onValueChange={(value) => setSortBy(value as SortOption)}
              >
                <SelectTrigger
                  aria-label="Sort development blocks"
                  className="h-10 rounded-xl border-[#DCE5EC] bg-white text-xs sm:text-[13px] font-medium text-[#102438] shadow-[0_1px_2px_rgba(6,40,59,0.03)]"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <ArrowUpDown
                      className="h-4 w-4 text-[#64748B] shrink-0"
                      aria-hidden="true"
                    />
                    <SelectValue />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name_asc">
                    {t("blocksPage.sortNameAsc")}
                  </SelectItem>
                  <SelectItem value="name_desc">
                    {t("blocksPage.sortNameDesc")}
                  </SelectItem>
                  <SelectItem value="panchayats_desc">
                    {t("blocksPage.sortCountDesc")}
                  </SelectItem>
                  <SelectItem value="panchayats_asc">
                    {t("blocksPage.sortCountAsc")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* View mode segmented switcher */}
            <div
              role="group"
              aria-label="Block directory view mode"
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
              <button
                type="button"
                onClick={() => setViewMode("map")}
                aria-pressed={viewMode === "map"}
                className={`inline-flex min-h-[38px] sm:min-h-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === "map"
                    ? "bg-[#004D60] text-white shadow-sm"
                    : "text-[#334155] hover:bg-slate-100"
                }`}
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t("blocksPage.viewMap")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content body */}
        {blocksQuery.isLoading ? (
          <CardGridSkeleton count={10} />
        ) : blocksQuery.isError ? (
          <ErrorState onRetry={() => blocksQuery.refetch()} />
        ) : filteredBlocks.length === 0 ? (
          <EmptyState description={t("blocksPage.noMatchingBlocks")} />
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filteredBlocks.map((block) => {
              const blockName = pickLocalized(
                block.name_en,
                block.name_ta,
                i18n.language,
              );
              const headquarters = pickLocalized(
                block.headquarters_en,
                block.headquarters_ta,
                i18n.language,
              );
              const isHttpSource =
                typeof block.source_url === "string" &&
                /^https?:\/\//i.test(block.source_url);

              return (
                <article
                  key={block.id}
                  className="group rounded-2xl border border-[#DCE5EC] bg-white p-4 shadow-soft hover:border-[#087F80] hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <BlockIllustrationIcon
                          blockName={block.name_en}
                          className="h-11 w-11 rounded-xl shrink-0"
                        />
                        <div className="min-w-0">
                          <h3 className="font-bold text-[15px] text-[#06283B] leading-tight truncate">
                            {blockName}
                          </h3>
                          <p className="text-[11px] font-mono text-[#64748B] mt-0.5 truncate">
                            {block.lgd_code}
                          </p>
                        </div>
                      </div>
                      {renderStatusBadges(block)}
                    </div>

                    <div className="mt-3.5 space-y-1.5 text-xs text-[#64748B]">
                      <div className="flex items-center gap-1.5">
                        <MapPin
                          className="h-3.5 w-3.5 text-[#64748B] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{t("directory.headquarters")}:</span>
                        <span className="font-semibold text-[#102438] truncate">
                          {headquarters || <NotAvailableText />}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users
                          className="h-3.5 w-3.5 text-[#64748B] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{t("directory.panchayatsCount")}:</span>
                        <span className="font-semibold text-[#102438]">
                          {block.counts_verified ? (
                            block.panchayat_count
                          ) : (
                            <NotAvailableText
                              variant="awaitingVerification"
                              className="text-[11px] text-slate-600 italic font-normal"
                            />
                          )}
                        </span>
                      </div>
                    </div>

                    {block.source_name && (
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5 text-[11px] text-[#64748B]">
                        <span className="truncate" title={block.source_name}>
                          {t("governance.sourceLabel")}: {block.source_name}
                        </span>
                        {isHttpSource && block.source_url && (
                          <a
                            href={block.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${t("governance.viewSource")} — ${blockName}`}
                            className="text-[#087F80] hover:text-[#004D60] shrink-0"
                          >
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <Link
                    to={`/panchayats?block=${encodeURIComponent(block.lgd_code)}`}
                    className="mt-3.5 flex min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-xl border border-[#C2EAE6] bg-[#E7F6F5] py-2 px-3 text-xs font-semibold text-[#004D60] hover:bg-[#087F80] hover:border-[#087F80] hover:text-white transition-colors"
                  >
                    <span>{t("directory.viewPanchayats")}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        ) : viewMode === "list" ? (
          <div className="space-y-3">
            {filteredBlocks.map((block) => {
              const blockName = pickLocalized(
                block.name_en,
                block.name_ta,
                i18n.language,
              );
              const headquarters = pickLocalized(
                block.headquarters_en,
                block.headquarters_ta,
                i18n.language,
              );

              return (
                <article
                  key={block.id}
                  className="rounded-2xl border border-[#DCE5EC] bg-white p-4 sm:p-5 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <BlockIllustrationIcon
                      blockName={block.name_en}
                      className="h-12 w-12 rounded-xl shrink-0"
                    />
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-base text-[#06283B]">
                          {blockName}
                        </h3>
                        <span className="text-xs font-mono text-[#64748B]">
                          {block.lgd_code}
                        </span>
                        {renderStatusBadges(block)}
                      </div>

                      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs sm:text-sm text-[#64748B]">
                        <span>
                          {t("directory.headquarters")}:{" "}
                          <strong className="font-semibold text-[#102438]">
                            {headquarters || <NotAvailableText />}
                          </strong>
                        </span>
                        <span>
                          {t("directory.panchayatsCount")}:{" "}
                          <strong className="font-semibold text-[#102438]">
                            {block.counts_verified ? (
                              block.panchayat_count
                            ) : (
                              <NotAvailableText variant="awaitingVerification" />
                            )}
                          </strong>
                        </span>
                      </div>

                      <SourceCitation
                        sourceName={block.source_name}
                        sourceUrl={block.source_url}
                        retrievedAt={block.retrieved_at}
                        lastUpdatedAt={block.last_updated_at}
                      />
                    </div>
                  </div>

                  <Link
                    to={`/panchayats?block=${encodeURIComponent(block.lgd_code)}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C2EAE6] bg-[#E7F6F5] py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#004D60] hover:bg-[#087F80] hover:border-[#087F80] hover:text-white transition-colors shrink-0"
                  >
                    <span>{t("directory.viewPanchayats")}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#DCE5EC] bg-white p-4 sm:p-5 shadow-soft space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#06283B]">
                {t("blocksPage.mapViewTitle")}
              </h2>
              <span className="text-xs text-[#64748B]">
                {t("home.mapIllustrativeNote")}
              </span>
            </div>

            <div className="rounded-xl overflow-hidden border border-[#CFE2E0] bg-[#EAF4F2]">
              {isJsdom ? (
                <div className="h-[360px] flex items-center justify-center text-sm text-[#64748B]">
                  {t("blocksPage.mapViewTitle")}
                </div>
              ) : (
                <Suspense
                  fallback={
                    <div className="h-[420px] flex items-center justify-center text-sm text-[#64748B]">
                      {t("common.loading")}
                    </div>
                  }
                >
                  <DistrictLeafletMap
                    blocks={filteredBlocks}
                    interactive
                    heightClassName="h-[420px]"
                  />
                </Suspense>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {filteredBlocks.map((block) => (
                <Link
                  key={block.id}
                  to={`/panchayats?block=${encodeURIComponent(block.lgd_code)}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-[#FAFBFD] hover:bg-[#E7F6F5] hover:border-[#087F80] px-3 py-1.5 text-xs font-medium text-[#06283B] transition-colors"
                >
                  <span>
                    {pickLocalized(block.name_en, block.name_ta, i18n.language)}
                  </span>
                  {block.counts_verified && (
                    <span className="text-[#087F80] font-semibold">
                      ({block.panchayat_count})
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}

        {demoMode && (
          <Alert variant="demo">{t("directory.demoNoticeWarning")}</Alert>
        )}
      </div>
    </div>
  );
}
