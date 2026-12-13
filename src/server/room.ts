import type { PlayerNum, RoomState } from "../shared/types.js";
import { createBoard, dropPiece, findWin, isFull } from "./game.js";

interface Seat {
  playerId: string;
  socketId: string | null;
}

export class Room {
  readonly state: RoomState;
  private seats: Record<PlayerNum, Seat | null> = { 1: null, 2: null };
  emptySince: number | null = null;

  constructor(code: string) {
    this.state = {
      code,
      board: createBoard(),
      players: { 1: null, 2: null },
      turn: 1,
      status: "waiting",
      winner: null,
      winningCells: [],
      lastMove: null,
      score: { 1: 0, 2: 0, draws: 0 },
      rematch: { 1: false, 2: false },
      gameNumber: 1,
    };
  }

  join(playerId: string, name: string, socketId: string): { you: PlayerNum } | { error: string } {
    const existing = this.seatOf(playerId);
    if (existing) {
      this.seats[existing]!.socketId = socketId;
      this.state.players[existing] = { name, connected: true };
      this.emptySince = null;
      return { you: existing };
    }

    const free: PlayerNum | null = !this.seats[1] ? 1 : !this.seats[2] ? 2 : null;
    if (!free) return { error: "Esta sala já está cheia." };

    this.seats[free] = { playerId, socketId };
    this.state.players[free] = { name, connected: true };
    this.emptySince = null;

    if (this.seats[1] && this.seats[2]) {
      this.state.score = { 1: 0, 2: 0, draws: 0 };
      this.state.gameNumber = 1;
      this.startGame();
    }
    return { you: free };
  }

  leave(player: PlayerNum): void {
    this.seats[player] = null;
    this.state.players[player] = null;
    this.state.status = "waiting";
    this.state.board = createBoard();
    this.state.winner = null;
    this.state.winningCells = [];
    this.state.lastMove = null;
    this.state.rematch = { 1: false, 2: false };
    this.state.score = { 1: 0, 2: 0, draws: 0 };
    this.updateEmpty();
  }

  disconnect(socketId: string): PlayerNum | null {
    const player = this.playerBySocket(socketId);
    if (!player) return null;
    this.seats[player]!.socketId = null;
    this.state.players[player]!.connected = false;
    this.updateEmpty();
    return player;
  }

  play(player: PlayerNum, col: number): string | null {
    const s = this.state;
    if (s.status !== "playing") return "A partida não está em andamento.";
    if (s.turn !== player) return "Não é a sua vez.";
    if (!Number.isInteger(col) || col < 0 || col >= s.board[0].length) return "Coluna inválida.";

    const row = dropPiece(s.board, col, player);
    if (row === -1) return "Essa coluna está cheia.";
    s.lastMove = { row, col };

    const win = findWin(s.board, row, col);
    if (win) {
      s.status = "finished";
      s.winner = player;
      s.winningCells = win;
      s.score[player]++;
    } else if (isFull(s.board)) {
      s.status = "finished";
      s.winner = null;
      s.score.draws++;
    } else {
      s.turn = player === 1 ? 2 : 1;
    }
    return null;
  }

  rematch(player: PlayerNum): string | null {
    if (this.state.status !== "finished") return "A partida ainda não terminou.";
    this.state.rematch[player] = true;
    if (this.state.rematch[1] && this.state.rematch[2]) {
      this.state.gameNumber++;
      this.startGame();
    }
    return null;
  }

  playerBySocket(socketId: string): PlayerNum | null {
    if (this.seats[1]?.socketId === socketId) return 1;
    if (this.seats[2]?.socketId === socketId) return 2;
    return null;
  }

  connectedSockets(): [string, PlayerNum][] {
    const out: [string, PlayerNum][] = [];
    for (const p of [1, 2] as const) {
      const id = this.seats[p]?.socketId;
      if (id) out.push([id, p]);
    }
    return out;
  }

  private seatOf(playerId: string): PlayerNum | null {
    if (this.seats[1]?.playerId === playerId) return 1;
    if (this.seats[2]?.playerId === playerId) return 2;
    return null;
  }

  private startGame(): void {
    const s = this.state;
    s.board = createBoard();
    s.status = "playing";
    s.winner = null;
    s.winningCells = [];
    s.lastMove = null;
    s.rematch = { 1: false, 2: false };
    s.turn = s.gameNumber % 2 === 1 ? 1 : 2;
  }

  private updateEmpty(): void {
    const anyoneConnected = this.connectedSockets().length > 0;
    this.emptySince = anyoneConnected ? null : Date.now();
  }
}
