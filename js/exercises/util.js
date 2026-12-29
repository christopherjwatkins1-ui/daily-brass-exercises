import { degree, tonicNote, scaleSpan, spell, note, midiOf, majorKeyForPc, Score, C_MAJOR } from '../theory.js';

/** Scale helpers for the key of the day. */
export function keyed(ctx, mode = 'major', capT = 99) {
  const key = mode === 'minor' ? ctx.minor : ctx.key;
  const tonic = tonicNote(key, ctx.settings.floor);
  const T = Math.min(scaleSpan(tonic, ctx.settings.ceiling), capT);
  const d = (i, variant = 'natural', extra = 0) => degree(key, tonic, i, variant, extra);
  return { key, tonic, T, d };
}

export function seq(a, b) {
  const r = [];
  if (a <= b) for (let i = a; i <= b; i++) r.push(i);
  else for (let i = a; i >= b; i--) r.push(i);
  return r;
}

/** Arpeggio degrees (root position triad) up to `top`. */
export function arpDegrees(top) {
  return [0, 2, 4, 7, 9, 11, 14, 16, 18, 21].filter((x) => x <= top);
}

/** Up then back down (without repeating the top note). */
export function upDown(list) {
  return [...list, ...list.slice(0, -1).reverse()];
}

// ---- Valve positions & the harmonic series (written, treble clef) --------

export const POSITIONS = [
  { valves: '0', down: 0, flat: false },
  { valves: '2', down: 1, flat: false },
  { valves: '1', down: 2, flat: true },
  { valves: '1+2', down: 3, flat: false },
  { valves: '2+3', down: 4, flat: true },
  { valves: '1+3', down: 5, flat: false },
  { valves: '1+2+3', down: 6, flat: false },
];

// semitones above written C4 for each partial of the open harmonic series
export const PARTIAL = { 1: -12, 2: 0, 3: 7, 4: 12, 5: 16, 6: 19, 8: 24, 9: 26, 10: 28, 12: 31 };

export function partialNote(p, pos) {
  return spell(60 + PARTIAL[p] - pos.down, pos.flat);
}

/**
 * Lip-slur builder: for each valve position, plays `bars` — an array of bars,
 * each an array of [partial, length] (partial null = rest), slurred per bar.
 */
export function lipSlurScore(title, bars, { meter = '4/4', positions = POSITIONS, slurBars = true } = {}) {
  const s = new Score({ meter, key: C_MAJOR, title });
  positions.forEach((pos) => {
    bars.forEach((bar, bi) => {
      const playable = bar.filter(([p]) => p !== null).length;
      let seen = 0;
      bar.forEach(([p, len, extra], i) => {
        if (p === null) return s.rest(len);
        const o = { ...(extra || {}) };
        if (bi === 0 && i === 0) o.text = pos.valves;
        if (slurBars && playable > 1) {
          if (seen === 0) o.slur = '(';
          if (seen === playable - 1) o.slur = ')';
        }
        seen++;
        s.note(partialNote(p, pos), len, o);
      });
    });
  });
  return s;
}

/** Note of the major scale that has `topMidi` as its tonic, `d` degrees from it. */
export function scaleToTop(topMidi, d) {
  const key = majorKeyForPc(topMidi % 12);
  const pcLetter = [0, 2, 4, 5, 7, 9, 11][key.tonic.letter];
  const oct = Math.floor((topMidi - pcLetter - key.tonic.alt) / 12) - 1;
  const tonic = note(key.tonic.letter, key.tonic.alt, oct);
  if (midiOf(tonic) !== topMidi) throw new Error('scaleToTop mismatch');
  return degree(key, tonic, d);
}
