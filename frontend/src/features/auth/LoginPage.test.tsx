import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { LoginPage } from "./LoginPage";

function renderLoginPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("LoginPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows validation errors when submitting empty credentials", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "not_authenticated", message: "Unauthorized" } }), {
        status: 403,
      }),
    );

    renderLoginPage();
    fireEvent.click(screen.getByRole("button", { name: /Sign In/i }));

    await waitFor(() => {
      expect(screen.getByText("Username is required")).toBeInTheDocument();
      expect(screen.getByText("Password is required")).toBeInTheDocument();
    });
  });

  it("submits credentials to /api/v1/auth/login/ after CSRF init", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation((input) => {
        const url = String(input);
        if (url.endsWith("/auth/me/")) {
          return Promise.resolve(
            new Response(JSON.stringify({ error: { code: "forbidden", message: "Forbidden" } }), {
              status: 403,
            }),
          );
        }
        if (url.endsWith("/auth/csrf/")) {
          return Promise.resolve(
            new Response(JSON.stringify({ detail: "CSRF cookie set." }), { status: 200 }),
          );
        }
        if (url.endsWith("/auth/login/")) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                id: "u1",
                username: "demo_panchayat",
                email: "demo@egram.local",
                full_name: "Demo Operator",
                designation: "Secretary",
                roles: ["PANCHAYAT_OPERATOR"],
                jurisdictions: [],
              }),
              { status: 200 },
            ),
          );
        }
        return Promise.resolve(new Response("{}", { status: 200 }));
      });

    renderLoginPage();
    fireEvent.change(screen.getByLabelText(/Username/i), {
      target: { value: "demo_panchayat" },
    });
    fireEvent.change(screen.getByLabelText(/Password/i), {
      target: { value: "local-test-pass" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/auth/login/"),
        expect.objectContaining({ method: "POST", credentials: "include" }),
      );
    });
  });

  it("renders redesigned platform highlights, Citizen Portal link, demo accounts, and toggles password visibility", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "not_authenticated", message: "Unauthorized" } }), {
        status: 403,
      }),
    );

    renderLoginPage();

    expect(
      screen.getByText(/Digital Panchayat Platform for/i),
    ).toBeInTheDocument();
    expect(screen.getByText("Explore Panchayats")).toBeInTheDocument();
    expect(screen.getByText("Track Works & Projects")).toBeInTheDocument();
    expect(screen.getByText("Verified Information")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Citizen Portal/i })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByText("demo_district")).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/Password/i) as HTMLInputElement;
    expect(passwordInput.type).toBe("password");

    fireEvent.click(
      screen.getByRole("button", { name: /Toggle visibility/i }),
    );
    expect(passwordInput.type).toBe("text");
  });
});
