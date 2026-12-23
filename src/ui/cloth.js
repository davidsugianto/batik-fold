import { CAPS, DYES, capSize, mismatches, regionSize, stampCells } from '../core/game.js';

export const COLORS = ['#f7efdd', '#e9b437', '#bf3b2f', '#dd7a2c', '#2f63a8', '#3f8553', '#70448a', '#4b2b1e'];
const INK = ['#c9b48a', '#8d5f0c', '#f0a08c', '#7c3209', '#a9c9ee', '#c4e3b0', '#d9b6e8', '#d9a566'];
const PAD = 0.045;

const petal = (p, x1, y1, x2, y2, bend) => {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const nx = (y2 - y1) * bend;
  const ny = (x1 - x2) * bend;
  p.moveTo(x1, y1);
  p.quadraticCurveTo(mx + nx, my + ny, x2, y2);
  p.quadraticCurveTo(mx - nx, my - ny, x1, y1);
};
const motif = (draw) => {
  const p = new Path2D();
  draw(p);
  return p;
};
const ring = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); };

// One texture per colour, so no pattern depends on telling hues apart.
const MOTIFS = [
  motif((p) => { ring(p, 0.5, 0.5, 0.05); }),
  motif((p) => { for (const [x, y] of [[0.27, 0.27], [0.73, 0.27], [0.5, 0.5], [0.27, 0.73], [0.73, 0.73]]) ring(p, x, y, 0.055); }),
  motif((p) => { for (const o of [-0.3, 0, 0.3]) { p.moveTo(0.3 + o, 0.85); p.quadraticCurveTo(0.35 + o, 0.45, 0.7 + o, 0.15); } }),
  motif((p) => { ring(p, 0.5, 0.5, 0.3); ring(p, 0.5, 0.5, 0.12); }),
  motif((p) => { for (const y of [0.28, 0.52, 0.76]) { p.moveTo(0.12, y); p.quadraticCurveTo(0.31, y - 0.2, 0.5, y); p.quadraticCurveTo(0.69, y + 0.2, 0.88, y); } }),
  motif((p) => { petal(p, 0.2, 0.8, 0.8, 0.2, 0.42); p.moveTo(0.2, 0.8); p.lineTo(0.68, 0.32); }),
  motif((p) => { p.moveTo(0.5, 0.16); p.lineTo(0.84, 0.5); p.lineTo(0.5, 0.84); p.lineTo(0.16, 0.5); p.closePath(); ring(p, 0.5, 0.5, 0.06); }),
  motif((p) => { for (const [x, y] of [[0.13, 0.13], [0.87, 0.13], [0.87, 0.87], [0.13, 0.87]]) petal(p, 0.5, 0.5, x, y, 0.3); }),
];

function drawCells(ctx, size, cell, colors) {
  for (let i = 0; i < colors.length; i++) {
    const x = (i % size) * cell;
    const y = Math.floor(i / size) * cell;
    ctx.fillStyle = COLORS[colors[i]];
    ctx.fillRect(x, y, cell + 0.6, cell + 0.6);
  }
  for (let i = 0; i < colors.length; i++) {
    ctx.save();
    ctx.translate((i % size) * cell, Math.floor(i / size) * cell);
    ctx.scale(cell, cell);
    ctx.strokeStyle = INK[colors[i]];
    ctx.lineWidth = 0.055;
    ctx.lineCap = 'round';
    ctx.stroke(MOTIFS[colors[i]]);
    ctx.restore();
  }
}

// Traces the border between cells where `differs` is true. Off-cloth neighbours are index -1.
function traceEdges(ctx, size, cell, differs, inset = 0) {
  ctx.beginPath();
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const i = r * size + c;
      const x = c * cell;
      const y = r * cell;
      if (differs(i, r > 0 ? i - size : -1)) { ctx.moveTo(x, y + inset); ctx.lineTo(x + cell, y + inset); }
      if (differs(i, r < size - 1 ? i + size : -1)) { ctx.moveTo(x, y + cell - inset); ctx.lineTo(x + cell, y + cell - inset); }
      if (differs(i, c > 0 ? i - 1 : -1)) { ctx.moveTo(x + inset, y); ctx.lineTo(x + inset, y + cell); }
      if (differs(i, c < size - 1 ? i + 1 : -1)) { ctx.moveTo(x + cell - inset, y); ctx.lineTo(x + cell - inset, y + cell); }
    }
  }
}

function drawGridAndOutline(ctx, size, cell, colors) {
  const side = size * cell;
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(40,20,10,.13)';
  ctx.beginPath();
  for (let i = 1; i < size; i++) {
    ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, side);
    ctx.moveTo(0, i * cell); ctx.lineTo(side, i * cell);
  }
  ctx.stroke();
  traceEdges(ctx, size, cell, (a, b) => b >= 0 && colors[a] !== colors[b]);
  ctx.lineWidth = Math.max(1.5, cell * 0.06);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#fff7e2';
  ctx.stroke();
}

// `melt` runs from 0 to 1: cells let go one after another and the wax runs down the cloth.
function drawWax(ctx, size, cell, wax, melt) {
  if (melt >= 1) return;
  ctx.save();
  const alpha = ctx.globalAlpha;
  for (let i = 0; i < wax.length; i++) {
    if (!wax[i]) continue;
    const x = (i % size) * cell;
    const y = Math.floor(i / size) * cell;
    const k = ((i * 37) % 11) / 11; // fixed per cell, so nothing flickers between frames
    const gone = Math.min(1, Math.max(0, (melt - k * 0.35) / 0.65));
    ctx.globalAlpha = alpha * (1 - gone);
    ctx.fillStyle = 'rgba(255,240,205,.42)';
    ctx.fillRect(x, y, cell, cell);
    ctx.strokeStyle = 'rgba(120,70,20,.38)';
    ctx.lineWidth = Math.max(0.7, cell * 0.022);
    ctx.beginPath();
    ctx.moveTo(x, y + cell * (0.2 + k * 0.5));
    ctx.lineTo(x + cell * (0.35 + k * 0.2), y + cell * (0.35 + k * 0.2));
    ctx.lineTo(x + cell, y + cell * (0.75 - k * 0.5));
    ctx.stroke();
    if (gone > 0 && gone < 1) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ffc85e';
      for (const [at, reach] of [[0.28, 1.1], [0.72, 0.7 + k * 0.6]]) {
        const top = y + cell * (0.35 + gone * 0.5);
        ctx.lineWidth = cell * 0.13 * (1 - gone * 0.6);
        ctx.beginPath();
        ctx.moveTo(x + cell * at, top);
        ctx.lineTo(x + cell * at, top + cell * reach * gone);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = alpha * (1 - melt);
  traceEdges(ctx, size, cell, (a, b) => wax[a] && (b < 0 || !wax[b]), cell * 0.05);
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(3, cell * 0.11);
  ctx.strokeStyle = '#8a4b12';
  ctx.stroke();
  ctx.lineWidth = Math.max(1.4, cell * 0.05);
  ctx.strokeStyle = '#ffd27a';
  ctx.stroke();
  ctx.restore();
}

// A faint linen weave, laid over the dyes.
let weave;
function drawWeave(ctx, side) {
  if (!weave) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 4;
    const t = tile.getContext('2d');
    t.fillStyle = 'rgba(255,255,255,.10)';
    t.fillRect(0, 0, 4, 1);
    t.fillRect(0, 2, 4, 1);
    t.fillStyle = 'rgba(40,20,5,.09)';
    t.fillRect(0, 0, 1, 4);
    t.fillRect(2, 0, 1, 4);
    weave = ctx.createPattern(tile, 'repeat');
  }
  ctx.fillStyle = weave;
  ctx.fillRect(0, 0, side, side);
}

function drawFace(ctx, size, cell, colors, wax, melt) {
  drawCells(ctx, size, cell, colors);
  drawWeave(ctx, size * cell);
  drawGridAndOutline(ctx, size, cell, colors);
  if (wax) drawWax(ctx, size, cell, wax, melt);
}

function fit(canvas, side) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const px = Math.round(side * dpr);
  if (canvas.width !== px) { canvas.width = px; canvas.height = px; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, side, side);
  return ctx;
}

export function drawTarget(canvas, size, colors) {
  const side = canvas.clientWidth;
  if (!side) return;
  drawFace(fit(canvas, side), size, side / size, colors, null, 0);
}

// The pattern as an image address, for cutting other shapes out of it.
export function clothImage({ size, target }) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 240;
  drawFace(canvas.getContext('2d'), size, 240 / size, target, null, 0);
  return canvas.toDataURL();
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => 1 - (1 - t) ** 3;
const bump = (t) => Math.sin(clamp01(t) * Math.PI); // up and back down
const foldAmounts = (fold) => ({ x: fold === 'lr' || fold === 'quad' ? 1 : 0, y: fold === 'ud' || fold === 'quad' ? 1 : 0 });
const DURATION = { enter: 420, fold: 420, stamp: 440, dip: 1000, melt: 1100, shine: 700, wrong: 1400 };
const TOUCHDOWN = 0.28; // when the stamp meets the cloth, as a share of its animation

// The copper block itself, `lift` cells above the cloth.
function drawBlock(ctx, cap, r, c, cell, lift) {
  const { h, w } = capSize(cap);
  const cells = CAPS[cap].flatMap((row, dr) => [...row].flatMap((ch, dc) => (ch === '#' ? [[dc, dr]] : [])));
  const each = (dx, dy, draw) => { for (const [x, y] of cells) draw(x * cell + dx, y * cell + dy); };
  ctx.save();
  ctx.translate((c + w / 2) * cell, (r + h / 2) * cell);
  ctx.fillStyle = 'rgba(30,10,0,.35)';
  ctx.save();
  ctx.translate((-w / 2) * cell, (-h / 2) * cell);
  each(lift * cell * 0.35, lift * cell * 0.7, (x, y) => ctx.fillRect(x, y, cell, cell));
  ctx.restore();
  ctx.translate(0, -lift * cell * 0.5);
  ctx.scale(1 + lift * 0.18, 1 + lift * 0.18);
  ctx.translate((-w / 2) * cell, (-h / 2) * cell);
  ctx.fillStyle = '#7a3815';
  each(0, cell * 0.12, (x, y) => ctx.fillRect(x, y, cell + 0.5, cell + 0.5));
  ctx.fillStyle = '#d9803f';
  each(0, 0, (x, y) => ctx.fillRect(x, y, cell + 0.5, cell + 0.5));
  ctx.fillStyle = '#ffd9a8';
  each(cell / 2, cell / 2, (x, y) => {
    const d = cell * 0.24;
    ctx.beginPath();
    ctx.moveTo(x, y - d); ctx.lineTo(x + d, y); ctx.lineTo(x, y + d); ctx.lineTo(x - d, y);
    ctx.fill();
  });
  ctx.restore();
}

function drawSpark(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const d = i % 2 ? r * 0.28 : r;
    ctx.lineTo(x + Math.sin(a) * d, y - Math.cos(a) * d);
  }
  ctx.fill();
}

export function createClothView(canvas) {
  let side = 0;
  let state = null;
  let target = null;
  let preview = null; // { cap, r, c }
  let hint = null; // { cap, r, c }
  let anim = null; // { kind, t0, from, action, done }
  let frame = 0;
  let paused = false;
  let pausedAt = 0;
  let pictures = []; // the last few cloth faces, so an animation frame only copies pixels

  const request = () => { if (!frame && !paused) frame = requestAnimationFrame(tick); };

  const finish = () => {
    if (!anim) return;
    const { done } = anim;
    anim = null;
    done?.();
  };

  function tick(now) {
    frame = 0;
    if (anim && now - anim.t0 >= DURATION[anim.kind]) finish();
    paint(now);
    if (anim || hint) request();
  }

  function picture(of, waxed, inner) {
    const px = Math.max(1, Math.round(inner * Math.min(window.devicePixelRatio || 1, 2)));
    let found = pictures.find((p) => p.of === of && p.waxed === waxed && p.image.width === px);
    if (!found) {
      const image = document.createElement('canvas');
      image.width = image.height = px;
      const c = image.getContext('2d');
      c.scale(px / inner, px / inner);
      drawFace(c, of.size, inner / of.size, of.colors, waxed ? of.wax : null, 0);
      found = { of, waxed, image };
      pictures = [found, ...pictures.slice(0, 3)];
    }
    return found.image;
  }

  // Dye climbs the cloth in uneven fingers. A paler edge runs ahead of it, as it does in real cotton.
  function drawDip(c, inner, cell, t) {
    const { from, action } = anim;
    const dye = COLORS[DYES[action.dye]];
    const rise = ease(clamp01(t / 0.85));
    const edge = (ahead) => {
      const level = inner * (1.12 - rise * 1.3) - ahead * cell;
      c.beginPath();
      c.moveTo(0, inner);
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        c.lineTo(u * inner, level + cell * (0.3 * Math.sin(u * 19 + 1) + 0.2 * Math.sin(u * 41 + t * 5) + 0.1 * Math.sin(u * 8 - t * 9)));
      }
      c.lineTo(inner, inner);
      c.closePath();
    };
    c.drawImage(picture(from, true, inner), 0, 0, inner, inner);
    const alpha = c.globalAlpha;
    for (const [ahead, strength] of [[0.55, 0.3], [0.25, 0.5], [0, 1]]) {
      c.save();
      edge(ahead);
      c.clip();
      c.globalAlpha = alpha * strength;
      c.drawImage(picture(state, true, inner), 0, 0, inner, inner);
      if (strength === 1) {
        c.globalAlpha = alpha * 0.5 * (1 - t);
        c.fillStyle = dye;
        c.fillRect(0, 0, inner, inner);
        // Dye cannot enter waxed cells: it beads up on them and runs off.
        c.globalAlpha = alpha * clamp01((1 - t) * 2.2);
        for (let i = 0; i < state.wax.length; i++) {
          if (!state.wax[i]) continue;
          for (const [x, y, r] of [[0.3, 0.3, 0.1], [0.68, 0.45, 0.13], [0.42, 0.74, 0.08]]) {
            c.beginPath();
            c.arc(((i % state.size) + x) * cell, (Math.floor(i / state.size) + y + t * 0.18) * cell, r * cell, 0, Math.PI * 2);
            c.fill();
          }
        }
      }
      c.restore();
    }
  }

  function paint(now) {
    if (!state || !side) return;
    const ctx = fit(canvas, side);
    const pad = side * PAD;
    const inner = side - pad * 2;
    const cell = inner / state.size;
    const t = anim ? clamp01((now - anim.t0) / DURATION[anim.kind]) : 1;
    const kind = anim?.kind;

    let amount = foldAmounts(state.fold);
    if (kind === 'fold') {
      const a = foldAmounts(anim.from.fold);
      amount = { x: a.x + (amount.x - a.x) * ease(t), y: a.y + (amount.y - a.y) * ease(t) };
    } else if (kind === 'melt') {
      const open = ease(clamp01(t * 1.6));
      amount = { x: amount.x * (1 - open), y: amount.y * (1 - open) };
    }
    const face = (c) => {
      if (kind === 'dip') return drawDip(c, inner, cell, t);
      if (kind === 'melt') {
        c.drawImage(picture(state, false, inner), 0, 0, inner, inner);
        return drawWax(c, state.size, cell, state.wax, t);
      }
      return c.drawImage(picture(kind === 'stamp' && t < TOUCHDOWN ? anim.from : state, true, inner), 0, 0, inner, inner);
    };

    ctx.save();
    ctx.translate(pad, pad);
    if (kind === 'enter') {
      ctx.globalAlpha = clamp01(t * 2);
      ctx.translate(0, -inner * 0.14 * (1 - ease(t)));
    } else if (kind === 'dip') {
      ctx.translate(0, pad * 0.7 * bump(t * 1.3));
    } else if (kind === 'shine') {
      const grow = 1 + 0.035 * bump(t);
      ctx.translate((inner * (1 - grow)) / 2, (inner * (1 - grow)) / 2);
      ctx.scale(grow, grow);
    }
    const half = inner / 2;
    const w = inner - half * amount.x;
    const h = inner - half * amount.y;
    // Folded-away layers stay visible as a faint ghost, so nothing is hidden from the player.
    const ghost = Math.max(amount.x, amount.y);
    if (ghost > 0) {
      ctx.save();
      ctx.globalAlpha *= 0.3 * ghost;
      face(ctx);
      ctx.restore();
      // The stacked layers underneath show as a thick edge.
      for (const layer of [2, 1]) {
        const out = layer * Math.max(2, side * 0.008) * ghost;
        ctx.fillStyle = layer === 2 ? '#a98a5c' : '#e0c999';
        ctx.fillRect(0, 0, w + (amount.x ? out : 0), h + (amount.y ? out : 0));
      }
    }
    const part = (x, y) => {
      const sx = x ? 1 - amount.x : 1;
      const sy = y ? 1 - amount.y : 1;
      if (sx < 0.01 || sy < 0.01) return;
      ctx.save();
      ctx.translate(half * (1 - sx), half * (1 - sy));
      ctx.scale(sx, sy);
      ctx.beginPath();
      ctx.rect(x * half, y * half, half + (x ? 0 : 0.5), half + (y ? 0 : 0.5));
      ctx.clip();
      face(ctx);
      const shade = Math.max(x * amount.x, y * amount.y);
      if (shade) { ctx.fillStyle = `rgba(20,10,5,${shade * 0.5})`; ctx.fillRect(0, 0, inner, inner); }
      ctx.restore();
    };
    part(1, 1); part(1, 0); part(0, 1); part(0, 0);

    ctx.strokeStyle = '#fff7e2';
    ctx.lineWidth = Math.max(2, side * 0.008);
    ctx.strokeRect(0, 0, w, h);
    if (ghost > 0.5) {
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255,247,226,.55)';
      ctx.strokeRect(0, 0, inner, inner);
      ctx.setLineDash([]);
    }

    const cellsOf = (s) => stampCells(state.size, state.fold, s.cap, s.r, s.c) ?? [];
    const outline = (cells, color, width, fill) => {
      const on = new Set(cells);
      if (fill) {
        ctx.fillStyle = fill;
        for (const i of on) ctx.fillRect((i % state.size) * cell, Math.floor(i / state.size) * cell, cell, cell);
      }
      traceEdges(ctx, state.size, cell, (a, b) => on.has(a) && !on.has(b), cell * 0.04);
      ctx.lineCap = 'round';
      ctx.lineWidth = width + 2.5;
      ctx.strokeStyle = 'rgba(30,14,6,.85)';
      ctx.stroke();
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    if (hint) outline(cellsOf(hint), '#7ff0d2', 3, `rgba(127,240,210,${0.25 + 0.2 * Math.sin(now / 180)})`);
    if (preview && !anim) outline(cellsOf(preview), '#ffcf5c', 3, 'rgba(255,207,92,.28)');
    if (kind === 'stamp') {
      const { cap, r, c } = anim.action;
      const after = clamp01((t - TOUCHDOWN) / (1 - TOUCHDOWN));
      // Fresh wax glows hot on every layer it went through, then cools.
      if (after > 0) outline(cellsOf(anim.action), '#ffd27a', 2 + 5 * (1 - after), `rgba(255,176,60,${0.75 * (1 - after)})`);
      ctx.save();
      ctx.globalAlpha = after ? clamp01(1 - after * 1.7) : clamp01(t / 0.1);
      drawBlock(ctx, cap, r, c, cell, after ? after : 1 - t / TOUCHDOWN);
      ctx.restore();
    }
    if (kind === 'shine') {
      const at = inner * (-0.5 + 2 * ease(t));
      const glint = ctx.createLinearGradient(at - inner * 0.3, 0, at + inner * 0.3, inner * 0.35);
      glint.addColorStop(0, 'rgba(255,255,255,0)');
      glint.addColorStop(0.5, 'rgba(255,250,225,.6)');
      glint.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glint;
      ctx.fillRect(0, 0, inner, inner);
      ctx.fillStyle = '#fff6cf';
      for (let i = 0; i < 9; i++) drawSpark(ctx, inner * (((i * 41 + 13) % 97) / 97), inner * (((i * 67 + 29) % 89) / 89), inner * 0.05 * bump((t - (i % 5) * 0.1) / 0.6));
    }
    if (kind === 'wrong') outline(mismatches(state, target), '#ff5a4d', 3, `rgba(255,70,50,${0.35 * (1 - t)})`);
    ctx.restore();
  }

  return {
    resize(px) { side = px; canvas.style.width = canvas.style.height = `${px}px`; paint(performance.now()); },
    setTarget(colors) { target = colors; },
    show(next) { finish(); state = next; request(); },
    // Starting a new animation completes the running one, so input is never blocked.
    animate(kind, next, action) {
      finish();
      const from = state;
      state = next;
      return new Promise((done) => { anim = { kind, t0: performance.now(), from, action, done }; request(); });
    },
    // Where the middle of a stamp lies on the page.
    centre({ cap, r, c }) {
      const box = canvas.getBoundingClientRect();
      const cell = (side * (1 - PAD * 2)) / state.size;
      const { h, w } = capSize(cap);
      return { x: box.left + side * PAD + (c + w / 2) * cell, y: box.top + side * PAD + (r + h / 2) * cell };
    },
    setPreview(p) { preview = p; request(); },
    setHint(h) { hint = h; request(); },
    pause() { paused = true; pausedAt = performance.now(); cancelAnimationFrame(frame); frame = 0; },
    resume() { if (!paused) return; paused = false; if (anim) anim.t0 += performance.now() - pausedAt; request(); },
    // Pointer position to stamp origin. Touching a ghost layer maps back through the fold.
    locate(clientX, clientY, cap) {
      const box = canvas.getBoundingClientRect();
      const pad = side * PAD;
      const cell = (side - pad * 2) / state.size;
      let x = (clientX - box.left - pad) / cell;
      let y = (clientY - box.top - pad) / cell;
      if (x < -0.6 || y < -0.6 || x > state.size + 0.6 || y > state.size + 0.6) return null;
      const region = regionSize(state.size, state.fold);
      if (x > region.w && region.w < state.size) x = state.size - x;
      if (y > region.h && region.h < state.size) y = state.size - y;
      const { h, w } = capSize(cap);
      if (h > region.h || w > region.w) return null;
      const clamp = (v, max) => Math.min(max, Math.max(0, Math.round(v)));
      return { cap, r: clamp(y - h / 2, region.h - h), c: clamp(x - w / 2, region.w - w) };
    },
  };
}
