import { slotOf } from '../core/daily.js';
import { PATTERNS } from './daily-data.js';
import { makeLevel } from './levels.js';

const made = new Map();

export function dailyLevel(day) {
  if (!made.has(day)) {
    const { weekday, week } = slotOf(day);
    const [size, caps, dyes, par, recipe, start] = PATTERNS[weekday][week].split('|');
    made.set(day, makeLevel([Number(size), caps, dyes, 'all', Number(par), recipe, start], { id: `d${day}`, day }));
  }
  return made.get(day);
}
