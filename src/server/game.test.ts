import assert from "node:assert/strict";
import { test } from "node:test";
import { createBoard, dropPiece, findWin } from "./game.js";

test("ficha cai até a linha mais baixa livre", () => {
  const b = createBoard();
  assert.equal(dropPiece(b, 3, 1), 5);
  assert.equal(dropPiece(b, 3, 2), 4);
});

test("coluna cheia retorna -1", () => {
  const b = createBoard();
  for (let i = 0; i < 6; i++) dropPiece(b, 0, 1);
  assert.equal(dropPiece(b, 0, 2), -1);
});

test("vitória horizontal, vertical e nas duas diagonais", () => {
  let b = createBoard();
  for (let c = 0; c < 4; c++) dropPiece(b, c, 1);
  assert.equal(findWin(b, 5, 3)?.length, 4);

  b = createBoard();
  for (let i = 0; i < 4; i++) dropPiece(b, 6, 2);
  assert.equal(findWin(b, 2, 6)?.length, 4);

  // diagonal /  (de baixo-esquerda para cima-direita)
  b = createBoard();
  b[5][0] = 1; b[4][1] = 1; b[3][2] = 1; b[2][3] = 1;
  assert.equal(findWin(b, 3, 2)?.length, 4);

  // diagonal \
  b = createBoard();
  b[2][3] = 2; b[3][4] = 2; b[4][5] = 2; b[5][6] = 2;
  assert.equal(findWin(b, 2, 3)?.length, 4);
});

test("três em linha não vence", () => {
  const b = createBoard();
  for (let c = 0; c < 3; c++) dropPiece(b, c, 1);
  assert.equal(findWin(b, 5, 2), null);
});
