interface SchemeIllustrationIconProps {
  title?: string;
  department?: string;
  className?: string;
}

type SchemeTheme = "agamt" | "water" | "employment" | "housing";

function resolveSchemeTheme(title = "", department = ""): SchemeTheme {
  const s = `${title} ${department}`.toLowerCase();
  if (
    s.includes("jal") ||
    s.includes("water") ||
    s.includes("drinking") ||
    s.includes("swachh") ||
    s.includes("sanitation")
  ) {
    return "water";
  }
  if (
    s.includes("awaas") ||
    s.includes("pmay") ||
    s.includes("housing")
  ) {
    return "housing";
  }
  if (
    s.includes("mgnregs") ||
    s.includes("employment") ||
    s.includes("nrega") ||
    s.includes("road") ||
    s.includes("pmgsy")
  ) {
    return "employment";
  }
  return "agamt";
}

export function SchemeIllustrationIcon({
  title,
  department,
  className = "h-14 w-14",
}: SchemeIllustrationIconProps) {
  const theme = resolveSchemeTheme(title, department);

  switch (theme) {
    case "water":
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect width="56" height="56" rx="14" fill="#E6F4FA" />
          {/* Tap */}
          <path
            d="M14 23H31C35.5 23 38 25.5 38 30V32H32V29.5C32 28.4 31.2 28 30 28H14V23Z"
            fill="#288EC4"
          />
          <rect x="20" y="15" width="8" height="3.5" rx="1.5" fill="#1E6F9C" />
          <rect x="23" y="18" width="2.5" height="5" fill="#1E6F9C" />
          {/* Water drop */}
          <path
            d="M35 35C35 35 39.5 40 39.5 43C39.5 45.5 37.5 47.5 35 47.5C32.5 47.5 30.5 45.5 30.5 43C30.5 40 35 35 35 35Z"
            fill="#3BA7E0"
          />
        </svg>
      );
    case "employment":
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect width="56" height="56" rx="14" fill="#FFF5DF" />
          {/* Worker silhouette */}
          <circle cx="24" cy="17" r="4.5" fill="#E68A1E" />
          <path
            d="M17 31C17 26.5 20 23.5 24 23.5C27.5 23.5 29.5 25.5 31 28.5L35 33L32 36L28 31.5V43H24V34L20 43H16L20 31H17Z"
            fill="#E68A1E"
          />
          <path d="M31 28L41 38" stroke="#B45309" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M35 43C37 39 41 39 44 43H35Z" fill="#D97706" />
        </svg>
      );
    case "housing":
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect width="56" height="56" rx="14" fill="#E8F6EC" />
          {/* House outline + leaf */}
          <path
            d="M14 27L28 15L42 27V42H14V27Z"
            fill="#FFFFFF"
            stroke="#1A7D43"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M11 28L28 13L45 28" stroke="#1A7D43" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M28 37C24 37 22 33 23 28C27 28 30 31 28 37Z" fill="#2CA358" />
          <path d="M28 35C32 35 34 31 33 27C29 27 27 30 28 35Z" fill="#1A7D43" />
        </svg>
      );
    case "agamt":
    default:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect width="56" height="56" rx="14" fill="#E4F6EE" />
          {/* Sprouting plant over hand */}
          <path d="M28 31V19" stroke="#16794B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M28 24C21 24 19 18 20 14C25 14 28 18 28 24Z" fill="#2CB567" />
          <path d="M28 22C35 22 37 16 36 12C31 12 28 16 28 22Z" fill="#178E51" />
          <path
            d="M14 36C18 33 22 33 26 35H34C36 35 37.5 36.5 37.5 38C37.5 39.5 36 41 34 41H22L14 39V36Z"
            fill="#0F5F4C"
          />
        </svg>
      );
  }
}
