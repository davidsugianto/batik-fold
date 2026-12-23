import { test } from 'node:test';
import assert from 'node:assert/strict';
import { completeDaily, dailyOpen, dayOf, daysDone, recentDays, slotOf, weekdayOf } from '../src/core/daily.js';
import { parseProgress } from '../src/core/progress.js';

const stars = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`1-${i + 1}`, 2]));

test('a day changes at local midnight, whatever the clock or season', () => {
  const day = dayOf(new Date(2026, 11, 23, 0, 0, 1));
  assert.equal(dayOf(new Date(2026, 11, 23, 23, 59, 59)), day);
  assert.equal(dayOf(new Date(2026, 11, 24, 0, 0, 0)), day + 1);
  assert.equal(dayOf(new Date(2027, 0, 1, 12)), day + 9);
  for (let i = 0; i < 400; i++) assert.equal(dayOf(new Date(2026, 0, 1 + i, 2, 30)), dayOf(new Date(2026, 0, 1)) + i);
});

test('weeks start on Monday', () => {
  assert.equal(weekdayOf(dayOf(new Date(2026, 11, 21))), 0);
  assert.equal(weekdayOf(dayOf(new Date(2026, 11, 27))), 6);
});

test('no puzzle comes back within a year', () => {
  const from = dayOf(new Date(2026, 11, 23));
  const seen = new Set(Array.from({ length: 365 }, (_, i) => { const s = slotOf(from + i); return `${s.weekday}/${s.week}`; }));
  assert.equal(seen.size, 365);
});

test('the last seven days can be played, today last', () => {
  assert.deepEqual(recentDays(100), [94, 95, 96, 97, 98, 99, 100]);
});

test('daily patterns open after ten finished levels', () => {
  const ids = Object.keys(stars(10));
  assert.equal(dailyOpen(parseProgress({ stars: stars(9) }), ids), false);
  assert.equal(dailyOpen(parseProgress({ stars: stars(10) }), ids), true);
});

test('the first finish of a day pays one hint, repeats only improve stars', () => {
  const a = completeDaily(parseProgress(null), 100, 2);
  assert.deepEqual([a.first, a.progress.hints, a.progress.daily], [true, 4, { 100: 2 }]);
  const b = completeDaily(a.progress, 100, 3);
  assert.deepEqual([b.first, b.progress.hints, b.progress.daily], [false, 4, { 100: 3 }]);
  assert.deepEqual(completeDaily(b.progress, 100, 1).progress.daily, { 100: 3 });
});

test('missed days never reset the count', () => {
  let p = parseProgress(null);
  for (const day of [10, 11, 50, 49]) p = completeDaily(p, day, 1).progress;
  assert.equal(daysDone(p), 4);
});

test('old saves keep working and bad daily data is dropped', () => {
  const old = parseProgress('{"v":2,"stars":{"1-1":3},"hints":5}');
  assert.deepEqual([old.daily, old.motifs, old.stars, old.hints], [{}, {}, { '1-1': 3 }, 5]);
  const odd = parseProgress({ daily: { 100: 3, 101: 9, x: 2, '-4': 1 }, motifs: { bag: '1-1', scarf: 7 } });
  assert.deepEqual([odd.daily, odd.motifs], [{ 100: 3 }, { bag: '1-1' }]);
});
