import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, apply, isSolved } from '../src/core/game.js';
import { solve } from '../src/core/solver.js';

const target = (rows) => Uint8Array.from(rows.join(''), Number);
const run = (state, actions) => actions.reduce((s, a) => apply(s, a), state);
const kit = (over) => ({ caps: ['dot', 'sq2'], dyes: ['Y', 'B'], folds: ['none', 'lr', 'ud', 'quad'], ...over });

test('solution reproduces the target', () => {
  const t = target(['0055', '0055', '5511', '5511']);
  const actions = solve(createState(4), t, kit());
  assert.equal(isSolved(run(createState(4), actions), t), true);
  assert.equal(actions.length, 4);
});

test('uses a fold when it saves steps', () => {
  const t = target(['0110', '1111', '1111', '0110']);
  const actions = solve(createState(4), t, kit());
  assert.deepEqual(actions.map((a) => a.type), ['fold', 'stamp', 'dip']);
});

test('does not use a fold the level does not offer', () => {
  const t = target(['0110', '1111', '1111', '0110']);
  assert.equal(solve(createState(4), t, kit({ folds: ['none'] })).length, 5);
});

test('big caps may overlap cells that are already waxed', () => {
  const t = target(['555555', '511115', '510015', '510015', '511115', '555555']);
  const actions = solve(createState(6), t, kit({ caps: ['sq2', 'sq4'], folds: ['none'] }));
  assert.equal(actions.length, 4);
});

test('continues from a half finished cloth', () => {
  const t = target(['0011', '0011', '1111', '1111']);
  const half = apply(createState(4), { type: 'stamp', cap: 'sq2', r: 0, c: 0 });
  assert.deepEqual(solve(half, t, kit()), [{ type: 'dip', dye: 'Y' }]);
});

test('solved cloth needs no actions', () => {
  assert.deepEqual(solve(createState(4), new Uint8Array(16), kit()), []);
});

test('reports a cloth that can no longer be solved', () => {
  const t = target(['0011', '0011', '1111', '1111']);
  const ruined = apply(createState(4), { type: 'dip', dye: 'Y' });
  assert.equal(solve(ruined, t, kit()), null);
  const wrongWax = apply(createState(4), { type: 'stamp', cap: 'sq2', r: 2, c: 2 });
  assert.equal(solve(wrongWax, t, kit()), null);
});

// Independent oracle: plain breadth-first search over real game states.
function bruteForce(size, t, k, base) {
  const key = (s) => `${s.colors.join('')}|${s.wax.join('')}|${s.fold}`;
  let frontier = [createState(size, base)];
  const seen = new Set(frontier.map(key));
  for (let depth = 0; depth <= 12; depth++) {
    if (frontier.some((s) => isSolved(s, t))) return depth;
    const next = [];
    for (const s of frontier) {
      const actions = [
        ...k.folds.map((fold) => ({ type: 'fold', fold })),
        ...k.dyes.map((dye) => ({ type: 'dip', dye })),
      ];
      for (const cap of k.caps) for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) actions.push({ type: 'stamp', cap, r, c });
      for (const a of actions) {
        const n = apply(s, a);
        if (!n) continue;
        // Prune cells that can never be repaired; this does not depend on the solver.
        if (n.colors.some((color, i) => (color & ~t[i]) || (n.wax[i] && color !== t[i]))) continue;
        if (seen.has(key(n))) continue;
        seen.add(key(n));
        next.push(n);
      }
    }
    frontier = next;
  }
  return null;
}

test('matches brute force on small cloths', () => {
  const cases = [
    [['0110', '1551', '1551', '0110'], kit()],
    [['0011', '0555', '1555', '1551'], kit()],
    [['0000', '5115', '5115', '0000'], kit({ caps: ['h2', 'v2', 'dot'] })],
    [['4004', '0440', '0440', '4004'], kit({ caps: ['diag', 'dot'] })],
    [['0415', '4155', '1555', '5555'], kit()],
  ];
  for (const [rows, k] of cases) {
    const t = target(rows);
    const found = solve(createState(4), t, k);
    assert.equal(found ? found.length : null, bruteForce(4, t, k), rows.join('/'));
    if (found) assert.ok(isSolved(run(createState(4), found), t));
  }
});

test('pre-dyed cloth matches brute force', () => {
  const base = target(['1111', '0000', '0000', '1111']);
  const k = kit({ dyes: ['R', 'B'] });
  for (const recipe of [
    [{ type: 'fold', fold: 'ud' }, { type: 'stamp', cap: 'sq2', r: 0, c: 1 }, { type: 'dip', dye: 'R' }],
    [{ type: 'stamp', cap: 'sq2', r: 0, c: 0 }, { type: 'dip', dye: 'R' }, { type: 'stamp', cap: 'sq2', r: 2, c: 2 }, { type: 'dip', dye: 'B' }],
  ]) {
    const t = run(createState(4, base), recipe).colors;
    const found = solve(createState(4, base), t, k);
    assert.ok(isSolved(run(createState(4, base), found), t));
    assert.equal(found.length, bruteForce(4, t, k, base));
  }
});
