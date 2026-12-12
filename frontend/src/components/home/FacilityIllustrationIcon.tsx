interface FacilityIllustrationIconProps {
  categorySlug?: string;
  facilityName?: string;
  className?: string;
}

type FacilityTheme =
  | "water"
  | "school"
  | "library"
  | "hall"
  | "road"
  | "light"
  | "health";

function resolveFacilityTheme(slug = "", name = ""): FacilityTheme {
  const s = `${slug} ${name}`.toLowerCase();
  if (s.includes("water") || s.includes("oht") || s.includes("borewell") || s.includes("tank")) {
    return "water";
  }
  if (s.includes("school") || s.includes("anganwadi") || s.includes("education")) {
    return "school";
  }
  if (s.includes("library") || s.includes("reading")) {
    return "library";
  }
  if (s.includes("road") || s.includes("culvert") || s.includes("bridge")) {
    return "road";
  }
  if (s.includes("light") || s.includes("solar") || s.includes("lamp")) {
    return "light";
  }
  if (s.includes("health") || s.includes("clinic") || s.includes("sanitation") || s.includes("toilet")) {
    return "health";
  }
  return "hall";
}

export function FacilityIllustrationIcon({
  categorySlug,
  facilityName,
  className = "h-12 w-12",
}: FacilityIllustrationIconProps) {
  const theme = resolveFacilityTheme(categorySlug, facilityName);

  switch (theme) {
    case "water":
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#EAF6FA" />
          <path d="M4 38C16 34 36 34 48 38V48H4V38Z" fill="#70BF66" />
          {/* OHT tank */}
          <rect x="20" y="24" width="2.5" height="16" fill="#64748B" />
          <rect x="29.5" y="24" width="2.5" height="16" fill="#64748B" />
          <path d="M21 31H31M21 36H31" stroke="#475569" strokeWidth="1.6" />
          <rect x="17" y="12" width="18" height="13" rx="3" fill="#2A8EC2" />
          <rect x="16" y="10" width="20" height="3.5" rx="1.5" fill="#1D6F9D" />
          <rect x="19" y="15" width="14" height="3" rx="1" fill="#7CCBF2" opacity="0.7" />
        </svg>
      );
    case "school":
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#EFF7F9" />
          <path d="M4 38C16 34 36 34 48 38V48H4V38Z" fill="#75C168" />
          <rect x="10" y="22" width="32" height="18" rx="2" fill="#FDE6A8" />
          <path d="M8 23L26 13L44 23H8Z" fill="#D9783B" />
          <rect x="22" y="29" width="8" height="11" rx="1" fill="#7A4322" />
          <rect x="13" y="26" width="5" height="5" rx="0.8" fill="#FFFFFF" />
          <rect x="34" y="26" width="5" height="5" rx="0.8" fill="#FFFFFF" />
          <rect x="20" y="19" width="12" height="3.5" rx="0.8" fill="#FFFFFF" />
          <path d="M26 8V13" stroke="#475569" strokeWidth="1.5" />
          <path d="M26 8L31 10L26 12Z" fill="#E05A47" />
        </svg>
      );
    case "library":
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#EEF6EE" />
          <path d="M4 38C16 34 36 34 48 38V48H4V38Z" fill="#6BB863" />
          <rect x="11" y="20" width="30" height="20" rx="2" fill="#C97848" />
          <rect x="10" y="17" width="32" height="4" rx="1" fill="#7F4120" />
          <rect x="15" y="23" width="22" height="4.5" rx="1" fill="#FEF3C7" />
          <rect x="23" y="30" width="6" height="10" rx="0.8" fill="#5D3018" />
          <rect x="14" y="30" width="5" height="5" rx="0.8" fill="#FFFBEB" />
          <rect x="33" y="30" width="5" height="5" rx="0.8" fill="#FFFBEB" />
          <circle cx="8" cy="34" r="4.5" fill="#3B974D" />
          <circle cx="44" cy="34" r="4.5" fill="#3B974D" />
        </svg>
      );
    case "road":
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#EEF7F4" />
          <rect x="4" y="26" width="44" height="22" fill="#74BF69" />
          <path d="M18 48L23 26H29L36 48H18Z" fill="#475569" />
          <path d="M26 28V32M26 36V40M26 44V47" stroke="#FFE083" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="13" cy="22" r="6" fill="#37934B" />
          <circle cx="39" cy="21" r="6" fill="#2E8240" />
        </svg>
      );
    case "light":
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#FFF8E6" />
          <path d="M4 39C16 35 36 35 48 39V48H4V39Z" fill="#72BE66" />
          <path d="M24 41V16C24 13.5 26 12 29 12H33" stroke="#334155" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <circle cx="33" cy="14" r="4.5" fill="#FBBF24" />
          <circle cx="33" cy="14" r="8" fill="#FDE68A" opacity="0.45" />
        </svg>
      );
    case "health":
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#EDF7F7" />
          <path d="M4 38C16 34 36 34 48 38V48H4V38Z" fill="#6BB966" />
          <rect x="12" y="20" width="28" height="20" rx="2" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.2" />
          <rect x="10" y="18" width="32" height="4" rx="1" fill="#087F80" />
          <path d="M26 24V31M22.5 27.5H29.5" stroke="#DC2626" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="23" y="33" width="6" height="7" rx="0.8" fill="#0F4C5C" />
        </svg>
      );
    case "hall":
    default:
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#EFF7FA" />
          <path d="M4 38C16 34 36 34 48 38V48H4V38Z" fill="#70BF66" />
          <rect x="11" y="23" width="30" height="17" rx="2" fill="#FAF0DA" />
          <path d="M9 24L26 14L43 24H9Z" fill="#D57A3D" />
          <rect x="22" y="29" width="8" height="11" rx="1" fill="#6E4226" />
          <rect x="14" y="27" width="5" height="5" rx="0.8" fill="#FFFFFF" />
          <rect x="33" y="27" width="5" height="5" rx="0.8" fill="#FFFFFF" />
          <circle cx="8" cy="34" r="4.5" fill="#3A984E" />
          <circle cx="44" cy="34" r="4.5" fill="#3A984E" />
        </svg>
      );
  }
}
