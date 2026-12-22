import { Score, C_MAJOR, spell } from '../theory.js';
import { keyed, seq, arpDegrees, upDown } from './util.js';

export default [
  {
    id: 'breath-cycle',
    title: 'Breathing Cycle',
    cat: 'breathing',
    level: 'All levels',
    source: 'Traditional brass breathing drill (as taught after Arban and the brass band tradition)',
    tempo: 60,
    instructions: [
      'No instrument needed. Follow the cursor: breathe in for the beats shown, then breathe out steadily through an open, relaxed mouth (an "oh" shape), as if you were playing.',
      'Keep the shoulders down and fill from the bottom up: belly, sides and back, then chest. Never lock the throat at the top of the breath: turn straight round from in to out.',
      'On the out-breath, aim for an even airstream right to the end of the count without squeezing at the finish.',
    ],
    build() {
      const s = new Score({ meter: '4/4', key: C_MAJOR, title: 'Breathing' });
      const cycle = (inBeats, outBars, label) => {
        s.rest(inBeats * 4, { text: `in ${inBeats}` });
        if (inBeats < 4) s.rest((4 - inBeats) * 4, { text: label });
        for (let b = 0; b < outBars; b++) s.barRest(b === 0 && inBeats === 4 ? { text: `out ${outBars * 4}` } : {});
      };
      cycle(4, 2);
      cycle(4, 3);
      cycle(4, 4);
      cycle(2, 2, `out ${2 + 8}`);
      cycle(1, 2, `out ${3 + 8}`);
      return s;
    },
  },
  {
    id: 'long-tones-desc',
    title: 'Long Tones: Descending Chromatic',
    cat: 'breathing',
    level: 'All levels',
    source: 'After J.B. Arban, Complete Conservatory Method (1864): sustained tones',
    tempo: 60,
    tempoRange: [48, 80],
    instructions: [
      'Start each note from nothing (pp), crescendo to f, then diminuendo back to silence, with no change in pitch or tone colour.',
      'Use the rest bar to breathe calmly in time. Keep the corners of the mouth firm and the throat open.',
      'Listen for a centred, ringing sound. Use a tuner every other day to check that the pitch stays steady as the dynamic changes.',
    ],
    build() {
      const s = new Score({ meter: '4/4', key: C_MAJOR, title: 'Long tones desc' });
      for (let m = 67; m >= 54; m--) {
        const n = spell(m, true);
        s.note(n, 16, { deco: ['pp', '<('], tie: true });
        s.note(n, 12, { deco: ['<)', 'f', '>('], tie: true });
        s.note(n, 4, { deco: ['>)'] });
        s.barRest({ text: 'breathe' });
      }
      return s;
    },
  },
  {
    id: 'long-tones-expanding',
    title: 'Long Tones: Expanding from G',
    cat: 'breathing',
    level: 'Grade 7+',
    source: 'Expanding long-tone pattern after Arban and H.L. Clarke',
    tempo: 66,
    tempoRange: [50, 84],
    instructions: [
      'Working outward from middle-line G, alternate a semitone higher and a semitone lower, widening each time.',
      'Keep the same quality of sound on every note. The top and bottom notes should sound like the same player as the G.',
      'Small crescendo and diminuendo on every note. Breathe in the minim rest.',
    ],
    build() {
      const s = new Score({ meter: '4/4', key: C_MAJOR, title: 'Expanding' });
      const notes = [67];
      for (let k = 1; k <= 8; k++) notes.push(67 + k, 67 - k);
      notes.forEach((m) => {
        const n = spell(m, m < 67);
        s.note(n, 16, { deco: ['p', '<('], tie: true });
        s.note(n, 4, { deco: ['<)', '>('], tie: true });
        s.note(n, 4, { deco: ['>)'] });
        s.rest(8);
      });
      return s;
    },
  },
  {
    id: 'soft-entries',
    title: 'Soft Entries (pp attacks)',
    cat: 'breathing',
    level: 'Grade 8+',
    source: 'Attack studies after Arban; breath-attack approach of the brass band tradition',
    keyed: true,
    tempo: 66,
    tempoRange: [50, 84],
    instructions: [
      'First time through, start every note with breath only (a "poo" without the tongue). Second time, use the lightest possible tongue.',
      'Every note must speak instantly at pp: no bumps, no delay, no cracked starts. If one fails, play it again before moving on.',
      'Breathe in time during the rests and set the embouchure before each entry.',
    ],
    build(ctx) {
      const { key, T, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Soft entries' });
      upDown(arpDegrees(T)).forEach((x, i) => {
        s.note(d(x), 8, { deco: i === 0 ? ['pp', 'tenuto'] : ['tenuto'] });
        s.rest(8);
      });
      return s;
    },
  },
  {
    id: 'messa-di-voce',
    title: 'Messa di Voce on the Scale',
    cat: 'breathing',
    level: 'Grade 8+',
    source: 'Bel canto "messa di voce" practice as used by Arban and Bordogni',
    keyed: true,
    tempo: 60,
    tempoRange: [48, 76],
    instructions: [
      'One scale note per bar: swell from pp to f and back to pp. The note should not move in pitch, and the sound should not spread at f or thin out at pp.',
      'Take a quick, full breath in each crotchet rest.',
      'Work toward a smooth, even "hairpin" shape, with the loudest point exactly halfway through the note.',
    ],
    build(ctx) {
      const { key, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Messa di voce' });
      upDown(seq(0, 7)).forEach((x) => {
        s.note(d(x), 6, { deco: ['pp', '<('], tie: true });
        s.note(d(x), 6, { deco: ['<)', 'f', '>('] });
        s.rest(4, { deco: ['>)'] });
      });
      return s;
    },
  },
];
