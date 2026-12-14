import { Suspense, lazy, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  ArrowUpDown,
  Building2,
  Check,
  Clock,
  LayoutGrid,
  List,
  MapPin,
  Search,
  ShieldCheck,
} from "lucide-react";
import { usePublicFacilities, usePublicWorks } from "@/api/civic";
import {
  usePublicBlocks,
  usePublicMeta,
  usePublicPanchayats,
  type PublicPanchayatItem,
} from "@/api/directory";
import { useDemoMode } from "@/app/demoMode";
import { DemoBadge } from "@/components/common/DemoBadge";
import {
  MobileFilterDrawer,
  type ActiveFilterChip,
} from "@/components/common/MobileFilterDrawer";
import { PaginationBar } from "@/components/common/PaginationBar";
import { SourceCitation } from "@/components/common/SourceCitation";
import { EmptyState, ErrorState } from "@/components/common/StateView";
import { VerificationBadge } from "@/components/common/VerificationBadge";
import { DistrictOverviewStats } from "@/components/home/DistrictOverviewStats";
import { PanchayatIllustrationIcon } from "@/components/home/PanchayatIllustrationIcon";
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

const PAGE_SIZE = 20;

type VerificationFilter = "all" | "verified" | "fresh" | "demo";
type SortOption = "name_asc" | "name_desc" | "block_asc" | "updated_desc";
type ViewMode = "grid" | "list" | "map";

export function PanchayatsPage() {
  const { t, i18n } = useTranslation();
  const { demoMode } = useDemoMode();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get("q") ?? "";
  const selectedBlock = searchParams.get("block") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [verificationFilter, setVerificationFilter] =
    useState<VerificationFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("name_asc");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const metaQuery = usePublicMeta();
  const blocksQuery = usePublicBlocks({ includeDemo: demoMode });
  const facilitiesQuery = usePublicFacilities({ includeDemo: demoMode });
  const worksQuery = usePublicWorks({ includeDemo: demoMode });
  const panchayatsQuery = usePublicPanchayats({
    includeDemo: demoMode,
    search: searchInput,
    block: selectedBlock,
    page,
  });

  const totalCount = panchayatsQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const updateFilter = (nextBlock: string, nextPage = 1) => {
    const next = new URLSearchParams(searchParams);
    if (nextBlock) {
      next.set("block", nextBlock);
    } else {
      next.delete("block");
    }
    if (nextPage > 1) {
      next.set("page", String(nextPage));
    } else {
      next.delete("page");
    }
    setSearchParams(next);
  };

  const displayedPanchayats = useMemo(() => {
    const items = panchayatsQuery.data?.results ?? [];

    const filtered = items.filter((vp) => {
      if (verificationFilter === "verified") {
        return vp.verification_status === "verified";
      }
      if (verificationFilter === "fresh") {
        return !vp.is_stale;
      }
      if (verificationFilter === "demo") {
        return vp.visibility === "DEMO";
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      const nameA = pickLocalized(a.name_en, a.name_ta, i18n.language);
      const nameB = pickLocalized(b.name_en, b.name_ta, i18n.language);
      const blockA = pickLocalized(a.block_name_en, a.block_name_ta, i18n.language);
      const blockB = pickLocalized(b.block_name_en, b.block_name_ta, i18n.language);

      switch (sortBy) {
        case "name_desc":
          return nameB.localeCompare(nameA);
        case "block_asc":
          return blockA.localeCompare(blockB) || nameA.localeCompare(nameB);
        case "updated_desc":
          return (
            new Date(b.last_updated_at).getTime() -
              new Date(a.last_updated_at).getTime() || nameA.localeCompare(nameB)
          );
        case "name_asc":
        default:
          return nameA.localeCompare(nameB);
      }
    });

    return sorted;
  }, [panchayatsQuery.data?.results, verificationFilter, sortBy, i18n.language]);

  const isJsdom =
    typeof navigator !== "undefined" &&
    navigator.userAgent.toLowerCase().includes("jsdom");

  const activeChips: ActiveFilterChip[] = [];
  if (selectedBlock) {
    const matched = blocksQuery.data?.results.find(
      (b) => b.lgd_code === selectedBlock,
    );
    activeChips.push({
      key: "block",
      label: matched
        ? pickLocalized(matched.name_en, matched.name_ta, i18n.language)
        : selectedBlock,
      onRemove: () => updateFilter("", 1),
    });
  }
  if (verificationFilter !== "all") {
    activeChips.push({
      key: "verification",
      label:
        verificationFilter === "verified"
          ? t("panchayatsPage.verificationVerified")
          : verificationFilter === "fresh"
            ? t("panchayatsPage.verificationFresh")
            : t("panchayatsPage.verificationDemo"),
      onRemove: () => setVerificationFilter("all"),
    });
  }
  if (sortBy !== "name_asc") {
    activeChips.push({
      key: "sort",
      label:
        sortBy === "name_desc"
          ? t("panchayatsPage.sortNameDesc")
          : sortBy === "block_asc"
            ? t("panchayatsPage.sortBlockAsc")
            : t("panchayatsPage.sortUpdatedDesc"),
      onRemove: () => setSortBy("name_asc"),
    });
  }

  const renderStatusBadges = (vp: PublicPanchayatItem) => (
    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
      {vp.visibility === "DEMO" && <DemoBadge />}
      {vp.verification_status === "verified" && vp.visibility !== "DEMO" ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#B0E4D2] bg-[#E5F6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B6B52]">
          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{t("blocksPage.verifiedPill")}</span>
        </span>
      ) : (
        <VerificationBadge
          status={vp.verification_status}
          visibility={vp.visibility}
        />
      )}
      <span
        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
          vp.is_stale
            ? "border-amber-200 bg-amber-50 text-amber-800"
            : "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]"
        }`}
      >
        <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{vp.is_stale ? t("governance.stale") : t("governance.fresh")}</span>
      </span>
    </div>
  );

  return (
    <div className="pb-12">
      <SubpageHeroBanner
        title={t("directory.panchayatDirectoryTitle")}
        subtitle={t("directory.panchayatDirectorySubtitle")}
        breadcrumbs={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.panchayats") },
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
        {/* Search, block filter, verification filter, sort, and view mode toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="relative w-full xl:max-w-[360px]">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (page !== 1) updateFilter(selectedBlock, 1);
              }}
              placeholder={t("directory.searchPlaceholder")}
              aria-label={t("directory.searchPlaceholder")}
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
                updateFilter("", 1);
                setVerificationFilter("all");
                setSortBy("name_asc");
              }}
            >
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#102438]">
                  {t("common.allBlocks")}
                </label>
                <Select
                  value={selectedBlock || "__ALL__"}
                  onValueChange={(val) =>
                    updateFilter(val === "__ALL__" ? "" : val, 1)
                  }
                >
                  <SelectTrigger aria-label={t("common.allBlocks")}>
                    <SelectValue placeholder={t("common.allBlocks")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">{t("common.allBlocks")}</SelectItem>
                    {blocksQuery.data?.results.map((b) => (
                      <SelectItem key={b.id} value={b.lgd_code}>
                        {pickLocalized(b.name_en, b.name_ta, i18n.language)} (
                        {b.lgd_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#102438]">
                  {t("panchayatsPage.verificationAll")}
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
                      {t("panchayatsPage.verificationAll")}
                    </SelectItem>
                    <SelectItem value="verified">
                      {t("panchayatsPage.verificationVerified")}
                    </SelectItem>
                    <SelectItem value="fresh">
                      {t("panchayatsPage.verificationFresh")}
                    </SelectItem>
                    {demoMode && (
                      <SelectItem value="demo">
                        {t("panchayatsPage.verificationDemo")}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#102438]">
                  {t("panchayatsPage.sortNameAsc")}
                </label>
                <Select
                  value={sortBy}
                  onValueChange={(value) => setSortBy(value as SortOption)}
                >
                  <SelectTrigger aria-label="Sort village panchayats">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name_asc">
                      {t("panchayatsPage.sortNameAsc")}
                    </SelectItem>
                    <SelectItem value="name_desc">
                      {t("panchayatsPage.sortNameDesc")}
                    </SelectItem>
                    <SelectItem value="block_asc">
                      {t("panchayatsPage.sortBlockAsc")}
                    </SelectItem>
                    <SelectItem value="updated_desc">
                      {t("panchayatsPage.sortUpdatedDesc")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </MobileFilterDrawer>

            {/* Block filter (desktop) */}
            <div className="hidden lg:block w-auto min-w-[205px]">
              <Select
                value={selectedBlock || "__ALL__"}
                onValueChange={(val) =>
                  updateFilter(val === "__ALL__" ? "" : val, 1)
                }
              >
                <SelectTrigger
                  aria-label={t("common.allBlocks")}
                  className="h-10 rounded-xl border-[#DCE5EC] bg-white text-xs sm:text-[13px] font-medium text-[#102438] shadow-[0_1px_2px_rgba(6,40,59,0.03)]"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Building2
                      className="h-4 w-4 text-[#087F80] shrink-0"
                      aria-hidden="true"
                    />
                    <SelectValue placeholder={t("common.allBlocks")} />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__ALL__">{t("common.allBlocks")}</SelectItem>
                  {blocksQuery.data?.results.map((b) => (
                    <SelectItem key={b.id} value={b.lgd_code}>
                      {pickLocalized(b.name_en, b.name_ta, i18n.language)} (
                      {b.lgd_code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Verification filter (desktop) */}
            <div className="hidden lg:block w-auto min-w-[175px]">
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
                    {t("panchayatsPage.verificationAll")}
                  </SelectItem>
                  <SelectItem value="verified">
                    {t("panchayatsPage.verificationVerified")}
                  </SelectItem>
                  <SelectItem value="fresh">
                    {t("panchayatsPage.verificationFresh")}
                  </SelectItem>
                  {demoMode && (
                    <SelectItem value="demo">
                      {t("panchayatsPage.verificationDemo")}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Sort selector (desktop) */}
            <div className="hidden lg:block w-auto min-w-[225px]">
              <Select
                value={sortBy}
                onValueChange={(value) => setSortBy(value as SortOption)}
              >
                <SelectTrigger
                  aria-label="Sort village panchayats"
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
                    {t("panchayatsPage.sortNameAsc")}
                  </SelectItem>
                  <SelectItem value="name_desc">
                    {t("panchayatsPage.sortNameDesc")}
                  </SelectItem>
                  <SelectItem value="block_asc">
                    {t("panchayatsPage.sortBlockAsc")}
                  </SelectItem>
                  <SelectItem value="updated_desc">
                    {t("panchayatsPage.sortUpdatedDesc")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* View mode segmented switcher */}
            <div
              role="group"
              aria-label="Panchayat directory view mode"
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
        {panchayatsQuery.isLoading ? (
          <CardGridSkeleton count={6} />
        ) : panchayatsQuery.isError ? (
          <ErrorState onRetry={() => panchayatsQuery.refetch()} />
        ) : displayedPanchayats.length === 0 ? (
          <EmptyState description={t("panchayatsPage.noMatchingPanchayats")} />
        ) : (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {displayedPanchayats.map((vp) => {
                  const vpName = pickLocalized(vp.name_en, vp.name_ta, i18n.language);
                  const blockName = pickLocalized(
                    vp.block_name_en,
                    vp.block_name_ta,
                    i18n.language,
                  );

                  return (
                    <article
                      key={vp.id}
                      className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft hover:border-[#087F80] hover:shadow-md transition-all flex flex-col justify-between gap-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <PanchayatIllustrationIcon
                            seedName={vp.name_en}
                            className="h-11 w-11 rounded-xl shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="font-bold text-base sm:text-[17px] text-[#06283B] leading-tight">
                              <Link
                                to={`/panchayats/${vp.id}`}
                                className="hover:text-[#087F80] hover:underline transition-colors"
                              >
                                {vpName}
                              </Link>
                            </h3>
                            <p className="text-xs text-[#64748B] mt-0.5 truncate">
                              {blockName} •{" "}
                              <span className="font-mono">{vp.lgd_code}</span>
                            </p>
                          </div>
                        </div>
                        {renderStatusBadges(vp)}
                      </div>

                      <SourceCitation
                        sourceName={vp.source_name}
                        sourceUrl={vp.source_url}
                        retrievedAt={vp.retrieved_at}
                        lastUpdatedAt={vp.last_updated_at}
                      />

                      <div>
                        <Link
                          to={`/panchayats/${vp.id}`}
                          className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#087F80] hover:text-[#004D60] hover:underline transition-colors"
                        >
                          <span>{t("panchayatsPage.viewProfile")}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : viewMode === "list" ? (
              <div className="space-y-3">
                {displayedPanchayats.map((vp) => {
                  const vpName = pickLocalized(vp.name_en, vp.name_ta, i18n.language);
                  const blockName = pickLocalized(
                    vp.block_name_en,
                    vp.block_name_ta,
                    i18n.language,
                  );

                  return (
                    <article
                      key={vp.id}
                      className="rounded-2xl border border-[#DCE5EC] bg-white p-4 sm:p-5 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <PanchayatIllustrationIcon
                          seedName={vp.name_en}
                          className="h-11 w-11 rounded-xl shrink-0"
                        />
                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-base text-[#06283B]">
                              <Link
                                to={`/panchayats/${vp.id}`}
                                className="hover:text-[#087F80] hover:underline"
                              >
                                {vpName}
                              </Link>
                            </h3>
                            <span className="text-xs text-[#64748B]">
                              {blockName} •{" "}
                              <span className="font-mono">{vp.lgd_code}</span>
                            </span>
                            {renderStatusBadges(vp)}
                          </div>

                          <SourceCitation
                            sourceName={vp.source_name}
                            sourceUrl={vp.source_url}
                            retrievedAt={vp.retrieved_at}
                            lastUpdatedAt={vp.last_updated_at}
                          />
                        </div>
                      </div>

                      <Link
                        to={`/panchayats/${vp.id}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C2EAE6] bg-[#E7F6F5] py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#004D60] hover:bg-[#087F80] hover:border-[#087F80] hover:text-white transition-colors shrink-0"
                      >
                        <span>{t("panchayatsPage.viewProfile")}</span>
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
                    {t("panchayatsPage.mapViewTitle")}
                  </h2>
                  <span className="text-xs text-[#64748B]">
                    {t("home.mapIllustrativeNote")}
                  </span>
                </div>

                <div className="rounded-xl overflow-hidden border border-[#CFE2E0] bg-[#EAF4F2]">
                  {isJsdom ? (
                    <div className="h-[360px] flex items-center justify-center text-sm text-[#64748B]">
                      {t("panchayatsPage.mapViewTitle")}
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
                        blocks={blocksQuery.data?.results}
                        interactive
                        heightClassName="h-[420px]"
                      />
                    </Suspense>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {displayedPanchayats.map((vp) => (
                    <Link
                      key={vp.id}
                      to={`/panchayats/${vp.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-[#FAFBFD] hover:bg-[#E7F6F5] hover:border-[#087F80] px-3 py-1.5 text-xs font-medium text-[#06283B] transition-colors"
                    >
                      <span>
                        {pickLocalized(vp.name_en, vp.name_ta, i18n.language)}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        ({vp.block_name_en})
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <PaginationBar
              currentPage={page}
              totalPages={totalPages}
              hasPrevious={Boolean(panchayatsQuery.data?.previous)}
              hasNext={Boolean(panchayatsQuery.data?.next)}
              onPageChange={(nextPage) => updateFilter(selectedBlock, nextPage)}
              ariaLabel="Panchayat directory pagination"
            />
          </>
        )}

        {demoMode && (
          <Alert variant="demo">{t("directory.demoNoticeWarning")}</Alert>
        )}
      </div>
    </div>
  );
}
