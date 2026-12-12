import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { DemoModeProvider } from "@/app/DemoModeContext";
import { BlocksPage } from "./BlocksPage";
import { PanchayatProfilePage } from "./PanchayatProfilePage";
import { PanchayatsPage } from "./PanchayatsPage";

function renderWithProviders(ui: React.ReactNode, initialEntry = "/") {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <DemoModeProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/blocks" element={ui} />
            <Route path="/panchayats" element={ui} />
            <Route path="/panchayats/:id" element={ui} />
            <Route path="*" element={ui} />
          </Routes>
        </MemoryRouter>
      </DemoModeProvider>
    </QueryClientProvider>,
  );
}

describe("Citizen directory and profile pages", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders blocks with awaiting verification notice when counts_verified is false", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(() =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            count: 1,
            next: null,
            previous: null,
            results: [
              {
                id: "b1",
                lgd_code: "DEMO-BLK-01",
                name_en: "Bargur",
                name_ta: "பர்கூர்",
                headquarters_en: "Bargur",
                headquarters_ta: "பர்கூர்",
                expected_panchayat_count: null,
                counts_verified: false,
                panchayat_count: 2,
                verification_status: "verified",
                visibility: "DEMO",
                source_name: "DEMO Seed Dataset",
                source_type: "demo_seed",
                source_url: null,
                retrieved_at: "2026-12-12T00:00:00Z",
                last_updated_at: "2026-12-12T00:00:00Z",
              },
            ],
          }),
          { status: 200 },
        ),
      ),
    );

    renderWithProviders(<BlocksPage />, "/blocks");

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Bargur" })).toBeInTheDocument();
    });
    expect(screen.getByText("DEMO DATA")).toBeInTheDocument();
    expect(screen.getAllByText("Awaiting verification").length).toBeGreaterThanOrEqual(1);
  });

  it("supports Grid, List, and Map views and renders real verified counts in Block Directory", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/public/meta/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              district_name_en: "Krishnagiri",
              district_name_ta: "கிருஷ்ணகிரி",
              district_lgd_code: "577",
              counts_verified: true,
              verified_public_blocks: 10,
              verified_public_panchayats: 332,
              demo_blocks: 0,
              demo_panchayats: 0,
              demo_mode_enabled: true,
              stale_record_days: 90,
              prototype_disclaimer: "Independent prototype",
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/public/blocks/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              count: 2,
              next: null,
              previous: null,
              results: [
                {
                  id: "b1",
                  lgd_code: "KDP-BLK-01",
                  name_en: "Bargur",
                  name_ta: "பர்கூர்",
                  headquarters_en: "Bargur",
                  headquarters_ta: "பர்கூர்",
                  expected_panchayat_count: 36,
                  counts_verified: true,
                  panchayat_count: 36,
                  verification_status: "verified",
                  visibility: "PUBLIC",
                  source_name: "TNRD",
                  source_type: "official_portal",
                  source_url: "https://tnrd.tn.gov.in/",
                  retrieved_at: "2026-12-12T00:00:00Z",
                  last_updated_at: "2026-12-12T00:00:00Z",
                },
                {
                  id: "b2",
                  lgd_code: "KDP-BLK-02",
                  name_en: "Hosur",
                  name_ta: "ஓசூர்",
                  headquarters_en: "Hosur",
                  headquarters_ta: "ஓசூர்",
                  expected_panchayat_count: 26,
                  counts_verified: true,
                  panchayat_count: 26,
                  verification_status: "verified",
                  visibility: "PUBLIC",
                  source_name: "TNRD",
                  source_type: "official_portal",
                  source_url: "https://tnrd.tn.gov.in/",
                  retrieved_at: "2026-12-12T00:00:00Z",
                  last_updated_at: "2026-12-12T00:00:00Z",
                },
              ],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/public/facilities/")) {
        return Promise.resolve(
          new Response(JSON.stringify({ count: 19, next: null, previous: null, results: [] }), {
            status: 200,
          }),
        );
      }
      if (url.includes("/public/works/")) {
        return Promise.resolve(
          new Response(JSON.stringify({ count: 13, next: null, previous: null, results: [] }), {
            status: 200,
          }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ count: 0, next: null, previous: null, results: [] }), {
          status: 200,
        }),
      );
    });

    renderWithProviders(<BlocksPage />, "/blocks");

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Bargur" })).toBeInTheDocument();
      expect(screen.getByText("332")).toBeInTheDocument();
    });

    expect(screen.getByText("19")).toBeInTheDocument();
    expect(screen.getByText("13")).toBeInTheDocument();
    expect(screen.getByText("36")).toBeInTheDocument();
    expect(screen.getByText("26")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /List/i }));
    expect(screen.getAllByText(/Retrieved:/i).length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole("button", { name: /Map/i }));
    expect(
      screen.getByRole("heading", { name: /Krishnagiri Development Blocks Map/i }),
    ).toBeInTheDocument();
  });

  it("renders panchayat directory items and profile fallback when coordinates are missing", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/public/blocks/")) {
        return Promise.resolve(
          new Response(JSON.stringify({ count: 0, next: null, previous: null, results: [] }), {
            status: 200,
          }),
        );
      }
      if (url.includes("/public/panchayats/vp1/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: "vp1",
              lgd_code: "DEMO-VP-001",
              name_en: "Bargur Sample Panchayat A",
              name_ta: "பர்கூர் மாதிரி ஊராட்சி அ",
              block_id: "b1",
              block_name_en: "Bargur",
              block_name_ta: "பர்கூர்",
              block_lgd_code: "DEMO-BLK-01",
              district_name_en: "Krishnagiri",
              district_name_ta: "கிருஷ்ணகிரி",
              overview_en: "",
              overview_ta: "",
              office_address: "",
              latitude: null,
              longitude: null,
              official_portal_url: "",
              verification_status: "verified",
              visibility: "DEMO",
              is_stale: false,
              source_name: "DEMO Seed Dataset",
              source_type: "demo_seed",
              source_url: null,
              source_published_at: null,
              retrieved_at: "2026-12-12T00:00:00Z",
              last_updated_at: "2026-12-12T00:00:00Z",
              verified_at: "2026-12-12T00:00:00Z",
              verified_facilities_count: 1,
              verified_works_count: 1,
              verified_announcements_count: 1,
            }),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            count: 1,
            next: null,
            previous: null,
            results: [
              {
                id: "vp1",
                lgd_code: "DEMO-VP-001",
                name_en: "Bargur Sample Panchayat A",
                name_ta: "பர்கூர் மாதிரி ஊராட்சி அ",
                block_id: "b1",
                block_name_en: "Bargur",
                block_name_ta: "பர்கூர்",
                block_lgd_code: "DEMO-BLK-01",
                verification_status: "verified",
                visibility: "DEMO",
                is_stale: false,
                source_name: "DEMO Seed Dataset",
                source_type: "demo_seed",
                source_url: null,
                retrieved_at: "2026-12-12T00:00:00Z",
                last_updated_at: "2026-12-12T00:00:00Z",
              },
            ],
          }),
          { status: 200 },
        ),
      );
    });

    renderWithProviders(<PanchayatsPage />, "/panchayats");
    await waitFor(() => {
      expect(screen.getByText("Bargur Sample Panchayat A")).toBeInTheDocument();
    });
    expect(screen.getByText("Recently updated")).toBeInTheDocument();

    renderWithProviders(<PanchayatProfilePage />, "/panchayats/vp1");
    await waitFor(() => {
      expect(
        screen.getByText(/Verified coordinates are not available/i),
      ).toBeInTheDocument();
    });
    expect(screen.getAllByText("Awaiting verification").length).toBeGreaterThanOrEqual(1);
  });

  it("renders numbered pagination, District Overview stats, and Grid/List/Map views on PanchayatsPage", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/public/meta/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              district_name_en: "Krishnagiri",
              district_name_ta: "கிருஷ்ணகிரி",
              district_lgd_code: "577",
              counts_verified: true,
              verified_public_blocks: 10,
              verified_public_panchayats: 332,
              demo_blocks: 0,
              demo_panchayats: 0,
              demo_mode_enabled: true,
              stale_record_days: 90,
              prototype_disclaimer: "Independent prototype",
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/public/facilities/")) {
        return Promise.resolve(
          new Response(JSON.stringify({ count: 19, next: null, previous: null, results: [] }), {
            status: 200,
          }),
        );
      }
      if (url.includes("/public/works/")) {
        return Promise.resolve(
          new Response(JSON.stringify({ count: 13, next: null, previous: null, results: [] }), {
            status: 200,
          }),
        );
      }
      if (url.includes("/public/blocks/")) {
        return Promise.resolve(
          new Response(JSON.stringify({ count: 0, next: null, previous: null, results: [] }), {
            status: 200,
          }),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            count: 332,
            next: "/api/v1/public/panchayats/?page=2",
            previous: null,
            results: [
              {
                id: "vp-settipalli",
                lgd_code: "KDP-BLK-07-VP-001",
                name_en: "A. Settipalli",
                name_ta: "ஏ. செட்டிப்பள்ளி",
                block_id: "b7",
                block_name_en: "Shoolagiri",
                block_name_ta: "சூளகிரி",
                block_lgd_code: "KDP-BLK-07",
                verification_status: "verified",
                visibility: "PUBLIC",
                is_stale: false,
                source_name: "Krishnagiri District Administration (krishnagiri.nic.in)",
                source_type: "official_portal",
                source_url: "https://krishnagiri.nic.in/",
                retrieved_at: "2026-12-12T00:00:00Z",
                last_updated_at: "2026-12-12T00:00:00Z",
              },
            ],
          }),
          { status: 200 },
        ),
      );
    });

    renderWithProviders(<PanchayatsPage />, "/panchayats");

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "A. Settipalli" })).toBeInTheDocument();
    });

    expect(screen.getByText("332")).toBeInTheDocument();
    expect(screen.getByText(/Page 1 of 17/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "17" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /List/i }));
    expect(screen.getByRole("link", { name: /View Panchayat Profile/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Map/i }));
    expect(
      screen.getByRole("heading", { name: /Krishnagiri District & Block Map/i }),
    ).toBeInTheDocument();
  });
});
