import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  Landmark,
  Megaphone,
  ShieldCheck,
} from "lucide-react";
import type { PublicAnnouncementItem, PublicSchemeItem } from "@/api/civic";
import { DemoBadge } from "@/components/common/DemoBadge";
import { EmptyState, ErrorState } from "@/components/common/StateView";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { pickLocalized } from "@/lib/i18nHelpers";

interface AnnouncementsSectionProps {
  announcements?: PublicAnnouncementItem[];
  announcementsLoading: boolean;
  announcementsError: boolean;
  onRetryAnnouncements: () => void;
  schemes?: PublicSchemeItem[];
  schemesLoading: boolean;
  schemesError: boolean;
  onRetrySchemes: () => void;
}

export function AnnouncementsSection({
  announcements,
  announcementsLoading,
  announcementsError,
  onRetryAnnouncements,
  schemes,
  schemesLoading,
  schemesError,
  onRetrySchemes,
}: AnnouncementsSectionProps) {
  const { t, i18n } = useTranslation();

  return (
    <section className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Announcements & Grama Sabha */}
        <div className="lg:col-span-6 rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
              <h2 className="text-base sm:text-lg font-bold text-[#06283B] tracking-tight">
                {t("home.announcementsTitle")}
              </h2>
            </div>
            <Link
              to="/announcements"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#087F80] hover:text-[#004D60] hover:underline"
            >
              <span>{t("home.viewAllAnnouncements")}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {announcementsLoading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : announcementsError ? (
            <ErrorState onRetry={onRetryAnnouncements} />
          ) : !announcements || announcements.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-2.5">
              {announcements.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-3.5 flex items-start justify-between gap-3 hover:border-[#087F80]/50 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="teal">
                        {item.announcement_type === "grama_sabha"
                          ? t("civic.gramaSabha")
                          : item.announcement_type === "public_notice"
                            ? t("civic.publicNotice")
                            : t("civic.general")}
                      </Badge>
                      {item.visibility === "DEMO" && <DemoBadge />}
                      {item.event_date && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#64748B]">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          {item.event_date}
                        </span>
                      )}
                    </div>
                    <div className="font-semibold text-sm text-[#06283B] leading-snug">
                      {pickLocalized(item.title_en, item.title_ta, i18n.language)}
                    </div>
                  </div>
                  {item.official_notice_url && (
                    <a
                      href={item.official_notice_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("civic.officialNoticeLink")}
                      className="rounded-lg border border-[#DCE5EC] bg-white min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-2 flex items-center justify-center text-[#087F80] hover:bg-[#E7F6F5] shrink-0 transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Government Scheme References */}
        <div className="lg:col-span-6 rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Landmark className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
              <h2 className="text-base sm:text-lg font-bold text-[#06283B] tracking-tight">
                {t("home.schemesSectionTitle")}
              </h2>
            </div>
            <Link
              to="/schemes"
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#087F80] hover:text-[#004D60] hover:underline"
            >
              <span>{t("home.viewAllSchemes")}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {schemesLoading ? (
            <div className="space-y-2.5">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : schemesError ? (
            <ErrorState onRetry={onRetrySchemes} />
          ) : !schemes || schemes.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-2.5">
              {schemes.slice(0, 3).map((scheme) => (
                <div
                  key={scheme.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#FAFBFD] p-3.5 flex items-start justify-between gap-3 hover:border-[#087F80]/50 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="navy">{scheme.department_name}</Badge>
                      {scheme.visibility === "DEMO" && <DemoBadge />}
                    </div>
                    <div className="font-semibold text-sm text-[#06283B] leading-snug">
                      {pickLocalized(scheme.title_en, scheme.title_ta, i18n.language)}
                    </div>
                  </div>
                  {scheme.official_url && (
                    <a
                      href={scheme.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("civic.visitOfficialPortal")}
                      className="rounded-lg border border-[#DCE5EC] bg-white min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 p-2 flex items-center justify-center text-[#087F80] hover:bg-[#E7F6F5] shrink-0 transition-colors"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Source Transparency & Governance Banner */}
      <div className="rounded-2xl border border-[#DCE5EC] bg-gradient-to-r from-[#F0F7F9] via-white to-[#F4F9FC] p-5 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-10 w-10 rounded-xl bg-[#E7F6F5] border border-[#BEE5E2] text-[#087F80] flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-bold text-[#06283B]">
              {t("home.transparencyTitle")}
            </h3>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed max-w-3xl">
              {t("about.sourcePolicyBody")}
            </p>
          </div>
        </div>
        <Link
          to="/about"
          className="inline-flex min-h-[44px] w-full md:w-auto items-center justify-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-white hover:bg-[#E7F6F5] px-4 py-2 text-xs sm:text-sm font-semibold text-[#004D60] shrink-0 transition-colors"
        >
          <span>{t("home.learnGovernance")}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
