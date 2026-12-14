import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Bell,
  Building,
  Building2,
  Compass,
  Download,
  FileText,
  Globe,
  HardHat,
  Home,
  Info,
  Landmark,
  Lock,
  MoreHorizontal,
  Smartphone,
} from "lucide-react";
import { DemoBadge } from "@/components/common/DemoBadge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/Sheet";
import { toggleLanguage } from "@/i18n";
import { usePwa } from "@/pwa/context";

interface MobileBottomNavProps {
  demoMode: boolean;
  onToggleDemoMode?: () => void;
}

export function MobileBottomNav({
  demoMode,
  onToggleDemoMode,
}: MobileBottomNavProps) {
  const { t } = useTranslation();
  const location = useLocation();
  const [exploreOpen, setExploreOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const { isStandalone, canPromptInstall, promptInstall } = usePwa();

  const isExploreActive =
    location.pathname.startsWith("/blocks") ||
    location.pathname.startsWith("/panchayats") ||
    location.pathname.startsWith("/facilities") ||
    location.pathname.startsWith("/works");

  const isMoreActive =
    location.pathname.startsWith("/schemes") ||
    location.pathname.startsWith("/about");

  const exploreLinks = [
    {
      to: "/blocks",
      label: t("nav.blocks"),
      desc: t("directory.blockDirectoryTitle"),
      icon: Building2,
    },
    {
      to: "/panchayats",
      label: t("nav.panchayats"),
      desc: t("directory.panchayatDirectoryTitle"),
      icon: Landmark,
    },
    {
      to: "/facilities",
      label: t("nav.facilities"),
      desc: t("civic.facilitiesTitle"),
      icon: Building,
    },
    {
      to: "/works",
      label: t("nav.works"),
      desc: t("civic.worksTitle"),
      icon: HardHat,
    },
  ];

  return (
    <>
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE5EC] bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(6,40,59,0.08)] pb-safe print:hidden"
      >
        <div className="grid grid-cols-4 h-16 max-w-lg mx-auto px-1">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
                isActive
                  ? "text-[#004D60]"
                  : "text-[#64748B] hover:text-[#06283B]"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    isActive ? "bg-[#E7F6F5] text-[#087F80]" : ""
                  }`}
                >
                  <Home className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="truncate max-w-full px-1">
                  {t("mobileNav.home")}
                </span>
              </>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              setExploreOpen(true);
            }}
            aria-expanded={exploreOpen}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
              isExploreActive || exploreOpen
                ? "text-[#004D60]"
                : "text-[#64748B] hover:text-[#06283B]"
            }`}
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                isExploreActive || exploreOpen ? "bg-[#E7F6F5] text-[#087F80]" : ""
              }`}
            >
              <Compass className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="truncate max-w-full px-1">
              {t("mobileNav.explore")}
            </span>
          </button>

          <NavLink
            to="/announcements"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
                isActive
                  ? "text-[#004D60]"
                  : "text-[#64748B] hover:text-[#06283B]"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    isActive ? "bg-[#E7F6F5] text-[#087F80]" : ""
                  }`}
                >
                  <Bell className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="truncate max-w-full px-1">
                  {t("mobileNav.notices")}
                </span>
              </>
            )}
          </NavLink>

          <button
            type="button"
            onClick={() => {
              setExploreOpen(false);
              setMoreOpen(true);
            }}
            aria-expanded={moreOpen}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
              isMoreActive || moreOpen
                ? "text-[#004D60]"
                : "text-[#64748B] hover:text-[#06283B]"
            }`}
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                isMoreActive || moreOpen ? "bg-[#E7F6F5] text-[#087F80]" : ""
              }`}
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="truncate max-w-full px-1">
              {t("mobileNav.more")}
            </span>
          </button>
        </div>
      </nav>

      {/* Explore Bottom Sheet */}
      <Sheet open={exploreOpen} onOpenChange={setExploreOpen}>
        <SheetContent side="bottom" className="space-y-4">
          <div className="pr-8">
            <SheetTitle className="text-base font-bold text-[#06283B]">
              {t("mobileNav.exploreTitle")}
            </SheetTitle>
            <SheetDescription className="text-xs text-[#64748B] mt-0.5">
              {t("mobileNav.exploreSubtitle")}
            </SheetDescription>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {exploreLinks.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setExploreOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl border p-3.5 min-h-[56px] transition-colors ${
                      isActive
                        ? "border-[#087F80] bg-[#E7F6F5] text-[#004D60]"
                        : "border-[#DCE5EC] bg-[#FAFBFD] text-[#102438] hover:border-[#087F80]"
                    }`
                  }
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-[#DCE5EC] text-[#087F80] shrink-0">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#06283B] truncate">
                      {item.label}
                    </div>
                    <div className="text-xs text-[#64748B] truncate">
                      {item.desc}
                    </div>
                  </div>
                </NavLink>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>

      {/* More Bottom Sheet */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="space-y-4">
          <div className="flex items-start justify-between gap-2 pr-8">
            <div>
              <SheetTitle className="text-base font-bold text-[#06283B]">
                {t("mobileNav.moreTitle")}
              </SheetTitle>
              <SheetDescription className="text-xs text-[#64748B] mt-0.5">
                {t("mobileNav.moreSubtitle")}
              </SheetDescription>
            </div>
            {demoMode && <DemoBadge />}
          </div>

          <div className="space-y-2">
            <NavLink
              to="/schemes"
              onClick={() => setMoreOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl border px-3.5 py-3 min-h-[48px] text-sm font-semibold transition-colors ${
                  isActive
                    ? "border-[#087F80] bg-[#E7F6F5] text-[#004D60]"
                    : "border-[#DCE5EC] bg-[#FAFBFD] text-[#102438]"
                }`
              }
            >
              <FileText className="h-4 w-4 text-[#087F80] shrink-0" aria-hidden="true" />
              <span>{t("nav.schemes")}</span>
            </NavLink>

            <NavLink
              to="/about"
              onClick={() => setMoreOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl border px-3.5 py-3 min-h-[48px] text-sm font-semibold transition-colors ${
                  isActive
                    ? "border-[#087F80] bg-[#E7F6F5] text-[#004D60]"
                    : "border-[#DCE5EC] bg-[#FAFBFD] text-[#102438]"
                }`
              }
            >
              <Info className="h-4 w-4 text-[#087F80] shrink-0" aria-hidden="true" />
              <span>{t("nav.about")}</span>
            </NavLink>

            <button
              type="button"
              onClick={() => {
                toggleLanguage();
                setMoreOpen(false);
              }}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] px-3.5 py-3 min-h-[48px] text-sm font-semibold text-[#102438]"
            >
              <span className="flex items-center gap-3">
                <Globe className="h-4 w-4 text-[#087F80] shrink-0" aria-hidden="true" />
                <span>Language / மொழி</span>
              </span>
              <span className="rounded-lg bg-white border border-[#DCE5EC] px-2.5 py-1 text-xs font-bold text-[#004D60]">
                {t("common.languageLabel")}
              </span>
            </button>

            {onToggleDemoMode && (
              <button
                type="button"
                onClick={onToggleDemoMode}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] px-3.5 py-3 min-h-[48px] text-sm font-semibold text-[#102438]"
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      demoMode ? "bg-[#60B5F7]" : "bg-emerald-500"
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {demoMode ? t("prototype.demoModeOn") : t("prototype.demoModeOff")}
                  </span>
                </span>
                <span className="text-xs font-medium text-[#64748B]">Toggle</span>
              </button>
            )}

            {!isStandalone && (
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  void promptInstall();
                }}
                className="flex w-full items-center gap-3 rounded-xl border border-[#BEE5E2] bg-[#E7F6F5] px-3.5 py-3 min-h-[48px] text-sm font-semibold text-[#004D60]"
              >
                {canPromptInstall ? (
                  <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{t("pwa.installButton")}</span>
              </button>
            )}

            <NavLink
              to="/admin/login"
              onClick={() => setMoreOpen(false)}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#004D60] hover:bg-[#087F80] px-4 py-3 min-h-[48px] text-sm font-semibold text-white transition-colors"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>{t("nav.adminLogin")}</span>
            </NavLink>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
