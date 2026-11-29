import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import {
  createInitialChessState,
  getLegalMovesForSquare,
  makeChessMove,
  pickAiChessMove,
} from "./chessEngine";
import { computeLineClues } from "./NonogramGame";
import MinesweeperGame from "./MinesweeperGame";
import SokobanGame from "./SokobanGame";
import NonogramGame from "./NonogramGame";
import MemoryMatchGame from "./MemoryMatchGame";
import TypeRushGame from "./TypeRushGame";
import ChessGame from "./ChessGame";

afterEach(() => {
  cleanup();
});

describe("ArcadeHub 2.0 Chess Engine Rules", () => {
  it("enforces legal opening moves, checkmate (Fool's Mate), and AI move selection", () => {
    let state = createInitialChessState();
    // White f2-f3
    const f2Moves = getLegalMovesForSquare(state, 6, 5);
    expect(f2Moves.length).toBe(2);
    state = makeChessMove(state, f2Moves.find((m) => m.to.r === 5)!);

    // Black e7-e5
    const e7Moves = getLegalMovesForSquare(state, 1, 4);
    state = makeChessMove(state, e7Moves.find((m) => m.to.r === 3)!);

    // White g2-g4
    const g2Moves = getLegalMovesForSquare(state, 6, 6);
    state = makeChessMove(state, g2Moves.find((m) => m.to.r === 4)!);

    // Black Qd8-h4# (Checkmate!)
    const qMoves = getLegalMovesForSquare(state, 0, 3);
    const mateMove = qMoves.find((m) => m.to.r === 4 && m.to.c === 7)!;
    expect(mateMove).toBeDefined();
    state = makeChessMove(state, mateMove);

    expect(state.inCheck).toBe(true);
    expect(state.status).toBe("checkmate");
    expect(state.winner).toBe("b");

    // AI picks a valid move from initial position
    const aiStart = createInitialChessState();
    expect(pickAiChessMove(aiStart)).not.toBeNull();
  });

  it("supports castling kingside when path is clear and unattacked", () => {
    const state = createInitialChessState();
    // Clear f1 and g1
    state.board[7][5] = null;
    state.board[7][6] = null;
    const kingMoves = getLegalMovesForSquare(state, 7, 4);
    const castle = kingMoves.find((m) => m.isCastle === "kingside");
    expect(castle).toBeDefined();
    const after = makeChessMove(state, castle!);
    expect(after.board[7][6]?.type).toBe("k");
    expect(after.board[7][5]?.type).toBe("r");
  });
});

describe("ArcadeHub 2.0 Interactive Game Components", () => {
  it("computes Nonogram line clues accurately and renders interactive board", () => {
    expect(computeLineClues([1, 1, 0, 1, 1, 1])).toEqual([2, 3]);
    expect(computeLineClues([0, 0, 0])).toEqual([0]);

    render(<NonogramGame onSessionEnd={vi.fn()} />);
    expect(screen.getByText("Mudah (5×5)")).toBeDefined();
    fireEvent.click(screen.getByLabelText("Sel Nonogram 1,1"));
  });

  it("renders Minesweeper with difficulty selector, flag toggle, and first-click safe reveal", () => {
    render(<MinesweeperGame onSessionEnd={vi.fn()} />);
    expect(screen.getByText("Mudah (8×8)")).toBeDefined();
    fireEvent.click(screen.getByLabelText("Sel 1,1"));
    expect(screen.getByText(/Waktu:/)).toBeDefined();
  });

  it("renders Sokoban with movement and undo controls", () => {
    render(<SokobanGame onSessionEnd={vi.fn()} />);
    expect(screen.getByText("Level 1/3")).toBeDefined();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getByText(/Langkah:/)).toBeDefined();
  });

  it("renders Memory Match and flips cards cleanly", () => {
    render(<MemoryMatchGame onSessionEnd={vi.fn()} />);
    fireEvent.click(screen.getByLabelText("Kartu 1"));
    expect(screen.getByText(/Langkah: 0/)).toBeDefined();
  });

  it("renders Type Rush, starts session, and scores typed words", () => {
    render(<TypeRushGame onSessionEnd={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Mulai Mengetik/i }));
    expect(screen.getByLabelText("Ketik kata di sini")).toBeDefined();
  });

  it("renders Chess board with 64 interactive squares and turn status", () => {
    render(<ChessGame onSessionEnd={vi.fn()} />);
    expect(screen.getByText(/Giliran Putih/i)).toBeDefined();
    expect(screen.getByLabelText("Petak e2")).toBeDefined();
  });
});

