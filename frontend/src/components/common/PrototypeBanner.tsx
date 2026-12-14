import { useTranslation } from "react-i18next";
import { Info } from "lucide-react";

interface PrototypeBannerProps {
  demoMode: boolean;
  onToggleDemoMode?: () => void;
}

export function PrototypeBanner({
  demoMode,
  onToggleDemoMode,
}: PrototypeBannerProps) {
  const { t } = useTranslation();

  return (
    <div className="bg-[#06283B] text-slate-100 border-b border-[#0F3952] text-[11px] sm:text-xs pt-safe print:hidden">
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <Info className="h-3.5 w-3.5 text-[#88D8D5] shrink-0" aria-hidden="true" />
          <span className="text-slate-100/95 leading-snug line-clamp-2 sm:line-clamp-none">
            {t("prototype.banner")}
          </span>
        </div>
        {onToggleDemoMode ? (
          <button
            type="button"
            onClick={onToggleDemoMode}
            className="inline-flex min-h-[34px] sm:min-h-0 items-center gap-1.5 rounded-full border border-[#24536E] bg-[#0B354C] px-2.5 py-1 sm:py-0.5 text-[11px] font-medium text-white hover:bg-[#11435F] shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A89D]"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                demoMode ? "bg-[#60B5F7] shadow-[0_0_6px_#60B5F7]" : "bg-emerald-400"
              }`}
              aria-hidden="true"
            />
            <span>{demoMode ? t("prototype.demoModeOn") : t("prototype.demoModeOff")}</span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#24536E] bg-[#0B354C] px-2.5 py-0.5 text-[11px] font-medium text-white shrink-0">
            <span
              className={`h-2 w-2 rounded-full ${
                demoMode ? "bg-[#60B5F7] shadow-[0_0_6px_#60B5F7]" : "bg-emerald-400"
              }`}
              aria-hidden="true"
            />
            <span>{demoMode ? t("prototype.demoModeOn") : t("prototype.demoModeOff")}</span>
          </span>
        )}
      </div>
    </div>
  );
}

export const PrototypeDisclaimerBar = PrototypeBanner;
