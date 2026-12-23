// Drafts puzzles: random recipes are played, solved and filtered. The best looking come first.
import { CAPS, DYES, apply, createState } from '../src/core/game.js';
import { solve } from '../src/core/solver.js';
import { BASES } from '../src/levels/levels.js';

export const ALL = ['none', 'lr', 'ud', 'quad'];
export const SMALL = ['dot', 'h2', 'v2', 'sq2', 'corner', 'diag'];
export const BIG = ['sq3', 'plus', 'h3', 'v3', 'stair', 'sq2', 'h4', 'v4'];

export function draft(spec, seed, { ms = 25_000, enough = 400 } = {}) {
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const between = ([lo, hi]) => lo + Math.floor(rnd() * (hi - lo + 1));
  const shuffle = (list) => list.map((v) => [rnd(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const word = (a) => a.fold ?? a.dye ?? `${a.cap}@${a.r},${a.c}`;
  const found = new Map();
  const deadline = Date.now() + ms;
  while (Date.now() < deadline && found.size < enough) {
    const size = pick(spec.sizes);
    const dyes = shuffle(pick(spec.dyes));
    const caps = shuffle([...new Set(spec.caps)]).slice(0, between(spec.nCaps)).filter((c) => CAPS[c].length <= size / 2 && CAPS[c][0].length <= size / 2);
    if (!caps.length) continue;
    let base = null;
    if (spec.base) {
      const free = Object.keys(DYES).filter((d) => !dyes.includes(d));
      base = { dye: pick(free), shape: pick(Object.keys(BASES)) };
    }
    const baseCells = base && Array.from({ length: size * size }, (_, i) => (BASES[base.shape](Math.floor(i / size), i % size, size) ? DYES[base.dye] : 0));
    let s = createState(size, baseCells);
    const recipe = [];
    const symmetric = rnd() < 0.8;
    let overlapped = false;
    const go = (a) => { const n = apply(s, a); if (n) { s = n; recipe.push(word(a)); } return Boolean(n); };
    for (const dye of dyes) {
      if (spec.folds.length > 1) go({ type: 'fold', fold: symmetric && rnd() < 0.75 ? 'quad' : pick(spec.folds) });
      const stamps = between([1, spec.few ? 2 : 3]);
      for (let k = 0; k < stamps; k++) {
        const before = s;
        if (go({ type: 'stamp', cap: pick(caps), r: Math.floor(rnd() * size), c: Math.floor(rnd() * size) }) && before.wax.some(Boolean)) {
          const fresh = s.wax.reduce((n, w, i) => n + (w && !before.wax[i] ? 1 : 0), 0);
          if (fresh % 4 && fresh < 16) overlapped = true;
        }
      }
      go({ type: 'dip', dye });
    }
    const counts = {};
    for (const c of s.colors) counts[c] = (counts[c] ?? 0) + 1;
    const shares = Object.values(counts).map((n) => n / s.colors.length);
    if (shares.length < Math.min(3, dyes.length + 1) || Math.min(...shares) < 0.08 || Math.max(...shares) > 0.62) continue;
    const key = s.colors.join('');
    if (found.has(key)) continue;
    const level = { size, caps, dyes, folds: spec.folds };
    const best = solve(createState(size, baseCells), s.colors, level);
    if (!best || best.length < spec.par[0] || best.length > spec.par[1]) continue;
    if (spec.overlap && !overlapped) continue;
    const usedCaps = caps.filter((c) => best.some((a) => a.cap === c));
    const flat = solve(createState(size, baseCells), s.colors, { ...level, folds: ['none'] });
    const gain = (flat?.length ?? 99) - best.length;
    if (gain < spec.foldGain) continue;
    const n = size;
    const mirror = [...s.colors].filter((c, i) => c === s.colors[Math.floor(i / n) * n + n - 1 - (i % n)]).length / (n * n);
    found.set(key, { size, caps: usedCaps.length ? usedCaps : caps, dyes, folds: spec.folds, par: best.length, recipe: best.map(word).join(' '), base, colors: key, score: shares.length + mirror * 2 + Math.min(...shares) * 4 });
  }
  return [...found.values()].sort((a, b) => b.score - a.score);
}
