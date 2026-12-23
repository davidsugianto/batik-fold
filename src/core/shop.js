// The shop shows what the player's own batik has become. Everything is worked out from the
// saved stars and days, so there is nothing to buy and nothing to lose.
import { daysDone } from './daily.js';

export const ITEMS = [
  { id: 'bag', chapter: 0 }, { id: 'scarf', chapter: 1 }, { id: 'shirt', chapter: 2 },
  { id: 'fan', chapter: 3 }, { id: 'umbrella', chapter: 4 }, { id: 'dress', chapter: 5 },
  { id: 'cushion', days: 7 }, { id: 'lantern', days: 14 }, { id: 'kite', days: 30 },
];
const RECENT = 14; // daily patterns offered as motifs

// `chapters` lists the level ids of every chapter.
export const owns = (progress, item, chapters) => (item.days
  ? daysDone(progress) >= item.days
  : chapters[item.chapter].every((id) => progress.stars[id]));

export const newItems = (before, after, chapters) => ITEMS.filter((i) => owns(after, i, chapters) && !owns(before, i, chapters));

export const nextGift = (days) => ITEMS.find((item) => item.days > days) ?? null;

// A motif is a level id, or `d` and a day for a daily pattern.
const dailyMotifs = (progress) => Object.keys(progress.daily).map(Number).sort((a, b) => b - a).map((day) => `d${day}`);
const has = (progress, id) => Boolean(id?.startsWith('d') ? progress.daily[id.slice(1)] : progress.stars[id]);

export const motifChoices = (progress, chapters) => [
  ...dailyMotifs(progress).slice(0, RECENT),
  ...chapters.flat().filter((id) => progress.stars[id]),
];

export function motifOf(progress, item, chapters) {
  const chosen = progress.motifs[item.id];
  if (has(progress, chosen)) return chosen;
  return item.days ? dailyMotifs(progress)[0] : chapters[item.chapter].at(-1);
}
