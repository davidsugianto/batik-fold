// Boots the game and owns everything around a level: screens, saves, settings, hints and ads.
import { LANGUAGES, chapterStars, completeLevel, finishedCount, nextLevel, parseProgress, totalStars, unlocked } from '../core/progress.js';
import { CHAPTERS, LEVELS } from '../levels/levels.js';
import { createPlatform } from '../platform/platform.js';
import { benchArt, icons, peg, stars } from './art.js';
import { drawTarget } from './cloth.js';
import { createHero } from './hero.js';
import { LANGUAGE_NAMES, pickLanguage, texts } from './i18n.js';
import { createPlay } from './play.js';
import { createSound } from './sound.js';

const $ = (id) => document.getElementById(id);
const all = (selector) => document.querySelectorAll(selector);
const IDS = LEVELS.map((l) => l.id);
const AD_HINTS = 3;
const FIRST_AD_LEVEL = 3; // no interstitial until the player has finished this many levels

const platform = await createPlatform(window.bridge);
const sound = createSound();
let loaded = 0;
const step = (share) => {
  loaded += share;
  const percent = Math.min(100, Math.round(loaded));
  $('loading-bar').style.width = `${percent}%`;
  platform.progress(percent);
};
step(20);

const [saved] = await Promise.all([
  platform.load().then((raw) => { step(20); return raw; }),
  Promise.all(['400 40px Logo', '700 16px Text'].map((font) => document.fonts.load(font))).catch(() => {}).then(() => step(20)),
  sound.loadEffects((share) => step(39 * share)),
]);

let progress = parseProgress(saved);
let lang;
let T;
let hintsUsed = 0; // in the level being played, for the statistics
const finished = () => ({ count: finishedCount(progress, IDS), has: (id) => Boolean(progress.stars[id]) });
const play = createPlay({ sound, finished, takeHint, onWin, onWrong: (index) => platform.track('wrong_reveal', { level: index + 1 }) });
const hero = createHero($('hero'));

function update(changes) {
  progress = { ...progress, ...changes };
  platform.save(progress);
  refreshHints();
}

// ---- Screens and overlays

let screen = 'loading';
function show(name) {
  for (const id of ['loading', 'title', 'map', 'game']) $(id).hidden = id !== name;
  if (screen === 'game' && name !== 'game') play.leave();
  screen = name;
  if (name === 'title') { refreshTitle(); hero.start(); } else hero.stop();
  if (name === 'map') buildMap();
}

let returnFocus = null;
function openOverlay(id) {
  returnFocus = document.activeElement;
  $(id).hidden = false;
  $(screen).inert = true;
  $(id).querySelector('.primary').focus({ preventScroll: true });
}
function closeOverlay(id) {
  $(id).hidden = true;
  $(screen).inert = false;
  if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
}

function openLevel(i) {
  hintsUsed = 0;
  show('game');
  play.open(i);
  platform.levelStarted(i + 1);
}

function refreshTitle() {
  const next = nextLevel(progress, IDS);
  $('play-level').textContent = next > 0 ? T.resume(next + 1) : '';
}

// ---- Level select: every finished pattern hangs on its chapter's drying line

function buildMap() {
  $('total').textContent = `${totalStars(progress)}/${LEVELS.length * 3}`;
  const current = nextLevel(progress, IDS);
  const drawings = [];
  $('lines').replaceChildren(...CHAPTERS.map((levels, c) => {
    const section = document.createElement('section');
    section.className = 'chapter';
    section.innerHTML = `<h2><b>${c + 1}</b> <span>${T.chapters[c]}</span><small>${icons.star}${chapterStars(progress, levels.map((l) => l.id))}/${levels.length * 3}</small></h2><div class="line"></div>`;
    section.lastChild.append(...levels.map((l) => {
      const i = LEVELS.indexOf(l);
      const n = progress.stars[l.id] ?? 0;
      const open = unlocked(progress, IDS, i);
      const button = document.createElement('button');
      button.type = 'button';
      button.disabled = !open;
      button.className = `hung ${n ? 'done' : open ? 'open' : 'shut'}${i === current && open ? ' current' : ''}`;
      button.innerHTML = `<i class="peg">${peg}</i><span class="piece">${n ? '<canvas></canvas>' : open ? '' : icons.lock}<b>${i + 1}</b></span><span class="stars">${n ? stars(n) : ''}</span>`;
      button.setAttribute('aria-label', `${T.level(i + 1)}, ${open ? T.starsLabel(n) : T.locked}`);
      button.addEventListener('click', () => { sound.play('click'); openLevel(i); });
      if (n) drawings.push([button.querySelector('canvas'), l]);
      return button;
    }));
    return section;
  }));
  for (const [canvas, l] of drawings) drawTarget(canvas, l.size, l.target);
  $('lines').querySelector('.current')?.closest('.chapter').scrollIntoView({ block: 'nearest' });
}

// ---- Finishing a level

async function onWin(index, earned, steps) {
  const level = LEVELS[index];
  const chapter = CHAPTERS[level.chapter].map((l) => l.id);
  const first = !progress.stars[level.id];
  const before = finishedCount(progress, chapter);
  const result = completeLevel(progress, chapter, level.id, earned);
  update(result.progress);
  platform.submitScore(totalStars(progress));
  platform.levelCompleted(index + 1);
  if (first && index === 0) platform.track('tutorial_completed');
  platform.track('level_result', { level: index + 1, stars: earned, steps, par: level.par, hints: hintsUsed, first_time: first });
  const last = index === LEVELS.length - 1;
  $('win-stars').innerHTML = stars(earned);
  $('win-stars').setAttribute('aria-label', T.starsLabel(earned));
  $('win-title').textContent = T.won[earned - 1];
  $('win-text').textContent = T.result(steps, level.par);
  $('win-bonus').textContent = [result.bonus && T.bonus(T.chapters[level.chapter], result.bonus), last && T.all].filter(Boolean).join(' · ');
  const now = finishedCount(progress, chapter);
  $('win-chapter').textContent = T.journey(T.chapters[level.chapter], now, chapter.length);
  $('win-bar').style.width = `${(before / chapter.length) * 100}%`;
  setTimeout(() => { $('win-bar').style.width = `${(now / chapter.length) * 100}%`; }, 900);
  $('next').textContent = last ? T.levels : T.next;
  $('petals').innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i * 53) % 90}0ms;--c:${['#ffcf5c', '#e2653f', '#5d93d6', '#58a86f'][i % 4]}"></i>`).join('');
  openOverlay('win');
  sound.win();
  for (let i = 1; i <= earned; i++) setTimeout(() => sound.star(i), 450 + i * 180);
}

// Locks only our own popup: some portals draw the ad inside this page, and it must stay clickable.
async function withAd(overlay, run) {
  sound.hold('ad', true);
  $(overlay).inert = true;
  try { return await run(); } finally {
    $(overlay).inert = false;
    sound.hold('ad', false);
  }
}

async function goNext() {
  const index = play.index();
  if (index + 1 >= FIRST_AD_LEVEL) await withAd('win', () => platform.interstitial('level_completed'));
  closeOverlay('win');
  if (index < LEVELS.length - 1) openLevel(index + 1);
  else show('map');
}

// ---- Hints: a small wallet, refilled by finishing chapters or by an optional ad.
// Where the platform has no rewarded ads, hints are simply free.

function refreshHints() {
  $('hint-count').textContent = progress.hints;
  $('hint-count').hidden = !platform.rewardedSupported();
}

let answerOffer = null;
async function takeHint() {
  if (!platform.rewardedSupported()) { hintsUsed++; return true; }
  if (!progress.hints) {
    $('more-text').textContent = T.noHintsText;
    openOverlay('more-hints');
    const accepted = await new Promise((done) => { answerOffer = done; });
    closeOverlay('more-hints');
    if (!accepted) return false;
  }
  update({ hints: progress.hints - 1 });
  hintsUsed++;
  return true;
}
$('later').addEventListener('click', () => answerOffer(false));
$('watch').addEventListener('click', async () => {
  if (await withAd('more-hints', () => platform.rewarded('hints'))) {
    update({ hints: progress.hints + AD_HINTS });
    answerOffer(true);
  } else $('more-text').textContent = T.noAd;
});

// ---- Settings

function applySettings() {
  sound.set({ sound: progress.sound, music: progress.music });
  for (const key of ['sound', 'music']) {
    $(`set-${key}`).setAttribute('aria-checked', progress[key]);
    $(`set-${key}`).lastChild.textContent = progress[key] ? T.on : T.off;
  }
}

function setLanguage(next) {
  lang = next;
  T = texts(lang);
  document.documentElement.lang = lang;
  document.title = T.title;
  for (const el of all('[data-t]')) el.textContent = T[el.dataset.t];
  for (const el of all('[data-label]')) el.setAttribute('aria-label', T[el.dataset.label]);
  $('language').innerHTML = `${icons.globe}<span>${LANGUAGE_NAMES[lang]}</span>`;
  for (const b of $('set-language').children) b.setAttribute('aria-pressed', b.dataset.lang === lang);
  play.setText(T);
  applySettings();
  refreshTitle();
}
const chooseLanguage = (next) => { update({ lang: next }); setLanguage(next); };

$('set-language').append(...LANGUAGES.map((code) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.lang = code;
  b.dataset.lang = code;
  b.textContent = LANGUAGE_NAMES[code];
  b.addEventListener('click', () => chooseLanguage(code));
  return b;
}));
for (const key of ['sound', 'music']) $(`set-${key}`).addEventListener('click', () => { update({ [key]: !progress[key] }); applySettings(); });

// ---- Wiring

for (const el of all('[data-icon]')) el.innerHTML = icons[el.dataset.icon];
for (const el of all('i.peg')) el.innerHTML = peg;
$('bench').innerHTML = benchArt;
for (const el of all('[data-open]')) el.addEventListener('click', () => openOverlay(el.dataset.open));
for (const el of all('[data-close]')) el.addEventListener('click', () => closeOverlay(el.closest('.overlay').id));
for (const el of all('.screen > .topbar button, .menu button, .round, .chip, .overlay button')) el.addEventListener('click', () => sound.play('click'));
$('language').addEventListener('click', () => chooseLanguage(LANGUAGES[(LANGUAGES.indexOf(lang) + 1) % LANGUAGES.length]));
$('play').addEventListener('click', () => openLevel(nextLevel(progress, IDS)));
$('to-map').addEventListener('click', () => show('map'));
$('to-levels').addEventListener('click', () => show('map'));
$('map-back').addEventListener('click', () => show('title'));
$('retry').addEventListener('click', () => { closeOverlay('win'); openLevel(play.index()); });
$('next').addEventListener('click', goNext);
for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, () => sound.unlock(), { capture: true });
window.addEventListener('contextmenu', (e) => e.preventDefault());

sound.set({ platform: platform.audioEnabled() });
platform.onAudio((on) => sound.set({ platform: on }));
const pause = (on) => { sound.hold('pause', on); if (on) play.pause(); else play.resume(); };
platform.onPause(pause);
if (platform.paused()) pause(true);

setLanguage(progress.lang ?? pickLanguage(platform.language));
refreshHints();
step(100);
// First-time players land in the game itself. The title screen is for coming back to.
if (finished().count) show('title'); else { show('game'); play.open(0); }
platform.ready();
if (screen === 'game') platform.levelStarted(1);
sound.loadMusic();
