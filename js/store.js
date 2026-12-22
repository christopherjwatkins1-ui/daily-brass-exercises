import { DEFAULT_SETTINGS } from './exercises/index.js';

const BASE_KEY = 'dailyBrassExercises.v1';

/** Branch name slug when running as a branch preview (…/preview/<branch>/), else null. */
export const PREVIEW = typeof location !== 'undefined' ? (location.pathname.match(/\/preview\/([^/]+)\//) || [])[1] || null : null;

// Previews share the live app's origin, so they keep their own copy of the data:
// testing a branch can never change the player's real progress.
const STORAGE_KEY = PREVIEW ? `${BASE_KEY}:preview:${PREVIEW}` : BASE_KEY;

function fresh() {
  return { version: 2, settings: { ...DEFAULT_SETTINGS }, progress: {}, sessions: [] };
}

/**
 * Version 1 kept one plan per calendar date, so a missed or unfinished day was
 * skipped. Version 2 keeps an ordered list of sessions that belong to the player:
 * a session lasts until it is finished. When migrating, keep every completed
 * session plus the unfinished one with the most progress (earliest on a tie),
 * and number them in order.
 */
export function migrate(data) {
  const out = { ...data };
  if (!Array.isArray(out.sessions)) {
    const entries = Object.entries(out.days || {}).sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, d]) => ({ ...d, date }));
    const doneCount = (d) => (d.items || []).filter((i) => i.done).length;
    const completed = entries.filter((d) => d.completedAt);
    let current = null;
    for (const d of entries.filter((x) => !x.completedAt)) if (!current || doneCount(d) > doneCount(current)) current = d;
    out.sessions = [...completed, ...(current ? [current] : [])].map((d, i) => {
      const { date, ...rest } = d;
      return { ...rest, n: i, createdAt: d.createdAt || new Date(date + 'T12:00:00').getTime() };
    });
  }
  delete out.days;
  out.version = 2;
  return out;
}

let state = null;

export function load() {
  if (state) return state;
  try {
    // a preview starts from a copy of the real progress, but only ever saves to its own key
    const raw = localStorage.getItem(STORAGE_KEY) || (PREVIEW ? localStorage.getItem(BASE_KEY) : null);
    state = raw ? migrate(JSON.parse(raw)) : fresh();
  } catch (e) {
    state = fresh();
  }
  state.settings = { ...DEFAULT_SETTINGS, ...(state.settings || {}) };
  state.progress = state.progress || {};
  return state;
}

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Could not save progress', e);
  }
}

export function progressFor(id) {
  const s = load();
  if (!s.progress[id]) s.progress[id] = { plays: 0, correct: 0 };
  return s.progress[id];
}

export function replaceAll(newState) {
  state = migrate({ ...fresh(), ...newState });
  state.settings = { ...DEFAULT_SETTINGS, ...(state.settings || {}) };
  save();
}

export function resetAll() {
  state = fresh();
  save();
}

export function todayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function streak() {
  const s = load();
  const done = new Set(s.sessions.filter((d) => d.completedAt).map((d) => todayKey(new Date(d.completedAt))));
  let count = 0;
  const d = new Date();
  if (!done.has(todayKey(d))) d.setDate(d.getDate() - 1);
  while (done.has(todayKey(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
