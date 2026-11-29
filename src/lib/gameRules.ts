export function hasValid2048Moves(board: number[]): boolean {
  if (board.length !== 16) return false;
  for (let i = 0; i < 16; i++) {
    if (board[i] === 0) return true;
    const row = Math.floor(i / 4);
    const col = i % 4;
    if (col < 3 && board[i] === board[i + 1]) return true;
    if (row < 3 && board[i] === board[i + 4]) return true;
  }
  return false;
}

export function applyBreakoutBallMiss(currentLives: number): {
  livesRemaining: number;
  isGameOver: boolean;
} {
  const nextLives = Math.max(0, currentLives - 1);
  return {
    livesRemaining: nextLives,
    isGameOver: nextLives === 0,
  };
}

export function isBreakoutWin(remainingBricks: number): boolean {
  return remainingBricks <= 0;
}

export function isSnakeCollision(
  head: { x: number; y: number },
  body: Array<{ x: number; y: number }>,
  gridSize: number
): boolean {
  if (head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize) {
    return true;
  }
  return body.some((segment) => segment.x === head.x && segment.y === head.y);
}
