import type { AnnouncementType } from "@/api/civic";

interface AnnouncementIllustrationIconProps {
  type: AnnouncementType;
  className?: string;
}

export function AnnouncementIllustrationIcon({
  type,
  className = "h-16 w-16",
}: AnnouncementIllustrationIconProps) {
  if (type === "grama_sabha") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#E8F7EE" />
        {/* Speech bubble */}
        <rect x="20" y="10" width="24" height="15" rx="6" fill="#22A958" />
        <path d="M28 24L25 29L33 24Z" fill="#22A958" />
        <circle cx="27" cy="17.5" r="1.6" fill="#FFFFFF" />
        <circle cx="32" cy="17.5" r="1.6" fill="#FFFFFF" />
        <circle cx="37" cy="17.5" r="1.6" fill="#FFFFFF" />
        {/* Community silhouettes */}
        <circle cx="19" cy="36" r="4.5" fill="#188B72" />
        <path d="M11 50C11 45 14.5 42 19 42C23.5 42 27 45 27 50Z" fill="#188B72" />
        <circle cx="45" cy="36" r="4.5" fill="#188B72" />
        <path d="M37 50C37 45 40.5 42 45 42C49.5 42 53 45 53 50Z" fill="#188B72" />
        <circle cx="32" cy="34" r="5.5" fill="#0B5C53" />
        <path d="M22 52C22 46 26.5 42 32 42C37.5 42 42 46 42 52Z" fill="#0B5C53" />
      </svg>
    );
  }

  if (type === "public_notice") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect width="64" height="64" rx="14" fill="#E4F5F6" />
        {/* Screen / notice portal card */}
        <rect x="13" y="16" width="32" height="24" rx="3" fill="#0D6E7A" />
        <rect x="16" y="19" width="26" height="17" rx="1.5" fill="#FFFFFF" />
        <rect x="19" y="22" width="16" height="2.4" rx="1" fill="#64C4C3" />
        <rect x="19" y="27" width="12" height="2" rx="1" fill="#CBD5E1" />
        <rect x="19" y="31" width="14" height="2" rx="1" fill="#CBD5E1" />
        <rect x="10" y="40" width="38" height="4" rx="2" fill="#087F80" />
        {/* Megaphone overlay */}
        <path d="M36 30L49 24V38L36 32Z" fill="#F59E0B" />
        <rect x="33" y="29" width="4" height="4.5" rx="1" fill="#D97706" />
        <path d="M52 27L55 25M53 31H56M52 35L55 37" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="#ECF2FC" />
      <rect x="16" y="12" width="32" height="40" rx="4" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="2" />
      <rect x="22" y="20" width="20" height="3.5" rx="1.5" fill="#087F80" />
      <rect x="22" y="28" width="20" height="2.5" rx="1" fill="#CBD5E1" />
      <rect x="22" y="34" width="16" height="2.5" rx="1" fill="#CBD5E1" />
      <rect x="22" y="40" width="12" height="2.5" rx="1" fill="#CBD5E1" />
      <circle cx="44" cy="44" r="9" fill="#087F80" />
      <path d="M44 40V45M44 48H44.01" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
