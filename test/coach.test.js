import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buttonsFor, coached } from '../src/core/coach.js';

const shown = (finished, board = {}) => Object.entries(buttonsFor(finished, { solved: false, dead: false, ...board })).filter(([, on]) => on).map(([id]) => id).sort();

test('a new player sees no action button until it is useful', () => {
  assert.deepEqual(shown(0), []);
  assert.deepEqual(shown(0, { solved: true }), ['finish']);
  assert.deepEqual(shown(0, { dead: true }), ['undo']);
});

test('action buttons arrive over the first levels and then stay', () => {
  assert.deepEqual(shown(1), ['finish', 'undo']);
  assert.deepEqual(shown(2), ['finish', 'hint', 'undo']);
  assert.deepEqual(shown(3), ['finish', 'hint', 'reset', 'undo']);
  assert.deepEqual(shown(60), ['finish', 'hint', 'reset', 'undo']);
});

test('the hand leads all of level 1 and the first fold of level 11', () => {
  assert.equal(coached(0, 0, false), true);
  assert.equal(coached(0, 5, false), true);
  assert.equal(coached(1, 0, false), false);
  assert.equal(coached(10, 0, false), true);
  assert.equal(coached(10, 1, false), false);
});

test('the hand never returns on a level the player has finished', () => {
  assert.equal(coached(0, 0, true), false);
  assert.equal(coached(10, 0, true), false);
});
