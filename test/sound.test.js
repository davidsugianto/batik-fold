import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { createSound } from '../src/ui/sound.js';

function fakeBrowser({ session, resume = async () => {} } = {}) {
  const made = [];
  globalThis.OfflineAudioContext = class { decodeAudioData() {} };
  globalThis.AudioContext = class {
    constructor() { this.calls = []; this.session = session?.type; made.push(this); }
    resume() { this.calls.push('resume'); return resume(); }
    suspend() { this.calls.push('suspend'); return Promise.resolve(); }
  };
  Object.defineProperty(globalThis, 'navigator', { value: { audioSession: session }, configurable: true });
  return made;
}
afterEach(() => { delete globalThis.AudioContext; delete globalThis.OfflineAudioContext; });

test('on iPhone the game asks to be heard with the silent switch on, before audio starts', () => {
  const session = { type: 'auto' };
  const made = fakeBrowser({ session });
  createSound().unlock();
  assert.equal(made[0].session, 'playback');
});

test('browsers without an audio session still get sound', () => {
  const made = fakeBrowser();
  createSound().unlock();
  assert.deepEqual(made[0].calls, ['resume']);
});

test('every tap tries again, because a call or another app may have stopped the audio', () => {
  const made = fakeBrowser();
  const sound = createSound();
  sound.unlock();
  sound.unlock();
  assert.deepEqual([made.length, made[0].calls], [1, ['resume', 'resume']]);
});

test('a refused resume is not an error', async () => {
  const errors = [];
  const listen = (e) => errors.push(e);
  process.on('unhandledRejection', listen);
  fakeBrowser({ resume: () => Promise.reject(new Error('interrupted')) });
  createSound().unlock();
  await new Promise((done) => { setTimeout(done, 20); });
  process.off('unhandledRejection', listen);
  assert.equal(errors.length, 0);
});
