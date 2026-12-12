import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { AdminWorkspacePage } from "../admin/AdminWorkspacePage";
import { BlockAdminPage } from "../block_admin/BlockAdminPage";
import { PanchayatAdminPage } from "./PanchayatAdminPage";

function renderAdmin(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Panchayat & Block administration portals", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders assigned Panchayat profile editor for Panchayat Operator", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/auth/me/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: "u1",
              username: "demo_panchayat",
              email: "op@egram.local",
              full_name: "Demo Operator",
              designation: "Secretary",
              roles: ["PANCHAYAT_OPERATOR"],
              jurisdictions: [],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/admin/panchayats/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: "vp1",
                lgd_code: "DEMO-VP-001",
                name_en: "Bargur Sample Panchayat A",
                name_ta: "",
                block_name_en: "Bargur",
                block_name_ta: "",
                overview_en: "Sample overview",
                overview_ta: "",
                office_address: "",
                latitude: null,
                longitude: null,
                official_portal_url: "",
                source: "src1",
                source_url_or_ref: "",
                source_name: "DEMO Seed",
                verification_status: "verified",
                visibility: "DEMO",
                last_updated_at: "2026-12-12T00:00:00Z",
                draft_count: 1,
                submitted_count: 0,
                verified_count: 2,
              },
            ]),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/admin/sources/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: "src1",
                name: "DEMO Seed",
                publisher: "Demo",
                source_type: "demo_seed",
                base_url: "",
                reuse_permitted: true,
              },
            ]),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/admin/attachments/")) {
        return Promise.resolve(new Response("[]", { status: 200 }));
      }
      return Promise.resolve(
        new Response(JSON.stringify({ count: 0, next: null, previous: null, results: [] }), {
          status: 200,
        }),
      );
    });

    renderAdmin(<PanchayatAdminPage />);
    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: /Bargur Sample Panchayat A \(DEMO-VP-001\)/i,
        }),
      ).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /Save Draft/i })).toBeInTheDocument();
    expect(screen.getByText(/Upload Document/i)).toBeInTheDocument();
  });

  it("renders Block overview coverage table with DEMO distinction and search filtering", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/admin/blocks/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: "b1",
                lgd_code: "DEMO-BLK-01",
                name_en: "Bargur",
                name_ta: "",
                headquarters_en: "Bargur",
                counts_verified: false,
                verification_status: "verified",
                visibility: "DEMO",
                panchayat_count: 2,
                verified_panchayat_count: 2,
                last_updated_at: "2026-12-12T00:00:00Z",
              },
            ]),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/admin/panchayats/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: "vp1",
                lgd_code: "DEMO-VP-001",
                name_en: "Bargur Sample Panchayat A",
                name_ta: "",
                block_name_en: "Bargur",
                block_name_ta: "",
                overview_en: "",
                overview_ta: "",
                office_address: "",
                latitude: null,
                longitude: null,
                official_portal_url: "",
                source: null,
                source_url_or_ref: "",
                source_name: null,
                verification_status: "verified",
                visibility: "DEMO",
                last_updated_at: "2026-12-12T00:00:00Z",
                draft_count: 1,
                submitted_count: 2,
                verified_count: 3,
              },
              {
                id: "vp2",
                lgd_code: "KDP-BLK-01-VP-002",
                name_en: "Achamangalam",
                name_ta: "",
                block_name_en: "Bargur",
                block_name_ta: "",
                overview_en: "",
                overview_ta: "",
                office_address: "",
                latitude: null,
                longitude: null,
                official_portal_url: "",
                source: null,
                source_url_or_ref: "",
                source_name: null,
                verification_status: "verified",
                visibility: "PUBLIC",
                last_updated_at: "2026-12-12T00:00:00Z",
                draft_count: 0,
                submitted_count: 0,
                verified_count: 5,
              },
            ]),
            { status: 200 },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ count: 0, next: null, previous: null, results: [] }), {
          status: 200,
        }),
      );
    });

    renderAdmin(<BlockAdminPage />);
    await waitFor(() => {
      expect(screen.getByText(/Bargur \(DEMO-BLK-01\)/i)).toBeInTheDocument();
    });
    expect(screen.getByText("Bargur Sample Panchayat A")).toBeInTheDocument();
    expect(screen.getByText("Achamangalam")).toBeInTheDocument();
    expect(screen.getAllByText("DEMO DATA").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole("button", { name: /Export/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Search Panchayat or Code/i), {
      target: { value: "Achamangalam" },
    });
    expect(screen.queryByText("Bargur Sample Panchayat A")).not.toBeInTheDocument();
    expect(screen.getByText("Achamangalam")).toBeInTheDocument();
  });

  it("renders AdminWorkspacePage summary cards from backend APIs with Not available fallback on error", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/auth/me/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: "u2",
              username: "demo_district",
              email: "district@egram.local",
              full_name: "Demo District Reviewer",
              designation: "District Reviewer (Demo)",
              roles: ["DISTRICT_REVIEWER"],
              jurisdictions: [
                {
                  id: "j1",
                  role_code: "DISTRICT_REVIEWER",
                  role_name: "District Reviewer",
                  can_approve_records: true,
                  scope_level: "DISTRICT",
                  target_id: "d1",
                  target_name: "Krishnagiri",
                },
              ],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/admin/reviews/")) {
        return Promise.resolve(
          new Response(JSON.stringify({ count: 4, next: null, previous: null, results: [] }), {
            status: 200,
          }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ error: { message: "Unavailable" } }), {
          status: 503,
        }),
      );
    });

    renderAdmin(<AdminWorkspacePage />);
    await waitFor(() => {
      expect(screen.getByText("District Reviewer")).toBeInTheDocument();
    });
    expect(screen.getByText("Approval Authority")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("4")).toBeInTheDocument();
    });
    expect(screen.getAllByText("Not available").length).toBeGreaterThanOrEqual(1);
  });
});
