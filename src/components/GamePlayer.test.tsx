import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { GamePlayer } from "./GamePlayer";
import { SEED_GAMES } from "@/services/seedData";

afterEach(() => {
  cleanup();
});

describe("GamePlayer Component (Indonesian Localization)", () => {
  it("launches sandboxed iframe when Mainkan is clicked and closes cleanly", () => {
    const game2048 = SEED_GAMES[0];
    render(<GamePlayer game={game2048} />);

    expect(screen.queryByTitle("Mainkan 2048")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Mainkan/i }));

    const iframe = screen.getByTitle("Mainkan 2048") as HTMLIFrameElement;
    expect(iframe).toBeDefined();
    expect(iframe.getAttribute("src")).toBe("/games/2048/index.html");
    expect(iframe.getAttribute("sandbox")).toContain("allow-scripts");

    fireEvent.click(screen.getByRole("button", { name: /Tutup Permainan/i }));
    expect(screen.queryByTitle("Mainkan 2048")).toBeNull();
  });

  it("renders Indonesian external launch link when embedding is disabled", () => {
    const externalGame = {
      ...SEED_GAMES[0],
      embedAllowed: false,
      sourceType: "external_link" as const,
      playUrl: "https://example.com/game",
    };
    render(<GamePlayer game={externalGame} />);

    const link = screen.getByRole("link", { name: /Buka di Situs Resmi/i });
    expect(link.getAttribute("href")).toBe("https://example.com/game");
    expect(link.getAttribute("rel")).toContain("noopener");
  });
});
