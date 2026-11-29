import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { GameCatalog } from "./GameCatalog";
import { SEED_CATEGORIES, SEED_GAMES } from "@/services/seedData";

const GAMES_WITH_CATEGORIES = SEED_GAMES.map((g) => ({
  ...g,
  category: SEED_CATEGORIES.find((c) => c.id === g.categoryId),
}));

afterEach(() => {
  cleanup();
});

describe("GameCatalog Component (Indonesian Localization)", () => {
  it("renders all 4 localized Indonesian game titles & descriptions and excludes unpublished Hextris", () => {
    render(
      <GameCatalog
        initialGames={GAMES_WITH_CATEGORIES}
        categories={SEED_CATEGORIES}
      />
    );
    expect(screen.getByRole("heading", { name: "Katalog Game" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "2048 — Gabungkan Angka" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Canvas Breakout — Pemecah Balok" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Dino Runner — Petualangan Dinosaurus" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Retro Snake — Ular Klasik" })).toBeDefined();
    expect(screen.getByText(/Geser ubin bernomor untuk menggabungkan angka yang sama/i)).toBeDefined();
    expect(screen.queryByText(/Hextris/i)).toBeNull();
  });

  it("filters games by Indonesian title search and handles zero-result searches with Hapus Filter", () => {
    render(
      <GameCatalog
        initialGames={GAMES_WITH_CATEGORIES}
        categories={SEED_CATEGORIES}
      />
    );

    const searchInput = screen.getByPlaceholderText(/Cari Game/i);
    fireEvent.change(searchInput, { target: { value: "Ular Klasik" } });
    expect(screen.getByRole("heading", { name: "Retro Snake — Ular Klasik" })).toBeDefined();
    expect(screen.queryByRole("heading", { name: "2048 — Gabungkan Angka" })).toBeNull();

    // Zero-result search
    fireEvent.change(searchInput, { target: { value: "NonExistentGameXYZ" } });
    expect(screen.getByText("Game tidak ditemukan")).toBeDefined();

    // Clear filters restores full catalog
    const clearButtons = screen.getAllByRole("button", { name: /Hapus Filter/i });
    fireEvent.click(clearButtons[0]);
    expect(screen.getByRole("heading", { name: "2048 — Gabungkan Angka" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Retro Snake — Ular Klasik" })).toBeDefined();
  });

  it("filters games by Indonesian category label", () => {
    render(
      <GameCatalog
        initialGames={GAMES_WITH_CATEGORIES}
        categories={SEED_CATEGORIES}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "Lari Tanpa Akhir" }));
    expect(screen.getByRole("heading", { name: "Dino Runner — Petualangan Dinosaurus" })).toBeDefined();
    expect(screen.queryByRole("heading", { name: "2048 — Gabungkan Angka" })).toBeNull();
  });

  it("displays Indonesian error state with Coba Lagi button", () => {
    render(
      <GameCatalog
        initialGames={[]}
        categories={[]}
        initialError="Gagal memuat katalog game"
      />
    );
    expect(screen.getByRole("alert")).toBeDefined();
    expect(screen.getByText("Gagal memuat katalog game")).toBeDefined();
    expect(screen.getByRole("button", { name: /Coba Lagi/i })).toBeDefined();
  });
});
