import { useTranslation } from "react-i18next";
import {
  Building,
  Building2,
  CheckCircle2,
  Clock,
  HardHat,
  Users,
} from "lucide-react";
import type { PublicMeta } from "@/api/directory";
import { NotAvailableText } from "@/components/common/NotAvailableText";
import { Skeleton } from "@/components/ui/Skeleton";
import { pickLocalized } from "@/lib/i18nHelpers";

interface DistrictOverviewStatsProps {
  meta?: PublicMeta;
  metaLoading: boolean;
  metaError: boolean;
  facilitiesCount?: number;
  facilitiesLoading: boolean;
  facilitiesError: boolean;
  worksCount?: number;
  worksLoading: boolean;
  worksError: boolean;
  demoMode: boolean;
}

export function DistrictOverviewStats({
  meta,
  metaLoading,
  metaError,
  facilitiesCount,
  facilitiesLoading,
  facilitiesError,
  worksCount,
  worksLoading,
  worksError,
  demoMode,
}: DistrictOverviewStatsProps) {
  const { t, i18n } = useTranslation();

  const districtTitle = pickLocalized(
    meta?.district_name_en ?? "Krishnagiri",
    meta?.district_name_ta ?? "கிருஷ்ணகிரி",
    i18n.language,
  );

  const renderBlocksValue = () => {
    if (metaLoading) return <Skeleton className="h-7 w-12" />;
    if (metaError || !meta) {
      return <NotAvailableText className="text-xs font-medium text-slate-500" />;
    }
    if (meta.counts_verified && typeof meta.verified_public_blocks === "number") {
      return meta.verified_public_blocks.toLocaleString();
    }
    if (demoMode && meta.demo_blocks > 0) {
      return (
        <span className="inline-flex items-baseline gap-1.5">
          <span>{meta.demo_blocks.toLocaleString()}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-indigo-700 bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.5">
            DEMO
          </span>
        </span>
      );
    }
    return (
      <NotAvailableText
        variant="awaitingVerification"
        className="text-xs font-medium text-slate-600"
      />
    );
  };

  const renderPanchayatsValue = () => {
    if (metaLoading) return <Skeleton className="h-7 w-14" />;
    if (metaError || !meta) {
      return <NotAvailableText className="text-xs font-medium text-slate-500" />;
    }
    if (meta.counts_verified && typeof meta.verified_public_panchayats === "number") {
      return meta.verified_public_panchayats.toLocaleString();
    }
    if (demoMode && meta.demo_panchayats > 0) {
      return (
        <span className="inline-flex items-baseline gap-1.5">
          <span>{meta.demo_panchayats.toLocaleString()}</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-indigo-700 bg-indigo-50 border border-indigo-200 rounded px-1.5 py-0.5">
            DEMO
          </span>
        </span>
      );
    }
    return (
      <NotAvailableText
        variant="awaitingVerification"
        className="text-xs font-medium text-slate-600"
      />
    );
  };

  const renderCountValue = (
    count: number | undefined,
    loading: boolean,
    error: boolean,
  ) => {
    if (loading) return <Skeleton className="h-7 w-14" />;
    if (error || count === undefined) {
      return <NotAvailableText className="text-xs font-medium text-slate-500" />;
    }
    return count.toLocaleString();
  };

  const isVerified = Boolean(meta?.counts_verified);

  return (
    <section
      aria-label={t("home.districtOverview")}
      className="max-w-[1360px] mx-auto px-3 sm:px-6 -mt-9 sm:-mt-12 relative z-20"
    >
      <div className="rounded-2xl bg-[#F4F9FC]/95 backdrop-blur-md border border-[#DCE5EC] shadow-floating px-3.5 py-3.5 sm:px-6 sm:py-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:flex lg:items-center lg:justify-between gap-3 sm:gap-4 lg:gap-0 lg:divide-x lg:divide-[#DCE5EC]">
          {/* District title cell */}
          <div className="col-span-2 md:col-span-1 flex items-center gap-3 lg:pr-5">
            <svg
              viewBox="0 0 40 40"
              className="h-10 w-10 shrink-0 text-[#52C4B8]"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M12 8L21 6L26 11L34 10L35 19L29 24L31 32L22 35L15 30L9 32L6 23L11 16L12 8Z" opacity="0.28" />
              <path
                d="M12 8L21 6L26 11L34 10L35 19L29 24L31 32L22 35L15 30L9 32L6 23L11 16L12 8Z"
                fill="none"
                stroke="#087F80"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <circle cx="20" cy="20" r="2.5" fill="#087F80" />
            </svg>
            <div>
              <div className="font-bold text-[#06283B] text-base sm:text-lg leading-tight">
                {districtTitle}
              </div>
              <div className="text-xs text-[#64748B] font-medium">
                {t("home.districtOverview")}
              </div>
            </div>
          </div>

          {/* Development Blocks */}
          <div className="flex items-center gap-3 lg:px-5">
            <div className="h-11 w-11 rounded-full bg-[#DCF3F2] text-[#087F80] flex items-center justify-center shrink-0">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[#06283B] leading-none">
                {renderBlocksValue()}
              </div>
              <div className="text-[11px] sm:text-xs text-[#64748B] mt-1 font-medium">
                {t("home.statsBlocks")}
              </div>
            </div>
          </div>

          {/* Village Panchayats */}
          <div className="flex items-center gap-3 lg:px-5">
            <div className="h-11 w-11 rounded-full bg-[#DFF5EE] text-[#0F8A70] flex items-center justify-center shrink-0">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[#06283B] leading-none">
                {renderPanchayatsValue()}
              </div>
              <div className="text-[11px] sm:text-xs text-[#64748B] mt-1 font-medium">
                {t("home.statsPanchayats")}
              </div>
            </div>
          </div>

          {/* Public Facilities */}
          <div className="flex items-center gap-3 lg:px-5">
            <div className="h-11 w-11 rounded-full bg-[#EDE9FE] text-[#6D28D9] flex items-center justify-center shrink-0">
              <Building className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[#06283B] leading-none">
                {renderCountValue(facilitiesCount, facilitiesLoading, facilitiesError)}
              </div>
              <div className="text-[11px] sm:text-xs text-[#64748B] mt-1 font-medium">
                {t("home.statsFacilities")}
              </div>
            </div>
          </div>

          {/* Development Works */}
          <div className="flex items-center gap-3 lg:px-5">
            <div className="h-11 w-11 rounded-full bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
              <HardHat className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-bold text-[#06283B] leading-none">
                {renderCountValue(worksCount, worksLoading, worksError)}
              </div>
              <div className="text-[11px] sm:text-xs text-[#64748B] mt-1 font-medium">
                {t("home.statsWorks")}
              </div>
            </div>
          </div>

          {/* Source Verification Indicator */}
          <div className="col-span-2 md:col-span-1 flex items-center lg:pl-5 lg:justify-end">
            {metaLoading ? (
              <Skeleton className="h-8 w-36 rounded-full" />
            ) : isVerified ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F6F0] border border-[#B0E4D2] px-3.5 py-1.5 text-xs font-semibold text-[#0B6B52] whitespace-nowrap">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {demoMode
                    ? t("home.sourceVerifiedWithDemo")
                    : t("home.sourceVerifiedData")}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1.5 text-xs font-semibold text-amber-800 whitespace-nowrap">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t("governance.awaitingVerification")}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
