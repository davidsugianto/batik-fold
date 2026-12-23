import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/core/game.js';
import { WEEKS, dayOf, slotOf } from '../src/core/daily.js';
import { solve } from '../src/core/solver.js';
import { dailyLevel } from '../src/levels/daily.js';
import { LEVELS } from '../src/levels/levels.js';

const monday = dayOf(new Date(2026, 11, 21));
const every = Array.from({ length: 7 * WEEKS }, (_, i) => dailyLevel(monday + i));

test('every daily pattern can be solved and its par is the shortest way', () => {
  for (const l of every) assert.equal(solve(createState(l.size, l.base), l.target, l)?.length, l.par, l.id);
});

test('no pattern appears twice, neither in the pack nor in the levels', () => {
  assert.equal(new Set([...every, ...LEVELS].map((l) => l.target.join(''))).size, every.length + LEVELS.length);
});

// Two patterns that differ only in their colours feel like the same puzzle.
const shape = (l) => { const seen = []; return l.target.map((c) => { if (!seen.includes(c)) seen.push(c); return seen.indexOf(c); }).join(''); };
test('every daily pattern has a shape of its own', () => {
  assert.equal(new Set(every.map(shape)).size, every.length);
  const levels = new Set(LEVELS.map(shape));
  assert.deepEqual(every.filter((l) => levels.has(shape(l))).map((l) => l.id), []);
});

test('a started cloth never offers the dye it already has', () => {
  for (const l of every) if (l.base) assert.ok(l.base.every((c) => !l.dyes.some((d) => c & { Y: 1, R: 2, B: 4 }[d])), l.id);
});

test('weeks get harder from Monday to Sunday', () => {
  const mean = (w) => { const p = every.filter((l) => slotOf(l.day).weekday === w).map((l) => l.par); return p.reduce((a, b) => a + b) / p.length; };
  assert.ok(mean(0) < mean(2) && mean(2) < mean(5) && mean(5) < mean(6));
});

test('the same day gives everybody the same pattern', () => {
  assert.deepEqual(dailyLevel(monday), dailyLevel(monday));
  assert.deepEqual([dailyLevel(monday).id, dailyLevel(monday).day], [`d${monday}`, monday]);
});
