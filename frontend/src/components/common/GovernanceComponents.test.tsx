import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import "@/i18n";
import { DemoBadge } from "./DemoBadge";
import { NotAvailableText } from "./NotAvailableText";
import { SourceCitation } from "./SourceCitation";
import { VerificationBadge } from "./VerificationBadge";

describe("Governance display components", () => {
  it("renders DEMO badge and verification statuses", () => {
    render(
      <div>
        <DemoBadge />
        <VerificationBadge status="verified" />
        <VerificationBadge status="correction_required" />
      </div>,
    );
    expect(screen.getByText("DEMO DATA")).toBeInTheDocument();
    expect(screen.getByText("Verified")).toBeInTheDocument();
    expect(screen.getByText("Correction Required")).toBeInTheDocument();
  });

  it("renders NotAvailableText and SourceCitation with fallback when unsourced", () => {
    render(
      <div>
        <NotAvailableText variant="awaitingVerification" />
        <SourceCitation />
      </div>,
    );
    expect(screen.getByText("Awaiting verification")).toBeInTheDocument();
    expect(screen.getAllByText("Not available").length).toBeGreaterThanOrEqual(3);
  });

  it("renders external reference link when http url is provided", () => {
    render(
      <SourceCitation
        sourceName="TNRD Directory"
        sourceUrl="https://tnrd.tn.gov.in/"
        retrievedAt="2026-12-12T00:00:00Z"
        lastUpdatedAt="2026-12-12T00:00:00Z"
      />,
    );
    expect(screen.getByText("TNRD Directory")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Reference/i });
    expect(link).toHaveAttribute("href", "https://tnrd.tn.gov.in/");
  });
});
