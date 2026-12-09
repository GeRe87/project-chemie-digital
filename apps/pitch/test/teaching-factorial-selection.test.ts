import assert from "node:assert/strict";
import test from "node:test";
import { factorialRuns, inspectFactorialSelection } from "../src/teaching-factorial-selection.ts";

test("the full run sheet crosses all four factors in standard order", () => {
  assert.equal(new Set(factorialRuns.map(row => row.join(","))).size, 16);
  assert.deepEqual(factorialRuns[1], [1, -1, -1, -1]);
  const full = inspectFactorialSelection(factorialRuns);
  assert.deepEqual(full.sums, [0, 0, 0, 0]);
  assert.equal(full.rank, 5);
  assert.deepEqual(full.aliases, []);
  assert.equal(full.solved, false);
});

test("eight runs on one level of D are insufficient", () => {
  const face = inspectFactorialSelection(factorialRuns.slice(0, 8));
  assert.deepEqual(face.sums, [0, 0, 0, -8]);
  assert.equal(face.rank, 4);
  assert.equal(face.solved, false);
  assert.equal(inspectFactorialSelection([]).rank, 0);
});

test("both balanced half fractions retain the correct signed aliases", () => {
  for (const fraction of [-1, 1]) {
    const rows = factorialRuns.filter(row => row.reduce((total, x) => total * x, 1) === fraction);
    const selection = inspectFactorialSelection(rows);
    assert.deepEqual(selection.sums, [0, 0, 0, 0]);
    assert.equal(selection.rank, 5);
    assert.equal(selection.solved, true);
    assert.ok(selection.mainPairDots.every(({ value }) => value === 0));
    const sign = fraction < 0 ? "−" : "";
    assert.deepEqual(selection.aliases, ["AB = " + sign + "CD", "AC = " + sign + "BD", "AD = " + sign + "BC"]);
  }
});
