// The game screen: one level being played.
import { DYES, apply, capSize, createState, isSolved, mismatches, regionSize, stars } from '../core/game.js';
import { solve } from '../core/solver.js';
import { LEVELS } from '../levels/levels.js';
import { capArt, foldArt, jarArt } from './art.js';
import { COLORS, createClothView, drawTarget } from './cloth.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });

// takeHint() resolves true when the player may see a hint. onWin(index, stars, steps) follows a reveal.
export function createPlay({ sound, takeHint, onWin }) {
  const canvas = $('cloth');
  const cloth = createClothView(canvas);
  let T;
  let index = -1;
  let level;
  let history; // every state so far; the last one is current
  let cap;
  let cursor = null; // stamp position under the mouse or keyboard
  let turn = 0; // bumped on every input, so late animations and ads cannot act on a newer board
  let hintedState = null; // asking again on the same board is free

  const state = () => history.at(-1);
  const say = (text) => { $('message').textContent = text; };

  // The first level explains itself step by step; later ones may carry a single tip.
  function guide() {
    if (index > 0) return T.tips[index + 1];
    const s = state();
    if (!solve(s, level.target, level)) return T.dead;
    return T.first[isSolved(s, level.target) ? 2 : s.wax.some(Boolean) ? 1 : 0];
  }

  function toolButton(parent, { key, html, label, onClick }) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tool';
    button.dataset.key = key;
    button.innerHTML = html;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', onClick);
    parent.append(button);
  }

  function buildTools() {
    for (const id of ['folds', 'caps', 'dyes']) $(id).replaceChildren();
    $('folds').hidden = level.folds.length < 2;
    if (level.folds.length > 1) {
      for (const f of level.folds) toolButton($('folds'), { key: f, html: foldArt(f), label: T.folds[f], onClick: () => act({ type: 'fold', fold: f }) });
    }
    level.caps.forEach((c, n) => toolButton($('caps'), { key: c, html: capArt(c), label: T.capLabel(n + 1), onClick: () => { selectCap(c); sound.play('click'); } }));
    for (const d of level.dyes) {
      toolButton($('dyes'), { key: d, html: `${jarArt(COLORS[DYES[d]])}<span>${T.dyes[d]}</span>`, label: `${T.dye}: ${T.dyes[d]}`, onClick: () => act({ type: 'dip', dye: d }) });
    }
    // Which dyes make each mixed colour of the pattern.
    const mixed = [...new Set(level.target)].filter((c) => c & (c - 1)).sort((a, b) => a - b);
    const swatch = (c) => `<i style="background:${COLORS[c]}"></i>`;
    $('mix').innerHTML = mixed.map((c) => `<li>${Object.values(DYES).filter((d) => c & d).map(swatch).join('+')}=${swatch(c)}</li>`).join('');
  }

  function setText(texts) {
    T = texts;
    canvas.setAttribute('aria-label', T.cloth);
    $('target').setAttribute('aria-label', T.target);
    $('mix').setAttribute('aria-label', T.mix);
    for (const [id, label] of [['folds', T.fold], ['caps', T.wax], ['dyes', T.dye]]) $(id).setAttribute('aria-label', label);
    if (!level) return;
    $('level-name').textContent = T.level(index + 1);
    $('chapter-name').textContent = T.chapters[level.chapter];
    buildTools();
    refresh();
    say(guide() ?? T.start);
  }

  function open(i) {
    turn++;
    index = i;
    level = LEVELS[i];
    history = [createState(level.size, level.base)];
    [cap] = level.caps;
    cursor = null;
    hintedState = null;
    cloth.setTarget(level.target);
    cloth.setPreview(null);
    cloth.show(state());
    setText(T);
    layout();
  }

  const fits = (c) => {
    const region = regionSize(level.size, state().fold);
    const { h, w } = capSize(c);
    return h <= region.h && w <= region.w;
  };

  function selectCap(c) {
    cap = c;
    if (cursor) moveCursor(0, 0);
    refresh();
  }

  function refresh() {
    clearCues();
    const s = state();
    if (!fits(cap)) {
      cap = level.caps.find(fits) ?? cap;
      cursor = null;
      cloth.setPreview(null);
    }
    $('steps').innerHTML = `<span>${T.steps} </span><b>${s.steps}</b>/${level.par}`;
    for (const b of $('folds').children) b.setAttribute('aria-pressed', b.dataset.key === s.fold);
    for (const b of $('caps').children) {
      b.setAttribute('aria-pressed', b.dataset.key === cap);
      b.disabled = !fits(b.dataset.key);
    }
    for (const b of $('dyes').children) b.disabled = s.used.includes(b.dataset.key);
    $('undo').disabled = history.length < 2;
    $('reset').disabled = s === history[0];
    if (isSolved(s, level.target)) $('finish').classList.add('cue');
  }

  function clearCues() {
    $('game').querySelectorAll('.cue').forEach((el) => el.classList.remove('cue'));
    cloth.setHint(null);
  }

  function act(action) {
    const next = apply(state(), action);
    if (!next) {
      if (action.type === 'stamp') say(T.already);
      return;
    }
    turn++;
    history.push(next);
    cloth.animate(action.type, next, action);
    sound.play(action.type);
    if (action.type === 'fold') { cursor = null; cloth.setPreview(null); }
    refresh();
    say(guide() ?? '');
  }

  function showCurrent() {
    turn++;
    cursor = null;
    cloth.setPreview(null);
    cloth.show(state());
    sound.play('undo');
    refresh();
    say(guide() ?? '');
  }

  async function reveal() {
    const mine = ++turn;
    clearCues();
    const s = state();
    sound.play('melt');
    await cloth.animate('melt', s);
    if (mine !== turn) return;
    if (!isSolved(s, level.target)) {
      sound.wrong();
      say(T.wrong(mismatches(s, level.target).length));
      cloth.animate('wrong', s);
      return;
    }
    cloth.show({ ...s, fold: 'none', wax: new Uint8Array(s.wax.length) });
    await wait(500);
    if (mine === turn) onWin(index, stars(s.steps, level.par), s.steps);
    else cloth.show(state());
  }

  async function hint() {
    const s = state();
    const mine = ++turn;
    const plan = solve(s, level.target, level);
    if (!plan) {
      clearCues();
      $('undo').classList.add('cue');
      return say(T.dead);
    }
    if (!plan.length) {
      clearCues();
      $('finish').classList.add('cue');
      return say(T.hintDone);
    }
    if (hintedState !== s && !(await takeHint())) return undefined;
    if (mine !== turn) return undefined;
    hintedState = s;
    clearCues();
    const [first] = plan;
    if (first.type === 'stamp') {
      selectCap(first.cap);
      cloth.setHint(first);
      return say(T.hintStamp);
    }
    const [group, key, text] = first.type === 'fold' ? ['folds', first.fold, T.hintFold] : ['dyes', first.dye, T.hintDip];
    $(group).querySelector(`[data-key="${key}"]`).classList.add('cue');
    return say(text);
  }

  // Hover previews with a mouse; touch previews on press, adjusts on drag, stamps on release.
  let pressing = null;
  const track = (e) => {
    cursor = cloth.locate(e.clientX, e.clientY, cap);
    cloth.setPreview(cursor);
  };
  const forget = () => { cursor = null; cloth.setPreview(null); };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || pressing !== null) return;
    pressing = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    track(e);
  });
  canvas.addEventListener('pointermove', (e) => { if (pressing === null || pressing === e.pointerId) track(e); });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pressing) return;
    pressing = null;
    track(e);
    if (cursor) act({ type: 'stamp', ...cursor });
    if (e.pointerType !== 'mouse') forget();
  });
  canvas.addEventListener('pointercancel', () => { pressing = null; forget(); });
  canvas.addEventListener('pointerleave', () => { if (pressing === null) forget(); });

  function moveCursor(dr, dc) {
    const region = regionSize(level.size, state().fold);
    const { h, w } = capSize(cap);
    const clamp = (v, max) => Math.min(max, Math.max(0, v));
    const from = cursor ?? { r: 0, c: 0 };
    cursor = { cap, r: clamp(from.r + (cursor ? dr : 0), region.h - h), c: clamp(from.c + (cursor ? dc : 0), region.w - w) };
    cloth.setPreview(cursor);
  }
  canvas.addEventListener('keydown', (e) => {
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
    if (step) moveCursor(...step);
    else if (e.key === 'Enter' || e.key === ' ') { if (cursor) act({ type: 'stamp', ...cursor }); else moveCursor(0, 0); }
    else return;
    e.preventDefault();
  });

  $('undo').addEventListener('click', () => { history.pop(); showCurrent(); });
  // Restarting is itself undoable.
  $('reset').addEventListener('click', () => { history.push(history[0]); showCurrent(); });
  $('hint').addEventListener('click', hint);
  $('finish').addEventListener('click', reveal);

  function layout() {
    const { clientWidth, clientHeight } = $('cloth-area');
    if (!level || !clientWidth) return;
    cloth.resize(Math.max(80, Math.floor(Math.min(clientWidth, clientHeight))));
    drawTarget($('target'), level.size, level.target);
  }
  new ResizeObserver(layout).observe($('cloth-area'));

  return { open, setText, index: () => index, leave() { turn++; }, pause: cloth.pause, resume: cloth.resume };
}
