import { Score, midiOf } from '../theory.js';
import { keyed } from './util.js';

export default [
  {
    id: 'progression-study',
    title: 'Chord Progression Study',
    cat: 'studies',
    level: 'Grade 8+',
    source: 'Arpeggio study in the manner of C. Kopprasch, 60 Studies (c.1830, public domain)',
    keyed: true,
    ladder: { type: 'tempo', start: 56, target: 112, step: 4 },
    instructions: [
      'Broken chords outlining a progression (I, vi, IV, V7, I, IV, ii, V7) in today\'s key, first rising, then falling.',
      'Hear the harmony change on every half bar. Bring out the bass note of each chord slightly.',
      'Slurred first, then tongued, then two slurred and two tongued.',
    ],
    build(ctx) {
      const { key, tonic, T, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Progression' });
      const roots = [0, 5, 3, 4, 0, 3, 1, 4];
      const place = (r, topOff) => {
        // keep the figure inside the written range
        if (r + topOff > T && midiOf(d(r - 7)) >= ctx.settings.floor) return r - 7;
        return r;
      };
      // rising figures
      roots.forEach((r0, i) => {
        const dom = r0 === 4;
        const top = dom ? 6 : 7;
        const r = place(r0, top);
        const fig = [0, 2, 4, top, 4, 2, 4, 2].map((o) => d(r + o));
        s.run(fig, 1, { slur: true, first: i === 0 ? { deco: ['mf'] } : {} });
      });
      // falling figures
      roots.forEach((r0) => {
        const dom = r0 === 4;
        const top = dom ? 6 : 7;
        const r = place(r0, top);
        const fig = [top, 4, 2, 0, 2, 4, 2, 0].map((o) => d(r + o));
        s.run(fig, 1, { slur: true });
      });
      s.end(tonic);
      return s;
    },
  },
];
