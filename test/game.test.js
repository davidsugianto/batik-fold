import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, apply, isSolved, mismatches, stars, colorsToRows } from '../src/core/game.js';

const fresh = (size = 4) => createState(size);
const play = (state, ...actions) => actions.reduce((s, a) => {
  const next = apply(s, a);
  assert.ok(next, `illegal action ${JSON.stringify(a)}`);
  return next;
}, state);
const stamp = (cap, r, c) => ({ type: 'stamp', cap, r, c });
const dip = (dye) => ({ type: 'dip', dye });
const fold = (f) => ({ type: 'fold', fold: f });

test('dye colours every unwaxed cell', () => {
  assert.deepEqual(colorsToRows(play(fresh(), dip('Y'))), ['1111', '1111', '1111', '1111']);
});

test('wax locks the colour a cell had when it was stamped', () => {
  const s = play(fresh(), stamp('sq2', 0, 0), dip('Y'));
  assert.deepEqual(colorsToRows(s), ['0011', '0011', '1111', '1111']);
});

test('dyes mix where the cloth is open', () => {
  const s = play(fresh(), dip('Y'), stamp('sq2', 2, 2), dip('B'));
  assert.deepEqual(colorsToRows(s), ['5555', '5555', '5511', '5511']);
});

test('left-right fold mirrors a stamp', () => {
  const s = play(fresh(), fold('lr'), stamp('dot', 1, 0), dip('R'));
  assert.deepEqual(colorsToRows(s), ['2222', '0220', '2222', '2222']);
});

test('top-bottom fold mirrors a stamp', () => {
  const s = play(fresh(), fold('ud'), stamp('dot', 0, 1), dip('R'));
  assert.deepEqual(colorsToRows(s), ['2022', '2222', '2222', '2022']);
});

test('quad fold prints a stamp in four places', () => {
  const s = play(fresh(), fold('quad'), stamp('dot', 0, 0), dip('R'));
  assert.deepEqual(colorsToRows(s), ['0220', '2222', '2222', '0220']);
});

test('stamp must fit inside the folded cloth', () => {
  assert.equal(apply(fresh(), stamp('sq2', 3, 0)), null);
  assert.equal(apply(play(fresh(), fold('lr')), stamp('sq2', 0, 1)), null);
  assert.equal(apply(fresh(), stamp('sq2', -1, 0)), null);
});

test('actions that change nothing are refused', () => {
  const waxed = play(fresh(), stamp('sq2', 0, 0));
  assert.equal(apply(waxed, stamp('dot', 1, 1)), null);
  assert.equal(apply(fresh(), fold('none')), null);
  assert.equal(apply(play(fresh(), dip('Y')), dip('Y')), null);
});

test('every action costs one step and leaves the old state alone', () => {
  const start = fresh();
  const s = play(start, fold('lr'), stamp('dot', 0, 0), dip('Y'));
  assert.equal(s.steps, 3);
  assert.equal(start.steps, 0);
  assert.ok(start.wax.every((w) => w === 0));
});

test('solved only when every cell matches', () => {
  const target = play(fresh(), stamp('sq2', 0, 0), dip('Y')).colors;
  assert.equal(isSolved(play(fresh(), stamp('sq2', 0, 0), dip('Y')), target), true);
  const wrong = play(fresh(), stamp('dot', 0, 0), dip('Y'));
  assert.equal(isSolved(wrong, target), false);
  assert.deepEqual(mismatches(wrong, target), [1, 4, 5]);
});

test('stars reward solutions near par', () => {
  assert.deepEqual([4, 5, 6, 7, 8].map((n) => stars(n, 5)), [3, 3, 2, 2, 1]);
});

test('a cloth can start with colours already in it', () => {
  const s = play(createState(4, [1, 1, 1, 1, ...Array(12).fill(0)]), stamp('sq2', 0, 0), dip('R'));
  assert.deepEqual(colorsToRows(s), ['1133', '0022', '2222', '2222']);
});
