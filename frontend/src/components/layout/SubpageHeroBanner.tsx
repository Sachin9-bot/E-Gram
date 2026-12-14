import { Fragment } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Home, type LucideIcon } from "lucide-react";
import heroLandscapeImg from "@/assets/krishnagiri-hero-landscape.jpg";
import heroLandscapeWebp from "@/assets/krishnagiri-hero-landscape.webp";

export interface BreadcrumbCrumb {
  label: string;
  to?: string;
}

interface SubpageHeroBannerProps {
  title: string;
  subtitle: string;
  breadcrumbs: BreadcrumbCrumb[];
  icon?: LucideIcon;
  compact?: boolean;
}

export function SubpageHeroBanner({
  title,
  subtitle,
  breadcrumbs,
  icon: Icon,
  compact = false,
}: SubpageHeroBannerProps) {
  return (
    <section
      className={`relative overflow-hidden bg-[#042334] ${
        compact
          ? "min-h-[128px] sm:min-h-[170px]"
          : "min-h-[148px] sm:min-h-[210px]"
      }`}
    >
      {/* Right-side landscape photo */}
      <div className="absolute inset-0 lg:left-[32%] right-0 pointer-events-none">
        <picture>
          <source srcSet={heroLandscapeWebp} type="image/webp" />
          <img
            src={heroLandscapeImg}
            alt="Illustrative rural landscape of granite hills and green agricultural fields"
            className="h-full w-full object-cover object-[70%_42%]"
            loading="eager"
            decoding="async"
          />
        </picture>
        <div
          className="absolute inset-0 lg:hidden bg-gradient-to-b from-[#042334]/92 via-[#053549]/85 to-[#042334]/95"
          aria-hidden="true"
        />
      </div>

      {/* Desktop curved navy-to-teal layered SVG transition */}
      <svg
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="hidden lg:block absolute inset-0 h-full w-full pointer-events-none"
      >
        <defs>
          <linearGradient
            id="subpage-hero-navy-teal"
            x1="0"
            y1="0"
            x2="860"
            y2="220"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#041F31" />
            <stop offset="48%" stopColor="#05364C" />
            <stop offset="84%" stopColor="#075B69" />
            <stop offset="100%" stopColor="#09757D" />
          </linearGradient>
          <linearGradient
            id="subpage-hero-arc-halo"
            x1="680"
            y1="0"
            x2="920"
            y2="220"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#00A89D" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#087F80" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#004D60" stopOpacity="0.38" />
          </linearGradient>
        </defs>

        {/* Outer translucent curved teal rim */}
        <path
          d="M 0 0 L 790 0 C 895 70, 905 150, 775 220 L 0 220 Z"
          fill="url(#subpage-hero-arc-halo)"
        />

        {/* Primary deep navy-teal curved shape */}
        <path
          d="M 0 0 L 745 0 C 855 72, 860 152, 735 220 L 0 220 Z"
          fill="url(#subpage-hero-navy-teal)"
        />

        {/* Subtle inner arc accent */}
        <path
          d="M 0 125 C 210 80, 410 115, 620 220 L 0 220 Z"
          fill="#00A89D"
          fillOpacity="0.08"
        />
      </svg>

      {/* Banner content */}
      <div
        className={`relative z-10 max-w-[1360px] mx-auto px-3 sm:px-6 ${
          compact ? "pt-4 pb-6 sm:pt-6 sm:pb-8" : "pt-4 pb-12 sm:pt-6 sm:pb-[72px]"
        }`}
      >
        <nav aria-label="Breadcrumb" className="mb-2.5">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs text-slate-200/90">
            {breadcrumbs.map((crumb, index) => (
              <Fragment key={crumb.label + index}>
                {index > 0 && (
                  <ChevronRight
                    className="h-3.5 w-3.5 text-slate-300/75 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <li className="inline-flex items-center gap-1.5">
                  {index === 0 && (
                    <Home className="h-3.5 w-3.5 text-[#9BE3DF]" aria-hidden="true" />
                  )}
                  {crumb.to ? (
                    <Link
                      to={crumb.to}
                      className="hover:text-[#FFE083] hover:underline transition-colors"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-medium text-white">{crumb.label}</span>
                  )}
                </li>
              </Fragment>
            ))}
          </ol>
        </nav>

        <div className="flex items-start gap-3.5">
          {Icon && (
            <div className="hidden sm:flex h-12 w-12 rounded-xl border border-[#2C8B94]/50 bg-[#0B4F5F]/80 items-center justify-center shrink-0 mt-0.5 backdrop-blur-sm">
              <Icon className="h-6 w-6 text-[#9BE3DF]" aria-hidden="true" />
            </div>
          )}
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight text-white leading-tight">
              {title}
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-200/95 leading-relaxed max-w-2xl">
              {subtitle}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
