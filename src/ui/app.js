// Boots the game and owns everything around a level: screens, saves, settings, hints and ads.
import { DAILY_AFTER, DAILY_HINTS, completeDaily, dailyOpen, dayOf, daysDone, recentDays, weekdayOf } from '../core/daily.js';
import { LANGUAGES, chapterStars, completeLevel, finishedCount, nextLevel, parseProgress, totalStars, unlocked } from '../core/progress.js';
import { ITEMS, motifChoices, motifOf, newItems, nextGift, owns } from '../core/shop.js';
import { dailyLevel } from '../levels/daily.js';
import { CHAPTERS, LEVELS } from '../levels/levels.js';
import { createPlatform } from '../platform/platform.js';
import { VERSION } from '../version.js';
import { benchArt, icons, peg, stars } from './art.js';
import { clothImage, drawTarget } from './cloth.js';
import { goodsArt } from './goods.js';
import { createHero } from './hero.js';
import { LANGUAGE_NAMES, pickLanguage, texts } from './i18n.js';
import { createPlay } from './play.js';
import { createSound } from './sound.js';

const $ = (id) => document.getElementById(id);
const all = (selector) => document.querySelectorAll(selector);
const IDS = LEVELS.map((l) => l.id);
const CHAPTER_IDS = CHAPTERS.map((levels) => levels.map((l) => l.id));
const today = () => dayOf(new Date());
const AD_HINTS = 3;
const FIRST_AD_LEVEL = 3; // no interstitial until the player has finished this many levels

const platform = await createPlatform(window.bridge, { version: VERSION });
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
const play = createPlay({ sound, finished, takeHint, onWin, onWrong: (level) => platform.track('wrong_reveal', { level: nameOf(level) }) });
// How a puzzle is called in the statistics: its number, or `daily`.
const nameOf = (level) => (level.day ? 'daily' : LEVELS.indexOf(level) + 1);
const hero = createHero($('hero'));

function update(changes) {
  progress = { ...progress, ...changes };
  platform.save(progress);
  refreshHints();
}

// ---- Screens and overlays

let screen = 'loading';
function show(name) {
  for (const id of ['loading', 'title', 'map', 'daily', 'shop', 'game']) $(id).hidden = id !== name;
  if (screen === 'game' && name !== 'game') play.leave();
  screen = name;
  if (name === 'title') { refreshTitle(); hero.start(); } else hero.stop();
  if (name === 'map') buildMap();
  if (name === 'daily') buildDaily();
  if (name === 'shop') buildShop();
  if (name === 'daily' || name === 'shop') platform.track('screen_opened', { screen: name });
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

function openPuzzle(level) {
  hintsUsed = 0;
  show('game');
  play.open(level);
  platform.levelStarted(nameOf(level));
}
const openLevel = (i) => openPuzzle(LEVELS[i]);

function refreshTitle() {
  const next = nextLevel(progress, IDS);
  $('play-level').textContent = next > 0 ? T.resume(next + 1) : '';
  const open = dailyOpen(progress, IDS);
  $('to-daily').firstElementChild.innerHTML = open ? icons.day : icons.lock;
  $('to-daily').classList.toggle('locked', !open);
  $('to-daily').classList.toggle('waits', open && !progress.daily[today()]);
  $('to-daily').setAttribute('aria-label', open ? T.daily : T.dailyLocked(DAILY_AFTER));
  $('daily-place').textContent = open ? T.placeDaily : T.opensAt(DAILY_AFTER);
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

// ---- Daily pattern: today's puzzle, and the six days before it

const paid = new Set(); // missed days the player already watched an ad for

function buildDaily() {
  const day = today();
  const level = dailyLevel(day);
  const done = progress.daily[day] ?? 0;
  const count = daysDone(progress);
  $('days').textContent = count;
  $('today-date').textContent = T.date(day);
  $('today-stars').innerHTML = stars(done);
  $('today-stars').setAttribute('aria-label', T.starsLabel(done));
  $('play-today').textContent = done ? T.retry : T.playToday;
  $('play-today').classList.toggle('rested', done > 0);
  $('today-cloth').setAttribute('aria-label', T.target);
  drawTarget($('today-cloth'), level.size, level.target);

  const gift = nextGift(count);
  const last = ITEMS.filter((i) => i.days && i.days <= count).at(-1);
  $('gift-item').innerHTML = goodsArt((gift ?? last).id, gift ? null : clothOf(motifOf(progress, last, CHAPTER_IDS)));
  $('gift-text').textContent = gift ? T.giftNext(gift.days - count, T.items[gift.id]) : T.giftDone(count);
  $('gift-bar').style.width = `${gift ? ((count - (last?.days ?? 0)) / (gift.days - (last?.days ?? 0))) * 100 : 100}%`;

  const drawings = [];
  $('past').replaceChildren(...recentDays(day).slice(0, -1).map((d) => {
    const n = progress.daily[d] ?? 0;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `hung ${n ? 'done' : 'open'}`;
    const mark = platform.rewardedSupported() && !paid.has(d) ? icons.ad : icons.day;
    button.innerHTML = `<i class="peg">${peg}</i><span class="piece">${n ? '<canvas></canvas>' : mark}<b>${T.weekday(d)}</b></span><span class="stars">${n ? stars(n) : ''}</span>`;
    button.setAttribute('aria-label', `${T.date(d)}, ${T.starsLabel(n)}`);
    button.addEventListener('click', () => { sound.play('click'); openDay(d); });
    if (n) drawings.push([button.querySelector('canvas'), dailyLevel(d)]);
    return button;
  }));
  for (const [canvas, l] of drawings) drawTarget(canvas, l.size, l.target);
}

// Today and finished days are free. A missed day costs an ad, where the platform has them.
async function openDay(day) {
  if (day !== today() && !progress.daily[day] && !paid.has(day) && platform.rewardedSupported()) {
    if (!(await offerAd({ title: T.missedTitle, text: T.missedText(T.date(day)), button: T.missedWatch, placement: 'daily_catch_up' }))) return;
    paid.add(day);
  }
  openPuzzle(dailyLevel(day));
}

// ---- Shop: what the finished patterns have become

const levelOf = (motif) => (motif.startsWith('d') ? dailyLevel(Number(motif.slice(1))) : LEVELS[IDS.indexOf(motif)]);
const images = new Map();
function clothOf(motif) {
  if (!images.has(motif)) images.set(motif, clothImage(levelOf(motif)));
  return images.get(motif);
}
const dressed = (item) => goodsArt(item.id, owns(progress, item, CHAPTER_IDS) ? clothOf(motifOf(progress, item, CHAPTER_IDS)) : null);

function buildShop() {
  $('owned').textContent = `${ITEMS.filter((i) => owns(progress, i, CHAPTER_IDS)).length}/${ITEMS.length}`;
  $('shelves').replaceChildren(...ITEMS.map((item, n) => {
    const mine = owns(progress, item, CHAPTER_IDS);
    const how = item.days ? T.fromDays(item.days) : T.fromChapter(T.chapters[item.chapter]);
    const button = document.createElement('button');
    button.type = 'button';
    button.disabled = !mine;
    button.className = 'ware';
    button.style.setProperty('--i', n);
    button.innerHTML = `<span class="goods">${dressed(item)}</span><b>${T.items[item.id]}</b><small>${mine ? '' : how}</small>`;
    button.setAttribute('aria-label', `${T.items[item.id]}${mine ? '' : `, ${T.notYet}: ${how}`}`);
    button.addEventListener('click', () => { sound.play('click'); openFitting(item, button); });
    return button;
  }));
}

function openFitting(item, ware) {
  const refresh = () => {
    $('fitting-item').innerHTML = dressed(item);
    for (const b of $('motifs').children) b.setAttribute('aria-pressed', b.dataset.motif === motifOf(progress, item, CHAPTER_IDS));
  };
  $('fitting-title').textContent = T.items[item.id];
  $('motifs').replaceChildren(...motifChoices(progress, CHAPTER_IDS).map((motif) => {
    const level = levelOf(motif);
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.motif = motif;
    button.innerHTML = `<img src="${clothOf(motif)}" alt="">`;
    button.setAttribute('aria-label', level.day ? T.date(level.day) : T.level(IDS.indexOf(motif) + 1));
    button.addEventListener('click', () => {
      update({ motifs: { ...progress.motifs, [item.id]: motif } });
      sound.play('stamp');
      platform.track('motif_changed', { item: item.id });
      refresh();
      ware.querySelector('.goods').innerHTML = dressed(item);
    });
    return button;
  }));
  refresh();
  openOverlay('fitting');
  $('motifs').querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
}

// ---- Finishing a puzzle

function onWin(level, earned, steps) {
  const before = progress;
  const extra = level.day ? finishDay(level, earned, steps) : finishLevel(level, earned, steps);
  $('win-stars').innerHTML = stars(earned);
  $('win-stars').setAttribute('aria-label', T.starsLabel(earned));
  $('win-title').textContent = T.won[earned - 1];
  $('win-text').textContent = T.result(steps, level.par);
  $('win-bonus').textContent = extra.notes.filter(Boolean).join(' · ');
  const [item] = newItems(before, progress, CHAPTER_IDS);
  $('win-item').hidden = !item;
  $('win-bar').closest('.journey').hidden = Boolean(item);
  if (item) {
    $('win-item').firstElementChild.innerHTML = dressed(item);
    $('win-item').lastElementChild.textContent = T.newItem(T.items[item.id]);
    platform.track('item_earned', { item: item.id });
  }
  $('win-chapter').textContent = extra.journey;
  $('win-bar').style.width = `${extra.from * 100}%`;
  setTimeout(() => { $('win-bar').style.width = `${extra.to * 100}%`; }, 900);
  $('next').textContent = extra.next;
  $('petals').innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i * 53) % 90}0ms;--c:${['#ffcf5c', '#e2653f', '#5d93d6', '#58a86f'][i % 4]}"></i>`).join('');
  openOverlay('win');
  sound.win();
  for (let i = 1; i <= earned; i++) setTimeout(() => sound.star(i), 450 + i * 180);
}

// Each of these saves the result and returns what the win card says about it.
function finishDay(level, earned, steps) {
  const { progress: next, first } = completeDaily(progress, level.day, earned);
  update(next);
  platform.levelCompleted('daily');
  const count = daysDone(progress);
  platform.track('daily_result', { weekday: weekdayOf(level.day) + 1, stars: earned, steps, par: level.par, hints: hintsUsed, late: level.day !== today(), first_time: first, days: count });
  const goal = nextGift(count - (first ? 1 : 0))?.days ?? count;
  return {
    notes: [first && platform.rewardedSupported() && T.dailyBonus(DAILY_HINTS)],
    journey: T.daysOf(count, goal), from: (count - (first ? 1 : 0)) / goal, to: count / goal,
    next: T.done,
  };
}

function finishLevel(level, earned, steps) {
  const index = LEVELS.indexOf(level);
  const chapter = CHAPTER_IDS[level.chapter];
  const first = !progress.stars[level.id];
  const before = finishedCount(progress, chapter);
  const wasOpen = dailyOpen(progress, IDS);
  const result = completeLevel(progress, chapter, level.id, earned);
  update(result.progress);
  platform.submitScore(totalStars(progress));
  platform.levelCompleted(index + 1);
  if (first && index === 0) platform.track('tutorial_completed');
  platform.track('level_result', { level: index + 1, stars: earned, steps, par: level.par, hints: hintsUsed, first_time: first });
  const last = index === LEVELS.length - 1;
  const now = finishedCount(progress, chapter);
  return {
    notes: [result.bonus && T.bonus(T.chapters[level.chapter], result.bonus), !wasOpen && dailyOpen(progress, IDS) && T.dailyNow, last && T.all],
    journey: T.journey(T.chapters[level.chapter], now, chapter.length), from: before / chapter.length, to: now / chapter.length,
    next: last ? T.levels : T.next,
  };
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
  const level = play.level();
  const index = LEVELS.indexOf(level);
  if (level.day || index + 1 >= FIRST_AD_LEVEL) await withAd('win', () => platform.interstitial('level_completed'));
  closeOverlay('win');
  if (level.day) show('daily');
  else if (index < LEVELS.length - 1) openLevel(index + 1);
  else show('map');
}

// ---- Hints: a small wallet, refilled by finishing chapters or by an optional ad.
// Where the platform has no rewarded ads, hints are simply free.

function refreshHints() {
  $('hint-count').textContent = progress.hints;
  $('hint-count').hidden = !platform.rewardedSupported();
}

async function takeHint() {
  if (!platform.rewardedSupported()) { hintsUsed++; return true; }
  if (!progress.hints) {
    if (!(await offerAd({ title: T.noHints, text: T.noHintsText, button: T.watch, placement: 'hints' }))) return false;
    update({ hints: progress.hints + AD_HINTS });
  }
  update({ hints: progress.hints - 1 });
  hintsUsed++;
  return true;
}

// Asks before showing a rewarded ad. Resolves true once the player has earned the reward.
let offer = null;
async function offerAd({ title, text, button, placement }) {
  $('more-title').textContent = title;
  $('more-text').textContent = text;
  $('watch-text').textContent = button;
  openOverlay('more-hints');
  const earned = await new Promise((answer) => { offer = { answer, placement }; });
  closeOverlay('more-hints');
  return earned;
}
$('later').addEventListener('click', () => offer.answer(false));
$('watch').addEventListener('click', async () => {
  const { answer, placement } = offer;
  if (await withAd('more-hints', () => platform.rewarded(placement))) answer(true);
  else $('more-text').textContent = T.noAd;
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
$('to-daily').addEventListener('click', () => { if (dailyOpen(progress, IDS)) show('daily'); });
$('to-shop').addEventListener('click', () => show('shop'));
$('play-today').addEventListener('click', () => openDay(today()));
for (const el of all('.to-title')) el.addEventListener('click', () => show('title'));
$('to-levels').addEventListener('click', () => show(play.level().day ? 'daily' : 'map'));
$('map-back').addEventListener('click', () => show('title'));
$('retry').addEventListener('click', () => { closeOverlay('win'); openPuzzle(play.level()); });
$('next').addEventListener('click', goNext);
// Phones differ in which of these counts as permission to play sound.
for (const type of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(type, () => sound.unlock(), { capture: true });
window.addEventListener('contextmenu', (e) => e.preventDefault());

sound.set({ platform: platform.audioEnabled() });
platform.onAudio((on) => sound.set({ platform: on }));
const pause = (on) => { sound.hold('pause', on); if (on) play.pause(); else play.resume(); };
platform.onPause((on) => {
  pause(on);
  // A new day may have started while the game was asleep.
  if (!on && screen === 'title') refreshTitle();
  if (!on && screen === 'daily') buildDaily();
});
if (platform.paused()) pause(true);

setLanguage(progress.lang ?? pickLanguage(platform.language));
refreshHints();
step(100);
// First-time players land in the game itself. The title screen is for coming back to.
if (finished().count) show('title'); else { show('game'); play.open(LEVELS[0]); }
platform.ready();
if (screen === 'game') platform.levelStarted(1);
sound.loadMusic();
