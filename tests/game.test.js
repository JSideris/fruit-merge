import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import gearbox from "gearbox2d";
import { Game, fruit } from "../src/game.js";
await gearbox.init({
  mode: "st",
  locateFile: () =>
    "data:application/wasm;base64," +
    readFileSync(
      "node_modules/gearbox2d/dist/wasm/gearbox-module-st.wasm",
    ).toString("base64"),
});
const game = new Game(() => 0);
function steps(n) {
  return Array.from({ length: n }, () => game.tick()).flat();
}
test("opening settles without scoring, repeated resets preserve collision handling", () => {
  game.reset();
  steps(240);
  assert.equal(game.score, 0);
  game.reset(false);
  game.next = 0;
  assert.ok(game.drop(-10));
  assert.ok(!game.drop(2));
  steps(90);
  assert.ok(game.drop(0));
  steps(120);
  assert.equal(game.score, 3);
  assert.equal(game.items.size, 1);
});
test("simultaneous neighbours consume the middle fruit only once", () => {
  game.reset(false);
  for (const x of [1, 1.29, 1.58]) game.spawn(x, 5.84, 0);
  steps(30);
  assert.equal(game.items.size, 2);
  assert.equal(game.score, 3);
});
test("top tier stays on the board", () => {
  game.reset(false);
  game.spawn(2, 4.84, 10);
  game.spawn(2, 2.55, 10);
  steps(180);
  assert.equal(game.items.size, 2);
  assert.equal(game.score, 0);
});
test("sustained overflow ends play, reset clears danger", () => {
  game.reset(false);
  for (const y of [4.85, 2.55, 0.25]) game.spawn(2, y, fruit.length - 1);
  steps(100);
  assert.ok(!game.over);
  steps(120);
  assert.ok(game.over);
  assert.ok(!game.drop(2));
  game.reset();
  assert.ok(!game.over);
  assert.equal(game.warning, 0);
});
test("a second quick merge earns a multiplier and waiting resets it", () => {
  game.reset(false);
  const pair = (x) => {
    game.spawn(x, 5.84, 0);
    game.spawn(x + 0.29, 5.84, 0);
  };
  pair(0.2);
  assert.equal(steps(8)[0].points, 3);
  pair(1.8);
  assert.equal(steps(90)[0].points, 6);
  pair(3.2);
  assert.equal(steps(8)[0].points, 3);
});
test("a blocked drop cannot inject overlapping fruit or advance the queue", () => {
  game.reset(false);
  game.spawn(2, 0.43, 2);
  assert.ok(!game.drop(2));
  assert.equal(game.current, 0);
  assert.equal(game.items.size, 1);
  assert.ok(game.drop(0.4));
});
