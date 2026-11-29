"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";
import {
  ChessMove,
  ChessState,
  createInitialChessState,
  getLegalMovesForSquare,
  makeChessMove,
  pickAiChessMove,
  Piece,
  PieceType,
  SquarePos,
} from "./chessEngine";

const PIECE_GLYPHS: Record<string, string> = {
  wp: "♙", wn: "♘", wb: "♗", wr: "♖", wq: "♕", wk: "♔",
  bp: "♟", bn: "♞", bb: "♝", br: "♜", bq: "♛", bk: "♚",
};

function glyph(p: Piece | null): string {
  return p ? PIECE_GLYPHS[`${p.color}${p.type}`] : "";
}

export default function ChessGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const [mode, setMode] = useState<"ai" | "2p">("ai");
  const [state, setState] = useState<ChessState>(() => createInitialChessState());
  const [selected, setSelected] = useState<SquarePos | null>(null);
  const [legalMoves, setLegalMoves] = useState<ChessMove[]>([]);
  const [pendingPromo, setPendingPromo] = useState<ChessMove[] | null>(null);
  const startTimeRef = useRef(Date.now());
  const reportedRef = useRef(false);

  const reportEnd = useCallback(
    (next: ChessState) => {
      if (next.status === "playing" || reportedRef.current) return;
      reportedRef.current = true;
      const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const score =
        next.status === "checkmate" && next.winner === "w"
          ? Math.max(200, 1000 - next.fullMoveNumber * 10)
          : next.status === "checkmate"
          ? 50
          : 150;
      onSessionEnd({
        score,
        durationSeconds: dur,
        sessionId: createSessionId("chess"),
        outcome: next.winner === "w" ? "completed" : "game_over",
      });
      onStateChange?.(next.winner === "w" ? "completed" : "game_over");
    },
    [onSessionEnd, onStateChange]
  );

  const resetGame = (nextMode: "ai" | "2p" = mode) => {
    setMode(nextMode);
    setState(createInitialChessState());
    setSelected(null);
    setLegalMoves([]);
    setPendingPromo(null);
    startTimeRef.current = Date.now();
    reportedRef.current = false;
    onStateChange?.("playing");
  };

  // AI Black turn
  useEffect(() => {
    if (mode !== "ai" || state.turn !== "b" || state.status !== "playing") return;
    const timer = window.setTimeout(() => {
      const aiMove = pickAiChessMove(state);
      if (!aiMove) return;
      const next = makeChessMove(state, aiMove);
      setState(next);
      reportEnd(next);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [mode, state, reportEnd]);

  const handleSquareClick = (r: number, c: number) => {
    if (state.status !== "playing" || pendingPromo) return;
    if (mode === "ai" && state.turn === "b") return;

    const matching = legalMoves.filter((m) => m.to.r === r && m.to.c === c);
    if (matching.length > 0) {
      if (matching.length > 1 && matching[0].promotion) {
        setPendingPromo(matching);
        return;
      }
      const next = makeChessMove(state, matching[0]);
      setState(next);
      setSelected(null);
      setLegalMoves([]);
      reportEnd(next);
      return;
    }

    const piece = state.board[r][c];
    if (piece && piece.color === state.turn) {
      setSelected({ r, c });
      setLegalMoves(getLegalMovesForSquare(state, r, c));
    } else {
      setSelected(null);
      setLegalMoves([]);
    }
  };

  const applyPromotion = (promoType: PieceType) => {
    if (!pendingPromo) return;
    const chosen = pendingPromo.find((m) => m.promotion === promoType) || pendingPromo[0];
    const next = makeChessMove(state, chosen);
    setState(next);
    setPendingPromo(null);
    setSelected(null);
    setLegalMoves([]);
    reportEnd(next);
  };

  const statusText =
    state.status === "checkmate"
      ? `Skakmat! ${state.winner === "w" ? "Putih" : "Hitam"} Menang`
      : state.status === "stalemate"
      ? "Remis (Stalemate)"
      : state.status === "draw_50"
      ? "Remis (Aturan 50 Langkah)"
      : state.status === "draw_insufficient"
      ? "Remis (Materi Tidak Cukup)"
      : `${state.turn === "w" ? "Giliran Putih" : "Giliran Hitam"}${state.inCheck ? " — SKAK!" : ""}`;

  return (
    <div className="flex flex-col items-center gap-4 bg-ink p-4 text-paper">
      <div className="flex w-full max-w-[360px] flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => resetGame("ai")}
            className={`border px-2.5 py-1 text-[11px] ${
              mode === "ai" ? "border-paper bg-crimson text-white" : "border-paper/30 text-paper/80"
            }`}
          >
            Lawan AI
          </button>
          <button
            type="button"
            onClick={() => resetGame("2p")}
            className={`border px-2.5 py-1 text-[11px] ${
              mode === "2p" ? "border-paper bg-crimson text-white" : "border-paper/30 text-paper/80"
            }`}
          >
            2 Pemain
          </button>
        </div>
        <button
          type="button"
          onClick={() => resetGame(mode)}
          className="border border-paper/40 px-2.5 py-1 text-[11px] hover:bg-crimson"
        >
          Ulang
        </button>
      </div>

      <p role="status" className="font-mono text-xs font-bold uppercase tracking-wider text-paper">
        {statusText}
      </p>

      <div className="relative grid w-full max-w-[360px] grid-cols-8 border-2 border-paper/40">
        {state.board.map((row, r) =>
          row.map((piece, c) => {
            const isLight = (r + c) % 2 === 0;
            const isSelected = selected?.r === r && selected?.c === c;
            const isTarget = legalMoves.some((m) => m.to.r === r && m.to.c === c);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleSquareClick(r, c)}
                aria-label={`Petak ${String.fromCharCode(97 + c)}${8 - r}`}
                className={`relative flex aspect-square items-center justify-center text-2xl sm:text-3xl ${
                  isSelected
                    ? "bg-crimson text-white"
                    : isLight
                    ? "bg-paper text-ink"
                    : "bg-[#B8B5AE] text-ink"
                }`}
              >
                <span className={piece?.color === "w" ? "drop-shadow-[0_1px_0_#171717]" : ""}>
                  {glyph(piece)}
                </span>
                {isTarget && (
                  <span
                    className={`pointer-events-none absolute h-3 w-3 rounded-full ${
                      piece ? "border-2 border-crimson" : "bg-crimson/80"
                    }`}
                  />
                )}
              </button>
            );
          })
        )}

        {pendingPromo && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/90 p-4">
            <p className="font-mono text-xs font-bold uppercase text-paper">Pilih Promosi Pion</p>
            <div className="mt-3 flex gap-2">
              {(["q", "r", "b", "n"] as PieceType[]).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => applyPromotion(pt)}
                  className="border-2 border-paper bg-paper px-3 py-2 text-2xl text-ink hover:bg-crimson hover:text-white"
                >
                  {PIECE_GLYPHS[`${state.turn}${pt}`]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

