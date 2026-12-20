import { DEFAULT_SETTINGS } from './exercises/index.js';

const STORAGE_KEY = 'dailyBrassExercises.v1';

function fresh() {
  return { version: 1, settings: { ...DEFAULT_SETTINGS }, progress: {}, days: {} };
}

let state = null;

export function load() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state = raw ? JSON.parse(raw) : fresh();
  } catch (e) {
    state = fresh();
  }
  state.settings = { ...DEFAULT_SETTINGS, ...(state.settings || {}) };
  state.progress = state.progress || {};
  state.days = state.days || {};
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
  state = { ...fresh(), ...newState };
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
  const done = new Set(Object.entries(s.days).filter(([, d]) => d.completedAt).map(([k]) => k));
  let count = 0;
  const d = new Date();
  if (!done.has(todayKey(d))) d.setDate(d.getDate() - 1);
  while (done.has(todayKey(d))) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
