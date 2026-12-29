import { Score } from '../theory.js';
import { keyed, seq } from './util.js';
import { patternScale } from './scales.js';

const ARBAN = 'After J.B. Arban, Complete Conservatory Method (1864): intervals';

export default [
  {
    id: 'intervals-from-tonic',
    title: 'Intervals from the Tonic',
    cat: 'intervals',
    level: 'Grade 7+',
    source: ARBAN,
    keyed: true,
    ladder: { type: 'tempo', start: 66, target: 120, step: 6 },
    instructions: [
      'Every interval from a 2nd up to an octave above the tonic, then every interval below the upper tonic.',
      'Sing or hear each target note before you play it. Slurred first, then tongued.',
      'Accuracy is the goal: no "scooping" or splitting the upper note.',
    ],
    build(ctx) {
      const { key, tonic, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Intervals' });
      for (let k = 1; k <= 7; k++) s.run([d(0), d(k)], 4, { slur: true });
      for (let k = 1; k <= 7; k++) s.run([d(7), d(7 - k)], 4, { slur: true });
      s.end(tonic);
      return s;
    },
  },
  {
    id: 'octave-leaps',
    title: 'Octave Leaps Through the Scale',
    cat: 'intervals',
    level: 'Grade 8',
    source: ARBAN + ': octaves',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 116, step: 6 },
    instructions: [
      'Octaves on each degree of the scale. Keep both notes equally full and in tune.',
      'Do not let the embouchure "reset" between notes: one setting covers the octave.',
    ],
    build(ctx) {
      const { key, tonic, T, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Octaves' });
      const topStart = Math.max(0, Math.min(7, T - 7));
      seq(0, topStart).forEach((i) => s.run([d(i), d(i + 7)], 2, { slur: true }));
      seq(topStart, 0).forEach((i) => s.run([d(i + 7), d(i)], 2, { slur: true }));
      s.end(tonic);
      return s;
    },
  },
  {
    id: 'sixths',
    title: 'Sixths',
    cat: 'intervals',
    level: 'Grade 8',
    source: ARBAN + ': sixths',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 120, step: 6 },
    instructions: ['Broken sixths up and down the scale. Slurred in pairs, then tongued.', 'Pitch the upper note precisely: hear it first.'],
    build: (ctx) => patternScale(ctx, { up: [0, 5], down: [0, -5], len: 2, capT: 11, title: 'Sixths' }),
  },
  {
    id: 'fourths-fifths',
    title: 'Fourths and Fifths',
    cat: 'intervals',
    level: 'Grade 8',
    source: ARBAN,
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 120, step: 6 },
    instructions: ['Rising fifths, then falling fourths, through the scale.', 'These "open" intervals expose poor centring: listen for a ringing sound.'],
    build: (ctx) => patternScale(ctx, { up: [0, 4], down: [0, -3], len: 2, capT: 11, title: 'Fourths and fifths' }),
  },
];
