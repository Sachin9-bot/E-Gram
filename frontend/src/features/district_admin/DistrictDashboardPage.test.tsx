import "@testing-library/jest-dom";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { DistrictDashboardPage } from "./DistrictDashboardPage";

beforeAll(() => {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe("DistrictDashboardPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders DB-computed metrics, disclaimer, export link, and stale records", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/admin/blocks/")) {
        return Promise.resolve(new Response("[]", { status: 200 }));
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            generated_at: "2026-12-12T06:00:00Z",
            stale_threshold_days: 90,
            disclaimer:
              "Independent demonstration prototype. Missing data means 'not available'.",
            totals: {
              blocks_total: 10,
              blocks_verified_public: 0,
              blocks_demo: 10,
              panchayats_total: 12,
              panchayats_verified_public: 0,
              panchayats_demo: 12,
              facilities_total: 1,
              facilities_verified: 1,
              works_total: 1,
              works_verified: 1,
              announcements_total: 1,
              announcements_verified: 1,
              pending_reviews_count: 2,
              stale_records_count: 1,
            },
            block_summaries: [
              {
                block_id: "b1",
                lgd_code: "DEMO-BLK-01",
                name_en: "Bargur",
                name_ta: "",
                visibility: "DEMO",
                panchayats_total: 2,
                panchayats_verified: 2,
                panchayats_with_overview: 2,
                facilities_verified: 1,
                works_verified: 1,
                announcements_verified: 1,
                stale_panchayats: 0,
              },
            ],
            stale_records: [
              {
                entity_type: "VILLAGE_PANCHAYAT",
                id: "vp9",
                title: "Stale Sample VP",
                panchayat_name: "Stale Sample VP",
                block_name: "Hosur",
                verification_status: "draft",
                visibility: "DEMO",
                source_name: "DEMO Seed",
                last_updated_at: "2026-01-01T00:00:00Z",
              },
            ],
            source_coverage: [
              {
                id: "s1",
                name: "DEMO Seed Dataset",
                source_type: "demo_seed",
                reuse_permitted: true,
                record_count: 15,
              },
            ],
          }),
          { status: 200 },
        ),
      );
    });

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <DistrictDashboardPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Independent demonstration prototype/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/Bargur \(DEMO-BLK-01\)/i)).toBeInTheDocument();
    expect(screen.getByText("Stale Sample VP")).toBeInTheDocument();
    expect(screen.getByText("DEMO Seed Dataset")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Export CSV Report/i }),
    ).toHaveAttribute("href", expect.stringContaining("/admin/dashboard/export/"));
  });
});
