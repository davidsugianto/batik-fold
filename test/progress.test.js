import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTER_HINTS, FREE_HINTS, chapterStars, completeLevel, finishedCount, nextLevel, parseProgress, record, totalStars, unlocked } from '../src/core/progress.js';

const fresh = { v: 2, stars: {}, daily: {}, motifs: {}, hints: FREE_HINTS, sound: true, music: true, lang: null };

test('missing or broken saves start fresh', () => {
  for (const raw of ['', null, undefined, '{oops', '[]', 'null', [], 7, { stars: 5 }]) assert.deepEqual(parseProgress(raw), fresh);
});

test('reads a save given as text or as an object', () => {
  const save = { v: 2, stars: { a: 3 }, daily: {}, motifs: {}, hints: 1, sound: false, music: false, lang: 'id' };
  assert.deepEqual(parseProgress(save), save);
  assert.deepEqual(parseProgress(JSON.stringify(save)), save);
});

test('invalid values fall back one by one', () => {
  const p = parseProgress({ stars: { a: 3, b: 9, c: 'x' }, hints: -4, sound: 'no', lang: 'xx' });
  assert.deepEqual(p, { ...fresh, stars: { a: 3 } });
});

test('keeps the best result', () => {
  let p = record(parseProgress(''), 'a', 2);
  p = record(p, 'a', 1);
  p = record(p, 'b', 3);
  assert.deepEqual(p.stars, { a: 2, b: 3 });
  assert.equal(totalStars(p), 5);
  assert.equal(chapterStars(p, ['b', 'c']), 3);
});

test('a level opens when the one before it is finished', () => {
  const ids = ['a', 'b', 'c'];
  const p = record(parseProgress(''), 'a', 1);
  assert.deepEqual(ids.map((_, i) => unlocked(p, ids, i)), [true, true, false]);
  assert.equal(nextLevel(p, ids), 1);
  assert.equal(nextLevel(ids.reduce((q, id) => record(q, id, 1), p), ids), 0);
});

test('finishing a chapter gives hints once', () => {
  const chapter = ['a', 'b'];
  let r = completeLevel(parseProgress(''), chapter, 'a', 2);
  assert.equal(r.bonus, 0);
  r = completeLevel(r.progress, chapter, 'b', 1);
  assert.equal(r.bonus, CHAPTER_HINTS);
  assert.equal(r.progress.hints, FREE_HINTS + CHAPTER_HINTS);
  r = completeLevel(r.progress, chapter, 'b', 3);
  assert.equal(r.bonus, 0);
  assert.deepEqual(r.progress.stars, { a: 2, b: 3 });
  assert.equal(r.progress.hints, FREE_HINTS + CHAPTER_HINTS);
});

test('counts finished levels, for a chapter or overall', () => {
  const p = parseProgress({ stars: { a: 3, c: 1 } });
  assert.equal(finishedCount(p, ['a', 'b', 'c']), 2);
  assert.equal(finishedCount(p, ['b']), 0);
});
