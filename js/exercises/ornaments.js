import { Score } from '../theory.js';
import { keyed, seq } from './util.js';

const ARBAN = 'After J.B. Arban, Complete Conservatory Method (1864): ornaments';

export default [
  {
    id: 'measured-trills',
    title: 'Measured Trills',
    cat: 'ornaments',
    level: 'Grade 8',
    source: ARBAN + ': the trill',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 112, step: 4 },
    instructions: [
      'Written-out trills on each degree of the scale. Use valve trills where the fingering allows. Where it does not, use a lip trill.',
      'Keep the alternation absolutely even and start slowly. A real trill is just this, played faster.',
    ],
    build(ctx) {
      const { key, tonic, T, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Trills' });
      seq(0, Math.min(7, T - 1)).forEach((i) => {
        const pair = [];
        for (let k = 0; k < 6; k++) pair.push(d(i), d(i + 1));
        s.run(pair, 1, { slur: true });
        s.note(d(i), 4);
      });
      s.end(tonic);
      return s;
    },
  },
  {
    id: 'turns',
    title: 'Turns (Gruppetto)',
    cat: 'ornaments',
    level: 'Grade 8',
    source: ARBAN + ': the gruppetto',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 108, step: 4 },
    instructions: [
      'A written-out turn (upper note, main note, lower note, main note) leading into each crotchet.',
      'Play the turn lightly and gracefully: it decorates the main note and must not sound like part of the melody.',
    ],
    build(ctx) {
      const { key, tonic, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Turns' });
      seq(1, 6).forEach((i) => {
        s.run([d(i + 1), d(i), d(i - 1), d(i)], 1, { slur: true });
        s.note(d(i), 4);
      });
      seq(6, 1).forEach((i) => {
        s.run([d(i + 1), d(i), d(i - 1), d(i)], 1, { slur: true });
        s.note(d(i), 4);
      });
      s.end(tonic);
      return s;
    },
  },
  {
    id: 'grace-notes',
    title: 'Grace Notes',
    cat: 'ornaments',
    level: 'Grade 7+',
    source: ARBAN + ': the appoggiatura and grace notes',
    keyed: true,
    tempo: 72,
    tempoRange: [56, 108],
    instructions: [
      'Each scale note is preceded by a crushed grace note (acciaccatura), from above on the way up and from below on the way down.',
      'Place the grace note just before the beat so the main note lands exactly on the click.',
    ],
    build(ctx) {
      const { key, tonic, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Grace notes' });
      seq(0, 7).forEach((i) => s.note(d(i), 4, { grace: [d(i + 1)], graceSlash: true }));
      seq(7, 0).forEach((i) => s.note(d(i), 4, { grace: [d(i === 0 ? 1 : i - 1)], graceSlash: true }));
      return s;
    },
  },
];
