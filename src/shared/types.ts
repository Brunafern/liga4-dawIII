// Tipos compartilhados entre servidor e cliente.

export const ROWS = 6;
export const COLS = 7;

/** 0 = vazio, 1 = ficha do jogador 1, 2 = ficha do jogador 2 */
export type Cell = 0 | 1 | 2;
export type PlayerNum = 1 | 2;

export interface PlayerInfo {
  name: string;
  connected: boolean;
}

export type GameStatus = "waiting" | "playing" | "finished";

export interface RoomState {
  code: string;
  /** board[linha][coluna], linha 0 é o topo */
  board: Cell[][];
  players: Record<PlayerNum, PlayerInfo | null>;
  turn: PlayerNum;
  status: GameStatus;
  /** Preenchido quando status === "finished"; null nesse caso significa empate */
  winner: PlayerNum | null;
  winningCells: [number, number][];
  lastMove: { row: number; col: number } | null;
  score: { 1: number; 2: number; draws: number };
  rematch: Record<PlayerNum, boolean>;
  /** Incrementa a cada nova partida na sala */
  gameNumber: number;
}

export type JoinResult =
  | { ok: true; code: string; you: PlayerNum }
  | { ok: false; error: string };

export interface ClientToServerEvents {
  createRoom: (name: string, playerId: string, cb: (res: JoinResult) => void) => void;
  joinRoom: (code: string, name: string, playerId: string, cb: (res: JoinResult) => void) => void;
  play: (col: number) => void;
  rematch: () => void;
  leaveRoom: () => void;
}

export interface ServerToClientEvents {
  state: (state: RoomState, you: PlayerNum) => void;
  gameError: (message: string) => void;
}
