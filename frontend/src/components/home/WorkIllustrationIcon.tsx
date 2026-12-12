interface WorkIllustrationIconProps {
  category?: string;
  title?: string;
  className?: string;
}

type WorkTheme = "road" | "water" | "culvert" | "building";

function resolveWorkTheme(category = "", title = ""): WorkTheme {
  const s = `${category} ${title}`.toLowerCase();
  if (s.includes("culvert") || s.includes("drain") || s.includes("bridge")) {
    return "culvert";
  }
  if (
    s.includes("water") ||
    s.includes("pond") ||
    s.includes("tank") ||
    s.includes("oht") ||
    s.includes("desilt") ||
    s.includes("drinking")
  ) {
    return "water";
  }
  if (
    s.includes("building") ||
    s.includes("school") ||
    s.includes("hall") ||
    s.includes("anganwadi") ||
    s.includes("sanitation")
  ) {
    return "building";
  }
  return "road";
}

export function WorkIllustrationIcon({
  category,
  title,
  className = "h-12 w-12",
}: WorkIllustrationIconProps) {
  const theme = resolveWorkTheme(category, title);

  switch (theme) {
    case "water":
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#EAF6FA" />
          <path d="M4 38C16 34 36 34 48 38V48H4V38Z" fill="#6BB864" />
          <rect x="20" y="24" width="2.5" height="16" fill="#64748B" />
          <rect x="29.5" y="24" width="2.5" height="16" fill="#64748B" />
          <path d="M21 31H31M21 36H31" stroke="#475569" strokeWidth="1.6" />
          <rect x="17" y="12" width="18" height="13" rx="3" fill="#2A8EC2" />
          <rect x="16" y="10" width="20" height="3.5" rx="1.5" fill="#1D6F9D" />
          <rect x="19" y="15" width="14" height="3" rx="1" fill="#7CCBF2" opacity="0.7" />
        </svg>
      );
    case "culvert":
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#EBF6F9" />
          <path d="M4 26C14 19 26 20 48 26V36H4V26Z" fill="#5CA889" />
          {/* Stream under culvert */}
          <rect x="4" y="34" width="44" height="14" fill="#52A5DB" />
          {/* Culvert bridge */}
          <rect x="6" y="27" width="40" height="14" rx="2" fill="#C4B59D" />
          <path d="M13 41V34C13 31.5 15.5 30 18 30C20.5 30 23 31.5 23 34V41H13Z" fill="#2D7BB5" />
          <path d="M29 41V34C29 31.5 31.5 30 34 30C36.5 30 39 31.5 39 34V41H29Z" fill="#2D7BB5" />
          <rect x="6" y="25" width="40" height="3" rx="1" fill="#8C7D68" />
        </svg>
      );
    case "building":
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#EFF7FA" />
          <path d="M4 38C16 34 36 34 48 38V48H4V38Z" fill="#6EBD65" />
          <rect x="12" y="22" width="28" height="18" rx="2" fill="#FAF0DA" />
          <path d="M10 23L26 14L42 23H10Z" fill="#D57A3D" />
          <rect x="22" y="29" width="8" height="11" rx="1" fill="#6E4226" />
          <rect x="15" y="26" width="5" height="5" rx="0.8" fill="#FFFFFF" />
          <rect x="32" y="26" width="5" height="5" rx="0.8" fill="#FFFFFF" />
        </svg>
      );
    case "road":
    default:
      return (
        <svg viewBox="0 0 52 52" className={className} aria-hidden="true">
          <rect width="52" height="52" rx="12" fill="#ECF7F4" />
          <path d="M4 26C16 21 36 22 48 26V48H4V26Z" fill="#73BF66" />
          <path d="M14 48C18 37 22 30 28 24H33C29 31 28 38 33 48H14Z" fill="#475569" />
          <path d="M26 28C24 33 23 39 24 46" stroke="#FFE083" strokeWidth="1.8" strokeDasharray="3 3" strokeLinecap="round" fill="none" />
          <circle cx="13" cy="21" r="6" fill="#3A984C" />
          <circle cx="40" cy="22" r="5.5" fill="#2E8340" />
        </svg>
      );
  }
}
