import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, motifChoices, motifOf, newItems, nextGift, owns } from '../src/core/shop.js';
import { parseProgress } from '../src/core/progress.js';
import { CHAPTERS } from '../src/levels/levels.js';

const chapters = CHAPTERS.map((levels) => levels.map((l) => l.id));
const done = (n, days = 0) => parseProgress({
  stars: Object.fromEntries(chapters.slice(0, n).flat().map((id) => [id, 1])),
  daily: Object.fromEntries(Array.from({ length: days }, (_, i) => [1000 + i, 2])),
});
const owned = (p) => ITEMS.filter((item) => owns(p, item, chapters)).map((item) => item.id);

test('nine items: one for every chapter and three for daily patterns', () => {
  assert.equal(new Set(ITEMS.map((i) => i.id)).size, 9);
  assert.deepEqual(ITEMS.filter((i) => i.days).map((i) => i.days), [7, 14, 30]);
  assert.deepEqual(ITEMS.filter((i) => !i.days).map((i) => i.chapter), [0, 1, 2, 3, 4, 5]);
});

test('players from before the shop get what they already earned', () => {
  assert.deepEqual(owned(done(0)), []);
  assert.equal(owned(done(2)).length, 2);
  assert.equal(owned(done(6, 30)).length, 9);
  assert.equal(owned(done(0, 13)).length, 1);
});

test('newItems names what a win just earned', () => {
  assert.deepEqual(newItems(done(0), done(1), chapters).map((i) => i.id), [ITEMS[0].id]);
  assert.deepEqual(newItems(done(1), done(1), chapters), []);
  assert.deepEqual(newItems(done(1, 6), done(1, 7), chapters).map((i) => i.days), [7]);
});

test('nextGift counts towards the next daily item', () => {
  assert.equal(nextGift(0).days, 7);
  assert.equal(nextGift(7).days, 14);
  assert.equal(nextGift(30), null);
});

test('an item wears its own chapter until the player picks another finished pattern', () => {
  const p = done(2, 1);
  const [bag] = ITEMS;
  assert.ok(chapters[0].includes(motifOf(p, bag, chapters)));
  assert.equal(motifOf({ ...p, motifs: { [bag.id]: '2-3' } }, bag, chapters), '2-3');
  assert.equal(motifOf({ ...p, motifs: { [bag.id]: 'd1000' } }, bag, chapters), 'd1000');
  // A pattern the player no longer has, for example after a damaged save, is ignored.
  assert.ok(chapters[0].includes(motifOf({ ...p, motifs: { [bag.id]: '6-3' } }, bag, chapters)));
});

test('daily items wear a daily pattern', () => {
  const p = done(1, 7);
  assert.match(motifOf(p, ITEMS.find((i) => i.days === 7), chapters), /^d\d+$/);
});

test('choices are the finished patterns, newest daily ones first and not endless', () => {
  const list = motifChoices(done(1, 40), chapters);
  assert.equal(list[0], 'd1039');
  assert.equal(list.filter((id) => id.startsWith('d')).length, 14);
  assert.deepEqual(list.filter((id) => !id.startsWith('d')), chapters[0]);
});
