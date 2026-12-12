interface BlockIllustrationIconProps {
  blockName: string;
  className?: string;
}

type ThemeKey =
  | "hills"
  | "building"
  | "water"
  | "forest"
  | "rocky"
  | "fields"
  | "leaves"
  | "gate"
  | "lake"
  | "tree";

const BLOCK_THEMES: Record<string, ThemeKey> = {
  bargur: "hills",
  hosur: "building",
  kaveripattinam: "water",
  kelamangalam: "forest",
  krishnagiri: "rocky",
  mathur: "fields",
  shoolagiri: "leaves",
  thally: "gate",
  uthangarai: "lake",
  veppanapalli: "tree",
};

const THEME_FALLBACKS: ThemeKey[] = [
  "hills",
  "building",
  "water",
  "forest",
  "rocky",
  "fields",
  "leaves",
  "gate",
  "lake",
  "tree",
];

function resolveTheme(blockName: string): ThemeKey {
  const normalized = blockName.trim().toLowerCase();
  if (BLOCK_THEMES[normalized]) {
    return BLOCK_THEMES[normalized];
  }
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return THEME_FALLBACKS[hash % THEME_FALLBACKS.length];
}

export function BlockIllustrationIcon({
  blockName,
  className = "h-11 w-11",
}: BlockIllustrationIconProps) {
  const theme = resolveTheme(blockName);

  switch (theme) {
    case "hills":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#E9F5F9" />
          <path d="M4 34L17 17L28 29L36 21L44 31V44H4V34Z" fill="#7CC0CF" />
          <path d="M4 38C14 31 28 32 44 37V44H4V38Z" fill="#4FA397" />
          <circle cx="34" cy="13" r="4" fill="#FFE083" />
        </svg>
      );
    case "building":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#FDF3E6" />
          <rect x="10" y="18" width="28" height="20" rx="2" fill="#E89D5C" />
          <path d="M8 19L24 10L40 19H8Z" fill="#C96F32" />
          <rect x="20" y="26" width="8" height="12" rx="1" fill="#7D4119" />
          <rect x="13" y="22" width="4" height="4" rx="0.5" fill="#FFF7EB" />
          <rect x="31" y="22" width="4" height="4" rx="0.5" fill="#FFF7EB" />
          <rect x="4" y="38" width="40" height="6" fill="#D5B895" />
        </svg>
      );
    case "water":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#E7F4FC" />
          <path d="M6 25C13 21 20 21 27 25C34 29 39 27 44 24V44H4V27L6 25Z" fill="#4BA3E3" />
          <path d="M6 34C13 31 21 31 28 34C35 37 40 35 44 33V44H4V35L6 34Z" fill="#2377B8" />
          <path d="M12 19C15 15 21 15 24 19" stroke="#7AC0EE" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <circle cx="35" cy="13" r="4" fill="#9BD6F7" />
        </svg>
      );
    case "forest":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#EAF7EE" />
          <path d="M15 34V28M24 35V27M33 34V29" stroke="#6B4F35" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="15" cy="23" r="7" fill="#52B76B" />
          <circle cx="33" cy="24" r="6.5" fill="#44A15C" />
          <circle cx="24" cy="19" r="8" fill="#2E8B47" />
          <rect x="4" y="35" width="40" height="9" fill="#9FD9A8" />
        </svg>
      );
    case "rocky":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#F2F0EC" />
          <path d="M8 38L18 16L27 25L35 14L42 38H8Z" fill="#9E8C7A" />
          <path d="M14 38L23 22L31 38H14Z" fill="#7D6B5A" />
          <circle cx="30" cy="34" r="4" fill="#5B8F56" />
          <rect x="4" y="38" width="40" height="6" fill="#C4CEB8" />
        </svg>
      );
    case "fields":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#EEF8E8" />
          <path d="M4 28C15 22 30 23 44 29V44H4V28Z" fill="#8CD15E" />
          <path d="M4 34C18 28 32 30 44 35V44H4V34Z" fill="#4FA846" />
          <path d="M10 40C20 35 32 35 42 39" stroke="#C8ED99" strokeWidth="2" strokeLinecap="round" fill="none" />
          <circle cx="14" cy="14" r="4" fill="#FFE083" />
        </svg>
      );
    case "leaves":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#EAF8ED" />
          <path d="M24 36V19" stroke="#2D7D46" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M24 27C15 27 12 19 13 13C20 13 24 18 24 27Z" fill="#46B862" />
          <path d="M24 23C33 23 36 15 35 10C28 10 24 15 24 23Z" fill="#2A9347" />
          <path d="M10 38C18 35 30 35 38 38" stroke="#8AD49B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "gate":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#FDF2E6" />
          <rect x="13" y="18" width="22" height="20" rx="2" fill="#DC8F4B" />
          <path d="M10 19L24 11L38 19H10Z" fill="#B55B24" />
          <path d="M20 38V27C20 24.8 21.8 23 24 23C26.2 23 28 24.8 28 27V38H20Z" fill="#6E3513" />
          <rect x="4" y="38" width="40" height="6" fill="#D5BA98" />
        </svg>
      );
    case "lake":
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#E8F6F8" />
          <path d="M6 28L17 17L28 26L38 19L44 28H6Z" fill="#3C8D89" />
          <rect x="4" y="28" width="40" height="16" fill="#6BC2CA" />
          <path d="M11 34H31M17 39H37" stroke="#E0F7FA" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "tree":
    default:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="#ECF8EE" />
          <rect x="22" y="27" width="4" height="11" rx="1.5" fill="#6E4E34" />
          <circle cx="24" cy="20" r="10" fill="#3B9E4D" />
          <circle cx="18" cy="22" r="6" fill="#54B762" />
          <circle cx="30" cy="22" r="6" fill="#2C823D" />
          <rect x="4" y="38" width="40" height="6" fill="#9EDBA6" />
        </svg>
      );
  }
}
