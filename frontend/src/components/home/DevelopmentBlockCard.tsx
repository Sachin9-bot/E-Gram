import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import type { PublicBlockItem } from "@/api/directory";
import { DemoBadge } from "@/components/common/DemoBadge";
import { NotAvailableText } from "@/components/common/NotAvailableText";
import { pickLocalized } from "@/lib/i18nHelpers";
import { BlockIllustrationIcon } from "./BlockIllustrationIcon";

interface DevelopmentBlockCardProps {
  block: PublicBlockItem;
}

export function DevelopmentBlockCard({ block }: DevelopmentBlockCardProps) {
  const { t, i18n } = useTranslation();
  const localizedName = pickLocalized(block.name_en, block.name_ta, i18n.language);

  return (
    <Link
      to={`/panchayats?block=${encodeURIComponent(block.lgd_code)}`}
      className="group relative flex items-center gap-2.5 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] p-2.5 pr-7 hover:bg-white hover:border-[#087F80] hover:shadow-sm transition-all"
    >
      <BlockIllustrationIcon
        blockName={block.name_en}
        className="h-11 w-11 shrink-0 rounded-lg"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="font-bold text-[13px] text-[#06283B] group-hover:text-[#087F80] truncate transition-colors">
            {localizedName}
          </span>
          {block.visibility === "DEMO" && <DemoBadge className="px-1.5 py-0 text-[9px]" />}
        </div>
        <div className="text-[11px] font-medium text-[#64748B] mt-0.5 truncate">
          {block.counts_verified ? (
            t("home.panchayatCountLabel", { count: block.panchayat_count })
          ) : (
            <NotAvailableText
              variant="awaitingVerification"
              className="text-[10px] text-slate-500 italic"
            />
          )}
        </div>
      </div>
      <ArrowRight
        className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#087F80] group-hover:translate-x-0.5 transition-all absolute right-2.5 bottom-2.5"
        aria-hidden="true"
      />
    </Link>
  );
}
