import { Suspense, lazy, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Building,
  Building2,
  Check,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  Search,
} from "lucide-react";
import {
  useFacilityCategories,
  usePublicFacilities,
  usePublicWorks,
  type FacilityOperationalStatus,
  type PublicFacilityItem,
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
import { FacilityIllustrationIcon } from "@/components/home/FacilityIllustrationIcon";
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

type ViewMode = "grid" | "list" | "map";

const OP_STATUS_STYLES: Record<FacilityOperationalStatus, string> = {
  functional: "border-[#B0E4D2] bg-[#E5F6F0] text-[#0B6B52]",
  partial: "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]",
  non_functional: "border-red-200 bg-red-50 text-red-800",
  not_available: "border-slate-200 bg-slate-100 text-slate-700",
};

export function FacilitiesPage() {
  const { t, i18n } = useTranslation();
  const { demoMode } = useDemoMode();
  const [search, setSearch] = useState("");
  const [block, setBlock] = useState("");
  const [category, setCategory] = useState("");
  const [opStatus, setOpStatus] = useState("");
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const metaQuery = usePublicMeta();
  const categoriesQuery = useFacilityCategories();
  const blocksQuery = usePublicBlocks({ includeDemo: demoMode });
  const worksQuery = usePublicWorks({ includeDemo: demoMode });
  const facilitiesQuery = usePublicFacilities({
    includeDemo: demoMode,
    search,
    block,
    category,
    operationalStatus: opStatus,
    page,
  });

  const totalCount = facilitiesQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const items = facilitiesQuery.data?.results ?? [];

  const isJsdom =
    typeof navigator !== "undefined" &&
    navigator.userAgent.toLowerCase().includes("jsdom");

  const activeChips: ActiveFilterChip[] = [];
  if (category) {
    const matchedCat = categoriesQuery.data?.find((c) => c.slug === category);
    activeChips.push({
      key: "category",
      label: matchedCat
        ? pickLocalized(matchedCat.name_en, matchedCat.name_ta, i18n.language)
        : category,
      onRemove: () => {
        setCategory("");
        setPage(1);
      },
    });
  }
  if (block) {
    const matchedBlock = blocksQuery.data?.results.find(
      (b) => b.lgd_code === block,
    );
    activeChips.push({
      key: "block",
      label: matchedBlock
        ? pickLocalized(matchedBlock.name_en, matchedBlock.name_ta, i18n.language)
        : block,
      onRemove: () => {
        setBlock("");
        setPage(1);
      },
    });
  }
  if (opStatus) {
    activeChips.push({
      key: "status",
      label: t(`civic.opStatus.${opStatus}`, { defaultValue: opStatus }),
      onRemove: () => {
        setOpStatus("");
        setPage(1);
      },
    });
  }

  const renderHeaderBadges = (item: PublicFacilityItem) => (
    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
      {item.visibility === "DEMO" && <DemoBadge />}
      {item.verification_status === "verified" && item.visibility !== "DEMO" ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#B0E4D2] bg-[#E5F6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B6B52]">
          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{t("blocksPage.verifiedPill")}</span>
        </span>
      ) : (
        <VerificationBadge
          status={item.verification_status}
          visibility={item.visibility}
        />
      )}
    </div>
  );

  const renderOpStatusPill = (status: FacilityOperationalStatus) => (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        OP_STATUS_STYLES[status] ?? OP_STATUS_STYLES.not_available
      }`}
    >
      {t(`civic.opStatus.${status}`, { defaultValue: status })}
    </span>
  );

  return (
    <div className="pb-12">
      <SubpageHeroBanner
        icon={Building}
        title={t("civic.facilitiesTitle")}
        subtitle={t("civic.facilitiesSubtitle")}
        breadcrumbs={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.facilities") },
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
        {/* Search, category, block, operational status, and view mode toolbar */}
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
              placeholder={t("facilitiesPage.searchPlaceholder")}
              aria-label={t("facilitiesPage.searchPlaceholder")}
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
                setCategory("");
                setBlock("");
                setOpStatus("");
                setPage(1);
              }}
            >
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#102438]">
                  {t("civic.allCategories")}
                </label>
                <Select
                  value={category || "__ALL__"}
                  onValueChange={(val) => {
                    setCategory(val === "__ALL__" ? "" : val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger aria-label={t("civic.allCategories")}>
                    <SelectValue placeholder={t("civic.allCategories")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__ALL__">
                      {t("civic.allCategories")}
                    </SelectItem>
                    {categoriesQuery.data?.map((cat) => (
                      <SelectItem key={cat.id} value={cat.slug}>
                        {pickLocalized(cat.name_en, cat.name_ta, i18n.language)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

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
                  value={opStatus || "__ALL__"}
                  onValueChange={(val) => {
                    setOpStatus(val === "__ALL__" ? "" : val);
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
                    <SelectItem value="functional">
                      {t("civic.opStatus.functional")}
                    </SelectItem>
                    <SelectItem value="partial">
                      {t("civic.opStatus.partial")}
                    </SelectItem>
                    <SelectItem value="non_functional">
                      {t("civic.opStatus.non_functional")}
                    </SelectItem>
                    <SelectItem value="not_available">
                      {t("civic.opStatus.not_available")}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </MobileFilterDrawer>

            {/* Category filter (desktop) */}
            <div className="hidden lg:block w-auto min-w-[185px]">
              <Select
                value={category || "__ALL__"}
                onValueChange={(val) => {
                  setCategory(val === "__ALL__" ? "" : val);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label={t("civic.allCategories")}
                  className="h-10 rounded-xl border-[#DCE5EC] bg-white text-xs sm:text-[13px] font-medium text-[#102438] shadow-[0_1px_2px_rgba(6,40,59,0.03)]"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <LayoutGrid
                      className="h-4 w-4 text-[#087F80] shrink-0"
                      aria-hidden="true"
                    />
                    <SelectValue placeholder={t("civic.allCategories")} />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__ALL__">
                    {t("civic.allCategories")}
                  </SelectItem>
                  {categoriesQuery.data?.map((cat) => (
                    <SelectItem key={cat.id} value={cat.slug}>
                      {pickLocalized(cat.name_en, cat.name_ta, i18n.language)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Development Block filter (desktop) */}
            <div className="hidden lg:block w-auto min-w-[195px]">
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
                    <MapPin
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

            {/* Operational status filter (desktop) */}
            <div className="hidden lg:block w-auto min-w-[175px]">
              <Select
                value={opStatus || "__ALL__"}
                onValueChange={(val) => {
                  setOpStatus(val === "__ALL__" ? "" : val);
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label={t("civic.allStatuses")}
                  className="h-10 rounded-xl border-[#DCE5EC] bg-white text-xs sm:text-[13px] font-medium text-[#102438] shadow-[0_1px_2px_rgba(6,40,59,0.03)]"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Filter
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
                  <SelectItem value="functional">
                    {t("civic.opStatus.functional")}
                  </SelectItem>
                  <SelectItem value="partial">
                    {t("civic.opStatus.partial")}
                  </SelectItem>
                  <SelectItem value="non_functional">
                    {t("civic.opStatus.non_functional")}
                  </SelectItem>
                  <SelectItem value="not_available">
                    {t("civic.opStatus.not_available")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* View mode segmented switcher */}
            <div
              role="group"
              aria-label="Facilities directory view mode"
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

        {/* Directory results */}
        {facilitiesQuery.isLoading ? (
          <CardGridSkeleton count={6} />
        ) : facilitiesQuery.isError ? (
          <ErrorState onRetry={() => facilitiesQuery.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState description={t("facilitiesPage.noMatchingFacilities")} />
        ) : (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {items.map((item) => {
                  const facilityName = pickLocalized(
                    item.name_en,
                    item.name_ta,
                    i18n.language,
                  );
                  const categoryName = pickLocalized(
                    item.category_name_en,
                    item.category_name_ta,
                    i18n.language,
                  );
                  const panchayatName = pickLocalized(
                    item.panchayat_name_en,
                    item.panchayat_name_ta,
                    i18n.language,
                  );
                  const description = pickLocalized(
                    item.description_en,
                    item.description_ta,
                    i18n.language,
                  );

                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft hover:border-[#087F80] hover:shadow-md transition-all flex flex-col justify-between gap-3.5"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <FacilityIllustrationIcon
                              categorySlug={item.category_slug}
                              facilityName={item.name_en}
                              className="h-12 w-12 rounded-xl shrink-0"
                            />
                            <div className="min-w-0">
                              <h3 className="font-bold text-base sm:text-[17px] text-[#06283B] leading-tight">
                                {facilityName}
                              </h3>
                              <p className="text-xs text-[#64748B] mt-0.5 flex flex-wrap items-center gap-1.5">
                                <Building2
                                  className="h-3.5 w-3.5 text-[#64748B] shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{categoryName}</span>
                                <span>•</span>
                                <Link
                                  to={`/panchayats/${item.panchayat_id}`}
                                  className="text-[#087F80] font-medium hover:underline"
                                >
                                  {panchayatName}
                                </Link>
                              </p>
                            </div>
                          </div>
                          {renderHeaderBadges(item)}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-[13px]">
                          <span className="font-semibold text-[#102438]">
                            {t("civic.operationalStatusLabel")}:
                          </span>
                          {renderOpStatusPill(item.operational_status)}
                        </div>

                        <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                          {description || item.location_text || <NotAvailableText />}
                        </p>

                        <AttachmentList
                          attachments={item.attachments}
                          includeDemo={demoMode}
                        />
                      </div>

                      <div className="space-y-3">
                        <SourceCitation
                          sourceName={item.source_name}
                          sourceUrl={item.source_url}
                          retrievedAt={item.retrieved_at}
                          lastUpdatedAt={item.last_updated_at}
                        />

                        <div>
                          <Link
                            to={`/panchayats/${item.panchayat_id}`}
                            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#087F80] hover:text-[#004D60] hover:underline transition-colors"
                          >
                            <span>{t("facilitiesPage.viewProfile")}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : viewMode === "list" ? (
              <div className="space-y-3">
                {items.map((item) => {
                  const facilityName = pickLocalized(
                    item.name_en,
                    item.name_ta,
                    i18n.language,
                  );
                  const categoryName = pickLocalized(
                    item.category_name_en,
                    item.category_name_ta,
                    i18n.language,
                  );
                  const panchayatName = pickLocalized(
                    item.panchayat_name_en,
                    item.panchayat_name_ta,
                    i18n.language,
                  );
                  const description = pickLocalized(
                    item.description_en,
                    item.description_ta,
                    i18n.language,
                  );

                  return (
                    <article
                      key={item.id}
                      className="rounded-2xl border border-[#DCE5EC] bg-white p-4 sm:p-5 shadow-soft flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <FacilityIllustrationIcon
                          categorySlug={item.category_slug}
                          facilityName={item.name_en}
                          className="h-12 w-12 rounded-xl shrink-0"
                        />
                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-base text-[#06283B]">
                              {facilityName}
                            </h3>
                            {renderHeaderBadges(item)}
                            {renderOpStatusPill(item.operational_status)}
                          </div>

                          <div className="text-xs text-[#64748B]">
                            {categoryName} •{" "}
                            <Link
                              to={`/panchayats/${item.panchayat_id}`}
                              className="text-[#087F80] font-medium hover:underline"
                            >
                              {panchayatName}
                            </Link>
                          </div>

                          <p className="text-xs sm:text-sm text-[#475569]">
                            {description || item.location_text || <NotAvailableText />}
                          </p>

                          <AttachmentList
                            attachments={item.attachments}
                            includeDemo={demoMode}
                          />

                          <SourceCitation
                            sourceName={item.source_name}
                            sourceUrl={item.source_url}
                            retrievedAt={item.retrieved_at}
                            lastUpdatedAt={item.last_updated_at}
                          />
                        </div>
                      </div>

                      <Link
                        to={`/panchayats/${item.panchayat_id}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#C2EAE6] bg-[#E7F6F5] py-2.5 px-4 text-xs sm:text-sm font-semibold text-[#004D60] hover:bg-[#087F80] hover:border-[#087F80] hover:text-white transition-colors shrink-0"
                      >
                        <span>{t("facilitiesPage.viewProfile")}</span>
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
                    {t("facilitiesPage.mapViewTitle")}
                  </h2>
                  <span className="text-xs text-[#64748B]">
                    {t("home.mapIllustrativeNote")}
                  </span>
                </div>

                <div className="rounded-xl overflow-hidden border border-[#CFE2E0] bg-[#EAF4F2]">
                  {isJsdom ? (
                    <div className="h-[360px] flex items-center justify-center text-sm text-[#64748B]">
                      {t("facilitiesPage.mapViewTitle")}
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
                  {items.map((item) => (
                    <Link
                      key={item.id}
                      to={`/panchayats/${item.panchayat_id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-[#FAFBFD] hover:bg-[#E7F6F5] hover:border-[#087F80] px-3 py-1.5 text-xs font-medium text-[#06283B] transition-colors"
                    >
                      <span>
                        {pickLocalized(item.name_en, item.name_ta, i18n.language)}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        ({item.panchayat_name_en})
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <PaginationBar
              currentPage={page}
              totalPages={totalPages}
              hasPrevious={Boolean(facilitiesQuery.data?.previous)}
              hasNext={Boolean(facilitiesQuery.data?.next)}
              onPageChange={setPage}
              ariaLabel="Public facilities pagination"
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
