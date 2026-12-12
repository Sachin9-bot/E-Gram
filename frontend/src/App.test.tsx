import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { DemoModeProvider } from "@/app/DemoModeContext";
import { CitizenLayout } from "@/components/layout/CitizenLayout";
import { HomePage } from "@/features/citizen/HomePage";
import App from "./App";

describe("Citizen shell and localization", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders prototype disclaimer, navigation, and switches between English and Tamil", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/public/meta/")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              district_name_en: "Krishnagiri",
              district_name_ta: "கிருஷ்ணகிரி",
              district_lgd_code: "612",
              counts_verified: false,
              verified_public_blocks: 0,
              verified_public_panchayats: 0,
              demo_blocks: 10,
              demo_panchayats: 12,
              demo_mode_enabled: true,
              stale_record_days: 90,
              prototype_disclaimer: "Independent prototype",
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

    render(<App />);
    expect(screen.getByText(/Independent Prototype/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        name: /Connecting Villages\.\s*Empowering Citizens\./i,
      }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByText(/Directory validation in progress/i),
      ).toBeInTheDocument();
    });

    const langButton = screen.getByRole("button", { name: /தமிழ்/i });
    fireEvent.click(langButton);

    expect(document.documentElement.lang).toBe("ta");
    expect(
      screen.getByRole("heading", {
        name: /கிராமங்களை இணைப்போம்\.\s*குடிமக்களை வலுப்படுத்துவோம்\./i,
      }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /English/i }));
    expect(document.documentElement.lang).toBe("en");
    expect(
      screen.getByRole("heading", {
        name: /Connecting Villages\.\s*Empowering Citizens\./i,
      }),
    ).toBeInTheDocument();
  });

  it("renders real backend counts in overview stats, 6 quick access cards, block grid, and map trigger", async () => {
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
              verified_public_panchayats: 333,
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
          new Response(JSON.stringify({ count: 14, next: null, previous: null, results: [] }), {
            status: 200,
          }),
        );
      }
      if (url.includes("/public/works/")) {
        return Promise.resolve(
          new Response(JSON.stringify({ count: 9, next: null, previous: null, results: [] }), {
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

    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <DemoModeProvider>
          <MemoryRouter initialEntries={["/"]}>
            <CitizenLayout />
            <HomePage />
          </MemoryRouter>
        </DemoModeProvider>
      </QueryClientProvider>,
    );

    expect(
      screen.getAllByRole("link", { name: /Administration Portal/i }).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Find My Panchayat")).toBeInTheDocument();
    expect(screen.getByText("Government Schemes")).toBeInTheDocument();
    expect(screen.getByText("Grama Sabha")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("333")).toBeInTheDocument();
      expect(screen.getByText("14")).toBeInTheDocument();
      expect(screen.getByText("9")).toBeInTheDocument();
    });

    expect(screen.getByText("Bargur")).toBeInTheDocument();
    expect(screen.getByText("36 Panchayats")).toBeInTheDocument();
    expect(screen.getByText("Hosur")).toBeInTheDocument();
    expect(screen.getByText("26 Panchayats")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /View Full Map/i })).toBeInTheDocument();
  });
});
