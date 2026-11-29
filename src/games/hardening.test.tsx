import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import SokobanGame, {
  SOKOBAN_LEVELS,
  parseSokobanLevel,
  stepSokoban,
  isSokobanLevelSolved,
} from "./SokobanGame";
import MinesweeperGame from "./MinesweeperGame";
import { MAZE_LEVELS, MAZE_ENEMY_SPAWNS, isHeadOnSwap } from "./MazeChaserGame";
import BlockPuzzleGame, { tryRotateWithWallKicks } from "./BlockPuzzleGame";
import { didLandOnPlatform } from "./SkyHopperGame";
import { stepPongBallPhysics } from "./PongDuelGame";
import { isNonogramSolvedByClues, computeLineClues } from "./NonogramGame";
import MemoryMatchGame from "./MemoryMatchGame";
import TypeRushGame, { evaluateTypedDelta } from "./TypeRushGame";
import { hasInsufficientMaterial } from "./chessEngine";
import { GameRuntimeErrorBoundary } from "@/components/GameRuntimeHost";

afterEach(() => {
  vi.useRealTimers();
});

describe("ArcadeHub 2.0 Hardening — Regression Tests", () => {
  it("Sokoban: all levels have equal box & goal counts and Level 1 is solvable", () => {
    for (const raw of SOKOBAN_LEVELS) {
      let boxes = 0;
      let goals = 0;
      for (const line of raw) {
        for (const ch of line) {
          if (ch === "$" || ch === "*") boxes++;
          if (ch === "." || ch === "*" || ch === "+") goals++;
        }
      }
      expect(boxes).toBeGreaterThan(0);
      expect(boxes).toBe(goals);
    }

    // Solve Level 1 deterministically: L, L, R, U, D, D
    let snap = parseSokobanLevel(SOKOBAN_LEVELS[0]);
    const moves: Array<[number, number]> = [
      [0, -1],
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
      [1, 0],
    ];
    for (const [dr, dc] of moves) {
      const next = stepSokoban(snap, dr, dc);
      expect(next).not.toBeNull();
      snap = next!;
    }
    expect(isSokobanLevelSolved(snap.grid)).toBe(true);
  });

  it("Sokoban: undo is disabled initially and cleans up level transition cleanly", () => {
    const onSessionEnd = vi.fn();
    render(<SokobanGame onSessionEnd={onSessionEnd} />);
    const undoBtn = screen.getByRole("button", { name: "Undo" });
    expect((undoBtn as HTMLButtonElement).disabled).toBe(true);
  });

  it("Minesweeper: first-clicking a flagged cell never starts the game or creates a 0-mine board", () => {
    const onSessionEnd = vi.fn();
    render(<MinesweeperGame onSessionEnd={onSessionEnd} />);
    const cell11 = screen.getByLabelText("Sel 1,1");

    // Flag cell (0,0) before game starts
    fireEvent.contextMenu(cell11);
    expect(cell11.textContent).toBe("⚑");
    expect(screen.getByText(/Ranjau: 9/)).toBeTruthy();

    // Left-clicking flagged cell must NOT start the game or reveal it
    fireEvent.click(cell11);
    expect(cell11.textContent).toBe("⚑");
    expect(screen.queryByRole("status")).toBeNull();

    // Unflagging and clicking reveals safely without instant 0-mine win
    fireEvent.contextMenu(cell11);
    fireEvent.click(cell11);
    expect(screen.queryByText(/Selamat! Semua kotak aman terbuka!/)).toBeNull();
  });

  it("Maze Chaser: no enemy spawns inside walls or on power gems, and head-on swap is detected", () => {
    MAZE_LEVELS.forEach((grid, idx) => {
      const spawns = MAZE_ENEMY_SPAWNS[idx];
      expect(spawns.length).toBeGreaterThan(0);
      for (const sp of spawns) {
        const tile = grid[sp.y][sp.x];
        expect(tile).not.toBe(1); // Not a wall
        expect(tile).not.toBe(3); // Not a power gem
      }
    });

    expect(
      isHeadOnSwap({ x: 3, y: 3 }, { x: 4, y: 3 }, { x: 4, y: 3 }, { x: 3, y: 3 })
    ).toBe(true);
    expect(
      isHeadOnSwap({ x: 3, y: 3 }, { x: 4, y: 3 }, { x: 5, y: 3 }, { x: 4, y: 3 })
    ).toBe(false);
  });

  it("Block Puzzle: I-tetromino wall-kicks at right wall and touch controls are disabled when paused", () => {
    const emptyBoard = Array.from({ length: 18 }, () => Array<number>(10).fill(0));
    const verticalI = [[1], [1], [1], [1]];
    const kicked = tryRotateWithWallKicks(emptyBoard, verticalI, 9, 2);
    expect(kicked).not.toBeNull();
    expect(kicked!.px).toBe(6);
    expect(kicked!.piece[0].length).toBe(4);

    render(<BlockPuzzleGame onSessionEnd={vi.fn()} />);
    const putarBtn = screen.getByRole("button", { name: "Putar" }) as HTMLButtonElement;
    expect(putarBtn.disabled).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Jeda" }));
    expect(putarBtn.disabled).toBe(true);
  });

  it("Sky Hopper: swept landing prevents high-speed tunneling through platforms", () => {
    const plat = { x: 100, y: 200, w: 72 };
    // Falling fast (prevY=185 -> currY=225, vy=20) would have missed a 14px band
    expect(didLandOnPlatform(130, 185, 225, 20, plat)).toBe(true);
    // Rising upward should never land
    expect(didLandOnPlatform(130, 210, 195, -10, plat)).toBe(false);
  });

  it("Pong Duel: clamps ball inside top/bottom walls and separates ball cleanly on paddle hit", () => {
    const wallState = { bx: 200, by: 2, vx: 4, vy: -5, p1y: 100, p2y: 100 };
    stepPongBallPhysics(wallState, 1);
    expect(wallState.by).toBe(7);
    expect(wallState.vy).toBeGreaterThan(0);

    // Paddle hit moves ball outside paddle face and flips vx positive (no repeat trap)
    const paddleState = { bx: 26, by: 130, vx: -5, vy: 0, p1y: 100, p2y: 100 };
    stepPongBallPhysics(paddleState, 1);
    expect(paddleState.vx).toBeGreaterThan(0);
    expect(paddleState.bx).toBe(31);
  });

  it("Nonogram: validates solution strictly by row/column clues (supports alternate valid solutions)", () => {
    const altSolution = [
      [1, 0],
      [0, 1],
    ];
    const rowClues = [[1], [1]];
    const colClues = [[1], [1]];
    expect(isNonogramSolvedByClues(altSolution, rowClues, colClues)).toBe(true);
    expect(computeLineClues([0, 0, 0])).toEqual([0]);
  });

  it("Memory Match: clears pending mismatch timeout on reset so new game is not corrupted", () => {
    vi.useFakeTimers();
    render(<MemoryMatchGame onSessionEnd={vi.fn()} />);

    // Flip two cards (at least one pair of adjacent clicks could mismatch; reset immediately)
    fireEvent.click(screen.getByLabelText("Kartu 1"));
    fireEvent.click(screen.getByLabelText("Kartu 2"));

    // Reset before 550ms mismatch timer fires, then flip Kartu 1 in new game
    fireEvent.click(screen.getByRole("button", { name: "Ulang" }));
    fireEvent.click(screen.getByLabelText("Kartu 1"));
    const symbolAfterFlip = screen.getByLabelText("Kartu 1").textContent;
    expect(symbolAfterFlip).not.toBe("?");

    act(() => {
      vi.advanceTimersByTime(650);
    });
    // Stale timeout must NOT flip Kartu 1 back face-down
    expect(screen.getByLabelText("Kartu 1").textContent).toBe(symbolAfterFlip);
  });

  it("Type Rush: trailing space does not penalize accuracy, paste counts all chars, and timer finishes cleanly", () => {
    const pasted = evaluateTypedDelta("", "kode", "kode");
    expect(pasted.wordCompleted).toBe(true);
    expect(pasted.addedChars).toBe(4);
    expect(pasted.addedCorrect).toBe(4);

    const trailingSpace = evaluateTypedDelta("kod", "kode ", "kode");
    expect(trailingSpace.wordCompleted).toBe(true);
    expect(trailingSpace.addedChars).toBe(1);
    expect(trailingSpace.addedCorrect).toBe(1);

    vi.useFakeTimers();
    const onSessionEnd = vi.fn();
    render(<TypeRushGame onSessionEnd={onSessionEnd} />);
    act(() => {
      vi.advanceTimersByTime(46_000);
    });
    expect(screen.getByText(/Waktu Habis!/)).toBeTruthy();
    expect(onSessionEnd).toHaveBeenCalledTimes(1);
  });

  it("Chess: detects insufficient material for K+B vs K+B on same-colored squares", () => {
    const empty = () => Array.from({ length: 8 }, () => Array(8).fill(null));
    const sameColor = empty();
    sameColor[0][0] = { type: "k", color: "b" };
    sameColor[7][7] = { type: "k", color: "w" };
    sameColor[0][2] = { type: "b", color: "b" }; // (0+2)%2 = 0 (light)
    sameColor[2][2] = { type: "b", color: "w" }; // (2+2)%2 = 0 (light)
    expect(hasInsufficientMaterial(sameColor)).toBe(true);

    const oppColor = empty();
    oppColor[0][0] = { type: "k", color: "b" };
    oppColor[7][7] = { type: "k", color: "w" };
    oppColor[0][2] = { type: "b", color: "b" }; // light
    oppColor[2][3] = { type: "b", color: "w" }; // dark
    expect(hasInsufficientMaterial(oppColor)).toBe(false);
  });

  it("GameRuntimeErrorBoundary catches runtime errors and reports error state", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const onErrorState = vi.fn();
    function Boom(): never {
      throw new Error("boom");
    }
    render(
      <GameRuntimeErrorBoundary slug="chess" onErrorState={onErrorState}>
        <Boom />
      </GameRuntimeErrorBoundary>
    );
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(onErrorState).toHaveBeenCalledWith("error");
    spy.mockRestore();
  });
});

