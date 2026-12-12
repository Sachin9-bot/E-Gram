interface PanchayatIllustrationIconProps {
  seedName: string;
  className?: string;
}

export function PanchayatIllustrationIcon({
  seedName,
  className = "h-11 w-11",
}: PanchayatIllustrationIconProps) {
  let hash = 0;
  for (let i = 0; i < seedName.length; i += 1) {
    hash = (hash * 31 + seedName.charCodeAt(i)) >>> 0;
  }
  const variant = hash % 4;

  // 4 subtle rural village variations (terracotta house, palm trees, green hills, sunlit fields)
  if (variant === 0) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <rect width="48" height="48" rx="10" fill="#EDF8F2" />
        <path d="M4 33C14 28 32 28 44 33V44H4V33Z" fill="#77C36A" />
        <rect x="20" y="23" width="18" height="14" rx="1.5" fill="#F8E7CA" />
        <path d="M18 24L29 15L40 24H18Z" fill="#C9733C" />
        <rect x="27" y="29" width="4.5" height="8" rx="0.8" fill="#6D4325" />
        <path d="M12 36V23" stroke="#5C4430" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="12" cy="18" r="6.5" fill="#3B9B4E" />
      </svg>
    );
  }

  if (variant === 1) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <rect width="48" height="48" rx="10" fill="#EFF7FA" />
        <path d="M4 34C15 29 33 29 44 34V44H4V34Z" fill="#6BB867" />
        <rect x="11" y="24" width="16" height="13" rx="1.5" fill="#FAF0DA" />
        <path d="M9 25L19 16L29 25H9Z" fill="#D57A3D" />
        <rect x="17" y="30" width="4" height="7" rx="0.8" fill="#6E4426" />
        <path d="M35 35V22" stroke="#6B4F35" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="35" cy="18" r="6" fill="#2E8B4B" />
        <circle cx="40" cy="21" r="4" fill="#4BAE61" />
      </svg>
    );
  }

  if (variant === 2) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <rect width="48" height="48" rx="10" fill="#F1F8EC" />
        <path d="M4 34C16 28 32 29 44 34V44H4V34Z" fill="#64B95C" />
        <path d="M13 35V20" stroke="#785334" strokeWidth="2" strokeLinecap="round" />
        <path d="M13 20C9 17 6 19 5 21M13 20C10 15 7 15 6 17M13 20C16 15 19 16 20 18M13 20C17 19 20 21 20 23" stroke="#2D8B47" strokeWidth="1.9" strokeLinecap="round" />
        <rect x="21" y="25" width="17" height="12" rx="1.5" fill="#FDF2DC" />
        <path d="M19 26L29.5 18L40 26H19Z" fill="#BA6834" />
        <rect x="28" y="30" width="4" height="7" rx="0.8" fill="#6B3F22" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="10" fill="#F5F7EC" />
      <circle cx="35" cy="13" r="4" fill="#FFE083" />
      <path d="M4 33C16 27 32 29 44 34V44H4V33Z" fill="#6EC162" />
      <rect x="9" y="24" width="16" height="13" rx="1.5" fill="#FBEBD0" />
      <path d="M7 25L17 17L27 25H7Z" fill="#C96F36" />
      <rect x="15" y="30" width="4" height="7" rx="0.8" fill="#6B4226" />
      <path d="M33 35V24" stroke="#6B4C33" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="33" cy="19" r="6.5" fill="#3C9F50" />
    </svg>
  );
}
