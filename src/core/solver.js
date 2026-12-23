import { CAPS, DYES, stampCells } from './game.js';

// Finds a shortest solution from any state, or null if none exists.
//
// Waxing is only safe on a cell that already has its final colour, and such a cell must be
// waxed before the next dip. So the dye order alone fixes which cells get waxed between two
// dips, and each of those phases is a small set-cover problem over stamps and folds.
export function solve(state, target, { caps, dyes, folds }) {
  for (let i = 0; i < target.length; i++) {
    const color = state.colors[i];
    if (color & ~target[i] || (state.wax[i] && color !== target[i])) return null;
  }
  const targetBits = target.reduce((all, t) => all | t, 0);
  const isDone = (colors) => colors.every((c, i) => c === target[i]);
  const stampsFor = stampTable(state.size, caps, [...new Set([...folds, state.fold])]);
  const usable = dyes.filter((d) => targetBits & DYES[d]);

  let best = null;
  const visit = (colors, wax, used, fold, path) => {
    if (best && path.length >= best.length) return;
    if (isDone(colors)) {
      best = path;
      return;
    }
    for (const dye of usable) {
      if (used.includes(dye)) continue;
      const bit = DYES[dye];
      let need = 0n;
      let open = 0n;
      let legal = true;
      for (let i = 0; i < target.length; i++) {
        const cell = 1n << BigInt(i);
        if (wax & cell) open |= cell;
        else if (!(target[i] & bit)) {
          if (colors[i] !== target[i]) legal = false;
          need |= cell;
        }
      }
      if (!legal) continue;
      const nextWax = wax | need;
      const nextColors = colors.map((c, i) => (nextWax & (1n << BigInt(i)) ? c : c | bit));
      for (const { actions, exit } of coverPlans(need, need | open, fold, stampsFor)) {
        visit(nextColors, nextWax, [...used, dye], exit, [...path, ...actions, { type: 'dip', dye }]);
      }
    }
  };

  let wax = 0n;
  state.wax.forEach((w, i) => { if (w) wax |= 1n << BigInt(i); });
  visit(state.colors, wax, state.used, state.fold, []);
  return best;
}

function stampTable(size, caps, folds) {
  return new Map(folds.map((fold) => {
    const list = [];
    for (const cap of caps) {
      for (let r = 0; r <= size - CAPS[cap].length; r++) {
        for (let c = 0; c <= size - CAPS[cap][0].length; c++) {
          const cells = stampCells(size, fold, cap, r, c);
          if (cells) {
            list.push({
              mask: cells.reduce((m, i) => m | (1n << BigInt(i)), 0n),
              fold,
              action: { type: 'stamp', cap, r, c },
            });
          }
        }
      }
    }
    return [fold, list];
  }));
}

// Cheapest way to wax `need` for each fold the cloth could end up in.
function coverPlans(need, allowed, entry, stampsFor) {
  if (!need) return [{ actions: [], exit: entry }];
  const folds = [...stampsFor.keys()];
  const plans = new Map();
  for (let pick = 1; pick < 1 << folds.length; pick++) {
    const chosen = folds.filter((_, i) => pick & (1 << i));
    const others = chosen.filter((f) => f !== entry);
    const stamps = cover(need, chosen.flatMap((f) => stampsFor.get(f)).filter((s) => !(s.mask & ~allowed)));
    if (!stamps) continue;
    const cost = stamps.length + others.length;
    for (const exit of others.length ? others : [entry]) {
      if (plans.has(exit) && plans.get(exit).actions.length <= cost) continue;
      const order = [entry, ...others.filter((f) => f !== exit), exit];
      const actions = [];
      for (const fold of new Set(order)) {
        if (fold !== entry) actions.push({ type: 'fold', fold });
        for (const s of stamps) if (s.fold === fold) actions.push(s.action);
      }
      plans.set(exit, { actions, exit });
    }
  }
  return [...plans.values()];
}

function cover(need, candidates) {
  // Drop stamps whose useful cells are contained in another stamp's.
  const useful = [];
  const sorted = candidates
    .map((s) => ({ ...s, gain: s.mask & need }))
    .filter((s) => s.gain)
    .map((s) => ({ ...s, count: bitCount(s.gain) }))
    .sort((a, b) => b.count - a.count);
  for (const s of sorted) if (!useful.some((u) => (s.gain & ~u.gain) === 0n)) useful.push(s);
  if (!useful.length || useful.reduce((m, s) => m | s.gain, 0n) !== need) return null;

  const most = useful[0].count;
  const search = (left, budget) => {
    if (!left) return [];
    if (bitCount(left) > budget * most) return null;
    // Branch on the uncovered cell with the fewest options.
    let options = null;
    for (let bits = left, i = 0n; bits; bits >>= 1n, i++) {
      if (!(bits & 1n)) continue;
      const cell = 1n << i;
      const here = useful.filter((s) => s.gain & cell);
      if (!options || here.length < options.length) options = here;
    }
    for (const s of options) {
      const rest = search(left & ~s.gain, budget - 1);
      if (rest) return [s, ...rest];
    }
    return null;
  };
  for (let budget = 1; ; budget++) {
    const found = search(need, budget);
    if (found) return found;
  }
}

function bitCount(mask) {
  let n = 0;
  for (let m = mask; m; m &= m - 1n) n++;
  return n;
}
