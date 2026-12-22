import { lipSlurScore } from './util.js';

const SLUR_TIPS = 'Keep the valves still and change notes with the air and the shape of the tongue ("ah" low, "ee" high), not by pressing harder on the mouthpiece.';
const T3 = (p, first) => [p, 2, first ? { tup: 3, tupStart: true } : { tup: 3 }];

export default [
  {
    id: 'slurs-two-note',
    title: 'Lip Slurs: Two Notes',
    cat: 'flexibility',
    level: 'Grade 7+',
    source: 'After J.B. Arban, Complete Conservatory Method (1864): slurring exercises',
    ladder: { type: 'tempo', start: 60, target: 120, step: 6 },
    instructions: [
      'The valve combination is shown above the first note of each pair of bars. Slur from the 3rd to the 4th harmonic and back.',
      SLUR_TIPS,
      'Both notes must be the same volume and fully centred. Aim for a clean, quick change with no glissando smear.',
    ],
    build() {
      return lipSlurScore('Two-note slurs', [
        [[3, 2], [4, 2], [3, 2], [4, 2], [3, 2], [4, 2], [3, 2], [4, 2]],
        [[3, 8], [null, 8]],
      ]);
    },
  },
  {
    id: 'slurs-three-note',
    title: 'Lip Slurs: Three Notes',
    cat: 'flexibility',
    level: 'Grade 7+',
    source: 'After J.B. Arban, Complete Conservatory Method (1864)',
    ladder: { type: 'tempo', start: 60, target: 116, step: 6 },
    instructions: [
      'Slur through the 3rd, 4th and 5th harmonics on each valve combination.',
      SLUR_TIPS,
      'Keep the top note round and full. Do not pinch, and keep the air moving through the top of the slur.',
    ],
    build() {
      return lipSlurScore('Three-note slurs', [
        [[3, 2], [4, 2], [5, 2], [4, 2], [3, 2], [4, 2], [5, 2], [4, 2]],
        [[3, 2], [4, 2], [5, 2], [4, 2], [3, 8]],
      ]);
    },
  },
  {
    id: 'slurs-arpeggio',
    title: 'Arpeggio Slurs: Five Harmonics',
    cat: 'flexibility',
    level: 'Grade 8',
    source: 'After J.B. Arban (1864) and H.L. Clarke',
    ladder: { type: 'tempo', start: 56, target: 112, step: 6 },
    instructions: [
      'Slur from the low (2nd) harmonic up to the 6th and back on each valve combination.',
      'Keep the low note open and resonant: do not let the embouchure collapse on the way down.',
      SLUR_TIPS,
    ],
    build() {
      return lipSlurScore('Arpeggio slurs', [
        [[2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [5, 2], [4, 2], [3, 2]],
        [[2, 12], [null, 4]],
      ]);
    },
  },
  {
    id: 'slurs-triplets',
    title: 'Flexibility in Triplets',
    cat: 'flexibility',
    level: 'Grade 8',
    source: 'After J.B. Arban (1864): slurs in triplets',
    ladder: { type: 'tempo', start: 56, target: 108, step: 6 },
    instructions: [
      'Even triplets, all slurred. Make sure the turnaround at the top is perfectly in time.',
      SLUR_TIPS,
    ],
    build() {
      return lipSlurScore('Triplet slurs', [
        [T3(3, 1), T3(4), T3(5), T3(6, 1), T3(5), T3(4), T3(3, 1), T3(4), T3(5), T3(6, 1), T3(5), T3(4)],
        [T3(3, 1), T3(4), T3(5), [4, 4], [3, 8]],
      ]);
    },
  },
  {
    id: 'slurs-semiquaver',
    title: 'Fast Flexibility (Semiquavers)',
    cat: 'flexibility',
    level: 'Grade 8+',
    source: 'After H.L. Clarke, Technical Studies (1912) and Arban (1864)',
    ladder: { type: 'tempo', start: 56, target: 112, step: 4 },
    instructions: [
      'Rapid slurs across the 4th, 5th and 6th harmonics. Use a light, fast air stream and minimal lip movement.',
      'If the notes split or smear, go back a tempo. Accuracy comes before speed.',
      SLUR_TIPS,
    ],
    build() {
      const b1 = [];
      for (let i = 0; i < 4; i++) b1.push([4, 1], [5, 1], [6, 1], [5, 1]);
      return lipSlurScore('Semiquaver slurs', [
        b1,
        [[6, 1], [5, 1], [4, 1], [3, 1], [4, 1], [5, 1], [4, 1], [3, 1], [4, 8]],
      ]);
    },
  },
  {
    id: 'slurs-descending',
    title: 'Descending Slurs',
    cat: 'flexibility',
    level: 'Grade 7+',
    source: 'After J.B. Arban (1864)',
    ladder: { type: 'tempo', start: 60, target: 112, step: 6 },
    instructions: [
      'Start on the 6th harmonic and slur down. Keep the air supported as you descend: the low notes need just as much air, and more space inside the mouth.',
      SLUR_TIPS,
    ],
    build() {
      return lipSlurScore('Descending slurs', [
        [[6, 2], [5, 2], [4, 2], [3, 2], [4, 2], [5, 2], [6, 2], [5, 2]],
        [[4, 4], [3, 4], [2, 4], [null, 4]],
      ]);
    },
  },
  {
    id: 'slurs-wide',
    title: 'Wide Slurs: Octaves',
    cat: 'flexibility',
    level: 'Advanced',
    source: 'After J.B. Arban (1864): octave slurs',
    ladder: { type: 'tempo', start: 56, target: 100, step: 4 },
    instructions: [
      'Octave slurs on each valve combination: 3rd to 6th harmonic, then 4th to 8th.',
      'Do not let the upper note "jump" louder. Prepare it with faster air before the change.',
      'Rest briefly between positions if the lips tire. This is a power and precision exercise.',
    ],
    build() {
      return lipSlurScore('Octave slurs', [
        [[3, 4], [6, 4], [3, 4], [6, 4]],
        [[4, 4], [8, 4], [4, 8]],
      ]);
    },
  },
  {
    id: 'lip-trills',
    title: 'Lip Trills',
    cat: 'flexibility',
    level: 'Advanced',
    source: 'After J.B. Arban (1864): lip trills (shakes)',
    ladder: { type: 'tempo', start: 52, target: 96, step: 4 },
    instructions: [
      'Alternate rapidly between neighbouring harmonics without moving the valves. This is the basis of the brass "shake".',
      'Start slowly and evenly, then build speed. Keep the movement tiny, driven by the air and the tongue ("ah-ee").',
      'Rest well afterwards: lip trills are tiring.',
    ],
    build() {
      const b = (lo, hi) => {
        const r = [];
        for (let i = 0; i < 6; i++) r.push([lo, 1], [hi, 1]);
        r.push([lo, 4]);
        return r;
      };
      return lipSlurScore('Lip trills', [b(5, 6), b(4, 5)]);
    },
  },
];
