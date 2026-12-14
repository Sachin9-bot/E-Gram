import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { DemoModeProvider } from "@/app/DemoModeContext";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { InstallAppCard } from "./InstallAppCard";
import { PwaContext, type PwaContextValue } from "./context";
import { PwaStatusBanners } from "./PwaStatusBanners";

function renderWithPwa(
  ui: React.ReactNode,
  overrides: Partial<PwaContextValue> = {},
  initialRoute = "/",
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const value: PwaContextValue = {
    isOnline: true,
    isStandalone: false,
    isIos: false,
    canPromptInstall: false,
    installGuidanceOpen: false,
    setInstallGuidanceOpen: vi.fn(),
    promptInstall: vi.fn().mockResolvedValue("guidance"),
    needRefresh: false,
    dismissUpdate: vi.fn(),
    applyUpdate: vi.fn().mockResolvedValue(undefined),
    lastSyncAt: null,
    hasUnsavedChanges: false,
    setHasUnsavedChanges: vi.fn(),
    ...overrides,
  };
  return render(
    <QueryClientProvider client={client}>
      <DemoModeProvider>
        <PwaContext.Provider value={value}>
          <MemoryRouter initialEntries={[initialRoute]}>{ui}</MemoryRouter>
        </PwaContext.Provider>
      </DemoModeProvider>
    </QueryClientProvider>,
  );
}

describe("Mobile navigation and PWA experience", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Citizen MobileBottomNav with Explore and More sheets", () => {
    renderWithPwa(<MobileBottomNav demoMode onToggleDemoMode={vi.fn()} />);

    expect(screen.getByRole("link", { name: "Home" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Notices" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Explore" }));
    expect(screen.getByText("Explore Krishnagiri")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Blocks/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Panchayats/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Facilities/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Works/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close panel" }));
    fireEvent.click(screen.getByRole("button", { name: "More" }));
    expect(screen.getByText("More & Settings")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Administration Portal/i })).toBeInTheDocument();
  });

  it("renders offline status banner, update prompt with unsaved warning, and iOS install dialog", () => {
    const applyUpdate = vi.fn().mockResolvedValue(undefined);
    const setInstallGuidanceOpen = vi.fn();
    const { rerender } = renderWithPwa(
      <>
        <PwaStatusBanners />
        <InstallAppCard />
      </>,
      {
        isOnline: false,
        isIos: true,
        needRefresh: true,
        hasUnsavedChanges: true,
        lastSyncAt: "2026-12-14T10:00:00Z",
        installGuidanceOpen: false,
        setInstallGuidanceOpen,
        applyUpdate,
      },
    );

    expect(screen.getByText(/You are offline/i)).toBeInTheDocument();
    expect(screen.getByText(/Cached data/i)).toBeInTheDocument();
    expect(screen.getByText(/A new version of E Gram is available/i)).toBeInTheDocument();
    expect(screen.getByText(/You have unsaved form edits/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Update Now" }));
    expect(applyUpdate).toHaveBeenCalledTimes(1);

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    rerender(
      <QueryClientProvider client={client}>
        <DemoModeProvider>
          <PwaContext.Provider
            value={{
              isOnline: false,
              isStandalone: false,
              isIos: true,
              canPromptInstall: false,
              installGuidanceOpen: true,
              setInstallGuidanceOpen,
              promptInstall: vi.fn().mockResolvedValue("guidance"),
              needRefresh: false,
              dismissUpdate: vi.fn(),
              applyUpdate,
              lastSyncAt: "2026-12-14T10:00:00Z",
              hasUnsavedChanges: false,
              setHasUnsavedChanges: vi.fn(),
            }}
          >
            <MemoryRouter>
              <PwaStatusBanners />
            </MemoryRouter>
          </PwaContext.Provider>
        </DemoModeProvider>
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole("heading", { name: /Install on iPhone or iPad/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Add to Home Screen/i)).toBeInTheDocument();
  });

  it("respects role permissions in AdminLayout mobile bottom nav", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/auth/me/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: "u-super",
              username: "demo_superadmin",
              email: "super@egram.local",
              full_name: "Platform Admin",
              designation: "Super Admin",
              roles: ["PLATFORM_ADMIN"],
              jurisdictions: [],
            }),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(new Response("{}", { status: 200 }));
    });

    renderWithPwa(
      <Routes>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<div>Workspace Body</div>} />
        </Route>
      </Routes>,
      {},
      "/admin",
    );

    await waitFor(() => {
      expect(screen.getByText("Workspace Body")).toBeInTheDocument();
    });

    const mobileNav = screen.getByRole("navigation", {
      name: "Mobile administration navigation",
    });
    expect(mobileNav).toHaveTextContent("Workspace");
    expect(mobileNav).toHaveTextContent("More");
    expect(mobileNav).not.toHaveTextContent("Records");
    expect(mobileNav).not.toHaveTextContent("Reviews");
  });
});
