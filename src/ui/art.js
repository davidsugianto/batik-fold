import { CAPS, capSize } from '../core/game.js';

const svg = (box, body, attrs = '') => `<svg viewBox="${box}" aria-hidden="true" ${attrs}>${body}</svg>`;
const line = (d, width = 2.6) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

export const icons = {
  undo: svg('0 0 24 24', line('M9 5 4 10l5 5M4.5 10H14a5.5 5.5 0 0 1 0 11h-3')),
  reset: svg('0 0 24 24', line('M19 12a7 7 0 1 1-2.2-5.1M19 3v5h-5')),
  hint: svg('0 0 24 24', `${line('M9.5 18h5M10.5 21h3')}<path d="M12 2.5a6.5 6.5 0 0 0-3.9 11.7c.8.6 1.2 1.3 1.2 2.1h5.4c0-.8.4-1.5 1.2-2.1A6.5 6.5 0 0 0 12 2.5z" fill="currentColor"/>`),
  gear: svg('0 0 24 24', `<path fill="currentColor" fill-rule="evenodd" d="m10.3 2-.5 2.6-1.7.7-2.2-1.5-2.4 2.4L5 8.4l-.7 1.7L1.7 10.6v3.4l2.6.5.7 1.7-1.5 2.2 2.4 2.4 2.2-1.5 1.7.7.5 2.6h3.4l.5-2.6 1.7-.7 2.2 1.5 2.4-2.4-1.5-2.2.7-1.7 2.6-.5v-3.4l-2.6-.5-.7-1.7 1.5-2.2-2.4-2.4-2.2 1.5-1.7-.7L13.7 2zM12 8.6a3.7 3.7 0 1 1 0 7.4 3.7 3.7 0 0 1 0-7.4z"/>`),
  globe: svg('0 0 24 24', line('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9.5h17M3.5 14.5h17M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18', 1.9)),
  cloths: svg('0 0 24 24', `${line('M2 5c6 2 14 2 20 0', 1.8)}<path d="M4 7.2c2 .4 4 .7 6 .8V19H4zM13 8c2-.1 4-.3 6.5-.8V16H13z" fill="currentColor"/>`),
  day: svg('0 0 24 24', `<rect x="3" y="5" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/>${line('M8 2.8v4M16 2.8v4M3.5 10h17', 2.2)}<path d="m12 12 3.4 3.4-3.4 3.4-3.4-3.4z" fill="currentColor"/>`),
  shop: svg('0 0 24 24', `<path d="M4 3h16l2 6.5a2.8 2.8 0 0 1-5 1.2 2.8 2.8 0 0 1-5 0 2.8 2.8 0 0 1-5 0 2.8 2.8 0 0 1-5-1.2z" fill="currentColor"/>${line('M4.5 13v8h15v-8M10 21v-5h4v5', 2.2)}`),
  ad: svg('0 0 24 24', `<rect x="2.5" y="4.5" width="19" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m10 8.8 5.5 3.2-5.5 3.2z" fill="currentColor"/>`),
  star: svg('0 0 24 24', '<path d="m12 2 3 6.6 7.2.8-5.4 4.8 1.6 7L12 17.6 5.6 21.2l1.6-7L1.8 9.4 9 8.6z" fill="currentColor" stroke="#5a2f0c" stroke-width="1" stroke-linejoin="round"/>'),
  lock: svg('0 0 24 24', `<rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/>${line('M8 10.5V8a4 4 0 0 1 8 0v2.5', 2.4)}`),
};

export const stars = (n) => [1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">${icons.star}</i>`).join('');

// A copper printing block with a wire handle, seen from its printing face.
export function capArt(cap) {
  const { h, w } = capSize(cap);
  const u = Math.min(17, 42 / Math.max(h, w));
  const x0 = 32 - (w * u) / 2;
  const y0 = 38 - (h * u) / 2;
  const cells = CAPS[cap].flatMap((row, r) => [...row].flatMap((ch, c) => (ch === '#' ? [[x0 + c * u, y0 + r * u]] : [])));
  const block = (dx, dy, fill, extra = '') => cells.map(([x, y]) => `<rect x="${x + dx}" y="${y + dy}" width="${u + 0.4}" height="${u + 0.4}" fill="${fill}" ${extra}/>`).join('');
  const hw = Math.min(13, (w * u) / 2);
  return svg('0 0 64 64', `
    <path d="M${32 - hw} ${y0 + 2}V${y0 - 5}Q32 ${y0 - 15} ${32 + hw} ${y0 - 5}V${y0 + 2}" fill="none" stroke="#6d3215" stroke-width="5"/>
    <path d="M${32 - hw} ${y0 + 2}V${y0 - 5}Q32 ${y0 - 15} ${32 + hw} ${y0 - 5}V${y0 + 2}" fill="none" stroke="#f0b27a" stroke-width="2"/>
    ${block(0, 3.5, '#5d270f', 'stroke="#5d270f" stroke-width="2"')}
    ${block(0, 0, '#d9803f', 'stroke="#7a3815" stroke-width="1.2"')}
    ${cells.map(([x, y]) => `<path d="M${x + u / 2} ${y + u * 0.2} ${x + u * 0.8} ${y + u / 2} ${x + u / 2} ${y + u * 0.8} ${x + u * 0.2} ${y + u / 2}z" fill="#ffd9a8" opacity=".75"/>`).join('')}`);
}

export function foldArt(fold) {
  const cloth = '#fffaf0';
  const edge = '#8a3b22';
  const ghost = `<rect x="11" y="11" width="42" height="42" fill="none" stroke="${edge}" stroke-opacity=".55" stroke-width="2" stroke-dasharray="4 4"/>`;
  const sheet = (w, h, layers) => `${layers > 1 ? `<path d="M${13 + w} 15v${h}M15 ${13 + h}h${w}" stroke="#c9a870" stroke-width="4"/>` : ''}
    <rect x="11" y="11" width="${w}" height="${h}" fill="${cloth}" stroke="${edge}" stroke-width="2.5"/>
    <path d="M${11 + w / 2} ${11 + h / 2 - 6}l6 6-6 6-6-6z" fill="${edge}"/>`;
  return svg('0 0 64 64', { none: sheet(42, 42, 1), lr: ghost + sheet(21, 42, 2), ud: ghost + sheet(42, 21, 2), quad: ghost + sheet(21, 21, 2) }[fold]);
}

// A pointing hand. The fingertip is at the top left corner of its box.
export const hand = svg('0 0 64 72', `
  <path d="M8 6c4-4 10-3 12 2l8 21c2-4 8-5 11-1 3-3 8-3 10 1 4-2 9 1 10 6l2 12c2 13-5 22-17 23-10 1-17-3-22-11L9 43c-3-5 3-10 8-7l3 3L6 13c-1-3 0-5 2-7z" fill="#ffe2bf" stroke="#5a2f0c" stroke-width="3" stroke-linejoin="round"/>
  <path d="m28 29 4 10M39 28l3 9M49 29l2 8" fill="none" stroke="#5a2f0c" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M10 9c2-2 5-1 6 1" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);

// A clay dye jar. `color` fills it to the brim.
export const jarArt = (color) => svg('0 0 64 64', `
  <path d="M12 18C4 32 9 56 22 60h20c13-4 18-28 10-42z" fill="#a9583a"/>
  <path d="M12 18C4 32 9 56 22 60h8C16 54 14 34 19 20z" fill="#c9734d"/>
  <path d="M10 38q22 9 44 0" fill="none" stroke="#7a3a24" stroke-width="2.5" stroke-dasharray="3 3.5"/>
  <ellipse cx="32" cy="17" rx="23" ry="9" fill="#7a3a24"/><ellipse cx="32" cy="16" rx="23" ry="8.5" fill="#d58a62"/>
  <ellipse cx="32" cy="17" rx="19" ry="6.3" fill="#3a1a10"/>
  <g class="liquid"><ellipse cx="32" cy="17.5" rx="18" ry="5.6" fill="${color}"/><path d="M20 16.5q6-3.5 13-3" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/>
  <path d="M46 20v8a2.6 2.6 0 0 0 5.2 0v-11z" fill="${color}"/></g>`);

export const peg = svg('0 0 12 26', '<path d="M2 1h3.2v24L2 20zM10 1H6.8v24l3.2-5z" fill="#e0b06c" stroke="#7a4a1c" stroke-width=".8"/><rect x="1.5" y="8" width="9" height="2.6" fill="#8c8f99"/>');

const steam = (x, y) => `<g class="steam" fill="none" stroke="#fff6df" stroke-linecap="round" stroke-width="5"><path d="M${x} ${y}q-12-16 0-32t0-32"/><path d="M${x + 34} ${y + 4}q12-16 0-32t0-30"/><path d="M${x + 68} ${y}q-12-16 0-32t0-32"/></g>`;
const bigJar = (x, color, s = 1) => `<g transform="translate(${x} ${262 - 152 * s}) scale(${s * 2.4})"><path d="M12 18C4 32 9 56 22 60h20c13-4 18-28 10-42z" fill="#9c4f33"/><path d="M12 18C4 32 9 56 22 60h8C16 54 14 34 19 20z" fill="#c46c47"/><path d="M9.5 36q22.5 9 45 0M9 42q23 9 46 0" fill="none" stroke="#7a3a24" stroke-width="1.6"/><path d="M14 39.5l3 2.5 3-2 3 2.6 3-2 3 2.5 3-2 3 2.2 3-2.4 3 2 3-2.6 3 1.8" fill="none" stroke="#f0b27a" stroke-width="1.2"/><ellipse cx="32" cy="16" rx="23" ry="8.5" fill="#d58a62"/><ellipse cx="32" cy="17" rx="19.5" ry="6.5" fill="#3a1a10"/><ellipse cx="32" cy="18" rx="18" ry="5.5" fill="${color}"/><path d="M19 17q6-3.5 13-3" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/><path d="M45 20.5v11a2.3 2.3 0 0 0 4.6 0v-13z" fill="${color}"/></g>`;

// What stands on the bench of the title screen: wax stove, copper caps and dye jars.
// The bench top is at y=238; CSS draws the wood so it can span any width.
export const benchArt = svg('0 0 960 330', `
  <defs><radialGradient id="fire"><stop stop-color="#ffd76a" stop-opacity=".85"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient></defs>
  <circle cx="190" cy="215" r="190" fill="url(#fire)" class="glow"/>
  ${steam(150, 128)}
  <path d="M112 196h160l-14 62H126z" fill="#b4623f"/><path d="M112 196h40l6 62h-32z" fill="#cf7d54"/><path d="M104 188h176v14H104z" fill="#8a4128"/>
  <path d="M164 258v-22a28 24 0 0 1 56 0v22z" fill="#3a1710"/>
  <g class="flame"><path d="M192 214c18 18 20 28 14 44h-28c-6-14-2-22 6-30 1 6 4 8 6 8 2-6 0-14 2-22z" fill="#ff9a2e"/><path d="M193 232c9 10 10 16 6 26h-13c-3-9 0-13 4-17z" fill="#ffe07a"/></g>
  <path d="M84 150h216q-10 48-108 48T84 150z" fill="#3b3f4a"/><path d="M84 150h60q-4 30 20 46-72-6-80-46z" fill="#5a606e"/>
  <ellipse cx="192" cy="150" rx="110" ry="24" fill="#6f7685"/><ellipse cx="192" cy="151" rx="97" ry="18" fill="#2b2d35"/><ellipse cx="192" cy="153" rx="92" ry="15" fill="#e2a23a"/>
  <path d="M128 149q34-12 74-9" fill="none" stroke="#ffe3a0" stroke-width="5" stroke-linecap="round"/><circle cx="232" cy="156" r="6" fill="#ffd27a"/><circle cx="216" cy="160" r="3.5" fill="#ffd27a"/>
  <path d="M236 150 330 84" stroke="#8a5530" stroke-width="11" stroke-linecap="round"/><path d="M238 148 330 84" stroke="#c98a55" stroke-width="4" stroke-linecap="round"/>
  <path d="M212 140q18-14 34-2l-8 18q-18 4-26-16z" fill="#d9803f" stroke="#7a3815" stroke-width="3"/><path d="M214 148q-12 2-16 12" fill="none" stroke="#7a3815" stroke-width="4" stroke-linecap="round"/>
  <g stroke="#7a3815" stroke-width="4"><path d="M368 178v-26q32-30 64 0v26" fill="none" stroke-width="9"/><path d="M368 178v-26q32-30 64 0v26" fill="none" stroke="#f0b27a" stroke-width="3"/><path d="M346 176h108v52H346z" fill="#c96f33"/><path d="M346 176h108v16H346z" fill="#eca467"/><path d="M346 228h108v12H346z" fill="#8a4318"/></g>
  <path d="M362 203l9 9-9 9-9-9zM386 203l9 9-9 9-9-9zM410 203l9 9-9 9-9-9zM434 203l9 9-9 9-9-9z" fill="#ffd9a8"/>
  <g stroke="#7a3815" stroke-width="4" transform="translate(476 14)"><path d="M14 192v-18q22-22 44 0v18" fill="none" stroke-width="8"/><path d="M14 192v-18q22-22 44 0v18" fill="none" stroke="#f0b27a" stroke-width="3"/><path d="M0 190h72v26H0z" fill="#b9612a"/><path d="M0 190h72v10H0z" fill="#e2965a"/></g>
  ${bigJar(560, '#e9b437', 0.92)}${bigJar(690, '#bf3b2f', 1.06)}${bigJar(838, '#2f63a8', 0.9)}
`);
