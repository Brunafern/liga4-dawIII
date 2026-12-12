import type { Socket } from "socket.io-client";
import {
  COLS,
  ROWS,
  type ClientToServerEvents,
  type JoinResult,
  type PlayerNum,
  type RoomState,
  type ServerToClientEvents,
} from "../shared/types.js";

// O cliente do Socket.IO é carregado por <script> em index.html e fica global.
declare const io: () => Socket<ServerToClientEvents, ClientToServerEvents>;

const socket = io();

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const lobby = $("lobby");
const game = $("game");
const nameInput = $<HTMLInputElement>("name");
const codeInput = $<HTMLInputElement>("code");
const boardEl = $("board");
const statusEl = $("status");
const rematchBtn = $<HTMLButtonElement>("rematch");
const toast = $("toast");

const playerId = localStorage.getItem("liga4-player") ?? crypto.randomUUID();
localStorage.setItem("liga4-player", playerId);
nameInput.value = localStorage.getItem("liga4-name") ?? "";

const urlCode = new URLSearchParams(location.search).get("sala");
if (urlCode) codeInput.value = urlCode.toUpperCase();

let you: PlayerNum | null = null;
let state: RoomState | null = null;
let lastAnimated = "";

const cells: HTMLElement[][] = [];
const columns: HTMLElement[] = [];
for (let c = 0; c < COLS; c++) {
  const column = document.createElement("div");
  column.className = "column";
  column.setAttribute("role", "button");
  column.setAttribute("aria-label", `Coluna ${c + 1}`);
  column.addEventListener("click", () => play(c));
  for (let r = 0; r < ROWS; r++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    column.appendChild(cell);
    (cells[r] ??= [])[c] = cell;
  }
  boardEl.appendChild(column);
  columns.push(column);
}

function play(col: number): void {
  if (!state || state.status !== "playing" || state.turn !== you) return;
  if (state.board[0][col] !== 0) return;
  socket.emit("play", col);
}

function getName(): string {
  const name = nameInput.value.trim();
  localStorage.setItem("liga4-name", name);
  return name;
}

function onJoin(res: JoinResult): void {
  if (!res.ok) {
    showToast(res.error);
    sessionStorage.removeItem("liga4-room");
    return;
  }
  you = res.you;
  sessionStorage.setItem("liga4-room", res.code);
  history.replaceState(null, "", `?sala=${res.code}`);
  lobby.hidden = true;
  game.hidden = false;
}

$("create").addEventListener("click", () => {
  socket.emit("createRoom", getName(), playerId, onJoin);
});

$("join-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const code = codeInput.value.trim().toUpperCase();
  if (!code) return showToast("Digite o código da sala.");
  socket.emit("joinRoom", code, getName(), playerId, onJoin);
});

$("leave").addEventListener("click", () => {
  socket.emit("leaveRoom");
  sessionStorage.removeItem("liga4-room");
  history.replaceState(null, "", location.pathname);
  you = null;
  state = null;
  codeInput.value = "";
  game.hidden = true;
  lobby.hidden = false;
});

$("copy-link").addEventListener("click", async () => {
  const link = location.href;
  try {
    await navigator.clipboard.writeText(link);
    showToast("Link copiado! Envie para o seu adversário.");
  } catch {
    // Clipboard só funciona em HTTPS/localhost; fora disso mostramos o link.
    prompt("Copie o link e envie para o seu adversário:", link);
  }
});

rematchBtn.addEventListener("click", () => socket.emit("rematch"));

socket.on("connect", () => {
  const saved = sessionStorage.getItem("liga4-room");
  if (saved) socket.emit("joinRoom", saved, getName(), playerId, onJoin);
});

socket.on("state", (s, me) => {
  state = s;
  you = me;
  render();
});

socket.on("gameError", showToast);

function render(): void {
  if (!state || !you) return;
  const s = state;
  const opponent: PlayerNum = you === 1 ? 2 : 1;

  $("room-code").textContent = s.code;
  for (const p of [1, 2] as const) {
    const info = s.players[p];
    const label = info ? info.name + (p === you ? " (você)" : "") : "Aguardando…";
    $(`name${p}`).textContent = label;
    $(`score${p}`).textContent = String(s.score[p]);
    const box = document.querySelector(`.player.p${p}`)!;
    box.classList.toggle("active", s.status === "playing" && s.turn === p);
    box.classList.toggle("offline", !info || !info.connected);
  }
  $("draws").textContent = String(s.score.draws);

  const moveKey = s.lastMove ? `${s.gameNumber}:${s.lastMove.row}:${s.lastMove.col}` : "";
  const winning = new Set(s.winningCells.map(([r, c]) => `${r}:${c}`));
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = s.board[r][c];
      const cell = cells[r][c];
      cell.className = "cell" + (v ? ` p${v}` : "");
      if (winning.has(`${r}:${c}`)) cell.classList.add("win");
    }
  }
  if (s.lastMove && moveKey !== lastAnimated) {
    const cell = cells[s.lastMove.row][s.lastMove.col];
    void cell.offsetWidth; // reinicia a animação
    cell.classList.add("last");
  }
  lastAnimated = moveKey;

  const myTurn = s.status === "playing" && s.turn === you;
  boardEl.classList.toggle("my-turn", myTurn);
  columns.forEach((col, c) => col.classList.toggle("full", s.board[0][c] !== 0));

  const oppInfo = s.players[opponent];
  const oppName = oppInfo?.name ?? "Adversário";
  let msg: string;
  if (s.status === "waiting") {
    msg = "Aguardando adversário… Envie o código da sala ou o link.";
  } else if (s.status === "playing") {
    msg = myTurn ? "Sua vez!" : `Vez de ${oppName}…`;
    if (oppInfo && !oppInfo.connected) msg += ` (${oppName} desconectou, aguardando retorno)`;
  } else {
    if (s.winner === null) msg = "Empate! O tabuleiro encheu.";
    else if (s.winner === you) msg = "Você venceu! 🎉";
    else msg = `${oppName} venceu!`;
    if (s.rematch[you] && !s.rematch[opponent]) msg += ` Aguardando ${oppName} aceitar a revanche…`;
    else if (s.rematch[opponent]) msg += ` ${oppName} quer jogar de novo.`;
  }
  statusEl.textContent = msg;

  rematchBtn.hidden = s.status !== "finished" || s.rematch[you];
}

let toastTimer: number | undefined;
function showToast(message: string): void {
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toast.hidden = true), 3000);
}
