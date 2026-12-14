import type { ReactNode } from "react";
import heroLandscapeImg from "@/assets/krishnagiri-hero-landscape.jpg";
import heroLandscapeWebp from "@/assets/krishnagiri-hero-landscape.webp";

interface AdminPageBannerProps {
  title: string;
  subtitle: string;
  actions?: ReactNode;
}

export function AdminPageBanner({
  title,
  subtitle,
  actions,
}: AdminPageBannerProps) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#DCE5EC] bg-gradient-to-r from-white via-[#F3FAFC] to-[#E5F4F9] shadow-soft">
      {/* Right-side softly masked rural landscape */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden md:block absolute inset-y-0 right-0 w-[44%] lg:w-[40%]"
      >
        <picture>
          <source srcSet={heroLandscapeWebp} type="image/webp" />
          <img
            src={heroLandscapeImg}
            alt=""
            className="h-full w-full object-cover object-[70%_58%] opacity-90"
            style={{
              WebkitMaskImage:
                "linear-gradient(to left, rgba(0,0,0,0.95) 35%, rgba(0,0,0,0.45) 72%, transparent 100%)",
              maskImage:
                "linear-gradient(to left, rgba(0,0,0,0.95) 35%, rgba(0,0,0,0.45) 72%, transparent 100%)",
            }}
          />
        </picture>
        <svg
          viewBox="0 0 600 40"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-5 w-full"
        >
          <path
            d="M 0 38 C 180 12, 380 28, 600 8 L 600 40 L 0 40 Z"
            fill="#087F80"
            fillOpacity="0.18"
          />
        </svg>
      </div>

      <div className="relative z-10 px-5 py-5 sm:px-6 sm:py-6 max-w-3xl space-y-2.5">
        <div className="h-1 w-10 rounded-full bg-[#199B6B]" aria-hidden="true" />
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#06283B] leading-snug">
          {title}
        </h1>
        <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
          {subtitle}
        </p>
        {actions && (
          <div className="pt-1.5 flex flex-wrap items-center gap-2.5 print:hidden">
            {actions}
          </div>
        )}
      </div>
    </section>
  );
}
