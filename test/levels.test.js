import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, LEVELS, parseRecipe } from '../src/levels/levels.js';
import { CAPS, DYES, FOLDS, apply, createState, isSolved } from '../src/core/game.js';
import { solve } from '../src/core/solver.js';

test('recipe text becomes actions', () => {
  assert.deepEqual(parseRecipe('quad sq2@1,0 Y'), [
    { type: 'fold', fold: 'quad' },
    { type: 'stamp', cap: 'sq2', r: 1, c: 0 },
    { type: 'dip', dye: 'Y' },
  ]);
});

test('sixty different patterns in six chapters of ten', () => {
  assert.deepEqual(CHAPTERS.map((c) => c.length), [10, 10, 10, 10, 10, 10]);
  assert.equal(new Set(LEVELS.map((l) => l.id)).size, 60);
  assert.equal(new Set(LEVELS.map((l) => l.target.join(''))).size, 60);
});

test('chapters get longer on average', () => {
  const means = CHAPTERS.map((c) => c.reduce((sum, l) => sum + l.par, 0) / c.length);
  assert.ok(means[0] < means[1] && means[1] < means[2] && means[4] < means[5], means.join(' '));
});

test('a cloth never starts with a dye the level also offers', () => {
  // The solver relies on this to prove its answer is the shortest.
  for (const l of LEVELS) for (const d of l.dyes) assert.ok(!l.base?.some((c) => c & DYES[d]), l.id);
});

for (const level of LEVELS) {
  test(`level ${level.id} is solvable and par is the shortest solution`, () => {
    assert.ok(level.caps.every((c) => CAPS[c]) && level.dyes.every((d) => DYES[d]) && level.folds.every((f) => FOLDS.includes(f)));
    const start = createState(level.size, level.base);
    assert.equal(isSolved(start, level.target), false);
    const actions = solve(start, level.target, level);
    assert.equal(actions.length, level.par);
    assert.ok(isSolved(actions.reduce((s, a) => apply(s, a), start), level.target));
  });
}
