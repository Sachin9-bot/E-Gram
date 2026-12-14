import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
  onPageChange: (page: number) => void;
  ariaLabel?: string;
}

function buildPageNumbers(
  current: number,
  total: number,
): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  if (current <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis", total];
  }
  if (current >= total - 3) {
    return [1, "ellipsis", total - 4, total - 3, total - 2, total - 1, total];
  }
  return [1, "ellipsis", current - 1, current, current + 1, "ellipsis", total];
}

export function PaginationBar({
  currentPage,
  totalPages,
  hasPrevious,
  hasNext,
  onPageChange,
  ariaLabel = "Pagination",
}: PaginationBarProps) {
  const { t } = useTranslation();

  if (totalPages <= 1) {
    return null;
  }

  const pageNumbers = buildPageNumbers(currentPage, totalPages);

  return (
    <nav
      aria-label={ariaLabel}
      className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-t border-[#DCE5EC] pt-5"
    >
      <button
        type="button"
        disabled={!hasPrevious}
        onClick={() => onPageChange(currentPage - 1)}
        className="order-1 inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-xl sm:rounded-lg border border-[#DCE5EC] bg-white px-3.5 py-2 text-xs font-medium text-[#334155] hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-45 transition-colors"
      >
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{t("common.previous")}</span>
      </button>

      <span className="order-2 text-xs font-medium text-[#64748B]">
        {t("common.pageOf", { current: currentPage, total: totalPages })}
      </span>

      <div className="order-3 flex flex-wrap items-center gap-1.5">
        <div className="hidden sm:flex flex-wrap items-center gap-1.5">
          {pageNumbers.map((item, idx) =>
            item === "ellipsis" ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-2 text-xs text-[#64748B]"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === currentPage ? "page" : undefined}
                className={`min-w-[32px] h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                  item === currentPage
                    ? "bg-[#087F80] text-white shadow-sm"
                    : "border border-[#DCE5EC] bg-white text-[#102438] hover:bg-slate-50"
                }`}
              >
                {item}
              </button>
            ),
          )}
        </div>

        <button
          type="button"
          disabled={!hasNext}
          onClick={() => onPageChange(currentPage + 1)}
          className="sm:ml-1 inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-xl sm:rounded-lg border border-[#DCE5EC] bg-white px-3.5 py-2 text-xs font-semibold text-[#102438] hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-45 transition-colors"
        >
          <span>{t("common.next")}</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
