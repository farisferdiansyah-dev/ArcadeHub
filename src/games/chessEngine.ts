// Original ArcadeHub MIT-licensed full-rules Chess Engine

export type Color = "w" | "b";
export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";

export interface Piece {
  color: Color;
  type: PieceType;
}

export interface SquarePos {
  r: number;
  c: number;
}

export interface ChessMove {
  from: SquarePos;
  to: SquarePos;
  promotion?: PieceType;
  isCastle?: "kingside" | "queenside";
  isEnPassant?: boolean;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessState {
  board: Array<Array<Piece | null>>;
  turn: Color;
  castling: CastlingRights;
  enPassant: SquarePos | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  status: "playing" | "checkmate" | "stalemate" | "draw_50" | "draw_insufficient";
  winner: Color | null;
  inCheck: boolean;
}

export function createInitialChessState(): ChessState {
  const back: PieceType[] = ["r", "n", "b", "q", "k", "b", "n", "r"];
  const board: Array<Array<Piece | null>> = Array.from({ length: 8 }, () =>
    Array<Piece | null>(8).fill(null)
  );
  for (let c = 0; c < 8; c++) {
    board[0][c] = { color: "b", type: back[c] };
    board[1][c] = { color: "b", type: "p" };
    board[6][c] = { color: "w", type: "p" };
    board[7][c] = { color: "w", type: back[c] };
  }
  return {
    board,
    turn: "w",
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    status: "playing",
    winner: null,
    inCheck: false,
  };
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function opponent(color: Color): Color {
  return color === "w" ? "b" : "w";
}

function cloneBoard(board: Array<Array<Piece | null>>): Array<Array<Piece | null>> {
  return board.map((row) => row.map((p) => (p ? { ...p } : null)));
}

export function isSquareAttacked(
  board: Array<Array<Piece | null>>,
  targetR: number,
  targetC: number,
  byColor: Color
): boolean {
  // Pawn attacks
  const pawnDir = byColor === "w" ? 1 : -1;
  for (const dc of [-1, 1]) {
    const pr = targetR + pawnDir;
    const pc = targetC + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === byColor && p.type === "p") return true;
    }
  }

  // Knight attacks
  const knightSteps = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of knightSteps) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === byColor && p.type === "n") return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = targetR + dr;
      const kc = targetC + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === byColor && p.type === "k") return true;
      }
    }
  }

  // Rook / Queen orthogonal rays
  const ortho = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dr, dc] of ortho) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === "r" || p.type === "q")) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Bishop / Queen diagonal rays
  const diag = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  for (const [dr, dc] of diag) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === byColor && (p.type === "b" || p.type === "q")) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function findKing(board: Array<Array<Piece | null>>, color: Color): SquarePos | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === "k") return { r, c };
    }
  }
  return null;
}

export function isKingInCheck(board: Array<Array<Piece | null>>, color: Color): boolean {
  const king = findKing(board, color);
  if (!king) return false;
  return isSquareAttacked(board, king.r, king.c, opponent(color));
}

function applyMoveOnBoard(board: Array<Array<Piece | null>>, move: ChessMove): Array<Array<Piece | null>> {
  const next = cloneBoard(board);
  const piece = next[move.from.r][move.from.c];
  if (!piece) return next;

  next[move.from.r][move.from.c] = null;

  if (move.isEnPassant) {
    next[move.from.r][move.to.c] = null;
  }

  if (move.isCastle === "kingside") {
    const row = move.from.r;
    next[row][5] = next[row][7];
    next[row][7] = null;
  } else if (move.isCastle === "queenside") {
    const row = move.from.r;
    next[row][3] = next[row][0];
    next[row][0] = null;
  }

  next[move.to.r][move.to.c] = {
    color: piece.color,
    type: move.promotion || piece.type,
  };
  return next;
}

export function getLegalMovesForSquare(state: ChessState, r: number, c: number): ChessMove[] {
  const piece = state.board[r][c];
  if (!piece || piece.color !== state.turn) return [];

  const pseudo: ChessMove[] = [];
  const enemy = opponent(piece.color);

  if (piece.type === "p") {
    const dir = piece.color === "w" ? -1 : 1;
    const startRow = piece.color === "w" ? 6 : 1;
    const promoRow = piece.color === "w" ? 0 : 7;

    const r1 = r + dir;
    if (inBounds(r1, c) && !state.board[r1][c]) {
      if (r1 === promoRow) {
        for (const promo of ["q", "r", "b", "n"] as PieceType[]) {
          pseudo.push({ from: { r, c }, to: { r: r1, c }, promotion: promo });
        }
      } else {
        pseudo.push({ from: { r, c }, to: { r: r1, c } });
        const r2 = r + dir * 2;
        if (r === startRow && !state.board[r2][c]) {
          pseudo.push({ from: { r, c }, to: { r: r2, c } });
        }
      }
    }

    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (!inBounds(r1, nc)) continue;
      const target = state.board[r1][nc];
      if (target && target.color === enemy) {
        if (r1 === promoRow) {
          for (const promo of ["q", "r", "b", "n"] as PieceType[]) {
            pseudo.push({ from: { r, c }, to: { r: r1, c: nc }, promotion: promo });
          }
        } else {
          pseudo.push({ from: { r, c }, to: { r: r1, c: nc } });
        }
      } else if (state.enPassant && state.enPassant.r === r1 && state.enPassant.c === nc) {
        pseudo.push({ from: { r, c }, to: { r: r1, c: nc }, isEnPassant: true });
      }
    }
  } else if (piece.type === "n") {
    const steps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of steps) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = state.board[nr][nc];
      if (!target || target.color === enemy) {
        pseudo.push({ from: { r, c }, to: { r: nr, c: nc } });
      }
    }
  } else if (piece.type === "b" || piece.type === "r" || piece.type === "q") {
    const dirs: Array<[number, number]> = [];
    if (piece.type === "b" || piece.type === "q") dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
    if (piece.type === "r" || piece.type === "q") dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = state.board[nr][nc];
        if (!target) {
          pseudo.push({ from: { r, c }, to: { r: nr, c: nc } });
        } else {
          if (target.color === enemy) pseudo.push({ from: { r, c }, to: { r: nr, c: nc } });
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (piece.type === "k") {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = state.board[nr][nc];
        if (!target || target.color === enemy) {
          pseudo.push({ from: { r, c }, to: { r: nr, c: nc } });
        }
      }
    }

    // Castling
    const homeRow = piece.color === "w" ? 7 : 0;
    if (r === homeRow && c === 4 && !isKingInCheck(state.board, piece.color)) {
      const canK = piece.color === "w" ? state.castling.wK : state.castling.bK;
      const canQ = piece.color === "w" ? state.castling.wQ : state.castling.bQ;

      if (
        canK &&
        !state.board[homeRow][5] &&
        !state.board[homeRow][6] &&
        state.board[homeRow][7]?.type === "r" &&
        state.board[homeRow][7]?.color === piece.color &&
        !isSquareAttacked(state.board, homeRow, 5, enemy) &&
        !isSquareAttacked(state.board, homeRow, 6, enemy)
      ) {
        pseudo.push({ from: { r, c }, to: { r: homeRow, c: 6 }, isCastle: "kingside" });
      }
      if (
        canQ &&
        !state.board[homeRow][3] &&
        !state.board[homeRow][2] &&
        !state.board[homeRow][1] &&
        state.board[homeRow][0]?.type === "r" &&
        state.board[homeRow][0]?.color === piece.color &&
        !isSquareAttacked(state.board, homeRow, 3, enemy) &&
        !isSquareAttacked(state.board, homeRow, 2, enemy)
      ) {
        pseudo.push({ from: { r, c }, to: { r: homeRow, c: 2 }, isCastle: "queenside" });
      }
    }
  }

  return pseudo.filter((mv) => {
    const nextBoard = applyMoveOnBoard(state.board, mv);
    return !isKingInCheck(nextBoard, piece.color);
  });
}

export function getAllLegalMoves(state: ChessState): ChessMove[] {
  const all: ChessMove[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.color === state.turn) {
        all.push(...getLegalMovesForSquare(state, r, c));
      }
    }
  }
  return all;
}

export function hasInsufficientMaterial(board: Array<Array<Piece | null>>): boolean {
  const pieces: Array<{ piece: Piece; r: number; c: number }> = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p) pieces.push({ piece: p, r, c });
    }
  }
  if (pieces.length === 2) return true; // K vs K
  if (pieces.length === 3) {
    const minor = pieces.find((x) => x.piece.type === "b" || x.piece.type === "n");
    return Boolean(minor); // K+B vs K or K+N vs K
  }
  if (pieces.length === 4) {
    const bishops = pieces.filter((x) => x.piece.type === "b");
    if (bishops.length === 2 && bishops[0].piece.color !== bishops[1].piece.color) {
      return (bishops[0].r + bishops[0].c) % 2 === (bishops[1].r + bishops[1].c) % 2;
    }
  }
  return false;
}

export function makeChessMove(state: ChessState, move: ChessMove): ChessState {
  const movingPiece = state.board[move.from.r][move.from.c];
  if (!movingPiece) return state;

  const captured = state.board[move.to.r][move.to.c] || move.isEnPassant;
  const nextBoard = applyMoveOnBoard(state.board, move);

  const castling = { ...state.castling };
  if (movingPiece.type === "k") {
    if (movingPiece.color === "w") { castling.wK = false; castling.wQ = false; }
    else { castling.bK = false; castling.bQ = false; }
  }
  if (move.from.r === 7 && move.from.c === 0) castling.wQ = false;
  if (move.from.r === 7 && move.from.c === 7) castling.wK = false;
  if (move.from.r === 0 && move.from.c === 0) castling.bQ = false;
  if (move.from.r === 0 && move.from.c === 7) castling.bK = false;
  if (move.to.r === 7 && move.to.c === 0) castling.wQ = false;
  if (move.to.r === 7 && move.to.c === 7) castling.wK = false;
  if (move.to.r === 0 && move.to.c === 0) castling.bQ = false;
  if (move.to.r === 0 && move.to.c === 7) castling.bK = false;

  let enPassant: SquarePos | null = null;
  if (movingPiece.type === "p" && Math.abs(move.to.r - move.from.r) === 2) {
    enPassant = { r: (move.from.r + move.to.r) / 2, c: move.from.c };
  }

  const nextTurn = opponent(state.turn);
  const halfMoveClock = movingPiece.type === "p" || captured ? 0 : state.halfMoveClock + 1;
  const fullMoveNumber = state.turn === "b" ? state.fullMoveNumber + 1 : state.fullMoveNumber;
  const inCheck = isKingInCheck(nextBoard, nextTurn);

  const nextState: ChessState = {
    board: nextBoard,
    turn: nextTurn,
    castling,
    enPassant,
    halfMoveClock,
    fullMoveNumber,
    status: "playing",
    winner: null,
    inCheck,
  };

  const legalResponses = getAllLegalMoves(nextState);
  if (legalResponses.length === 0) {
    if (inCheck) {
      nextState.status = "checkmate";
      nextState.winner = state.turn;
    } else {
      nextState.status = "stalemate";
    }
  } else if (halfMoveClock >= 100) {
    nextState.status = "draw_50";
  } else if (hasInsufficientMaterial(nextBoard)) {
    nextState.status = "draw_insufficient";
  }

  return nextState;
}

const PIECE_VALUES: Record<PieceType, number> = { p: 10, n: 30, b: 30, r: 50, q: 90, k: 900 };

export function pickAiChessMove(state: ChessState): ChessMove | null {
  const moves = getAllLegalMoves(state);
  if (moves.length === 0) return null;

  let bestScore = -Infinity;
  let bestMoves: ChessMove[] = [];
  for (const mv of moves) {
    const target = state.board[mv.to.r][mv.to.c];
    let score = target ? PIECE_VALUES[target.type] : mv.isEnPassant ? PIECE_VALUES.p : 0;
    if (mv.promotion === "q") score += 80;
    const after = makeChessMove(state, mv);
    if (after.status === "checkmate") score += 10000;
    else if (after.inCheck) score += 8;
    // Slight center preference
    score += 4 - Math.abs(3.5 - mv.to.c) * 0.5 - Math.abs(3.5 - mv.to.r) * 0.5;

    if (score > bestScore) {
      bestScore = score;
      bestMoves = [mv];
    } else if (score === bestScore) {
      bestMoves.push(mv);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

