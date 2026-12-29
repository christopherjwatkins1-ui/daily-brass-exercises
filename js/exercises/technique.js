import { Score, C_MAJOR, spell } from '../theory.js';
import { patternScale } from './scales.js';

const CLARKE = 'After H.L. Clarke, Technical Studies for the Cornet (1912)';
const FLAT_PCS = [1, 3, 6, 8, 10];

export default [
  {
    id: 'clarke-chromatic',
    title: 'Chromatic Finger Study',
    cat: 'technique',
    level: 'Grade 7+',
    source: CLARKE + ': first study',
    ladder: { type: 'tempo', start: 60, target: 132, step: 6 },
    instructions: [
      'In the manner of Clarke\'s First Study: a five-note chromatic figure, moving down a semitone each time.',
      'Play softly and slurred, in one breath per pair of bars if you can. Clarke insisted on "playing softly and evenly", never forcing.',
      'Fingers should strike the valves firmly and quickly, perfectly together with the air.',
    ],
    build() {
      const s = new Score({ meter: '4/4', key: C_MAJOR, title: 'Clarke chromatic' });
      for (let start = 67; start >= 60; start--) {
        const flats = FLAT_PCS.includes(start % 12);
        const fig = [0, 1, 2, 3, 4, 3, 2, 1].map((o) => spell(start + o, flats));
        s.run(fig, 1, { slur: true, first: start === 67 ? { deco: ['p'] } : {} });
        s.run(fig, 1, { slur: true });
        s.run(fig, 1, { slur: true });
        s.note(spell(start, flats), 4);
        s.rest(4);
      }
      return s;
    },
  },
  {
    id: 'clarke-major',
    title: 'Scale Fragments (Clarke)',
    cat: 'technique',
    level: 'Grade 8',
    source: CLARKE + ': second study',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 126, step: 6 },
    instructions: [
      'Five-note scale figures climbing through today\'s key, then descending. Semiquavers throughout.',
      'Slur everything at first. Keep the sound light and the fingers fast.',
      'Clarke advised practising each study softly and slowly at first, then gradually faster, without ever losing evenness. That is exactly what the tempo ladder does.',
    ],
    build: (ctx) => patternScale(ctx, { up: [0, 1, 2, 3, 4, 3, 2, 1], down: [0, -1, -2, -3, -4, -3, -2, -1], len: 1, capT: 11, title: 'Clarke 2', deco: ['p'] }),
  },
  {
    id: 'turn-figures',
    title: 'Turn Figures Through the Scale',
    cat: 'technique',
    level: 'Grade 8',
    source: 'After J.B. Arban (1864): exercises on the gruppetto',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 120, step: 6 },
    instructions: ['Four-note turning figures (note, upper, note, lower) on each degree.', 'Slurred, then tongued. Aim for clockwork evenness.'],
    build: (ctx) => patternScale(ctx, { up: [0, 1, 0, -1], down: [0, -1, 0, 1], len: 1, capT: 8, title: 'Turns' }),
  },
  {
    id: 'broken-thirds-fast',
    title: 'Broken Thirds in Semiquavers',
    cat: 'technique',
    level: 'Grade 8+',
    source: 'After J.B. Arban (1864): scale studies',
    keyed: true,
    ladder: { type: 'tempo', start: 56, target: 116, step: 6 },
    instructions: ['Third, step back, third: a classic finger and pitching study.', 'Slurred, then tongued, then slur two and tongue two.'],
    build: (ctx) => patternScale(ctx, { up: [0, 2, 1, 3], down: [0, -2, -1, -3], len: 1, capT: 11, title: 'Broken thirds' }),
  },
  {
    id: 'sextuplets',
    title: 'Sextuplet Runs',
    cat: 'technique',
    level: 'Advanced',
    source: 'After H.L. Clarke, Technical Studies (1912)',
    keyed: true,
    ladder: { type: 'tempo', start: 50, target: 96, step: 4 },
    instructions: [
      'Six notes to the beat: up four and back two, travelling through the scale.',
      'Think of each beat as one gesture. Feel the pulse only on the first note of each group.',
    ],
    build: (ctx) => patternScale(ctx, { up: [0, 1, 2, 3, 2, 1], down: [0, -1, -2, -3, -2, -1], len: 1, tuplet: 6, capT: 11, title: 'Sextuplets' }),
  },
];
