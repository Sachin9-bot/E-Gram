import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Calendar,
  Check,
  ExternalLink,
  Info,
  MapPin,
  Megaphone,
  Search,
} from "lucide-react";
import { usePublicAnnouncements, type AnnouncementType } from "@/api/civic";
import { useDemoMode } from "@/app/demoMode";
import { AttachmentList } from "@/components/common/AttachmentList";
import { DemoBadge } from "@/components/common/DemoBadge";
import { NotAvailableText } from "@/components/common/NotAvailableText";
import { PaginationBar } from "@/components/common/PaginationBar";
import { SourceCitation } from "@/components/common/SourceCitation";
import { EmptyState, ErrorState } from "@/components/common/StateView";
import { VerificationBadge } from "@/components/common/VerificationBadge";
import { AnnouncementIllustrationIcon } from "@/components/home/AnnouncementIllustrationIcon";
import { SubpageHeroBanner } from "@/components/layout/SubpageHeroBanner";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { pickLocalized } from "@/lib/i18nHelpers";

const PAGE_SIZE = 20;

const TYPE_PILL_STYLES: Record<AnnouncementType, string> = {
  grama_sabha: "border-[#B4E8CB] bg-[#E2F6EB] text-[#146C43]",
  public_notice: "border-[#BCE6EE] bg-[#E0F5F8] text-[#087285]",
  general: "border-slate-200 bg-slate-100 text-[#06283B]",
};

export function AnnouncementsPage() {
  const { t, i18n } = useTranslation();
  const { demoMode } = useDemoMode();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [announcementType, setAnnouncementType] = useState<string>(
    () => searchParams.get("type") ?? "",
  );
  const [page, setPage] = useState(1);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpanded = (id: string) =>
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const query = usePublicAnnouncements({
    includeDemo: demoMode,
    search,
    announcementType,
    page,
  });

  const totalCount = query.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const items = query.data?.results ?? [];

  const typeLabel = (type: AnnouncementType) => {
    if (type === "grama_sabha") return t("civic.gramaSabha");
    if (type === "public_notice") return t("civic.publicNotice");
    return t("civic.general");
  };

  const tabs = [
    { value: "", label: t("civic.allTypes") },
    { value: "grama_sabha", label: t("civic.gramaSabha") },
    { value: "public_notice", label: t("civic.publicNotice") },
    { value: "general", label: t("civic.general") },
  ];

  return (
    <div className="pb-12">
      <SubpageHeroBanner
        icon={Megaphone}
        compact
        title={t("civic.announcementsTitle")}
        subtitle={t("civic.announcementsSubtitle")}
        breadcrumbs={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.announcements") },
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

        {/* Type filter tabs + search input */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0 sm:flex-wrap">
            {tabs.map((tab) => {
              const isActive = announcementType === tab.value;
              return (
                <button
                  key={tab.value || "all"}
                  type="button"
                  onClick={() => {
                    setAnnouncementType(tab.value);
                    setPage(1);
                  }}
                  aria-pressed={isActive}
                  className={`min-h-[44px] sm:min-h-0 shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs sm:text-[13px] font-semibold transition-colors ${
                    isActive
                      ? "border-[#004D60] bg-[#004D60] text-white shadow-sm"
                      : "border-[#DCE5EC] bg-white text-[#102438] hover:bg-slate-50"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-[300px]">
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
              placeholder={t("announcementsPage.searchPlaceholder")}
              aria-label={t("announcementsPage.searchPlaceholder")}
              className="h-11 sm:h-10 w-full rounded-xl border border-[#DCE5EC] bg-white pl-10 pr-4 text-base sm:text-sm text-[#102438] placeholder:text-slate-400 shadow-[0_1px_2px_rgba(6,40,59,0.03)] focus:outline-none focus:ring-2 focus:ring-[#087F80]"
            />
          </div>
        </div>

        {/* Announcements list */}
        {query.isLoading ? (
          <CardGridSkeleton count={4} />
        ) : query.isError ? (
          <ErrorState onRetry={() => query.refetch()} />
        ) : items.length === 0 ? (
          <EmptyState
            description={t("announcementsPage.noMatchingAnnouncements")}
          />
        ) : (
          <>
            <div className="space-y-4">
              {items.map((item) => {
                const title = pickLocalized(
                  item.title_en,
                  item.title_ta,
                  i18n.language,
                );
                const summary = pickLocalized(
                  item.summary_en,
                  item.summary_ta,
                  i18n.language,
                );
                const panchayatName = item.panchayat_id
                  ? pickLocalized(
                      item.panchayat_name_en,
                      item.panchayat_name_ta,
                      i18n.language,
                    )
                  : null;

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#DCE5EC] bg-white p-5 sm:p-6 shadow-soft hover:border-[#087F80]/70 transition-all"
                  >
                    <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
                      <AnnouncementIllustrationIcon
                        type={item.announcement_type}
                        className="h-16 w-16 rounded-2xl shrink-0"
                      />

                      <div className="flex-1 min-w-0 w-full space-y-2.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                TYPE_PILL_STYLES[item.announcement_type] ??
                                TYPE_PILL_STYLES.general
                              }`}
                            >
                              {typeLabel(item.announcement_type)}
                            </span>
                            {item.panchayat_id && panchayatName && (
                              <Link
                                to={`/panchayats/${item.panchayat_id}`}
                                className="text-xs font-semibold text-[#087F80] hover:underline"
                              >
                                {panchayatName}
                              </Link>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {item.visibility === "DEMO" && <DemoBadge />}
                            {item.verification_status === "verified" && item.visibility !== "DEMO" ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-[#B0E4D2] bg-[#E5F6F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B6B52]">
                                <Check
                                  className="h-3 w-3 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{t("blocksPage.verifiedPill")}</span>
                              </span>
                            ) : (
                              <VerificationBadge
                                status={item.verification_status}
                                visibility={item.visibility}
                              />
                            )}
                          </div>
                        </div>

                        <h3 className="font-bold text-base sm:text-lg text-[#06283B] leading-snug break-words">
                          {title}
                        </h3>

                        {(() => {
                          const isLong = Boolean(summary && summary.length > 180);
                          const isExpanded = Boolean(expandedIds[item.id]);
                          return (
                            <div className="space-y-1">
                              <p
                                className={`text-xs sm:text-sm text-[#475569] leading-relaxed break-words ${
                                  isLong && !isExpanded ? "line-clamp-3 sm:line-clamp-none" : ""
                                }`}
                              >
                                {summary || <NotAvailableText />}
                              </p>
                              {isLong && (
                                <button
                                  type="button"
                                  onClick={() => toggleExpanded(item.id)}
                                  className="sm:hidden inline-flex min-h-[36px] items-center text-xs font-semibold text-[#087F80] hover:underline"
                                >
                                  {isExpanded
                                    ? t("mobileNav.showLess")
                                    : t("mobileNav.showMore")}
                                </button>
                              )}
                            </div>
                          );
                        })()}

                        {item.visibility === "DEMO" && (
                          <div className="rounded-lg border border-indigo-200 bg-indigo-50/80 px-3 py-1.5 text-[11px] font-medium text-indigo-900">
                            {t("governance.demoLabel")}: {t("directory.demoNoticeWarning")}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-[#64748B]">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar
                              className="h-3.5 w-3.5 text-[#087F80]"
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-[#102438]">
                              {t("civic.eventDate")}:
                            </span>
                            <span>
                              {item.event_date ? (
                                new Date(item.event_date).toLocaleDateString()
                              ) : (
                                <NotAvailableText />
                              )}
                            </span>
                          </span>

                          <span className="inline-flex items-center gap-1.5">
                            <MapPin
                              className="h-3.5 w-3.5 text-[#087F80]"
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-[#102438]">
                              {t("civic.eventVenue")}:
                            </span>
                            <span>
                              {item.event_venue || <NotAvailableText />}
                            </span>
                          </span>

                          {item.official_notice_url && (
                            <a
                              href={item.official_notice_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#087F80] hover:text-[#004D60] underline"
                            >
                              <span>{t("civic.officialNoticeLink")}</span>
                              <ExternalLink
                                className="h-3 w-3"
                                aria-hidden="true"
                              />
                            </a>
                          )}
                        </div>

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
                  </article>
                );
              })}
            </div>

            <PaginationBar
              currentPage={page}
              totalPages={totalPages}
              hasPrevious={Boolean(query.data?.previous)}
              hasNext={Boolean(query.data?.next)}
              onPageChange={setPage}
              ariaLabel="Announcements pagination"
            />
          </>
        )}
      </div>
    </div>
  );
}
