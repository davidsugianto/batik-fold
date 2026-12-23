// The things the shop makes from finished batik. Each is drawn on a 120 x 120 board: `body` is cut
// from the player's cloth, `under` and `over` are the parts made of something else.
const polar = (r, deg) => `${(60 + r * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(96 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
const ribs = [-146, -130, -114, -98, -82, -66, -50, -34];
const wood = 'stroke="#7a4a1c" stroke-width="4" stroke-linecap="round" fill="none"';
const gold = 'stroke="#e6b45c" stroke-width="3" stroke-linecap="round" fill="none"';
const bow = (x, y) => `<path d="M${x} ${y}l-7-4v8zM${x} ${y}l7-4v8z" fill="#e2653f"/>`;

const GOODS = {
  bag: {
    under: '<path d="M42 50V34q18-24 36 0v16" fill="none" stroke="#a9592a" stroke-width="6" stroke-linecap="round"/>',
    body: 'M24 46H96L103 110H17z',
    over: '<path d="M24 46h72l1 9H23z" fill="#a9592a"/><circle cx="42" cy="51" r="2.6" fill="#ffd27a"/><circle cx="78" cy="51" r="2.6" fill="#ffd27a"/>',
  },
  scarf: {
    under: `<path d="M14 18H106" ${wood}/><path d="M60 18V9q0-5 5-5" ${wood}/>`,
    body: 'M30 17H60L56 104H26zM62 17H92L94 88H64z',
    over: '<path d="M28 104v10M35 104v10M42 104v10M49 104v10M55 104v10M66 88v10M73 88v10M80 88v10M87 88v10M93 88v10" stroke="#fff3d9" stroke-width="2.6" stroke-linecap="round"/>',
  },
  shirt: {
    under: '<path d="M46 14q14 12 28 0l-4 16H50z" fill="#5a2f0c"/>',
    body: 'M44 13L60 32L76 13L108 32L97 58L85 52V110H35V52L23 58L12 32z',
    over: '<path d="M60 32V110" stroke="#fff3d9" stroke-width="2"/><path d="M44 13l16 19-11 6-9-22zM76 13L60 32l11 6 9-22z" fill="#fff3d9" stroke="#c9a870" stroke-width="1.5"/><g fill="#5a2f0c"><circle cx="64" cy="50" r="2"/><circle cx="64" cy="66" r="2"/><circle cx="64" cy="82" r="2"/><circle cx="64" cy="98" r="2"/></g>',
  },
  fan: {
    under: ribs.map((a) => `<path d="M60 96L${polar(64, a)}" ${wood}/>`).join(''),
    body: `M${polar(26, -148)}L${polar(68, -148)}A68 68 0 0 1 ${polar(68, -32)}L${polar(26, -32)}A26 26 0 0 0 ${polar(26, -148)}z`,
    over: `${ribs.slice(1).map((a) => `<path d="M${polar(26, a - 8)}L${polar(68, a - 8)}" stroke="#2a0f00" stroke-opacity=".22" stroke-width="3"/>`).join('')}<circle cx="60" cy="96" r="6" fill="#e6b45c" stroke="#7a4a1c" stroke-width="2"/>`,
  },
  umbrella: {
    under: `<path d="M60 56V100q0 11 10 11t10-9" ${wood}/><path d="M60 12V5" ${wood}/>`,
    body: 'M8 66A52 54 0 0 1 112 66Q103 56 94.5 66Q86 56 77 66Q68.5 56 60 66Q51.5 56 43 66Q34 56 25.5 66Q17 56 8 66z',
    over: '<path d="M60 12Q30 34 25.5 65M60 12Q46 36 43 65M60 12V65M60 12Q74 36 77 65M60 12Q90 34 94.5 65" fill="none" stroke="#fff3d9" stroke-opacity=".75" stroke-width="2"/>',
  },
  dress: {
    under: '',
    body: 'M44 10Q46 26 60 28Q74 26 76 10L84 12Q78 40 76 52Q88 84 104 106Q60 120 16 106Q32 84 44 52Q42 40 36 12z',
    over: `<path d="M44 52q16 6 32 0" stroke="#e6b45c" stroke-width="6" fill="none"/><path d="M16 106q44 14 88 0" ${gold}/>`,
  },
  cushion: {
    under: ['M16 20', 'M104 20', 'M16 100', 'M104 100'].map((p) => `<path d="${p}h.1" stroke="#e6b45c" stroke-width="13" stroke-linecap="round"/>`).join(''),
    body: 'M16 20Q60 32 104 20Q92 60 104 100Q60 88 16 100Q28 60 16 20z',
    over: `<path d="M16 20Q60 32 104 20Q92 60 104 100Q60 88 16 100Q28 60 16 20z" ${gold}/>`,
  },
  lantern: {
    under: `<path d="M60 16V4" ${wood}/><path d="M60 100V108" ${wood}/><path d="M53 108h14l-2 10H55z" fill="#e2653f"/>`,
    body: 'M40 22H80Q108 58 80 96H40Q12 58 40 22z',
    over: '<path d="M52 22Q38 58 52 96M68 22Q82 58 68 96" stroke="#2a0f00" stroke-opacity=".25" stroke-width="2.5" fill="none"/><path d="M36 14h48v9H36zM36 95h48v8H36z" fill="#a9592a"/><ellipse cx="60" cy="59" rx="24" ry="30" fill="#ffd76a" opacity=".32"/>',
  },
  kite: {
    under: '<path d="M60 88q-14 10 2 16t-4 14" fill="none" stroke="#fff3d9" stroke-width="2.5"/>',
    body: 'M60 4L100 42L60 92L20 42z',
    over: `<path d="M60 4V92M20 42Q60 34 100 42" ${wood}/>${bow(56, 100)}${bow(61, 113)}`,
  },
};

let made = 0;

// `cloth` is an image address of the pattern. Without it the item is only a silhouette.
export function goodsArt(id, cloth) {
  const { under, body, over } = GOODS[id];
  if (!cloth) return `<svg class="silhouette" viewBox="0 0 120 120" aria-hidden="true">${under}<path d="${body}"/>${over}</svg>`;
  const ref = `goods${made++}`; // every drawing needs ids of its own within the page
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><defs>
    <pattern id="${ref}" patternUnits="userSpaceOnUse" width="60" height="60"><image href="${cloth}" width="60.3" height="60.3" preserveAspectRatio="none"/></pattern>
    <linearGradient id="${ref}s" x1="0" x2="1"><stop stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#2a0f00" stop-opacity=".34"/></linearGradient></defs>
    ${under}<path d="${body}" fill="url(#${ref})" stroke="#fff7e6" stroke-width="3" stroke-linejoin="round"/><path d="${body}" fill="url(#${ref}s)"/>${over}</svg>`;
}
