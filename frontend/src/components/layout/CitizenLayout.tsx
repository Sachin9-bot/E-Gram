import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { PrototypeBanner } from "@/components/common/PrototypeBanner";
import { useDemoMode } from "@/app/demoMode";
import { MobileBottomNav } from "./MobileBottomNav";
import { PublicFooter } from "./PublicFooter";
import { PublicHeader } from "./PublicHeader";

export function CitizenLayout() {
  const { t } = useTranslation();
  const { demoMode, toggleDemoMode } = useDemoMode();
  const queryClient = useQueryClient();
  const location = useLocation();

  useEffect(() => {
    if (!demoMode) {
      queryClient.removeQueries({
        predicate: (q) =>
          Array.isArray(q.queryKey) &&
          q.queryKey[0] === "public" &&
          (String(q.queryKey[2] ?? "").includes("include_demo=true") ||
            q.queryKey[2] === true),
      });
    }
  }, [demoMode, queryClient]);
  const isFullBleedPage =
    location.pathname === "/" ||
    location.pathname === "/blocks" ||
    location.pathname === "/panchayats" ||
    location.pathname === "/facilities" ||
    location.pathname === "/works" ||
    location.pathname === "/announcements" ||
    location.pathname === "/schemes" ||
    location.pathname === "/about";

  return (
    <div className="min-h-dvh-safe flex flex-col bg-[#F8FAFC] text-[#102438] pb-bottom-nav lg:pb-0">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-[#06283B] focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-white"
      >
        {t("common.skipToContent")}
      </a>
      <PrototypeBanner demoMode={demoMode} onToggleDemoMode={toggleDemoMode} />
      <PublicHeader demoMode={demoMode} />

      <main
        id="main-content"
        className={
          isFullBleedPage
            ? "flex-1 w-full min-w-0"
            : "flex-1 max-w-7xl w-full min-w-0 mx-auto px-3 sm:px-4 py-5 sm:py-8"
        }
      >
        <Outlet />
      </main>

      <PublicFooter />
      <MobileBottomNav demoMode={demoMode} onToggleDemoMode={toggleDemoMode} />
    </div>
  );
}
