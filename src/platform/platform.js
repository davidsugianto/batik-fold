// The only file that knows about Playgama Bridge. Outside a portal Bridge falls back to a mock
// platform; if it is missing or fails to start, every call here still resolves safely.
const SAVE_KEY = 'save';
const quiet = (promise) => Promise.resolve(promise).catch(() => {});

export async function createPlatform(bridge, { adWait = 6000, version } = {}) {
  let on = Boolean(bridge);
  // Set before initialize, so even errors during startup are reported with the build they came from.
  try { if (on && version) bridge.gameVersion = version; } catch { /* reports just lack a version */ }
  try { await bridge?.initialize(); } catch { on = false; }

  const listen = (event, callback) => { if (on) bridge.platform.on(bridge.EVENT_NAME[event], callback); };

  // Runs one ad and resolves with every state it went through. An ad that has not opened within
  // adWait counts as failed; once open it may run as long as it needs.
  const runAd = (event, show) => new Promise((resolve) => {
    const seen = [];
    const name = bridge.EVENT_NAME[event];
    const end = () => {
      clearTimeout(timer);
      bridge.advertisement.off(name, watch);
      resolve(seen);
    };
    const watch = (state) => {
      seen.push(state);
      if (state === 'opened') clearTimeout(timer);
      if (state === 'closed' || state === 'failed') end();
    };
    const timer = setTimeout(end, adWait);
    bridge.advertisement.on(name, watch);
    try { quiet(show()); } catch { end(); }
  });

  return {
    id: on ? bridge.platform.id : 'none',
    language: on ? bridge.platform.language : 'en',
    progress(percent) { if (on) bridge.setGameLoadingProgress(percent); },
    ready() { if (on) quiet(bridge.platform.sendMessage('game_ready')); },
    levelStarted(level) { if (on) quiet(bridge.platform.sendMessage('level_started', { level: String(level) })); },
    levelCompleted(level) { if (on) quiet(bridge.platform.sendMessage('level_completed', { level: String(level) })); },
    // Events only this game knows about. The messages above are recorded by Bridge itself.
    track(name, data) { try { if (on) bridge.analytics.send(name, data); } catch { /* never the player's problem */ } },

    load: async () => (on ? bridge.storage.get(SAVE_KEY).catch(() => null) : null),
    save: async (data) => { if (on) await quiet(bridge.storage.set(SAVE_KEY, data)); },

    async submitScore(score) {
      if (on && ['native', 'native_popup'].includes(bridge.leaderboards.type)) await quiet(bridge.leaderboards.setScore('stars', score));
    },

    audioEnabled: () => (on ? bridge.platform.isAudioEnabled : true),
    onAudio: (callback) => listen('AUDIO_STATE_CHANGED', callback),
    paused: () => (on ? bridge.platform.isPaused : false),
    onPause: (callback) => listen('PAUSE_STATE_CHANGED', callback),

    rewardedSupported: () => on && bridge.advertisement.isRewardedSupported,
    async rewarded(placement) {
      if (!this.rewardedSupported()) return false;
      return (await runAd('REWARDED_STATE_CHANGED', () => bridge.advertisement.showRewarded(placement))).includes('rewarded');
    },
    async interstitial(placement) {
      if (!on || !bridge.advertisement.isInterstitialSupported) return;
      await runAd('INTERSTITIAL_STATE_CHANGED', () => bridge.advertisement.showInterstitial(placement));
    },
  };
}
