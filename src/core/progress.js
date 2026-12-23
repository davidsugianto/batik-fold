export const FREE_HINTS = 3;
export const CHAPTER_HINTS = 3;
export const LANGUAGES = ['en', 'id'];

// Accepts the stored value as text or object; anything unusable falls back field by field.
export function parseProgress(raw) {
  const p = { v: 2, stars: {}, daily: {}, motifs: {}, hints: FREE_HINTS, sound: true, music: true, lang: null };
  let data = raw;
  if (typeof raw === 'string') {
    try { data = JSON.parse(raw); } catch { return p; }
  }
  if (!data || typeof data !== 'object') return p;
  const rated = (n) => Number.isInteger(n) && n >= 1 && n <= 3;
  for (const [id, n] of Object.entries(data.stars ?? {})) if (rated(n)) p.stars[id] = n;
  for (const [day, n] of Object.entries(data.daily ?? {})) if (/^\d+$/.test(day) && rated(n)) p.daily[day] = n;
  for (const [item, motif] of Object.entries(data.motifs ?? {})) if (typeof motif === 'string') p.motifs[item] = motif;
  if (Number.isInteger(data.hints) && data.hints >= 0) p.hints = data.hints;
  if (typeof data.sound === 'boolean') p.sound = data.sound;
  if (typeof data.music === 'boolean') p.music = data.music;
  if (LANGUAGES.includes(data.lang)) p.lang = data.lang;
  return p;
}

export const record = (progress, id, stars) => ({
  ...progress,
  stars: { ...progress.stars, [id]: Math.max(stars, progress.stars[id] ?? 0) },
});

export const chapterStars = (progress, ids) => ids.reduce((sum, id) => sum + (progress.stars[id] ?? 0), 0);

export const finishedCount = (progress, ids) => ids.filter((id) => progress.stars[id]).length;

export const totalStars = (progress) => chapterStars(progress, Object.keys(progress.stars));

export const unlocked = (progress, ids, index) => index === 0 || Boolean(progress.stars[ids[index - 1]]);

// The first unfinished level, or the start once everything is done.
export const nextLevel = (progress, ids) => Math.max(0, ids.findIndex((id) => !progress.stars[id]));

// Records a finished level. The first time it completes its chapter, the player earns hints.
export function completeLevel(progress, chapterIds, id, stars) {
  const complete = (p) => chapterIds.every((other) => p.stars[other]);
  const next = record(progress, id, stars);
  const bonus = complete(next) && !complete(progress) ? CHAPTER_HINTS : 0;
  return { progress: { ...next, hints: next.hints + bonus }, bonus };
}
