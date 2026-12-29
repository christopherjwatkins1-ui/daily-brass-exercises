import { majorKey, relativeMinor } from '../theory.js';
import warmup from './warmup.js';
import flexibility from './flexibility.js';
import scales from './scales.js';
import technique from './technique.js';
import articulation from './articulation.js';
import range from './range.js';
import intervals from './intervals.js';
import ornaments from './ornaments.js';
import lyrical from './lyrical.js';
import studies from './studies.js';
import warmdown from './warmdown.js';

export const CATEGORIES = [
  { id: 'breathing', name: 'Breathing & Long Tones', icon: '🌬️' },
  { id: 'flexibility', name: 'Flexibility & Lip Slurs', icon: '〰️' },
  { id: 'scales', name: 'Scales & Arpeggios', icon: '🎼' },
  { id: 'technique', name: 'Finger Technique (Semiquavers)', icon: '⚡' },
  { id: 'articulation', name: 'Articulation & Tonguing', icon: '👅' },
  { id: 'range', name: 'Range Building', icon: '⛰️' },
  { id: 'intervals', name: 'Intervals & Accuracy', icon: '🎯' },
  { id: 'ornaments', name: 'Ornaments & Trills', icon: '✨' },
  { id: 'lyrical', name: 'Lyrical Playing & Breath Control', icon: '🎶' },
  { id: 'studies', name: 'Studies', icon: '📖' },
  { id: 'warmdown', name: 'Warm-down', icon: '🌙' },
];

export const EXERCISES = [
  ...warmup, ...flexibility, ...scales, ...technique, ...articulation, ...range,
  ...intervals, ...ornaments, ...lyrical, ...studies, ...warmdown,
];

export const byId = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

export const DEFAULT_SETTINGS = {
  instrument: 'cornet',
  floor: 54, // F#3 written
  ceiling: 84, // C6 written: upper limit for scales & technique
  rangeTop: 88, // E6 written: goal for the range builders
  countInBars: 1,
  subdivide: false,
  clickVolume: 0.8,
  accent: true,
};

/** Build the ABC for an exercise. state = per-exercise progress {tempo, level}. */
export function buildExercise(ex, { keyName = 'C', settings = DEFAULT_SETTINGS, state = {} } = {}) {
  const key = majorKey(keyName);
  const ctx = { key, minor: relativeMinor(key), settings: { ...DEFAULT_SETTINGS, ...settings }, level: state.level || 0 };
  if (ex.abc) return { abc: ex.abc, range: null };
  const score = ex.build(ctx);
  return { abc: score.toAbc(), range: score.range(), score };
}

/** Tempo the player should use now. */
export function currentTempo(ex, state = {}) {
  if (ex.ladder && ex.ladder.type === 'tempo') return state.tempo || ex.ladder.start;
  return state.tempo || ex.tempo || 72;
}

export function tempoLimits(ex) {
  if (ex.ladder && ex.ladder.type === 'tempo') {
    const { start, target } = ex.ladder;
    return [Math.max(30, Math.min(start, target) - 20), Math.max(start, target) + 30];
  }
  return ex.tempoRange || [40, 160];
}

export function keyLabelFor(ex, keyName) {
  if (!ex.keyed) return null;
  const k = majorKey(keyName);
  return ex.mode === 'minor' ? relativeMinor(k).label : k.label;
}
