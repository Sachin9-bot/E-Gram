import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SlidersHorizontal, X } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/Sheet";

export interface ActiveFilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

interface MobileFilterDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeCount: number;
  chips?: ActiveFilterChip[];
  onClearAll?: () => void;
  children: ReactNode;
}

export function MobileFilterDrawer({
  open,
  onOpenChange,
  activeCount,
  chips = [],
  onClearAll,
  children,
}: MobileFilterDrawerProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-2.5 lg:hidden">
      <div className="flex items-center gap-2">
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetTrigger asChild>
            <button
              type="button"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#DCE5EC] bg-white px-4 py-2 text-sm font-semibold text-[#06283B] shadow-[0_1px_2px_rgba(6,40,59,0.03)] hover:bg-slate-50 transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#087F80]" aria-hidden="true" />
              <span>{t("mobileNav.filters")}</span>
              {activeCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#087F80] px-1.5 text-[11px] font-bold text-white">
                  {activeCount}
                </span>
              )}
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="space-y-4">
            <div className="flex items-center justify-between pr-8">
              <div>
                <SheetTitle className="text-base font-bold text-[#06283B]">
                  {t("mobileNav.filters")}
                </SheetTitle>
                <SheetDescription className="text-xs text-[#64748B]">
                  {t("mobileNav.activeFilters")}: {activeCount}
                </SheetDescription>
              </div>
              {activeCount > 0 && onClearAll && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="min-h-[38px] rounded-lg px-2.5 text-xs font-semibold text-[#087F80] hover:bg-[#E7F6F5]"
                >
                  {t("mobileNav.clearFilters")}
                </button>
              )}
            </div>

            <div className="space-y-3">{children}</div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="min-h-[44px] w-full rounded-xl bg-[#004D60] hover:bg-[#087F80] px-4 text-sm font-semibold text-white shadow-sm transition-colors"
              >
                {t("mobileNav.applyFilters")}
              </button>
            </div>
          </SheetContent>
        </Sheet>

        {activeCount > 0 && onClearAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[44px] rounded-xl px-3 text-xs font-semibold text-[#087F80] hover:bg-[#E7F6F5]"
          >
            {t("mobileNav.clearFilters")}
          </button>
        )}
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {chips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#BEE5E2] bg-[#E7F6F5] px-3 py-1 text-xs font-medium text-[#004D60] hover:bg-[#D5EFEC] transition-colors"
            >
              <span>{chip.label}</span>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
