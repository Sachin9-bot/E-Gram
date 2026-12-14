import { Link } from "react-router-dom";
import { ArrowRight, type LucideIcon } from "lucide-react";

export type ServiceCardTone =
  | "cyan"
  | "yellow"
  | "blue"
  | "lavender"
  | "green"
  | "pink";

const TONE_STYLES: Record<
  ServiceCardTone,
  { container: string; icon: string; arrow: string }
> = {
  cyan: {
    container:
      "bg-[#E7F7FA] border-[#BEEAF2] hover:border-[#53BDD2] hover:bg-[#DCF3F8]",
    icon: "text-[#08869B]",
    arrow: "text-[#08869B]",
  },
  yellow: {
    container:
      "bg-[#FFF9E8] border-[#F6E4B4] hover:border-[#DFB856] hover:bg-[#FFF4D6]",
    icon: "text-[#B47B17]",
    arrow: "text-[#B47B17]",
  },
  blue: {
    container:
      "bg-[#EDF4FF] border-[#C8DCFC] hover:border-[#6EA4F2] hover:bg-[#E2EEFF]",
    icon: "text-[#1D5FB8]",
    arrow: "text-[#1D5FB8]",
  },
  lavender: {
    container:
      "bg-[#F3EEFE] border-[#DBCEF9] hover:border-[#9E7FE8] hover:bg-[#ECE4FD]",
    icon: "text-[#6A3EC9]",
    arrow: "text-[#6A3EC9]",
  },
  green: {
    container:
      "bg-[#ECF9F0] border-[#BCE8CA] hover:border-[#56BA7A] hover:bg-[#E1F5E7]",
    icon: "text-[#1A8449]",
    arrow: "text-[#1A8449]",
  },
  pink: {
    container:
      "bg-[#FFF0F2] border-[#FAD0D7] hover:border-[#E68497] hover:bg-[#FFE6EA]",
    icon: "text-[#C93B58]",
    arrow: "text-[#C93B58]",
  },
};

interface ServiceShortcutCardProps {
  to: string;
  title: string;
  icon: LucideIcon;
  tone: ServiceCardTone;
  className?: string;
}

export function ServiceShortcutCard({
  to,
  title,
  icon: Icon,
  tone,
  className = "",
}: ServiceShortcutCardProps) {
  const styles = TONE_STYLES[tone];

  return (
    <Link
      to={to}
      className={`group flex min-h-[56px] items-center justify-between gap-2 rounded-xl border px-3 py-3 sm:px-3.5 sm:py-3.5 shadow-[0_1px_2px_rgba(6,40,59,0.03)] transition-all hover:-translate-y-0.5 hover:shadow-soft ${styles.container} ${className}`}
    >
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <Icon className={`h-5 w-5 sm:h-6 sm:w-6 shrink-0 ${styles.icon}`} aria-hidden="true" />
        <span className="text-xs sm:text-[13px] font-semibold text-[#102438] leading-snug break-words">
          {title}
        </span>
      </div>
      <ArrowRight
        className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 ${styles.arrow}`}
        aria-hidden="true"
      />
    </Link>
  );
}
