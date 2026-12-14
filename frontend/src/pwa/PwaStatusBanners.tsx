import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  Download,
  RefreshCw,
  Share,
  Smartphone,
  WifiOff,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import { usePwa } from "./context";

export function PwaStatusBanners() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const {
    isOnline,
    isIos,
    installGuidanceOpen,
    setInstallGuidanceOpen,
    needRefresh,
    dismissUpdate,
    applyUpdate,
    lastSyncAt,
    hasUnsavedChanges,
  } = usePwa();

  const formattedSync = lastSyncAt
    ? new Date(lastSyncAt).toLocaleString([], {
        dateStyle: "short",
        timeStyle: "short",
      })
    : null;

  return (
    <>
      {/* Offline status banner */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-amber-300 bg-amber-50 text-amber-950 px-4 py-2.5 text-xs print:hidden"
        >
          <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-start sm:items-center gap-2 min-w-0">
              <WifiOff className="h-4 w-4 text-amber-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
              <div className="space-y-0.5 min-w-0">
                <p className="font-medium leading-snug">{t("pwa.offlineBanner")}</p>
                {formattedSync && (
                  <p className="text-[11px] text-amber-800">
                    {t("pwa.offlineCachedNotice")} ·{" "}
                    {t("pwa.lastSync", { time: formattedSync })}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (navigator.onLine) {
                  void queryClient.refetchQueries();
                } else {
                  window.location.reload();
                }
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 shrink-0 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("pwa.retryConnection")}</span>
            </button>
          </div>
        </div>
      )}

      {/* App update notification */}
      {needRefresh && (
        <div
          role="alertdialog"
          aria-label={t("pwa.updateTitle")}
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-5 right-3 left-3 sm:left-auto sm:w-[400px] z-40 rounded-2xl border border-[#9CD9D5] bg-[#06283B] text-white p-4 shadow-floating print:hidden"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <Download className="h-4 w-4 text-[#88D8D5] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-white leading-snug">
                  {t("pwa.updateTitle")}
                </p>
                {hasUnsavedChanges && (
                  <p className="flex items-center gap-1 text-[11px] text-[#FFE083]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t("pwa.updateUnsavedWarning")}</span>
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={dismissUpdate}
              aria-label={t("pwa.dismiss")}
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white shrink-0"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={dismissUpdate}
              className="min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
            >
              {t("pwa.dismiss")}
            </button>
            <button
              type="button"
              onClick={() => void applyUpdate()}
              className="min-h-[38px] rounded-lg bg-[#00A89D] hover:bg-[#087F80] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
            >
              {t("pwa.updateNow")}
            </button>
          </div>
        </div>
      )}

      {/* Platform-specific installation guidance dialog (iOS Safari & fallback) */}
      <Dialog open={installGuidanceOpen} onOpenChange={setInstallGuidanceOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-[#06283B]">
              <Smartphone className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
              <span>{isIos ? t("pwa.iosTitle") : t("pwa.fallbackTitle")}</span>
            </DialogTitle>
            <DialogDescription>
              {t("pwa.installDescription")}
            </DialogDescription>
          </DialogHeader>

          {isIos ? (
            <ol className="mt-3 space-y-3 text-sm text-[#102438]">
              <li className="flex items-start gap-3 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-3">
                <span className="h-6 w-6 rounded-full bg-[#087F80] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <div className="flex items-center gap-1.5 leading-snug">
                  <Share className="h-4 w-4 text-[#087F80] shrink-0" aria-hidden="true" />
                  <span>{t("pwa.iosStep1")}</span>
                </div>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-3">
                <span className="h-6 w-6 rounded-full bg-[#087F80] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span className="leading-snug">{t("pwa.iosStep2")}</span>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-3">
                <span className="h-6 w-6 rounded-full bg-[#087F80] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span className="leading-snug">{t("pwa.iosStep3")}</span>
              </li>
            </ol>
          ) : (
            <div className="mt-3 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-4 text-sm text-[#334155] leading-relaxed">
              {t("pwa.fallbackBody")}
            </div>
          )}

          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={() => setInstallGuidanceOpen(false)}
              className="min-h-[44px] rounded-xl bg-[#004D60] hover:bg-[#087F80] px-5 text-sm font-semibold text-white transition-colors"
            >
              {t("pwa.gotIt")}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
