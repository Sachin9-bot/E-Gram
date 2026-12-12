import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Compass, HardHat, MapPin } from "lucide-react";
import heroLandscapeImg from "@/assets/krishnagiri-hero-landscape.jpg";
import { DemoBadge } from "@/components/common/DemoBadge";
import { pickLocalized } from "@/lib/i18nHelpers";
import { PanchayatSearch } from "./PanchayatSearch";

interface HeroSectionProps {
  districtNameEn?: string | null;
  districtNameTa?: string | null;
  districtLgdCode?: string | null;
  demoMode: boolean;
}

export function HeroSection({
  districtNameEn,
  districtNameTa,
  districtLgdCode,
  demoMode,
}: HeroSectionProps) {
  const { t, i18n } = useTranslation();
  const localizedDistrict = pickLocalized(
    districtNameEn ?? "Krishnagiri",
    districtNameTa ?? "கிருஷ்ணகிரி",
    i18n.language,
  );

  return (
    <section className="relative overflow-hidden bg-[#042334] min-h-[450px] lg:min-h-[490px]">
      {/* Right-side landscape photo */}
      <div className="absolute inset-0 lg:left-[26%] xl:left-[28%] pointer-events-none">
        <img
          src={heroLandscapeImg}
          alt="Illustrative rural landscape of granite hills, coconut palms, village homes, and green paddy fields"
          className="h-full w-full object-cover object-[68%_center]"
          loading="eager"
          decoding="async"
        />
        {/* Mobile/tablet readability overlay */}
        <div
          className="absolute inset-0 lg:hidden bg-gradient-to-b from-[#042334]/92 via-[#053549]/85 to-[#042334]/95"
          aria-hidden="true"
        />
      </div>

      {/* Desktop curved navy-to-teal layered SVG transition */}
      <svg
        viewBox="0 0 1440 500"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="hidden lg:block absolute inset-0 h-full w-full pointer-events-none"
      >
        <defs>
          <linearGradient id="hero-navy-teal" x1="0" y1="0" x2="720" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#041F31" />
            <stop offset="45%" stopColor="#05364C" />
            <stop offset="82%" stopColor="#075B69" />
            <stop offset="100%" stopColor="#09757D" />
          </linearGradient>
          <linearGradient id="hero-arc-halo" x1="560" y1="0" x2="740" y2="500" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00A89D" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#087F80" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#004D60" stopOpacity="0.38" />
          </linearGradient>
        </defs>

        {/* Outer translucent curved teal rim */}
        <path
          d="M 0 0 L 668 0 C 765 155, 768 340, 665 500 L 0 500 Z"
          fill="url(#hero-arc-halo)"
        />

        {/* Primary deep navy-teal curved shape */}
        <path
          d="M 0 0 L 622 0 C 722 160, 725 340, 622 500 L 0 500 Z"
          fill="url(#hero-navy-teal)"
        />

        {/* Subtle inner decorative concentric waves matching reference depth */}
        <path
          d="M 0 280 C 170 210, 340 270, 510 490 L 0 500 Z"
          fill="#00A89D"
          fillOpacity="0.08"
        />
        <path
          d="M 0 0 L 380 0 C 260 150, 210 310, 280 500 L 0 500 Z"
          fill="#FFFFFF"
          fillOpacity="0.025"
        />
      </svg>

      {/* Hero foreground content */}
      <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-8 pb-20 sm:pt-11 sm:pb-24">
        <div className="max-w-[540px] space-y-5">
          {/* Location badge */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#094757]/85 border border-[#2D8B94]/45 px-3.5 py-1 text-xs font-medium text-[#D6F5F3] backdrop-blur-sm">
              <MapPin className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
              <span>
                {i18n.language === "ta"
                  ? t("pages.homeLocationBadge")
                  : `${localizedDistrict} District, Tamil Nadu`}
                {districtLgdCode ? ` · LGD ${districtLgdCode}` : ""}
              </span>
            </span>
            {demoMode && <DemoBadge className="border-indigo-300/40 bg-indigo-950/70 text-indigo-100" />}
          </div>

          {/* Main headline */}
          <h1 className="text-[32px] sm:text-[42px] lg:text-[44px] font-extrabold tracking-tight leading-[1.12]">
            <span className="block text-white">{t("pages.homeHeadlineLine1")}</span>
            <span className="block text-[#FFE083] mt-0.5">{t("pages.homeHeadlineLine2")}</span>
          </h1>

          {/* Supporting copy */}
          <p className="text-sm sm:text-[15px] text-slate-200/95 leading-relaxed max-w-[480px]">
            {t("pages.homeSubtitle")}
          </p>

          {/* Search bar */}
          <div className="pt-0.5">
            <PanchayatSearch />
          </div>

          {/* Primary & secondary CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/panchayats"
              className="inline-flex items-center gap-2 rounded-lg bg-[#FFE083] hover:bg-[#F5D061] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#06283B] shadow-sm transition-colors"
            >
              <Compass className="h-4 w-4 text-[#06283B]" aria-hidden="true" />
              <span>{t("pages.explorePanchayats")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              to="/works"
              className="inline-flex items-center gap-2 rounded-lg border border-white/40 bg-[#052E40]/65 hover:bg-[#083F56]/85 px-4 py-2.5 text-xs sm:text-sm font-medium text-white backdrop-blur-sm transition-colors"
            >
              <HardHat className="h-4 w-4 text-[#9BE3DF]" aria-hidden="true" />
              <span>{t("pages.viewDevelopmentWorks")}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
