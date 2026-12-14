import { useTranslation } from "react-i18next";
import { CheckCircle2, Download, Smartphone } from "lucide-react";
import { BrandMark } from "@/components/layout/BrandMark";
import { usePwa } from "./context";

export function InstallAppCard({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const { isStandalone, canPromptInstall, isIos, promptInstall } = usePwa();

  if (isStandalone) {
    if (compact) return null;
    return (
      <div className="rounded-2xl border border-[#B0E4D2] bg-[#E5F6F0] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <CheckCircle2 className="h-5 w-5 text-[#0B6B52] shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-semibold text-[#0B6B52]">
            {t("pwa.installedBadge")} — {t("brand.name")}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        compact
          ? "rounded-xl border border-[#BEE5E2] bg-[#F0F9F9] p-3.5 flex items-center justify-between gap-3"
          : "rounded-2xl border border-[#BEE5E2] bg-gradient-to-r from-[#E7F6F5] via-white to-[#F0F7FA] p-4 sm:p-5 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
      }
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="rounded-xl bg-white p-1.5 border border-[#DCE5EC] shadow-sm shrink-0">
          <BrandMark className={compact ? "h-8 w-8" : "h-10 w-10"} />
        </div>
        <div className="min-w-0 space-y-0.5">
          <div className="font-bold text-sm text-[#06283B] flex items-center gap-1.5">
            <span>{t("pwa.installTitle")}</span>
          </div>
          <p className="text-xs text-[#475569] leading-snug">
            {t("pwa.installDescription")}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void promptInstall()}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#004D60] hover:bg-[#087F80] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm shrink-0 transition-colors"
      >
        {canPromptInstall ? (
          <Download className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Smartphone className="h-4 w-4" aria-hidden="true" />
        )}
        <span>
          {canPromptInstall
            ? t("pwa.installButton")
            : isIos
              ? t("pwa.iosTitle")
              : t("pwa.installButton")}
        </span>
      </button>
    </div>
  );
}
