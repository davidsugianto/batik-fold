// The daily pattern: one puzzle per calendar day, the same for everybody. A day is a whole number,
// counted from 1970 in the player's own time zone.
import { finishedCount } from './progress.js';

export const DAILY_AFTER = 10; // finished levels before daily patterns open
export const DAILY_HINTS = 1;
export const WEEKS = 53; // puzzles per weekday, so nothing returns within a year

export const dayOf = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5;
// Noon, so that no time zone or clock change can move it to a neighbouring day.
export const dateOf = (day) => { const d = new Date(day * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12); };
export const weekdayOf = (day) => (day + 3) % 7; // Monday is 0
export const slotOf = (day) => ({ weekday: weekdayOf(day), week: Math.floor((day + 3) / 7) % WEEKS });
export const recentDays = (today) => Array.from({ length: 7 }, (_, i) => today - 6 + i);

export const dailyOpen = (progress, ids) => finishedCount(progress, ids) >= DAILY_AFTER;
export const daysDone = (progress) => Object.keys(progress.daily).length;

export function completeDaily(progress, day, stars) {
  const first = !progress.daily[day];
  return {
    first,
    progress: {
      ...progress,
      daily: { ...progress.daily, [day]: Math.max(stars, progress.daily[day] ?? 0) },
      hints: progress.hints + (first ? DAILY_HINTS : 0),
    },
  };
}
