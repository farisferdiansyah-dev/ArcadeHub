import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { AuthProvider } from "./AuthProvider";
import { Navbar } from "./Navbar";
import DaftarPage from "@/app/daftar/page";
import MasukPage from "@/app/masuk/page";
import ProfilPage from "@/app/profil/page";

const replaceMock = vi.fn();
const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: pushMock,
    refresh: refreshMock,
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("M3.1 Authentication UI & Route Protection", () => {
  it("shows Masuk and Daftar links in Navbar for guest users and toggles mobile menu", () => {
    render(
      <AuthProvider>
        <Navbar />
      </AuthProvider>
    );
    expect(screen.getByText("Masuk")).toBeDefined();
    expect(screen.getByText("Daftar")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: /Buka menu navigasi/i }));
    expect(screen.getByLabelText("Navigasi Mobile")).toBeDefined();
  });

  it("renders Indonesian login form on /masuk", () => {
    render(<MasukPage />);
    expect(screen.getByRole("heading", { name: "Masuk ke ArcadeHub" })).toBeDefined();
    expect(screen.getByLabelText("Email")).toBeDefined();
    expect(screen.getByLabelText("Kata Sandi")).toBeDefined();
    expect(screen.getByRole("button", { name: "Masuk" })).toBeDefined();
  });

  it("validates minimum password length on /daftar", () => {
    render(<DaftarPage />);
    fireEvent.change(screen.getByLabelText("Nama Tampilan"), { target: { value: "Budi" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "budi@example.com" } });
    fireEvent.change(screen.getByLabelText("Kata Sandi"), { target: { value: "123" } });
    fireEvent.submit(screen.getByRole("button", { name: /Daftar Sekarang/i }).closest("form")!);

    expect(screen.getByRole("alert").textContent).toContain("minimal terdiri dari 6 karakter");
  });

  it("redirects unauthenticated visitors on /profil to /masuk", () => {
    render(
      <AuthProvider>
        <ProfilPage />
      </AuthProvider>
    );
    expect(replaceMock).toHaveBeenCalledWith("/masuk");
  });
});
