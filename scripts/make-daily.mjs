// Drafts the daily patterns, one weekday at a time, easier early in the week.
// Usage: node scripts/make-daily.mjs <weekday 0-6> > monday.json, then
//        node scripts/make-daily.mjs join 0.json ... 6.json > src/levels/daily-data.js
import { readFileSync } from 'node:fs';
import { WEEKS } from '../src/core/daily.js';
import { LEVELS } from '../src/levels/levels.js';
import { ALL, BIG, SMALL, draft } from './draft.mjs';

const PAIRS = [['Y', 'B'], ['R', 'B'], ['Y', 'R']];
const TRIO = [['Y', 'R', 'B']];
const caps = [...SMALL, ...BIG];
const DAYS = [
  { sizes: [6], dyes: PAIRS, caps: [...SMALL, 'sq3', 'plus'], nCaps: [2, 3], par: [4, 5], foldGain: 2 },
  { sizes: [6], dyes: PAIRS, caps: [...SMALL, 'sq3', 'plus'], nCaps: [2, 3], par: [5, 6], foldGain: 2 },
  { sizes: [6, 8], dyes: PAIRS, caps, nCaps: [3, 4], par: [6, 7], foldGain: 1 },
  { sizes: [8], dyes: PAIRS, caps: [...caps, 'sq4'], nCaps: [3, 4], par: [7, 8], foldGain: 1, overlap: true },
  { sizes: [6, 8], dyes: [['R', 'B'], ['B'], ['Y', 'B'], ['R']], caps, nCaps: [3, 4], par: [6, 8], foldGain: 1, base: true, few: true },
  { sizes: [8], dyes: TRIO, caps, nCaps: [3, 4], par: [8, 9], foldGain: 2, few: true },
  { sizes: [8], dyes: [...TRIO, ...TRIO, ['R', 'B'], ['Y', 'B']], caps: [...caps, 'sq4'], nCaps: [4, 5], par: [10, 12], foldGain: 2, few: true },
].map((spec) => ({ ...spec, folds: ALL }));

// A pattern that only differs in its colours counts as the same one.
const shape = (colors) => { const seen = []; return [...colors].map((c) => { if (!seen.includes(c)) seen.push(c); return seen.indexOf(c); }).join(''); };

const [mode, ...files] = process.argv.slice(2);
if (mode === 'join') {
  const taken = new Set(LEVELS.map((l) => shape(l.target.join(''))));
  const days = files.map((file) => {
    const best = JSON.parse(readFileSync(file, 'utf8')).filter((p) => !taken.has(shape(p.colors)) && taken.add(shape(p.colors))).slice(0, WEEKS);
    if (best.length < WEEKS) throw new Error(`${file}: only ${best.length} different patterns`);
    // The ranking puts look-alikes side by side, so the best ones are spread over the year.
    return best.map((_, i) => best[(i * 23) % best.length]);
  });
  const line = (p) => `    '${[p.size, p.caps.join(' '), p.dyes.join(' '), p.par, p.recipe, ...(p.base ? [`${p.base.dye} ${p.base.shape}`] : [])].join('|')}',`;
  console.log(`// Made by scripts/make-daily.mjs. Do not edit by hand.\n// One list per weekday from Monday: size|caps|dyes|par|recipe|starting colour\nexport const PATTERNS = [\n${days.map((day) => `  [\n${day.map(line).join('\n')}\n  ],`).join('\n')}\n];`);
} else {
  const weekday = Number(mode);
  console.log(JSON.stringify(draft(DAYS[weekday], 20261223 + weekday * 7919, { ms: 50_000, enough: 900 })));
}
