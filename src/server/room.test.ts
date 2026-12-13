import assert from "node:assert/strict";
import { test } from "node:test";
import { Room } from "./room.js";

function fullRoom(): Room {
  const room = new Room("TESTE");
  room.join("a", "Ana", "s1");
  room.join("b", "Beto", "s2");
  return room;
}

test("partida começa quando o segundo jogador entra", () => {
  const room = new Room("TESTE");
  assert.deepEqual(room.join("a", "Ana", "s1"), { you: 1 });
  assert.equal(room.state.status, "waiting");
  assert.deepEqual(room.join("b", "Beto", "s2"), { you: 2 });
  assert.equal(room.state.status, "playing");
});

test("terceiro jogador não entra", () => {
  const room = fullRoom();
  assert.ok("error" in room.join("c", "Caio", "s3"));
});

test("só joga quem está na vez", () => {
  const room = fullRoom();
  assert.notEqual(room.play(2, 0), null);
  assert.equal(room.play(1, 0), null);
  assert.equal(room.state.turn, 2);
});

test("vitória encerra a partida e conta no placar", () => {
  const room = fullRoom();
  for (let c = 0; c < 3; c++) {
    room.play(1, c);
    room.play(2, 6);
  }
  room.play(1, 3);
  assert.equal(room.state.status, "finished");
  assert.equal(room.state.winner, 1);
  assert.equal(room.state.score[1], 1);
  assert.notEqual(room.play(2, 5), null);
});

test("revanche precisa dos dois e troca quem começa", () => {
  const room = fullRoom();
  for (let c = 0; c < 3; c++) {
    room.play(1, c);
    room.play(2, 6);
  }
  room.play(1, 3);
  room.rematch(1);
  assert.equal(room.state.status, "finished");
  room.rematch(2);
  assert.equal(room.state.status, "playing");
  assert.equal(room.state.turn, 2);
  assert.equal(room.state.score[1], 1);
});

test("empate quando o tabuleiro enche sem vencedor", () => {
  const room = fullRoom();
  const order = [0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 2, 3, 2, 3, 2, 3, 3, 2, 3, 2, 3, 2, 4, 5, 4, 5, 4, 5, 5, 4, 5, 4, 5, 4, 6, 6, 6, 6, 6, 6];
  for (const col of order) {
    assert.equal(room.play(room.state.turn, col), null);
  }
  assert.equal(room.state.status, "finished");
  assert.equal(room.state.winner, null);
  assert.equal(room.state.score.draws, 1);
});

test("reconectar com o mesmo playerId mantém a vaga", () => {
  const room = fullRoom();
  room.disconnect("s1");
  assert.equal(room.state.players[1]?.connected, false);
  assert.deepEqual(room.join("a", "Ana", "s9"), { you: 1 });
  assert.equal(room.state.players[1]?.connected, true);
  assert.equal(room.state.status, "playing");
});
