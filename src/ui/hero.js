// The cloth on the title screen plays levels by itself, so visitors see what the game is about.
import { apply, createState } from '../core/game.js';
import { solve } from '../core/solver.js';
import { LEVELS } from '../levels/levels.js';
import { createClothView } from './cloth.js';

const SHOWN = [12, 14, 20]; // level indexes: short, colourful, and all with folds or overlaps
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

export function createHero(canvas) {
  const view = createClothView(canvas);
  const area = canvas.closest('.hero');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let run = 0; // changes whenever the show stops, so an old loop ends itself
  let next = 0;

  const bare = (level, colors) => ({ ...createState(level.size, level.base), colors });

  async function perform(mine) {
    while (mine === run) {
      const level = LEVELS[SHOWN[next++ % SHOWN.length]];
      let state = createState(level.size, level.base);
      await view.animate('enter', state);
      for (const action of solve(state, level.target, level)) {
        await wait(420);
        if (mine !== run) return;
        state = apply(state, action);
        await view.animate(action.type, state, action);
      }
      await wait(350);
      if (mine !== run) return;
      await view.animate('melt', state);
      if (mine !== run) return;
      await view.animate('shine', bare(level, level.target));
      await wait(1900);
    }
  }

  new ResizeObserver(() => {
    const px = Math.floor(Math.min(area.clientWidth, area.clientHeight - 16, 420));
    if (px > 0) view.resize(px);
  }).observe(area);

  return {
    start() {
      const mine = ++run;
      const level = LEVELS[SHOWN[0]];
      if (still) view.show(bare(level, level.target)); else perform(mine);
    },
    stop() { run++; },
  };
}
