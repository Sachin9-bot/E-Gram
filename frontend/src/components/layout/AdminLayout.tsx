import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  Bell,
  ClipboardCheck,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreHorizontal,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { useCurrentUser, useLogout } from "@/api/auth";
import { useReviewQueue } from "@/api/governance";
import type { RoleCode } from "@/api/types";
import { PrototypeBanner } from "@/components/common/PrototypeBanner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/Sheet";
import { toggleLanguage } from "@/i18n";
import { BrandMark } from "./BrandMark";

interface AdminNavItem {
  to: string;
  labelKey: string;
  shortLabelKey?: string;
  icon: typeof LayoutDashboard;
  allowedRoles?: RoleCode[];
  end?: boolean;
}

const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    to: "/admin",
    labelKey: "adminNav.workspace",
    shortLabelKey: "mobileNav.workspace",
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: "/admin/panchayat",
    labelKey: "adminNav.panchayat",
    shortLabelKey: "mobileNav.records",
    icon: FileSpreadsheet,
    allowedRoles: ["PANCHAYAT_OPERATOR", "BLOCK_REVIEWER", "DISTRICT_REVIEWER"],
  },
  {
    to: "/admin/block",
    labelKey: "adminNav.block",
    shortLabelKey: "mobileNav.reviews",
    icon: ClipboardCheck,
    allowedRoles: ["BLOCK_REVIEWER", "DISTRICT_REVIEWER"],
  },
  {
    to: "/admin/district",
    labelKey: "adminNav.district",
    icon: BarChart3,
    allowedRoles: ["DISTRICT_REVIEWER"],
  },
  {
    to: "/admin/super",
    labelKey: "adminNav.super",
    icon: ShieldCheck,
    allowedRoles: ["PLATFORM_ADMIN"],
  },
];

export function AdminLayout() {
  const { t } = useTranslation();
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogout();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const userRoles = user?.roles ?? [];
  const canReview =
    userRoles.includes("BLOCK_REVIEWER") ||
    userRoles.includes("DISTRICT_REVIEWER");

  const pendingReviewsQuery = useReviewQueue("pending", {
    enabled: canReview,
  });
  const pendingCount = canReview ? (pendingReviewsQuery.data?.count ?? 0) : 0;

  const visibleItems = ADMIN_NAV_ITEMS.filter(
    (item) =>
      !item.allowedRoles ||
      item.allowedRoles.some((role) => userRoles.includes(role)),
  );

  const hasPanchayat = visibleItems.some((i) => i.to === "/admin/panchayat");
  const hasBlock = visibleItems.some((i) => i.to === "/admin/block");
  const isMoreRouteActive =
    location.pathname.startsWith("/admin/district") ||
    location.pathname.startsWith("/admin/super");

  const handleLogout = async () => {
    setDrawerOpen(false);
    setMoreOpen(false);
    await logoutMutation.mutateAsync();
    navigate("/admin/login");
  };

  const renderUserCard = () =>
    user && (
      <div className="rounded-xl border border-[#DCE5EC] bg-[#F4F9FC] p-3.5 flex items-start gap-3">
        <div className="h-9 w-9 rounded-full bg-[#E4F6F5] border border-[#BEE5E2] text-[#087F80] flex items-center justify-center shrink-0">
          <UserIcon className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0 text-xs space-y-0.5">
          <div className="font-bold text-[#06283B] truncate">
            {user.full_name}
          </div>
          <div className="text-[#64748B] truncate">
            {user.designation || user.username}
          </div>
          {userRoles.length > 0 && (
            <div className="text-[11px] font-medium text-[#334155] truncate">
              {userRoles.join(", ")}
            </div>
          )}
          {user.jurisdictions[0] && (
            <div className="pt-0.5 text-[#087F80] font-semibold truncate">
              {user.jurisdictions[0].scope_level}:{" "}
              {user.jurisdictions[0].target_name}
            </div>
          )}
        </div>
      </div>
    );

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Administration navigation" className="space-y-1">
      {visibleItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-[#004D60] text-white font-semibold shadow-sm"
                  : "text-[#334155] hover:bg-slate-50 hover:text-[#06283B]"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-white" : "text-[#64748B]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{t(item.labelKey)}</span>
                </span>
                {item.to === "/admin/block" && pendingCount > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-[#E7F6F5] text-[#004D60]"
                    }`}
                  >
                    {pendingCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh-safe flex flex-col bg-[#F4F8FB] text-[#102438] pb-bottom-nav lg:pb-0">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-[#06283B] focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-white"
      >
        {t("common.skipToContent")}
      </a>
      <PrototypeBanner demoMode />

      <header className="sticky top-0 z-30 border-b border-[#DCE5EC] bg-white/95 backdrop-blur-md h-[60px] sm:h-[68px] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 shadow-[0_1px_3px_rgba(6,40,59,0.04)] print:hidden">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Toggle admin sidebar"
                className="lg:hidden inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#DCE5EC] p-2 text-[#102438] hover:bg-slate-50 transition-colors"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-[#DCE5EC] pr-8">
                  <BrandMark className="h-9 w-9" />
                  <div className="min-w-0">
                    <SheetTitle className="font-bold text-[#06283B] text-sm truncate">
                      {t("brand.name")} Admin
                    </SheetTitle>
                    <SheetDescription className="text-xs text-[#64748B] truncate">
                      {t("brand.subtitle")}
                    </SheetDescription>
                  </div>
                </div>

                {renderUserCard()}
                {renderNavLinks(() => setDrawerOpen(false))}
              </div>

              <div className="pt-4 border-t border-[#DCE5EC] space-y-2">
                <NavLink
                  to="/"
                  onClick={() => setDrawerOpen(false)}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] px-3 py-2 text-xs font-semibold text-[#087F80] hover:bg-[#E7F6F5]"
                >
                  <span>{t("nav.citizenPortal")}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </NavLink>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  disabled={logoutMutation.isPending}
                  className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#004D60] px-3 py-2 text-xs font-semibold text-white hover:bg-[#087F80] disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("adminNav.signOut")}</span>
                </button>
              </div>
            </SheetContent>
          </Sheet>

          <NavLink to="/admin" className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <BrandMark className="h-9 w-9 sm:h-10 sm:w-10" />
            <div className="leading-tight min-w-0">
              <span className="font-bold text-[#06283B] text-[15px] sm:text-[17px] tracking-tight block truncate">
                {t("brand.name")} Admin
              </span>
              <p className="text-[10px] sm:text-[11px] font-medium text-[#64748B] truncate">
                {user?.jurisdictions[0]
                  ? `${user.jurisdictions[0].scope_level}: ${user.jurisdictions[0].target_name}`
                  : t("brand.subtitle")}
              </p>
            </div>
          </NavLink>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {userRoles.slice(0, 2).map((role) => (
            <span
              key={role}
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#102438]"
            >
              <UserIcon
                className="h-3.5 w-3.5 text-[#087F80]"
                aria-hidden="true"
              />
              <span>{role}</span>
            </span>
          ))}

          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex min-h-[44px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#102438] hover:bg-slate-50 transition-colors"
          >
            <Globe className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
            <span>{t("common.languageLabel")}</span>
          </button>

          <NavLink
            to="/"
            className="hidden sm:inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#087F80] hover:bg-[#E7F6F5] transition-colors"
          >
            <span>{t("nav.citizenPortal")}</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </NavLink>

          {canReview && (
            <NavLink
              to="/admin/block"
              aria-label={`Review queue notifications (${pendingCount} pending)`}
              className="relative inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 items-center justify-center rounded-lg border border-[#DCE5EC] bg-white p-2 text-[#102438] hover:bg-slate-50 transition-colors"
            >
              <Bell className="h-4 w-4 text-[#087F80]" aria-hidden="true" />
              {pendingCount > 0 && (
                <span className="absolute -right-1 -top-1 min-w-[16px] h-4 rounded-full bg-[#087F80] px-1 text-[10px] font-bold text-white flex items-center justify-center">
                  {pendingCount}
                </span>
              )}
            </NavLink>
          )}

          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={logoutMutation.isPending}
            aria-label={t("adminNav.signOut")}
            className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 items-center justify-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-white px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#102438] hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
            <span className="hidden sm:inline">{t("adminNav.signOut")}</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-w-0">
        {/* Desktop permanent sidebar */}
        <aside className="hidden lg:flex flex-col justify-between w-64 shrink-0 border-r border-[#DCE5EC] bg-white relative overflow-hidden print:hidden">
          <div className="p-4 space-y-5 relative z-10">
            {renderUserCard()}
            {renderNavLinks()}
          </div>

          {/* Subtle rural landscape motif at bottom of sidebar */}
          <svg
            viewBox="0 0 260 120"
            aria-hidden="true"
            className="w-full h-28 pointer-events-none select-none opacity-65 mt-auto"
          >
            <path
              d="M 0 80 C 45 55, 110 62, 165 78 C 205 64, 235 62, 260 72 L 260 120 L 0 120 Z"
              fill="#DDF1EC"
            />
            <path
              d="M 0 92 C 70 76, 150 84, 260 95 L 260 120 L 0 120 Z"
              fill="#BFE3D8"
            />
            <path
              d="M 38 92 V 68"
              stroke="#4B7B69"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="38" cy="60" r="14" fill="#6BB683" />
            <circle cx="28" cy="64" r="9" fill="#82C997" />
            <rect x="76" y="76" width="24" height="16" rx="1.5" fill="#F6FAFD" />
            <path d="M 73 77 L 88 67 L 103 77 Z" fill="#88A9A3" />
            <rect x="85" y="83" width="5" height="9" fill="#4B7B69" />
          </svg>
        </aside>

        <main
          id="admin-main-content"
          className="flex-1 min-w-0 p-3 sm:p-6 max-w-[1220px] w-full"
        >
          <Outlet />
        </main>
      </div>

      {/* Role-aware Admin Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile administration navigation"
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[#DCE5EC] bg-white/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(6,40,59,0.08)] pb-safe print:hidden"
      >
        <div
          className={`grid h-16 max-w-lg mx-auto px-1 ${
            hasPanchayat && hasBlock
              ? "grid-cols-4"
              : hasPanchayat || hasBlock
                ? "grid-cols-3"
                : "grid-cols-2"
          }`}
        >
          <NavLink
            to="/admin"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
                isActive ? "text-[#004D60]" : "text-[#64748B]"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full ${
                    isActive ? "bg-[#E7F6F5] text-[#087F80]" : ""
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="truncate max-w-full px-1">
                  {t("mobileNav.workspace")}
                </span>
              </>
            )}
          </NavLink>

          {hasPanchayat && (
            <NavLink
              to="/admin/panchayat"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  isActive ? "text-[#004D60]" : "text-[#64748B]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full ${
                      isActive ? "bg-[#E7F6F5] text-[#087F80]" : ""
                    }`}
                  >
                    <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="truncate max-w-full px-1">
                    {t("mobileNav.records")}
                  </span>
                </>
              )}
            </NavLink>
          )}

          {hasBlock && (
            <NavLink
              to="/admin/block"
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
                  isActive ? "text-[#004D60]" : "text-[#64748B]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`relative flex h-7 w-12 items-center justify-center rounded-full ${
                      isActive ? "bg-[#E7F6F5] text-[#087F80]" : ""
                    }`}
                  >
                    <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                    {pendingCount > 0 && (
                      <span className="absolute -top-0.5 right-1 min-w-[16px] h-4 rounded-full bg-[#087F80] px-1 text-[9px] font-bold text-white flex items-center justify-center">
                        {pendingCount}
                      </span>
                    )}
                  </span>
                  <span className="truncate max-w-full px-1">
                    {t("mobileNav.reviews")}
                  </span>
                </>
              )}
            </NavLink>
          )}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={`flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold transition-colors ${
              isMoreRouteActive || moreOpen ? "text-[#004D60]" : "text-[#64748B]"
            }`}
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full ${
                isMoreRouteActive || moreOpen
                  ? "bg-[#E7F6F5] text-[#087F80]"
                  : ""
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

      {/* Admin More Bottom Sheet */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="space-y-4">
          <div className="pr-8">
            <SheetTitle className="text-base font-bold text-[#06283B]">
              {t("brand.name")} Admin
            </SheetTitle>
            <SheetDescription className="text-xs text-[#64748B]">
              {user?.full_name} {userRoles.length ? `· ${userRoles.join(", ")}` : ""}
            </SheetDescription>
          </div>

          {renderNavLinks(() => setMoreOpen(false))}

          <div className="pt-2 border-t border-[#DCE5EC] space-y-2">
            <button
              type="button"
              onClick={() => {
                toggleLanguage();
                setMoreOpen(false);
              }}
              className="flex w-full min-h-[44px] items-center justify-between rounded-xl border border-[#DCE5EC] bg-[#FAFBFD] px-3.5 py-2.5 text-sm font-semibold text-[#102438]"
            >
              <span className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 text-[#087F80]" aria-hidden="true" />
                <span>Language / மொழி</span>
              </span>
              <span className="text-xs font-bold text-[#004D60]">
                {t("common.languageLabel")}
              </span>
            </button>

            <NavLink
              to="/"
              onClick={() => setMoreOpen(false)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#DCE5EC] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#087F80]"
            >
              <span>{t("nav.citizenPortal")}</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </NavLink>

            <button
              type="button"
              onClick={() => void handleLogout()}
              disabled={logoutMutation.isPending}
              className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#004D60] px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-[#087F80] disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>{t("adminNav.signOut")}</span>
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
