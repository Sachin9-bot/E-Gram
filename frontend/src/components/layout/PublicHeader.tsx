import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Download, Globe, Lock, Menu } from "lucide-react";
import { DemoBadge } from "@/components/common/DemoBadge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/Sheet";
import { toggleLanguage } from "@/i18n";
import { usePwa } from "@/pwa/context";
import { BrandMark } from "./BrandMark";
import { CITIZEN_NAV_ITEMS } from "./citizenNavItems";
import { PublicNavigation } from "./PublicNavigation";

interface PublicHeaderProps {
  demoMode: boolean;
}

export function PublicHeader({ demoMode }: PublicHeaderProps) {
  const { t } = useTranslation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isStandalone, promptInstall } = usePwa();

  return (
    <header className="sticky top-0 z-30 border-b border-[#DCE5EC] bg-white/95 backdrop-blur-md shadow-[0_1px_3px_rgba(6,40,59,0.04)]">
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 h-[60px] sm:h-[68px] flex items-center justify-between gap-2 sm:gap-3">
        <NavLink
          to="/"
          className="flex items-center gap-2 sm:gap-2.5 min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087F80]"
        >
          <BrandMark className="h-9 w-9 sm:h-10 sm:w-10 shrink-0" />
          <div className="leading-tight min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-bold text-[#06283B] text-[15px] sm:text-[18px] tracking-tight truncate">
                {t("brand.name")}
              </span>
              {demoMode && <DemoBadge className="xl:hidden hidden sm:inline-flex" />}
            </div>
            <p className="text-[10px] sm:text-[11px] font-medium text-[#64748B] truncate">
              {t("brand.subtitle")}
            </p>
          </div>
        </NavLink>

        <PublicNavigation />

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-white px-2.5 sm:px-3 py-1.5 text-xs sm:text-[13px] font-medium text-[#102438] hover:bg-slate-50 hover:border-slate-300 transition-colors"
          >
            <Globe className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
            <span>{t("common.languageLabel")}</span>
          </button>

          <NavLink
            to="/admin/login"
            className="hidden sm:inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-lg bg-[#004D60] px-3.5 py-1.5 text-xs sm:text-[13px] font-semibold text-white hover:bg-[#003B4A] shadow-sm transition-colors"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("nav.adminLogin")}</span>
          </NavLink>

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Toggle navigation menu"
                className="xl:hidden inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#DCE5EC] p-2 text-[#102438] hover:bg-slate-100 transition-colors"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent>
              <div className="flex items-center gap-2.5 pb-4 border-b border-[#DCE5EC] pr-8">
                <BrandMark className="h-9 w-9" />
                <div className="min-w-0">
                  <SheetTitle className="font-bold text-[#06283B] text-sm truncate">
                    {t("brand.name")}
                  </SheetTitle>
                  <SheetDescription className="text-xs text-[#64748B] truncate">
                    {t("brand.subtitle")}
                  </SheetDescription>
                </div>
              </div>
              <nav
                aria-label="Citizen mobile navigation"
                className="mt-4 space-y-1"
              >
                {CITIZEN_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                          isActive
                            ? "bg-[#E7F6F5] text-[#004D60] font-semibold"
                            : "text-slate-700 hover:bg-slate-50"
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 text-[#087F80]" aria-hidden="true" />
                      <span>{t(item.key)}</span>
                    </NavLink>
                  );
                })}
                {!isStandalone && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void promptInstall();
                    }}
                    className="mt-2 flex w-full min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#BEE5E2] bg-[#E7F6F5] px-3 py-2.5 text-sm font-semibold text-[#004D60]"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>{t("pwa.installButton")}</span>
                  </button>
                )}
                <NavLink
                  to="/admin/login"
                  onClick={() => setMobileOpen(false)}
                  className="mt-3 flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#004D60] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#003B4A]"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>{t("nav.adminLogin")}</span>
                </NavLink>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
