// The little that outlives a run: best score and time, how many runs finished, and the mute switch,
// kept in localStorage when the browser allows it.

const KEY = 'graviflip.save.v1';

const EMPTY = { bestScore: 0, bestTime: 0, plays: 0, muted: false };

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw);
    return {
      bestScore: Number(parsed.bestScore) || 0,
      bestTime: Number(parsed.bestTime) || 0,
      plays: Number(parsed.plays) || 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...EMPTY };
  }
}

export function storeSave(save) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage can be off: records then last this visit only.
  }
}
