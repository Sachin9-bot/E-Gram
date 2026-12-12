import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { BlockAdminPage } from "../block_admin/BlockAdminPage";
import { SuperAdminPage } from "./SuperAdminPage";

function renderUi(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Verification workflow & Super Admin UI", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders review queue items and decision controls in BlockAdminPage", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/admin/blocks/") || url.includes("/admin/panchayats/")) {
        return Promise.resolve(new Response("[]", { status: 200 }));
      }
      if (url.includes("/admin/reviews/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              count: 1,
              next: null,
              previous: null,
              results: [
                {
                  id: "rev1",
                  decision: "pending",
                  decision_reason: "",
                  reviewer_username: null,
                  reviewed_at: null,
                  created_at: "2026-12-12T00:00:00Z",
                  submission: {
                    id: "sub1",
                    entity_type: "PUBLIC_FACILITY",
                    entity_id: "f1",
                    submitted_by_username: "demo_panchayat",
                    submitted_at: "2026-12-12T00:00:00Z",
                    submission_notes: "Initial ward facility",
                    current_status: "submitted",
                    proposed_visibility: "PUBLIC",
                    snapshot_data: { name_en: "Ward 4 Borewell" },
                  },
                },
              ],
            }),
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

    renderUi(<BlockAdminPage />);
    await waitFor(() => {
      expect(screen.getByText("Ward 4 Borewell")).toBeInTheDocument();
    });
    expect(screen.getByRole("button", { name: /^Approve$/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Request Correction/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Reject$/i })).toBeInTheDocument();
  });

  it("renders SuperAdminPage governance guard notice and role authority", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/admin/roles/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              {
                id: "r1",
                code: "PLATFORM_ADMIN",
                name: "Platform Super Admin",
                description: "",
                can_approve_records: false,
              },
            ]),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/admin/audit-logs/")) {
        return Promise.resolve(
          new Response(JSON.stringify({ count: 0, next: null, previous: null, results: [] }), {
            status: 200,
          }),
        );
      }
      return Promise.resolve(new Response("[]", { status: 200 }));
    });

    renderUi(<SuperAdminPage />);
    expect(
      screen.getByText(/Platform Super Admins cannot approve or publish government records/i),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("No Approval Rights")).toBeInTheDocument();
    });

    const csvTab = screen.getByRole("tab", { name: "CSV Import" });
    fireEvent.mouseDown(csvTab, { button: 0 });
    fireEvent.click(csvTab);
    expect(
      screen.getByText(/CSV Bulk Import \(Draft Records Only\)/i),
    ).toBeInTheDocument();
  });
});
