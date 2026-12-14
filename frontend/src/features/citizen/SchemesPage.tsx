import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowUpDown,
  Building2,
  Check,
  ExternalLink,
  Info,
  Landmark,
  Layers,
  Search,
  ShieldCheck,
} from "lucide-react";
import { usePublicSchemes, type PublicSchemeItem } from "@/api/civic";
import { useDemoMode } from "@/app/demoMode";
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
import { SchemeIllustrationIcon } from "@/components/home/SchemeIllustrationIcon";
import { SubpageHeroBanner } from "@/components/layout/SubpageHeroBanner";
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

type VerificationFilter = "all" | "verified" | "demo";
type SortOption = "name_asc" | "name_desc" | "dept_asc";

export function SchemesPage() {
  const { t, i18n } = useTranslation();
  const { demoMode } = useDemoMode();
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [verificationFilter, setVerificationFilter] =
    useState<VerificationFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("name_asc");
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeChips: ActiveFilterChip[] = [];
  if (department) {
    activeChips.push({
      key: "dept",
      label: department,
      onRemove: () => setDepartment(""),
    });
  }
  if (verificationFilter !== "all") {
    activeChips.push({
      key: "verification",
      label:
        verificationFilter === "verified"
          ? t("blocksPage.verificationVerified")
          : t("blocksPage.verificationDemo"),
      onRemove: () => setVerificationFilter("all"),
    });
  }
  if (sortBy !== "name_asc") {
    activeChips.push({
      key: "sort",
      label:
        sortBy === "name_desc"
          ? t("schemesPage.sortNameDesc")
          : t("schemesPage.sortDeptAsc"),
      onRemove: () => setSortBy("name_asc"),
    });
  }

  const schemesQuery = usePublicSchemes({ includeDemo: demoMode, search, page });

  const departments = useMemo(() => {
    const set = new Set<string>();
    schemesQuery.data?.results.forEach((s) => {
      if (s.department_name) {
        set.add(s.department_name);
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [schemesQuery.data?.results]);

  const filteredSchemes = useMemo(() => {
    const items = schemesQuery.data?.results ?? [];

    const filtered = items.filter((scheme) => {
      if (department && scheme.department_name !== department) {
        return false;
      }
      if (verificationFilter === "verified") {
        return scheme.verification_status === "verified";
      }
      if (verificationFilter === "demo") {
        return scheme.visibility === "DEMO";
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      const nameA = pickLocalized(a.title_en, a.title_ta, i18n.language);
      const nameB = pickLocalized(b.title_en, b.title_ta, i18n.language);

      switch (sortBy) {
        case "name_desc":
          return nameB.localeCompare(nameA);
        case "dept_asc":
          return (
            a.department_name.localeCompare(b.department_name) ||
            nameA.localeCompare(nameB)
          );
        case "name_asc":
        default:
          return nameA.localeCompare(nameB);
      }
    });

    return sorted;
  }, [
    schemesQuery.data?.results,
    department,
    verificationFilter,
    sortBy,
    i18n.language,
  ]);

  const totalCount = schemesQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const renderStatusBadges = (scheme: PublicSchemeItem) => (
    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
      {scheme.visibility === "DEMO" && <DemoBadge />}
      {scheme.verification_status === "verified" && scheme.visibility !== "DEMO" ? (
        <span className="inline-flex items-center gap-1 rounded-full border border-[#B0E4D2] bg-[#E5F6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B6B52]">
          <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{t("blocksPage.verifiedPill")}</span>
        </span>
      ) : (
        <VerificationBadge
          status={scheme.verification_status}
          visibility={scheme.visibility}
        />
      )}
    </div>
  );

  return (
    <div className="pb-12">
      <SubpageHeroBanner
        icon={Layers}
        compact
        title={t("civic.schemesTitle")}
        subtitle={t("civic.schemesSubtitle")}
        breadcrumbs={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.schemes") },
        ]}
      />

      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 pt-5 space-y-5">
        {demoMode && (
          <div
            role="status"
            className="flex items-start sm:items-center gap-2.5 rounded-xl border border-[#CBD5E1] bg-[#EEF2FF]/80 px-4 py-3 text-xs sm:text-sm text-[#1E3A5F]"
          >
            <Info
              className="h-4 w-4 text-[#1E3A5F] shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <span>{t("directory.demoNoticeWarning")}</span>
          </div>
        )}

        {/* Search, department, verification, and sort toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="relative w-full xl:max-w-[440px]">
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
              placeholder={t("schemesPage.searchPlaceholder")}
              aria-label={t("schemesPage.searchPlaceholder")}
              className="h-11 sm:h-10 w-full rounded-xl border border-[#DCE5EC] bg-white pl-10 pr-4 text-base sm:text-sm text-[#102438] placeholder:text-slate-400 shadow-[0_1px_2px_rgba(6,40,59,0.03)] focus:outline-none focus:ring-2 focus:ring-[#087F80]"
            />
          </div>

          <MobileFilterDrawer
            open={filtersOpen}
            onOpenChange={setFiltersOpen}
            activeCount={activeChips.length}
            chips={activeChips}
            onClearAll={() => {
              setDepartment("");
              setVerificationFilter("all");
              setSortBy("name_asc");
            }}
          >
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#102438]">
                {t("schemesPage.allDepartments")}
              </label>
              <Select
                value={department || "__ALL__"}
                onValueChange={(val) =>
                  setDepartment(val === "__ALL__" ? "" : val)
                }
              >
                <SelectTrigger aria-label={t("schemesPage.allDepartments")}>
                  <SelectValue placeholder={t("schemesPage.allDepartments")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__ALL__">
                    {t("schemesPage.allDepartments")}
                  </SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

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
                {t("schemesPage.sortNameAsc")}
              </label>
              <Select
                value={sortBy}
                onValueChange={(value) => setSortBy(value as SortOption)}
              >
                <SelectTrigger aria-label="Sort government schemes">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name_asc">
                    {t("schemesPage.sortNameAsc")}
                  </SelectItem>
                  <SelectItem value="name_desc">
                    {t("schemesPage.sortNameDesc")}
                  </SelectItem>
                  <SelectItem value="dept_asc">
                    {t("schemesPage.sortDeptAsc")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </MobileFilterDrawer>

          <div className="hidden lg:flex flex-wrap items-center gap-2.5">
            {/* Department filter */}
            <div className="w-auto min-w-[215px]">
              <Select
                value={department || "__ALL__"}
                onValueChange={(val) =>
                  setDepartment(val === "__ALL__" ? "" : val)
                }
              >
                <SelectTrigger
                  aria-label={t("schemesPage.allDepartments")}
                  className="h-10 rounded-xl border-[#DCE5EC] bg-white text-xs sm:text-[13px] font-medium text-[#102438] shadow-[0_1px_2px_rgba(6,40,59,0.03)]"
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <Building2
                      className="h-4 w-4 text-[#087F80] shrink-0"
                      aria-hidden="true"
                    />
                    <SelectValue placeholder={t("schemesPage.allDepartments")} />
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__ALL__">
                    {t("schemesPage.allDepartments")}
                  </SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Verification filter */}
            <div className="w-auto min-w-[185px]">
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
                  {demoMode && (
                    <SelectItem value="demo">
                      {t("blocksPage.verificationDemo")}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Sort selector */}
            <div className="w-auto min-w-[215px]">
              <Select
                value={sortBy}
                onValueChange={(value) => setSortBy(value as SortOption)}
              >
                <SelectTrigger
                  aria-label="Sort government schemes"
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
                    {t("schemesPage.sortNameAsc")}
                  </SelectItem>
                  <SelectItem value="name_desc">
                    {t("schemesPage.sortNameDesc")}
                  </SelectItem>
                  <SelectItem value="dept_asc">
                    {t("schemesPage.sortDeptAsc")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Schemes grid */}
        {schemesQuery.isLoading ? (
          <CardGridSkeleton count={4} />
        ) : schemesQuery.isError ? (
          <ErrorState onRetry={() => schemesQuery.refetch()} />
        ) : filteredSchemes.length === 0 ? (
          <EmptyState description={t("schemesPage.noMatchingSchemes")} />
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredSchemes.map((scheme) => {
                const title = pickLocalized(
                  scheme.title_en,
                  scheme.title_ta,
                  i18n.language,
                );
                const summary = pickLocalized(
                  scheme.summary_en,
                  scheme.summary_ta,
                  i18n.language,
                );
                const eligibility = pickLocalized(
                  scheme.eligibility_notes_en,
                  scheme.eligibility_notes_ta,
                  i18n.language,
                );

                return (
                  <article
                    key={scheme.id}
                    className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft hover:border-[#087F80] hover:shadow-md transition-all flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <SchemeIllustrationIcon
                            title={scheme.title_en}
                            department={scheme.department_name}
                            className="h-14 w-14 rounded-xl shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-base sm:text-[17px] text-[#06283B] leading-snug">
                              {title}
                            </h3>
                            <p className="text-xs text-[#64748B] mt-1 flex items-center gap-1.5">
                              <Landmark
                                className="h-3.5 w-3.5 text-[#087F80] shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">
                                {scheme.department_name}
                              </span>
                            </p>
                          </div>
                        </div>
                        {renderStatusBadges(scheme)}
                      </div>

                      <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                        {summary || <NotAvailableText />}
                      </p>

                      <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#475569] leading-relaxed">
                        <span className="font-semibold text-[#06283B]">
                          {t("civic.eligibilityLabel")}:
                        </span>{" "}
                        {eligibility || <NotAvailableText />}
                      </div>
                    </div>

                    <div className="space-y-3">
                      {scheme.official_url && (
                        <div>
                          <a
                            href={scheme.official_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex w-full sm:w-auto min-h-[44px] sm:min-h-0 items-center justify-center gap-1.5 rounded-lg bg-[#004D60] hover:bg-[#087F80] px-4 py-2.5 sm:py-2 text-xs font-semibold text-white shadow-sm transition-colors"
                          >
                            <span>{t("civic.visitOfficialPortal")}</span>
                            <ExternalLink
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      )}

                      <SourceCitation
                        sourceName={scheme.source_name}
                        sourceUrl={scheme.source_url}
                        retrievedAt={scheme.retrieved_at}
                        lastUpdatedAt={scheme.last_updated_at}
                      />
                    </div>
                  </article>
                );
              })}
            </div>

            <PaginationBar
              currentPage={page}
              totalPages={totalPages}
              hasPrevious={Boolean(schemesQuery.data?.previous)}
              hasNext={Boolean(schemesQuery.data?.next)}
              onPageChange={setPage}
              ariaLabel="Government schemes pagination"
            />
          </>
        )}
      </div>
    </div>
  );
}
