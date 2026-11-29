import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import MasukPage from "@/app/masuk/page";
import ResetPasswordPage from "@/app/reset-password/page";

const replaceMock = vi.fn();
const pushMock = vi.fn();
const refreshMock = vi.fn();

const resetPasswordForEmailMock = vi.fn();
const getSessionMock = vi.fn();
const exchangeCodeForSessionMock = vi.fn();
const verifyOtpMock = vi.fn();
const updateUserMock = vi.fn();
const signOutMock = vi.fn();
const onAuthStateChangeMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: pushMock,
    refresh: refreshMock,
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  isSupabaseConfigured: () => true,
  getSupabaseBrowserClient: () => ({
    auth: {
      resetPasswordForEmail: resetPasswordForEmailMock,
      getSession: getSessionMock,
      exchangeCodeForSession: exchangeCodeForSessionMock,
      verifyOtp: verifyOtpMock,
      updateUser: updateUserMock,
      signOut: signOutMock,
      onAuthStateChange: onAuthStateChangeMock,
    },
  }),
}));

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  onAuthStateChangeMock.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  });
  getSessionMock.mockResolvedValue({ data: { session: null } });
  signOutMock.mockResolvedValue({ error: null });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Password Recovery Flow", () => {
  it("sends recovery email with redirectTo /reset-password from /masuk", async () => {
    resetPasswordForEmailMock.mockResolvedValue({ data: {}, error: null });

    render(<MasukPage />);
    fireEvent.click(screen.getByRole("button", { name: /Lupa kata sandi\?/i }));

    expect(screen.getByRole("heading", { name: "Pulihkan Kata Sandi" })).toBeDefined();

    fireEvent.change(screen.getByLabelText("Email Terdaftar"), {
      target: { value: "pemain@example.com" },
    });
    fireEvent.submit(
      screen.getByRole("button", { name: /Kirim Tautan Pemulihan/i }).closest("form")!
    );

    await waitFor(() => {
      expect(screen.getByText("Tautan Pemulihan Terkirim")).toBeDefined();
    });

    expect(resetPasswordForEmailMock).toHaveBeenCalledWith("pemain@example.com", {
      redirectTo: `${window.location.origin}/reset-password`,
    });
  });

  it("handles valid PKCE recovery link (?code=...) and validates password mismatch & length", async () => {
    window.history.replaceState({}, "", "/reset-password?code=valid-pkce-code");
    exchangeCodeForSessionMock.mockResolvedValue({
      data: { session: { access_token: "recovery-session" } },
      error: null,
    });

    render(<ResetPasswordPage />);

    await waitFor(() => {
      expect(screen.getByLabelText("Kata Sandi Baru")).toBeDefined();
    });

    expect(exchangeCodeForSessionMock).toHaveBeenCalledWith("valid-pkce-code");
    expect(replaceMock).not.toHaveBeenCalledWith("/");

    // Minimum 6 characters validation
    fireEvent.change(screen.getByLabelText("Kata Sandi Baru"), { target: { value: "123" } });
    fireEvent.change(screen.getByLabelText("Konfirmasi Kata Sandi"), { target: { value: "123" } });
    fireEvent.submit(screen.getByRole("button", { name: "Simpan Kata Sandi" }).closest("form")!);
    expect(screen.getByRole("alert").textContent).toContain("minimal terdiri dari 6 karakter");
    expect(updateUserMock).not.toHaveBeenCalled();

    // Password mismatch validation
    fireEvent.change(screen.getByLabelText("Kata Sandi Baru"), { target: { value: "rahasia123" } });
    fireEvent.change(screen.getByLabelText("Konfirmasi Kata Sandi"), {
      target: { value: "berbeda123" },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Simpan Kata Sandi" }).closest("form")!);
    expect(screen.getByRole("alert").textContent).toContain("tidak cocok");
    expect(updateUserMock).not.toHaveBeenCalled();
  });

  it("updates password via updateUser and redirects to /masuk on success", async () => {
    window.history.replaceState({}, "", "/reset-password?code=valid-pkce-code");
    exchangeCodeForSessionMock.mockResolvedValue({
      data: { session: { access_token: "recovery-session" } },
      error: null,
    });
    updateUserMock.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });

    render(<ResetPasswordPage />);

    await waitFor(() => {
      expect(screen.getByLabelText("Kata Sandi Baru")).toBeDefined();
    });

    fireEvent.change(screen.getByLabelText("Kata Sandi Baru"), {
      target: { value: "sandibaru123" },
    });
    fireEvent.change(screen.getByLabelText("Konfirmasi Kata Sandi"), {
      target: { value: "sandibaru123" },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Simpan Kata Sandi" }).closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("Kata Sandi Berhasil Diperbarui")).toBeDefined();
    });

    expect(updateUserMock).toHaveBeenCalledWith({ password: "sandibaru123" });
    expect(signOutMock).toHaveBeenCalledTimes(1);
    expect(replaceMock).toHaveBeenCalledWith("/masuk");
  });

  it("blocks expired recovery link and displays Indonesian error alert", async () => {
    window.history.replaceState(
      {},
      "",
      "/reset-password?error=access_denied&error_code=otp_expired"
    );

    render(<ResetPasswordPage />);

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("kedaluwarsa");
    });
    expect(screen.queryByLabelText("Kata Sandi Baru")).toBeNull();
  });

  it("blocks direct access to /reset-password without a valid recovery session", async () => {
    window.history.replaceState({}, "", "/reset-password");

    render(<ResetPasswordPage />);

    await waitFor(() => {
      expect(screen.getByRole("alert").textContent).toContain("tidak valid");
    });
    expect(screen.queryByLabelText("Kata Sandi Baru")).toBeNull();
    expect(replaceMock).not.toHaveBeenCalledWith("/");
  });
});
