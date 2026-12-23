// Pure rules: no DOM, no SDK. A colour is a bitmask of the dyes it contains.
export const DYES = { Y: 1, R: 2, B: 4 };
export const FOLDS = ['none', 'lr', 'ud', 'quad'];

export const CAPS = {
  dot: ['#'],
  sq2: ['##', '##'],
  sq3: ['###', '###', '###'],
  sq4: ['####', '####', '####', '####'],
  h2: ['##'],
  h3: ['###'],
  h4: ['####'],
  v2: ['#', '#'],
  v3: ['#', '#', '#'],
  v4: ['#', '#', '#', '#'],
  plus: ['.#.', '###', '.#.'],
  corner: ['##', '#.'],
  stair: ['##.', '.##'],
  diag: ['#.', '.#'],
};

export const capSize = (cap) => ({ h: CAPS[cap].length, w: CAPS[cap][0].length });

export const regionSize = (size, fold) => ({
  h: fold === 'ud' || fold === 'quad' ? size / 2 : size,
  w: fold === 'lr' || fold === 'quad' ? size / 2 : size,
});

export function createState(size, base) {
  return {
    size,
    colors: base ? Uint8Array.from(base) : new Uint8Array(size * size),
    wax: new Uint8Array(size * size),
    fold: 'none',
    used: [],
    steps: 0,
  };
}

// Every cell printed by a stamp, mirrored through the fold. Null if it does not fit.
export function stampCells(size, fold, cap, r, c) {
  const region = regionSize(size, fold);
  const { h, w } = capSize(cap);
  if (r < 0 || c < 0 || r + h > region.h || c + w > region.w) return null;
  const cells = new Set();
  const n = size - 1;
  CAPS[cap].forEach((row, dr) => {
    [...row].forEach((ch, dc) => {
      if (ch !== '#') return;
      const rr = r + dr;
      const cc = c + dc;
      const rows = region.h < size ? [rr, n - rr] : [rr];
      const cols = region.w < size ? [cc, n - cc] : [cc];
      for (const y of rows) for (const x of cols) cells.add(y * size + x);
    });
  });
  return [...cells].sort((a, b) => a - b);
}

// Returns the next state, or null when the action is illegal or would change nothing.
export function apply(state, action) {
  const next = { ...state, steps: state.steps + 1 };
  if (action.type === 'fold') {
    if (!FOLDS.includes(action.fold) || action.fold === state.fold) return null;
    next.fold = action.fold;
    return next;
  }
  if (action.type === 'stamp') {
    const cells = stampCells(state.size, state.fold, action.cap, action.r, action.c);
    if (!cells || cells.every((i) => state.wax[i])) return null;
    next.wax = state.wax.slice();
    for (const i of cells) next.wax[i] = 1;
    return next;
  }
  if (action.type === 'dip') {
    const bit = DYES[action.dye];
    if (!bit || state.used.includes(action.dye)) return null;
    next.colors = state.colors.map((color, i) => (state.wax[i] ? color : color | bit));
    next.used = [...state.used, action.dye];
    return next;
  }
  return null;
}

export const mismatches = (state, target) =>
  [...state.colors.keys()].filter((i) => state.colors[i] !== target[i]);

export const isSolved = (state, target) => mismatches(state, target).length === 0;

export const stars = (steps, par) => (steps <= par ? 3 : steps <= par + 2 ? 2 : 1);

export function colorsToRows({ size, colors }) {
  return Array.from({ length: size }, (_, r) => [...colors.slice(r * size, (r + 1) * size)].join(''));
}
