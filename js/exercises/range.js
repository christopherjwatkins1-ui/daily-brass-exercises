import { Score, C_MAJOR, midiLabel } from '../theory.js';
import { scaleToTop, lipSlurScore, POSITIONS, PARTIAL, partialNote } from './util.js';

const TOPS = [77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91]; // F5 .. G6 (written)

export default [
  {
    id: 'range-scale-ladder',
    title: 'Range Builder: Octave Scales to the Top',
    cat: 'range',
    level: 'Grade 8+',
    source: 'Progressive register extension after J.B. Arban (1864) and H.L. Clarke',
    tempo: 72,
    tempoRange: [56, 96],
    ladder: { type: 'level', levels: TOPS, label: (m) => `top ${midiLabel(m)}` },
    instructions: [
      'Five phrases, each a semitone higher, finishing on your current top note. Each phrase is an octave scale, a held top note and a falling arpeggio.',
      'When you tell the app you mastered it, the top note goes up a semitone next time, up to the range goal set in Settings.',
      'Use air, not pressure. If the top note is thin, pinched or painful, stop: you have done enough for today. Range is built over months, not days.',
      'Rest for at least as long as you played afterwards.',
    ],
    build(ctx) {
      const top = Math.min(TOPS[Math.min(ctx.level, TOPS.length - 1)], ctx.settings.rangeTop);
      const s = new Score({ meter: '4/4', key: C_MAJOR, title: 'Range ladder' });
      for (let X = top - 4; X <= top; X++) {
        const n = (d) => scaleToTop(X, d);
        [-7, -6, -5, -4, -3, -2, -1, 0].forEach((d, i) =>
          s.note(n(d), 2, { slur: i === 0 ? '(' : undefined, tie: d === 0, deco: i === 0 && X === top - 4 ? ['mf'] : undefined }),
        );
        s.note(n(0), 8, { deco: ['fermata'] });
        s.note(n(-3), 4);
        s.note(n(-5), 4, { slur: ')' });
        s.note(n(-7), 8);
        s.rest(8, { text: 'breathe' });
      }
      return s;
    },
  },
  {
    id: 'range-harmonics',
    title: 'Range Builder: Harmonic Series Extension',
    cat: 'range',
    level: 'Advanced',
    source: 'After J.B. Arban (1864) and H.L. Clarke: slurs in the upper register',
    tempo: 72,
    tempoRange: [56, 100],
    ladder: { type: 'level', levels: [6, 8, 9, 10, 12], label: (p) => `top harmonic ${p} (${midiLabel(60 + PARTIAL[p])} open)` },
    instructions: [
      'Slur up the harmonic series as far as your current level allows, on four valve combinations.',
      'The higher partials are close together. Keep the aperture small, the air fast, and the corners firm.',
      'Mastering it unlocks the next harmonic. Stop if you feel pain or excess pressure.',
    ],
    build(ctx) {
      const levels = [6, 8, 9, 10, 12];
      const topP = levels[Math.min(ctx.level, levels.length - 1)];
      const parts = [3, 4, 5, 6, 8, 9, 10, 12].filter((p) => p <= topP && 60 + PARTIAL[p] <= ctx.settings.rangeTop);
      const seq = [...parts, ...parts.slice(0, -1).reverse()];
      const s = new Score({ meter: '4/4', key: C_MAJOR, title: 'Harmonic extension' });
      POSITIONS.slice(0, 4).forEach((pos) => {
        seq.forEach((p, i) => s.note(partialNote(p, pos), 2, { slur: i === 0 ? '(' : undefined, text: i === 0 ? pos.valves : undefined }));
        s.fillBar(partialNote(3, pos), { slur: ')' });
        s.barRest();
      });
      return s;
    },
  },
  {
    id: 'pedal-tones',
    title: 'Pedal Tones (low brass)',
    cat: 'range',
    level: 'Grade 8+',
    source: 'Pedal-register practice in the tradition of Arban and Clarke',
    instruments: ['baritone', 'euphonium', 'trombone', 'ebbass', 'bbbass'],
    belowFloor: true,
    tempo: 60,
    tempoRange: [48, 76],
    instructions: [
      'For baritone, euphonium, trombone and basses. Slur down from the 3rd and 2nd harmonics into the pedal (fundamental) note.',
      'Drop the jaw and keep the air warm and slow. Do not let the embouchure flatten out.',
      'Pedal practice relaxes and strengthens the embouchure, and improves the low register and the core of the sound.',
    ],
    build() {
      return lipSlurScore('Pedals', [
        [[3, 4], [2, 4], [1, 8]],
        [[1, 8], [null, 8]],
      ]);
    },
  },
];
