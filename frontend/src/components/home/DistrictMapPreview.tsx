import { Suspense, lazy, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Map as MapIcon, MapPin } from "lucide-react";
import type { PublicBlockItem } from "@/api/directory";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";

const DistrictLeafletMap = lazy(() =>
  import("./DistrictLeafletMap").then((m) => ({
    default: m.DistrictLeafletMap,
  })),
);

interface DistrictMapPreviewProps {
  blocks?: PublicBlockItem[];
}

export function DistrictMapPreview({ blocks }: DistrictMapPreviewProps) {
  const { t } = useTranslation();
  const [fullMapOpen, setFullMapOpen] = useState(false);

  const isJsdom =
    typeof navigator !== "undefined" &&
    navigator.userAgent.toLowerCase().includes("jsdom");

  return (
    <div className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2">
          <MapIcon className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
          <h2 className="text-base sm:text-lg font-bold text-[#06283B] tracking-tight">
            {t("home.districtMapTitle")}
          </h2>
        </div>
      </div>

      <div className="relative rounded-xl overflow-hidden border border-[#CFE2E0] bg-[#EAF4F2]">
        {isJsdom ? (
          <div className="h-[195px] flex flex-col items-center justify-center p-4 text-center text-xs text-[#004D60]">
            <MapPin className="h-6 w-6 text-[#087F80] mb-1.5" aria-hidden="true" />
            <span className="font-semibold">Krishnagiri District</span>
            <span className="text-[11px] text-[#64748B] mt-0.5">
              {t("home.mapIllustrativeNote")}
            </span>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="h-[195px] flex items-center justify-center text-xs text-[#64748B]">
                {t("common.loading")}
              </div>
            }
          >
            <DistrictLeafletMap blocks={blocks} heightClassName="h-[195px]" />
          </Suspense>
        )}

        <button
          type="button"
          onClick={() => setFullMapOpen(true)}
          className="absolute bottom-2.5 right-2.5 z-10 inline-flex min-h-[40px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-white/95 hover:bg-white px-3 py-1.5 text-xs font-semibold text-[#06283B] shadow-sm transition-colors"
        >
          <span>{t("home.viewFullMap")}</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2 text-[11px] text-[#64748B] leading-snug">
        {t("home.mapIllustrativeNote")}
      </p>

      <Dialog open={fullMapOpen} onOpenChange={setFullMapOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapIcon className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
              <span>{t("home.districtMapTitle")} — Krishnagiri</span>
            </DialogTitle>
            <DialogDescription>{t("home.mapIllustrativeNote")}</DialogDescription>
          </DialogHeader>

          <div className="rounded-xl overflow-hidden border border-[#DCE5EC] bg-[#EAF4F2]">
            {!isJsdom && (
              <Suspense
                fallback={
                  <div className="h-[55dvh] sm:h-[460px] flex items-center justify-center text-sm text-[#64748B]">
                    {t("common.loading")}
                  </div>
                }
              >
                <DistrictLeafletMap
                  blocks={blocks}
                  interactive
                  heightClassName="h-[55dvh] sm:h-[460px]"
                />
              </Suspense>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
