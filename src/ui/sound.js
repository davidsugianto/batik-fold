// Plays the recordings in audio/. Effects load before the game starts, music streams in afterwards.
const EFFECTS = ['stamp', 'fold', 'dip', 'undo', 'click', 'melt', ...[1, 2, 3, 4, 5, 6, 7].map((n) => `demung${n}`)];
const VOLUME = { stamp: 0.55, fold: 0.7, dip: 0.8, undo: 0.6, click: 0.5, melt: 0.7 };
const MUSIC_VOLUME = 0.32;

export function createSound() {
  const buffers = {};
  const settings = { sound: true, music: true, platform: true };
  const holds = new Set(); // reasons to be silent: the platform paused us, or an ad is showing
  let ctx = null;
  let song = null;

  // Decoding needs no user gesture this way, so the first tap already makes a sound.
  const decoder = new OfflineAudioContext(1, 1, 44100);
  const load = async (name) => {
    const response = await fetch(`audio/${name}.mp3`);
    buffers[name] = await decoder.decodeAudioData(await response.arrayBuffer());
  };

  const audible = () => settings.platform && !holds.size;

  function sync() {
    if (!ctx) return;
    // iOS refuses to resume while a call or another app holds the audio; the next tap tries again.
    (audible() ? ctx.resume() : ctx.suspend()).catch(() => {});
    const wanted = settings.music && buffers.music;
    if (wanted && !song) {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(MUSIC_VOLUME, ctx.currentTime + 2);
      song = ctx.createBufferSource();
      song.buffer = buffers.music;
      song.loop = true;
      song.connect(gain).connect(ctx.destination);
      song.start();
    } else if (!wanted && song) {
      song.stop();
      song = null;
    }
  }

  function start(name, delay = 0, volume = VOLUME[name] ?? 0.8) {
    if (!ctx || !settings.sound || !audible() || !buffers[name]) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffers[name];
    gain.gain.value = volume;
    source.connect(gain).connect(ctx.destination);
    source.start(ctx.currentTime + delay);
  }

  return {
    // A missing sound must never stop the game from loading.
    loadEffects: (onEach) => Promise.all(EFFECTS.map((name) => load(name).catch(() => {}).then(() => onEach(1 / EFFECTS.length)))),
    loadMusic: () => load('music').then(sync, () => {}),
    // Browsers only allow audio after a gesture; call this from one.
    unlock() {
      if (!ctx) {
        // Otherwise an iPhone in silent mode mutes Web Audio completely. The game has its own switches.
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* stays quiet in silent mode */ }
        ctx = new AudioContext();
      }
      sync();
    },
    set(changes) { Object.assign(settings, changes); sync(); },
    hold(reason, on) { if (on) holds.add(reason); else holds.delete(reason); sync(); },
    play(name) { start(name); },
    star(n) { start(`demung${[1, 3, 5][n - 1]}`); },
    win() { [1, 3, 5, 7].forEach((n, i) => start(`demung${n}`, i * 0.12, 0.6)); },
    wrong() { start('demung2'); start('demung1', 0.18); },
    state: () => ({ context: ctx?.state ?? 'none', music: Boolean(song) }),
  };
}
