import { DYES, FOLDS, apply, createState } from '../core/game.js';

// Each level is a recipe that makes its pattern, so it is always solvable:
// [size, caps, dyes, folds, par, recipe, starting colour]
// Recipe words are a fold name, a dye letter, or cap@row,col. The tests prove every par.
// Drafted with scripts/make-levels.mjs, then curated and ordered.
const DATA = [
  [
    [4, 'sq2', 'Y', 'none', 2, 'sq2@1,1 Y'],
    [4, 'sq2', 'B', 'none', 3, 'sq2@1,0 sq2@1,2 B'],
    [4, 'sq2', 'Y B', 'none', 4, 'sq2@0,0 Y sq2@2,2 B'],
    [4, 'sq2', 'Y B', 'none', 4, 'sq2@0,1 Y sq2@2,1 B'],
    [4, 'sq2', 'R B', 'none', 4, 'sq2@0,1 R sq2@2,1 B'],
    [6, 'sq2 sq4', 'Y B', 'none', 4, 'sq2@2,2 Y sq4@1,1 B'],
    [4, 'v2 sq2', 'Y B', 'none', 5, 'sq2@0,1 Y v2@2,0 v2@2,3 B'],
    [4, 'sq2', 'B Y', 'none', 5, 'sq2@0,1 B sq2@1,0 sq2@1,1 Y'],
    [4, 'h2', 'B Y', 'none', 6, 'h2@0,0 h2@3,1 B h2@1,1 h2@2,1 Y'],
    [6, 'plus v2', 'Y B', 'none', 6, 'plus@0,1 plus@0,2 Y v2@1,5 plus@3,1 B'],
  ],
  [
    [6, 'sq2', 'Y', 'none quad', 3, 'quad sq2@0,0 Y'],
    [4, 'dot', 'R', 'none lr', 6, 'lr dot@0,0 dot@1,1 dot@2,1 dot@3,0 R'],
    [6, 'corner', 'R B', 'all', 5, 'quad corner@0,0 R corner@1,1 B'],
    [6, 'corner', 'B Y', 'all', 5, 'quad corner@0,0 B corner@1,1 Y'],
    [6, 'corner', 'Y B', 'all', 5, 'quad corner@0,0 Y corner@1,1 B'],
    [6, 'h2', 'Y R', 'all', 5, 'quad h2@2,0 Y h2@1,1 R'],
    [6, 'diag', 'B R', 'all', 5, 'quad diag@1,0 B diag@0,1 R'],
    [6, 'sq3 corner', 'B R', 'all', 6, 'quad corner@1,1 B lr sq3@2,0 R'],
    [6, 'h2 sq2 dot', 'Y B', 'all', 6, 'quad h2@0,0 dot@2,0 Y sq2@0,1 B'],
    [6, 'v2 corner', 'R B', 'all', 6, 'quad v2@1,0 R corner@0,0 v2@0,1 B'],
  ],
  [
    [6, 'sq3 corner', 'Y B', 'all', 6, 'quad corner@1,1 Y lr sq3@1,0 B'],
    [6, 'sq2', 'R Y', 'all', 6, 'sq2@1,0 sq2@1,4 R quad sq2@0,1 Y'],
    [6, 'sq2', 'B Y', 'all', 6, 'sq2@3,0 sq2@3,4 B quad sq2@0,1 Y'],
    [6, 'sq2', 'Y R', 'all', 6, 'sq2@4,0 sq2@4,4 Y quad sq2@1,1 R'],
    [8, 'sq3 sq2', 'R Y', 'all', 6, 'ud sq2@1,1 sq2@1,5 R sq3@0,3 Y'],
    [8, 'corner sq2', 'R B', 'all', 7, 'quad corner@0,0 R lr sq2@1,2 corner@5,2 B'],
    [6, 'corner', 'R Y', 'all', 7, 'quad corner@0,0 R lr corner@0,1 corner@4,0 Y'],
    [6, 'corner v3', 'Y R', 'all', 7, 'lr corner@1,1 v3@1,0 Y quad corner@0,1 R'],
    [6, 'sq2 corner', 'R Y', 'all', 8, 'quad corner@0,0 R none corner@1,2 sq2@3,0 sq2@3,4 Y'],
    [8, 'h3 sq2', 'B Y', 'all', 8, 'lr sq2@2,0 h3@7,1 B quad sq2@0,1 h3@3,1 Y'],
  ],
  [
    [6, 'h3', 'R B', 'all', 5, 'quad h3@2,0 R h3@1,0 B', 'Y cols'],
    [6, 'corner stair', 'R B', 'all', 5, 'quad corner@0,1 R stair@1,0 B', 'Y frame'],
    [6, 'corner', 'B R', 'all', 5, 'quad corner@0,1 B corner@0,0 R', 'Y cols'],
    [6, 'v2', 'R B', 'all', 5, 'quad v2@1,2 R v2@0,0 B', 'Y checks'],
    [6, 'v2', 'B Y', 'all', 5, 'quad v2@0,2 B v2@1,1 Y', 'R checks'],
    [8, 'h4', 'B R', 'all', 5, 'quad h4@1,0 B h4@3,0 R', 'Y core'],
    [6, 'corner sq2', 'B Y', 'all', 5, 'quad sq2@1,0 B corner@1,1 Y', 'R cross'],
    [6, 'diag', 'B Y', 'all', 6, 'quad diag@0,0 B diag@0,1 diag@1,0 Y', 'R cols'],
    [6, 'sq3 stair', 'B R', 'all', 6, 'quad stair@1,0 ud B sq3@0,0 R', 'Y checks'],
    [6, 'h3 diag', 'R B', 'all', 7, 'quad diag@0,0 ud R h3@0,0 h3@2,1 B', 'Y frame'],
  ],
  [
    [8, 'sq2 v2', 'R B Y', 'all', 8, 'quad v2@2,0 R v2@1,3 B sq2@0,1 sq2@0,2 Y'],
    [8, 'corner h2', 'B R Y', 'all', 8, 'quad h2@2,1 B corner@2,2 R corner@1,1 h2@3,0 Y'],
    [8, 'h3 plus', 'Y B R', 'all', 8, 'h3@7,0 h3@7,5 Y quad plus@1,1 B plus@1,0 R'],
    [8, 'sq3 diag plus', 'Y B R', 'all', 8, 'quad diag@0,0 Y plus@0,1 lr B sq3@4,0 R'],
    [8, 'plus diag', 'B Y R', 'all', 8, 'quad diag@0,1 B plus@1,1 Y diag@1,0 diag@2,2 R'],
    [8, 'v4 h2', 'B R Y', 'all', 8, 'v4@2,2 v4@2,5 B quad h2@1,2 R v4@0,1 Y'],
    [8, 'h2 sq2', 'Y B R', 'all', 8, 'quad sq2@0,1 Y h2@2,2 B sq2@1,0 sq2@2,1 R'],
    [8, 'plus sq2', 'R Y B', 'all', 9, 'ud sq2@2,1 sq2@2,5 R sq2@2,3 Y plus@0,3 sq2@1,2 B'],
    [8, 'corner plus v3', 'Y R B', 'all', 10, 'lr plus@0,1 plus@5,1 Y v3@0,1 corner@3,0 R corner@2,2 plus@4,1 B'],
    [8, 'v3 dot v4 corner', 'Y B R', 'all', 10, 'lr v4@0,2 dot@5,0 Y corner@1,0 dot@6,0 dot@6,1 B v3@2,3 R'],
  ],
  [
    [8, 'h4 v2 stair', 'B Y R', 'all', 10, 'h4@2,2 h4@5,2 B v2@2,0 v2@2,7 h4@6,2 Y quad stair@2,0 R'],
    [8, 'v2 corner sq4', 'Y B R', 'all', 10, 'quad corner@1,2 Y none sq4@2,2 sq4@3,1 B quad v2@1,0 R'],
    [8, 'corner sq2 stair', 'B Y R', 'all', 10, 'quad corner@1,1 ud B sq2@1,3 stair@1,3 Y stair@0,0 corner@0,6 R'],
    [8, 'h2 h3 plus', 'R B Y', 'all', 10, 'ud h3@1,0 h3@1,5 R h3@0,2 plus@0,4 B h2@2,1 h2@2,5 Y'],
    [8, 'stair corner v2', 'Y B R', 'all', 10, 'ud v2@1,0 v2@1,7 Y corner@1,3 B stair@0,0 stair@0,3 corner@0,6 R'],
    [8, 'h2 stair h3', 'B R Y', 'all', 10, 'stair@1,3 h3@7,2 B lr h2@2,0 h2@5,0 R stair@1,1 h2@6,1 Y'],
    [8, 'diag sq2 v2', 'Y R B', 'all', 10, 'lr v2@2,1 v2@4,1 Y sq2@1,1 diag@3,0 R sq2@1,2 sq2@5,2 B'],
    [8, 'v3 plus corner', 'Y B R', 'all', 11, 'quad corner@0,0 Y none plus@2,3 v3@4,2 B lr plus@1,1 corner@4,0 R'],
    [8, 'v2 sq2 plus', 'Y R B', 'all', 11, 'v2@0,2 plus@4,2 Y quad v2@0,3 sq2@1,1 lr R sq2@3,1 plus@3,1 B'],
    [8, 'v4 corner h3', 'Y B R', 'all', 11, 'lr h3@3,1 corner@3,1 Y ud corner@0,3 B quad v4@0,0 corner@2,2 R'],
  ],
];

// Shapes a cloth can already be dyed in before the level starts.
export const BASES = {
  rows: (r) => r % 4 < 2,
  cols: (r, c) => c % 4 < 2,
  checks: (r, c) => (Math.floor(r / 2) + Math.floor(c / 2)) % 2 === 0,
  frame: (r, c, n) => r === 0 || c === 0 || r === n - 1 || c === n - 1,
  cross: (r, c, n) => Math.abs(r - (n - 1) / 2) < 1 || Math.abs(c - (n - 1) / 2) < 1,
  half: (r, c, n) => c < n / 2,
  core: (r, c, n) => Math.max(Math.abs(r - (n - 1) / 2), Math.abs(c - (n - 1) / 2)) < n / 4,
};

export const parseRecipe = (text) => text.split(' ').map((word) => {
  const stamp = word.match(/^(\w+)@(\d),(\d)$/);
  if (stamp) return { type: 'stamp', cap: stamp[1], r: Number(stamp[2]), c: Number(stamp[3]) };
  return word in DYES ? { type: 'dip', dye: word } : { type: 'fold', fold: word };
});

function makeBase(text, size) {
  const [dye, shape] = text.split(' ');
  return Array.from({ length: size * size }, (_, i) => (BASES[shape](Math.floor(i / size), i % size, size) ? DYES[dye] : 0));
}

export function makeLevel([size, caps, dyes, folds, par, recipe, start], names) {
  const base = start ? makeBase(start, size) : null;
  return {
    ...names,
    size,
    caps: caps.split(' '),
    dyes: dyes.split(' '),
    folds: folds === 'all' ? FOLDS : folds.split(' '),
    par,
    base,
    target: parseRecipe(recipe).reduce((s, a) => apply(s, a), createState(size, base)).colors,
  };
}

export const CHAPTERS = DATA.map((levels, chapter) => levels.map((data, i) => makeLevel(data, { id: `${chapter + 1}-${i + 1}`, chapter })));

export const LEVELS = CHAPTERS.flat();
