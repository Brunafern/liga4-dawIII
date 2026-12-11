import { COLS, ROWS, type Cell, type PlayerNum } from "../shared/types.js";

export function createBoard(): Cell[][] {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(0));
}

/** Solta uma ficha na coluna. Retorna a linha onde ela parou, ou -1 se a coluna estiver cheia. */
export function dropPiece(board: Cell[][], col: number, player: PlayerNum): number {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row][col] === 0) {
      board[row][col] = player;
      return row;
    }
  }
  return -1;
}

const DIRECTIONS: [number, number][] = [
  [0, 1], // horizontal
  [1, 0], // vertical
  [1, 1], // diagonal \
  [1, -1], // diagonal /
];

/**
 * Verifica se a ficha em (row, col) formou uma sequência de 4 ou mais.
 * Retorna as células da sequência vencedora, ou null.
 */
export function findWin(board: Cell[][], row: number, col: number): [number, number][] | null {
  const player = board[row][col];
  if (player === 0) return null;

  for (const [dr, dc] of DIRECTIONS) {
    const cells: [number, number][] = [[row, col]];
    for (const sign of [1, -1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] === player) {
        cells.push([r, c]);
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

export function isFull(board: Cell[][]): boolean {
  return board[0].every((cell) => cell !== 0);
}
