import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, waitFor, cleanup, within } from "@testing-library/react";
import { PlayerIntelligenceSection } from "./PlayerIntelligenceSection";
import { SEED_CATEGORIES, SEED_GAMES } from "@/services/seedData";
import { Game, GameHistory } from "@/types";
import * as intelligence from "@/services/intelligence";

const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: replaceMock,
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

const MOCK_CATALOG: Game[] = SEED_GAMES.filter((g) => g.isPublished).map((g) => ({
  ...g,
  category: SEED_CATEGORIES.find((c) => c.id === g.categoryId),
}));

const MOCK_HISTORY: GameHistory[] = [
  {
    id: "hist-1",
    userId: "user-1",
    gameId: MOCK_CATALOG[0].id, // 2048 (puzzle)
    playedSeconds: 420,
    bestScore: 2048,
    lastScore: 1024,
    playCount: 6,
    lastPlayedAt: "2026-11-28T08:00:00Z",
    createdAt: "2026-11-20T08:00:00Z",
    game: MOCK_CATALOG[0],
  },
  {
    id: "hist-2",
    userId: "user-1",
    gameId: MOCK_CATALOG[3].id, // retro-snake (classic)
    playedSeconds: 180,
    bestScore: 120,
    lastScore: 80,
    playCount: 2,
    lastPlayedAt: "2026-11-27T08:00:00Z",
    createdAt: "2026-11-21T08:00:00Z",
    game: MOCK_CATALOG[3],
  },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  replaceMock.mockReset();
});

describe("M3.4.4 PlayerIntelligenceSection", () => {
  it("invokes intelligence engine and renders calculated player analytics and recommendations", async () => {
    const analyzeSpy = vi.spyOn(intelligence, "analyzePlayer");
    const recommendSpy = vi.spyOn(intelligence, "recommendGames");

    const { container } = render(
      <PlayerIntelligenceSection
        history={MOCK_HISTORY}
        favorites={[MOCK_CATALOG[0]]}
        catalog={MOCK_CATALOG}
        dataLoading={false}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Aktif")).toBeDefined();
    });

    expect(analyzeSpy).toHaveBeenCalledTimes(1);
    expect(recommendSpy).toHaveBeenCalledTimes(1);

    // 7 required analytics values scoped to Analisis Pemain section
    const analyticsSection = screen.getByRole("region", { name: "Analisis Pemain" });
    expect(within(analyticsSection).getByText("8")).toBeDefined(); // total_play_count = 6 + 2
    expect(within(analyticsSection).getByText("10m 0d")).toBeDefined(); // 600s = 10m 0d
    expect(within(analyticsSection).getByText("2")).toBeDefined(); // unique_games_played = 2
    expect(within(analyticsSection).getByText("1.084")).toBeDefined(); // avg_best_score = 1084
    expect(within(analyticsSection).getByText("2.048")).toBeDefined(); // max_best_score = 2048
    expect(within(analyticsSection).getByText("Puzzle & Logika")).toBeDefined(); // favorite_category_slug
    expect(within(analyticsSection).getByText("Aktif")).toBeDefined(); // engagement_tier

    // Recommendations with Indonesian titles, artwork SVG, scores, reasons, and links
    const links = screen.getAllByRole("link");
    expect(links.length).toBe(4);
    const hrefs = links.map((l) => l.getAttribute("href"));
    expect(hrefs).toContain("/games/2048");
    expect(hrefs).toContain("/games/canvas-breakout");
    expect(hrefs).toContain("/games/chromium-dino");
    expect(hrefs).toContain("/games/retro-snake");

    // Artwork SVGs rendered inside recommendation cards
    expect(container.querySelectorAll("svg").length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByText(/^Skor \d+\.\d{2}$/).length).toBe(4);
    expect(screen.getByText("2048 — Gabungkan Angka")).toBeDefined();
  });

  it("handles empty history gracefully with cold-start diversity recommendations", async () => {
    render(
      <PlayerIntelligenceSection
        history={[]}
        favorites={[]}
        catalog={MOCK_CATALOG}
        dataLoading={false}
      />
    );

    await waitFor(() => {
      expect(screen.getByText("Pemula")).toBeDefined();
    });

    expect(
      screen.getByText(/Belum ada data sesi bermain untuk dianalisis/i)
    ).toBeDefined();

    // Cold-start recommendations must never claim popularity
    const links = screen.getAllByRole("link");
    expect(links.length).toBe(4);
    expect(screen.queryByText(/populer/i)).toBeNull();
  });

  it("renders loading state while profile data is loading", () => {
    render(
      <PlayerIntelligenceSection
        history={[]}
        favorites={[]}
        catalog={[]}
        dataLoading={true}
      />
    );

    expect(screen.getByText(/Menghitung analisis permainan/i)).toBeDefined();
    expect(screen.getByText(/Menyiapkan rekomendasi game/i)).toBeDefined();
  });

  it("redirects guest users away from /profil without rendering intelligence sections", async () => {
    const { AuthProvider } = await import("./AuthProvider");
    const { default: ProfilPage } = await import("@/app/profil/page");

    render(
      <AuthProvider>
        <ProfilPage />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/masuk");
    });

    expect(screen.queryByText("Analisis Pemain")).toBeNull();
    expect(screen.queryByText("Rekomendasi Untukmu")).toBeNull();
  });
});
