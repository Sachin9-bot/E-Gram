import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, MapPin } from "lucide-react";
import type { PublicBlockItem } from "@/api/directory";
import { EmptyState, ErrorState } from "@/components/common/StateView";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { DevelopmentBlockCard } from "./DevelopmentBlockCard";

interface DevelopmentBlockGridProps {
  blocks?: PublicBlockItem[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}

export function DevelopmentBlockGrid({
  blocks,
  isLoading,
  isError,
  onRetry,
}: DevelopmentBlockGridProps) {
  const { t } = useTranslation();

  return (
    <div className="rounded-2xl border border-[#DCE5EC] bg-white p-5 shadow-soft flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <MapPin className="h-5 w-5 text-[#087F80]" aria-hidden="true" />
          <h2 className="text-base sm:text-lg font-bold text-[#06283B] tracking-tight">
            {t("home.exploreByBlockTitle")}
          </h2>
        </div>

        <Link
          to="/blocks"
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-[#087F80] hover:text-[#004D60] hover:underline transition-colors"
        >
          <span>{t("home.viewAllBlocks")}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {isLoading ? (
        <CardGridSkeleton count={5} />
      ) : isError ? (
        <ErrorState onRetry={onRetry} />
      ) : !blocks || blocks.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {blocks.slice(0, 10).map((block) => (
            <DevelopmentBlockCard key={block.id} block={block} />
          ))}
        </div>
      )}
    </div>
  );
}
