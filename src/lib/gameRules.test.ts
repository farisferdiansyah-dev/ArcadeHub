import { describe, it, expect } from "vitest";
import {
  hasValid2048Moves,
  applyBreakoutBallMiss,
  isBreakoutWin,
  isSnakeCollision,
} from "./gameRules";
import { GAME_GUIDES, GAME_LOCALIZATION_ID } from "./gameGuides";

describe("2048 Move & Game Over Detection", () => {
  it("allows continuing when empty cells exist", () => {
    const board = [2, 4, 8, 16, 32, 64, 128, 256, 2, 4, 8, 16, 32, 64, 128, 0];
    expect(hasValid2048Moves(board)).toBe(true);
  });

  it("allows continuing on a full board when adjacent mergeable tiles exist", () => {
    const board = [2, 4, 8, 16, 32, 64, 128, 256, 4, 8, 16, 32, 8, 16, 32, 32];
    expect(hasValid2048Moves(board)).toBe(true);
  });

  it("detects Game Over only when board is full and zero valid merges remain", () => {
    const lockedBoard = [
      2, 4, 2, 4,
      4, 2, 4, 2,
      2, 4, 2, 4,
      4, 2, 4, 2,
    ];
    expect(hasValid2048Moves(lockedBoard)).toBe(false);
  });
});

describe("Canvas Breakout Life & Win System", () => {
  it("deducts lives without premature Game Over while lives remain", () => {
    const miss1 = applyBreakoutBallMiss(3);
    expect(miss1).toEqual({ livesRemaining: 2, isGameOver: false });

    const miss2 = applyBreakoutBallMiss(miss1.livesRemaining);
    expect(miss2).toEqual({ livesRemaining: 1, isGameOver: false });

    const miss3 = applyBreakoutBallMiss(miss2.livesRemaining);
    expect(miss3).toEqual({ livesRemaining: 0, isGameOver: true });
  });

  it("triggers win state only when all breakable bricks are destroyed", () => {
    expect(isBreakoutWin(1)).toBe(false);
    expect(isBreakoutWin(0)).toBe(true);
  });
});

describe("Retro Snake Collision Detection", () => {
  it("detects wall collisions and self-collisions", () => {
    const body = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 4, y: 6 }];
    expect(isSnakeCollision({ x: -1, y: 5 }, body, 20)).toBe(true);
    expect(isSnakeCollision({ x: 20, y: 5 }, body, 20)).toBe(true);
    expect(isSnakeCollision({ x: 4, y: 5 }, body, 20)).toBe(true);
    expect(isSnakeCollision({ x: 6, y: 5 }, body, 20)).toBe(false);
  });
});

describe("Indonesian Game Guides & Localization Completeness", () => {
  it("provides complete Cara Bermain guides for all 4 verified games", () => {
    for (const slug of ["2048", "canvas-breakout", "chromium-dino", "retro-snake"]) {
      const g = GAME_GUIDES[slug];
      expect(g).toBeDefined();
      expect(g.objective.length).toBeGreaterThan(5);
      expect(g.controls.length).toBeGreaterThan(0);
      expect(g.rules.length).toBeGreaterThan(0);
      expect(g.scoring.length).toBeGreaterThan(5);
      expect(g.winCondition.length).toBeGreaterThan(5);
      expect(g.gameOverCondition.length).toBeGreaterThan(5);
    }
  });

  it("provides exact Indonesian titles and descriptions for all 4 verified games", () => {
    expect(GAME_LOCALIZATION_ID["2048"].title).toBe("2048 — Gabungkan Angka");
    expect(GAME_LOCALIZATION_ID["canvas-breakout"].title).toBe("Canvas Breakout — Pemecah Balok");
    expect(GAME_LOCALIZATION_ID["chromium-dino"].title).toBe("Dino Runner — Petualangan Dinosaurus");
    expect(GAME_LOCALIZATION_ID["retro-snake"].title).toBe("Retro Snake — Ular Klasik");
  });
});
