import express from "express";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { Server, type Socket } from "socket.io";
import type { ClientToServerEvents, JoinResult, ServerToClientEvents } from "../shared/types.js";
import { Room } from "./room.js";

type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

const PORT = Number(process.env.PORT) || 3000;
const EMPTY_ROOM_TTL_MS = 10 * 60 * 1000;

const app = express();
const publicDir = fileURLToPath(new URL("../../public", import.meta.url));
app.use(express.static(publicDir));

const httpServer = createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer);

const rooms = new Map<string, Room>();
const socketRoom = new Map<string, Room>();

function newCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code: string;
  do {
    code = Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  } while (rooms.has(code));
  return code;
}

function cleanName(name: unknown): string {
  const n = typeof name === "string" ? name.trim().slice(0, 20) : "";
  return n || "Jogador";
}

function broadcast(room: Room): void {
  for (const [socketId, you] of room.connectedSockets()) {
    io.to(socketId).emit("state", room.state, you);
  }
}

function enterRoom(socket: GameSocket, room: Room, playerId: unknown, name: unknown): JoinResult {
  if (typeof playerId !== "string" || !playerId) return { ok: false, error: "Identificação inválida." };

  leaveCurrentRoom(socket);
  const res = room.join(playerId, cleanName(name), socket.id);
  if ("error" in res) return { ok: false, error: res.error };

  socketRoom.set(socket.id, room);
  broadcast(room);
  return { ok: true, code: room.state.code, you: res.you };
}

function leaveCurrentRoom(socket: GameSocket): void {
  const room = socketRoom.get(socket.id);
  if (!room) return;
  socketRoom.delete(socket.id);
  const player = room.playerBySocket(socket.id);
  if (player) room.leave(player);
  if (!room.state.players[1] && !room.state.players[2]) rooms.delete(room.state.code);
  else broadcast(room);
}

io.on("connection", (socket: GameSocket) => {
  socket.on("createRoom", (name, playerId, cb) => {
    if (typeof cb !== "function") return;
    const room = new Room(newCode());
    rooms.set(room.state.code, room);
    const res = enterRoom(socket, room, playerId, name);
    if (!res.ok) rooms.delete(room.state.code);
    cb(res);
  });

  socket.on("joinRoom", (code, name, playerId, cb) => {
    if (typeof cb !== "function") return;
    const room = rooms.get(String(code).trim().toUpperCase());
    if (!room) return cb({ ok: false, error: "Sala não encontrada." });
    cb(enterRoom(socket, room, playerId, name));
  });

  socket.on("play", (col) => {
    const room = socketRoom.get(socket.id);
    const player = room?.playerBySocket(socket.id);
    if (!room || !player) return;
    const error = room.play(player, col);
    if (error) socket.emit("gameError", error);
    else broadcast(room);
  });

  socket.on("rematch", () => {
    const room = socketRoom.get(socket.id);
    const player = room?.playerBySocket(socket.id);
    if (!room || !player) return;
    const error = room.rematch(player);
    if (error) socket.emit("gameError", error);
    else broadcast(room);
  });

  socket.on("leaveRoom", () => leaveCurrentRoom(socket));

  socket.on("disconnect", () => {
    const room = socketRoom.get(socket.id);
    if (!room) return;
    socketRoom.delete(socket.id);
    room.disconnect(socket.id);
    broadcast(room);
  });
});

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (room.emptySince !== null && now - room.emptySince > EMPTY_ROOM_TTL_MS) rooms.delete(code);
  }
}, 60 * 1000).unref();

httpServer.listen(PORT, () => {
  console.log(`Lig 4 rodando em http://localhost:${PORT}`);
});
