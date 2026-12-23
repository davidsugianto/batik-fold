// Drafts candidate levels for a person to pick from.
// Usage: node scripts/make-levels.mjs <chapter> [seed] > candidates.json
import { ALL, BIG, SMALL, draft } from './draft.mjs';

const CHAPTERS = {
  1: { sizes: [4, 6], dyes: [['Y'], ['B'], ['Y', 'B'], ['R', 'B'], ['Y', 'R']], caps: ['sq2', 'h2', 'v2', 'dot', 'sq3', 'plus'], nCaps: [1, 3], folds: ['none'], par: [2, 6], foldGain: 0 },
  2: { sizes: [6], dyes: [['Y'], ['R'], ['Y', 'B'], ['R', 'B'], ['Y', 'R']], caps: [...SMALL, 'sq3', 'plus'], nCaps: [2, 3], folds: ALL, par: [4, 8], foldGain: 2 },
  3: { sizes: [6, 8], dyes: [['Y', 'B'], ['R', 'B'], ['Y', 'R']], caps: [...BIG, 'sq4', 'dot', 'corner'], nCaps: [3, 4], folds: ALL, par: [6, 9], foldGain: 1, overlap: true },
  4: { few: true, sizes: [8], dyes: [['Y', 'R', 'B']], caps: [...SMALL, ...BIG, 'sq4'], nCaps: [3, 4], folds: ALL, par: [8, 11], foldGain: 2 },
  5: { few: true, sizes: [6, 8], dyes: [['R', 'B'], ['B'], ['Y', 'B'], ['R']], caps: [...SMALL, ...BIG], nCaps: [3, 4], folds: ALL, par: [5, 10], foldGain: 1, base: true },
  6: { few: true, sizes: [8], dyes: [['Y', 'R', 'B'], ['R', 'B'], ['Y', 'B']], caps: [...SMALL, ...BIG, 'sq4'], nCaps: [4, 5], folds: ALL, par: [10, 13], foldGain: 2, overlap: true },
};

const chapter = Number(process.argv[2]);
const seed = Number(process.argv[3] ?? 1) * 7919 + chapter;
console.log(JSON.stringify(draft(CHAPTERS[chapter], seed).slice(0, 48)));
