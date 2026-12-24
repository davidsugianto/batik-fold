import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createPlatform } from '../src/platform/platform.js';
import { VERSION } from '../src/version.js';

// Stands in for the parts of Playgama Bridge 2.5 the adapter touches. States are emitted the way the
// real SDK does it: show() reports loading, then the outcome.
function fakeBridge({ ads = [], supported = true, initFails = false, board = 'native', store = {} } = {}) {
  const emitter = () => { const l = {}; return { on: (e, f) => (l[e] ??= new Set()).add(f), off: (e, f) => l[e]?.delete(f), emit: (e, v) => l[e] && [...l[e]].forEach((f) => f(v)), count: (e) => l[e]?.size ?? 0 }; };
  const EVENT_NAME = { INTERSTITIAL_STATE_CHANGED: 'i', REWARDED_STATE_CHANGED: 'r', AUDIO_STATE_CHANGED: 'a', PAUSE_STATE_CHANGED: 'p' };
  const calls = [];
  const adv = emitter();
  const show = (event) => (placement) => { calls.push(placement); for (const s of ads) adv.emit(event, s); };
  return {
    EVENT_NAME, calls, store,
    initialize: async () => { if (initFails) throw new Error('no platform'); },
    setGameLoadingProgress: (n) => calls.push(n),
    platform: { ...emitter(), id: 'youtube', language: 'id', isAudioEnabled: false, isPaused: false, sendMessage: async (...m) => { calls.push(m); } },
    storage: { get: async (k) => store[k] ?? null, set: async (k, v) => { store[k] = v; } },
    advertisement: { ...adv, isInterstitialSupported: supported, isRewardedSupported: supported, showInterstitial: show('i'), showRewarded: show('r') },
    leaderboards: { type: board, setScore: async (id, n) => { calls.push([id, n]); } },
  };
}

test('reads language, audio and saves from the platform', async () => {
  const b = fakeBridge({ store: { save: { hints: 2 } } });
  const p = await createPlatform(b);
  assert.equal(p.language, 'id');
  assert.equal(p.audioEnabled(), false);
  assert.deepEqual(await p.load(), { hints: 2 });
  await p.save({ hints: 9 });
  assert.deepEqual(b.store.save, { hints: 9 });
});

test('reward is given only after the rewarded state', async () => {
  const earned = async (ads) => (await createPlatform(fakeBridge({ ads }))).rewarded('hints');
  assert.equal(await earned(['loading', 'opened', 'rewarded', 'closed']), true);
  assert.equal(await earned(['loading', 'opened', 'closed']), false);
  assert.equal(await earned(['loading', 'failed']), false);
});

test('interstitial always lets the game continue', async () => {
  for (const ads of [['loading', 'opened', 'closed'], ['loading', 'failed']]) {
    const b = fakeBridge({ ads });
    const p = await createPlatform(b);
    await p.interstitial('level_completed');
    assert.deepEqual(b.calls, ['level_completed']);
    assert.equal(b.advertisement.count('i'), 0);
  }
});

test('no ad calls are made where ads are unsupported', async () => {
  const b = fakeBridge({ supported: false });
  const p = await createPlatform(b);
  await p.interstitial('level_completed');
  assert.equal(p.rewardedSupported(), false);
  assert.equal(await p.rewarded('hints'), false);
  assert.deepEqual(b.calls, []);
});

test('score goes only to platforms with their own leaderboard', async () => {
  const native = fakeBridge();
  await (await createPlatform(native)).submitScore(12);
  assert.deepEqual(native.calls, [['stars', 12]]);
  const none = fakeBridge({ board: 'not_available' });
  await (await createPlatform(none)).submitScore(12);
  assert.deepEqual(none.calls, []);
});

test('the game still runs when the SDK is missing or fails', async () => {
  for (const b of [undefined, fakeBridge({ initFails: true })]) {
    const p = await createPlatform(b);
    assert.equal(p.language, 'en');
    assert.equal(p.audioEnabled(), true);
    assert.equal(await p.load(), null);
    await p.save({});
    await p.interstitial('x');
    assert.equal(await p.rewarded('hints'), false);
    p.progress(50); p.ready(); p.levelStarted(1); p.levelCompleted(1);
  }
});

test('an ad that never opens does not freeze the game', async () => {
  const b = fakeBridge({ ads: ['loading'] });
  const p = await createPlatform(b, { adWait: 10 });
  await p.interstitial('level_completed');
  assert.equal(await p.rewarded('hints'), false);
  assert.equal(b.advertisement.count('i') + b.advertisement.count('r'), 0);
});

test('an ad that opened is waited for however long it runs', async () => {
  const b = fakeBridge({ ads: ['loading', 'opened'] });
  const p = await createPlatform(b, { adWait: 10 });
  const result = p.rewarded('hints');
  setTimeout(() => { b.advertisement.emit('r', 'rewarded'); b.advertisement.emit('r', 'closed'); }, 60);
  assert.equal(await result, true);
});

test('game events reach the SDK analytics and never break the game', async () => {
  const b = fakeBridge();
  const sent = [];
  b.analytics = { send: (...event) => sent.push(event) };
  (await createPlatform(b)).track('level_result', { level: 3, stars: 2 });
  assert.deepEqual(sent, [['level_result', { level: 3, stars: 2 }]]);
  b.analytics.send = () => { throw new Error('blocked'); };
  (await createPlatform(b)).track('level_result', {});
  (await createPlatform(fakeBridge())).track('level_result', {});
  (await createPlatform(undefined)).track('level_result', {});
});

test('the SDK knows the game version before it starts, so error reports name the build', async () => {
  const b = fakeBridge();
  let atStart;
  b.initialize = async () => { atStart = b.gameVersion; };
  await createPlatform(b, { version: '1.2.3' });
  assert.equal(atStart, '1.2.3');
});

test('a version the SDK refuses does not stop the game', async () => {
  const b = fakeBridge();
  Object.defineProperty(b, 'gameVersion', { set() { throw new Error('refused'); } });
  assert.equal((await createPlatform(b, { version: '1.2.3' })).id, 'youtube');
});

test('the version in the game matches package.json', () => {
  assert.equal(VERSION, JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);
});
