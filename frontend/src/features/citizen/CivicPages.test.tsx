import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { DemoModeProvider } from "@/app/DemoModeContext";
import { AboutPolicyPage } from "./AboutPolicyPage";
import { AnnouncementsPage } from "./AnnouncementsPage";
import { FacilitiesPage } from "./FacilitiesPage";
import { SchemesPage } from "./SchemesPage";
import { WorksPage } from "./WorksPage";

function renderWithProviders(ui: React.ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <DemoModeProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </DemoModeProvider>
    </QueryClientProvider>,
  );
}

describe("Citizen civic explorer pages", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders facilities and works with Not available fallback when amount is null", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/public/facility-categories/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              { id: "c1", slug: "water-supply", name_en: "Water Supply", name_ta: "", icon_name: "droplets", display_order: 1 },
            ]),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/public/blocks/")) {
        return Promise.resolve(
          new Response(JSON.stringify({ count: 0, next: null, previous: null, results: [] }), {
            status: 200,
          }),
        );
      }
      if (url.includes("/public/facilities/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              count: 1,
              next: null,
              previous: null,
              results: [
                {
                  id: "f1",
                  panchayat_id: "vp1",
                  panchayat_name_en: "Bargur Sample A",
                  panchayat_name_ta: "",
                  block_name_en: "Bargur",
                  block_name_ta: "",
                  category_slug: "water-supply",
                  category_name_en: "Water Supply",
                  category_name_ta: "",
                  name_en: "DEMO Overhead Water Tank",
                  name_ta: "",
                  description_en: "",
                  description_ta: "",
                  operational_status: "not_available",
                  location_text: "",
                  verification_status: "verified",
                  visibility: "DEMO",
                  source_name: "DEMO Seed",
                  source_url: null,
                  retrieved_at: "2026-12-12T00:00:00Z",
                  last_updated_at: "2026-12-12T00:00:00Z",
                  attachments: [],
                },
              ],
            }),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/public/works/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              count: 1,
              next: null,
              previous: null,
              results: [
                {
                  id: "w1",
                  panchayat_id: "vp1",
                  panchayat_name_en: "Bargur Sample A",
                  panchayat_name_ta: "",
                  block_name_en: "Bargur",
                  block_name_ta: "",
                  work_code: "DEMO-WRK-001",
                  title_en: "DEMO Road Work",
                  title_ta: "",
                  category: "Roads",
                  financial_year: "2026-27",
                  work_status: "planned",
                  sanctioned_amount_inr: null,
                  scheme_name: "",
                  start_date: null,
                  completion_date: null,
                  verification_status: "verified",
                  visibility: "DEMO",
                  source_name: "DEMO Seed",
                  source_url: null,
                  retrieved_at: "2026-12-12T00:00:00Z",
                  last_updated_at: "2026-12-12T00:00:00Z",
                  attachments: [],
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

    renderWithProviders(<FacilitiesPage />);
    await waitFor(() => {
      expect(screen.getByText("DEMO Overhead Water Tank")).toBeInTheDocument();
    });

    renderWithProviders(<WorksPage />);
    await waitFor(() => {
      expect(screen.getByText("DEMO Road Work")).toBeInTheDocument();
    });
    expect(screen.getAllByText("Not available").length).toBeGreaterThanOrEqual(2);
  });

  it("renders announcements and schemes with authoritative portal link", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/public/announcements/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              count: 1,
              next: null,
              previous: null,
              results: [
                {
                  id: "a1",
                  district_name_en: "Krishnagiri",
                  district_name_ta: "",
                  panchayat_id: "vp1",
                  panchayat_name_en: "Bargur Sample A",
                  panchayat_name_ta: "",
                  announcement_type: "grama_sabha",
                  title_en: "DEMO Grama Sabha Notice",
                  title_ta: "",
                  summary_en: "Sample summary.",
                  summary_ta: "",
                  event_date: "2026-12-26",
                  event_venue: "",
                  official_notice_url: "",
                  expires_at: null,
                  verification_status: "verified",
                  visibility: "DEMO",
                  source_name: "DEMO Seed",
                  source_url: null,
                  retrieved_at: "2026-12-12T00:00:00Z",
                  last_updated_at: "2026-12-12T00:00:00Z",
                  attachments: [],
                },
              ],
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
                id: "s1",
                title_en: "TNRD Portal Reference",
                title_ta: "",
                department_name: "TNRD",
                summary_en: "Official portal link.",
                summary_ta: "",
                eligibility_notes_en: "",
                eligibility_notes_ta: "",
                official_url: "https://tnrd.tn.gov.in/",
                verification_status: "verified",
                visibility: "DEMO",
                source_name: "TNRD",
                source_url: "https://tnrd.tn.gov.in/",
                retrieved_at: "2026-12-12T00:00:00Z",
                last_updated_at: "2026-12-12T00:00:00Z",
              },
            ],
          }),
          { status: 200 },
        ),
      );
    });

    renderWithProviders(<AnnouncementsPage />);
    await waitFor(() => {
      expect(screen.getByText("DEMO Grama Sabha Notice")).toBeInTheDocument();
    });

    renderWithProviders(<SchemesPage />);
    await waitFor(() => {
      expect(screen.getByText("TNRD Portal Reference")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("link", { name: /Visit Official Portal/i }),
    ).toHaveAttribute("href", "https://tnrd.tn.gov.in/");
  });

  it("renders redesigned FacilitiesPage with stats, operational status, pagination, and Grid/List/Map views", async () => {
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
      if (url.includes("/public/facility-categories/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              { id: "c1", slug: "public-buildings", name_en: "Public Buildings", name_ta: "", icon_name: "building", display_order: 1 },
            ]),
            { status: 200 },
          ),
        );
      }
      if (url.includes("/public/facilities/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              count: 45,
              next: "/api/v1/public/facilities/?page=2",
              previous: null,
              results: [
                {
                  id: "f1",
                  panchayat_id: "vp1",
                  panchayat_name_en: "Anchetty",
                  panchayat_name_ta: "",
                  block_name_en: "Thally",
                  block_name_ta: "",
                  category_slug: "public-buildings",
                  category_name_en: "Public Buildings",
                  category_name_ta: "",
                  name_en: "[Sample] Anchetty Rural Community Hall",
                  name_ta: "",
                  description_en: "Sample demonstration facility entry for Anchetty Village Panchayat.",
                  description_ta: "",
                  operational_status: "partial",
                  location_text: "",
                  verification_status: "verified",
                  visibility: "DEMO",
                  source_name: "Krishnagiri District Administration (krishnagiri.nic.in)",
                  source_url: "https://krishnagiri.nic.in/",
                  retrieved_at: "2026-12-12T00:00:00Z",
                  last_updated_at: "2026-12-12T00:00:00Z",
                  attachments: [],
                },
              ],
            }),
            { status: 200 },
          ),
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

    renderWithProviders(<FacilitiesPage />);

    await waitFor(() => {
      expect(
        screen.getByText("[Sample] Anchetty Rural Community Hall"),
      ).toBeInTheDocument();
    });

    expect(screen.getByText("332")).toBeInTheDocument();
    expect(screen.getByText("45")).toBeInTheDocument();
    expect(screen.getByText("13")).toBeInTheDocument();
    expect(screen.getByText("Partially Functional")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /View Panchayat Profile/i }),
    ).toHaveAttribute("href", "/panchayats/vp1");
    expect(screen.getByText(/Page 1 of 3/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /List/i }));
    expect(
      screen.getByRole("link", { name: /View Panchayat Profile/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Map/i }));
    expect(
      screen.getByRole("heading", { name: /Krishnagiri Public Facilities Overview Map/i }),
    ).toBeInTheDocument();
  });

  it("renders redesigned WorksPage with stats, status pills, pagination, List view, and details dialog", async () => {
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
          new Response(
            JSON.stringify({
              count: 42,
              next: "/api/v1/public/works/?page=2",
              previous: null,
              results: [
                {
                  id: "w1",
                  panchayat_id: "vp9",
                  panchayat_name_en: "Veppanapalli",
                  panchayat_name_ta: "",
                  block_name_en: "Veppanapalli",
                  block_name_ta: "",
                  work_code: "SMP-WRK-011",
                  title_en: "[Sample] Veppanapalli Village Pond Rejuvenation",
                  title_ta: "",
                  category: "Water Conservation",
                  financial_year: "2026-27",
                  work_status: "in_progress",
                  sanctioned_amount_inr: "450000",
                  scheme_name: "MGNREGS",
                  start_date: "2026-06-01",
                  completion_date: null,
                  verification_status: "verified",
                  visibility: "DEMO",
                  source_name: "DEMO Seed Dataset",
                  source_url: null,
                  retrieved_at: "2026-12-12T00:00:00Z",
                  last_updated_at: "2026-12-12T00:00:00Z",
                  attachments: [],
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

    renderWithProviders(<WorksPage />);

    await waitFor(() => {
      expect(
        screen.getByText("[Sample] Veppanapalli Village Pond Rejuvenation"),
      ).toBeInTheDocument();
    });

    expect(screen.getByText("332")).toBeInTheDocument();
    expect(screen.getByText("19")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("₹4,50,000")).toBeInTheDocument();
    expect(screen.getByText(/Page 1 of 3/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /List/i }));
    expect(
      screen.getByRole("button", { name: /View Work Details/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /View Work Details/i }));
    expect(screen.getByText(/Start Date:/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /View Panchayat Profile/i }),
    ).toHaveAttribute("href", "/panchayats/vp9");
  });

  it("renders redesigned AnnouncementsPage with filter tabs, notice details, and pagination", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/public/announcements/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              count: 25,
              next: "/api/v1/public/announcements/?page=2",
              previous: null,
              results: [
                {
                  id: "a1",
                  district_name_en: "Krishnagiri",
                  district_name_ta: "",
                  panchayat_id: null,
                  panchayat_name_en: null,
                  panchayat_name_ta: null,
                  announcement_type: "public_notice",
                  title_en: "eGramSwaraj — Ministry of Panchayati Raj Public Monitoring Portal",
                  title_ta: "",
                  summary_en: "Authoritative national portal for Panchayat Development Plans.",
                  summary_ta: "",
                  event_date: null,
                  event_venue: "",
                  official_notice_url: "https://egramswaraj.gov.in/",
                  expires_at: null,
                  verification_status: "verified",
                  visibility: "PUBLIC",
                  source_name: "LGD",
                  source_url: "https://lgdirectory.gov.in/",
                  retrieved_at: "2026-12-12T00:00:00Z",
                  last_updated_at: "2026-12-12T00:00:00Z",
                  attachments: [],
                },
                {
                  id: "a2",
                  district_name_en: "Krishnagiri",
                  district_name_ta: "",
                  panchayat_id: "vp5",
                  panchayat_name_en: "Pochampalli",
                  panchayat_name_ta: "",
                  announcement_type: "grama_sabha",
                  title_en: "[Sample] Pochampalli Grama Sabha Meeting Agenda Preview",
                  title_ta: "",
                  summary_en: "Demonstration notice illustrating Grama Sabha details.",
                  summary_ta: "",
                  event_date: "2026-12-19",
                  event_venue: "Panchayat Office Courtyard, Pochampalli",
                  official_notice_url: "",
                  expires_at: null,
                  verification_status: "verified",
                  visibility: "DEMO",
                  source_name: "DEMO Seed Dataset",
                  source_url: null,
                  retrieved_at: "2026-12-12T00:00:00Z",
                  last_updated_at: "2026-12-12T00:00:00Z",
                  attachments: [],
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

    renderWithProviders(<AnnouncementsPage />);

    await waitFor(() => {
      expect(
        screen.getByText("eGramSwaraj — Ministry of Panchayati Raj Public Monitoring Portal"),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText("[Sample] Pochampalli Grama Sabha Meeting Agenda Preview"),
    ).toBeInTheDocument();
    expect(screen.getByText("Panchayat Office Courtyard, Pochampalli")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Official Notice Link/i }),
    ).toHaveAttribute("href", "https://egramswaraj.gov.in/");
    expect(screen.getByText(/Page 1 of 2/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Grama Sabha" }));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining("announcement_type=grama_sabha"),
        expect.anything(),
      );
    });
  });

  it("renders redesigned SchemesPage with eligibility notes, portal button, pagination, and AboutPolicyPage sections", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/public/schemes/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              count: 24,
              next: "/api/v1/public/schemes/?page=2",
              previous: null,
              results: [
                {
                  id: "s1",
                  title_en: "Anaithu Grama Anna Marumalarchi Thittam (AGAMT-II)",
                  title_ta: "",
                  department_name: "Rural Development & Panchayat Raj Dept, Tamil Nadu",
                  summary_en: "State flagship rural infrastructure initiative.",
                  summary_ta: "",
                  eligibility_notes_en: "Implemented through selected Village Panchayats.",
                  eligibility_notes_ta: "",
                  official_url: "https://tnrd.tn.gov.in/",
                  verification_status: "verified",
                  visibility: "PUBLIC",
                  source_name: "TNRD",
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
      return Promise.resolve(
        new Response(JSON.stringify({ count: 0, next: null, previous: null, results: [] }), {
          status: 200,
        }),
      );
    });

    renderWithProviders(<SchemesPage />);

    await waitFor(() => {
      expect(
        screen.getByText("Anaithu Grama Anna Marumalarchi Thittam (AGAMT-II)"),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText("Implemented through selected Village Panchayats."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Visit Official Portal/i }),
    ).toHaveAttribute("href", "https://tnrd.tn.gov.in/");
    expect(screen.getByText(/Page 1 of 2/i)).toBeInTheDocument();

    renderWithProviders(<AboutPolicyPage />);
    expect(
      screen.getByRole("heading", { name: /About E Gram & Data Governance Policy/i }),
    ).toBeInTheDocument();
    expect(screen.getByText("Independent Prototype Status")).toBeInTheDocument();
    expect(screen.getByText("Source Attribution & Accuracy Rules")).toBeInTheDocument();
    expect(screen.getByText("Verification & Correction Process")).toBeInTheDocument();
    expect(screen.getByText("Privacy & Data Minimization")).toBeInTheDocument();
  });
});
