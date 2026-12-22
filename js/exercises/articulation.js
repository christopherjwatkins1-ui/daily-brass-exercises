import { Score } from '../theory.js';
import { keyed, seq, arpDegrees, upDown } from './util.js';

const ARBAN = 'After J.B. Arban, Complete Conservatory Method (1864)';

export default [
  {
    id: 'single-tongue',
    title: 'Single Tonguing: Repeated Notes',
    cat: 'articulation',
    level: 'Grade 7+',
    source: ARBAN + ': studies on single tonguing',
    keyed: true,
    ladder: { type: 'tempo', start: 72, target: 138, step: 6 },
    instructions: [
      'Four semiquavers and a crotchet on each scale note. Use a light "tu" with the tongue tip just behind the top teeth.',
      'The air is continuous: the tongue only interrupts it. Do not "huff" each note.',
      'All four semiquavers should be identical in length, weight and pitch.',
    ],
    build(ctx) {
      const { key, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Single tongue' });
      upDown(seq(0, 7)).forEach((x, i) => {
        s.run([d(x), d(x), d(x), d(x)], 1, { first: i === 0 ? { deco: ['mf'] } : {} });
        s.note(d(x), 4);
      });
      s.fillBar(null);
      return s;
    },
  },
  {
    id: 'staccato-scale',
    title: 'Staccato Scale in Semiquavers',
    cat: 'articulation',
    level: 'Grade 8',
    source: ARBAN + ': staccato studies',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 126, step: 6 },
    instructions: ['Every note tongued and short, but with full tone: "short but not clipped".', 'Keep the tongue movement small and the air steady through the whole scale.'],
    build(ctx) {
      const { key, tonic, T, d } = keyed(ctx, 'major', 11);
      const s = new Score({ meter: '4/4', key, title: 'Staccato' });
      [...seq(0, T), ...seq(T - 1, 1)].forEach((x, i) => s.note(d(x), 1, { deco: i === 0 ? ['mf', '.'] : ['.'] }));
      s.end(tonic);
      return s;
    },
  },
  {
    id: 'double-tongue-arpeggio',
    title: 'Double Tonguing on the Arpeggio',
    cat: 'articulation',
    level: 'Grade 8',
    source: ARBAN + ': double tonguing',
    keyed: true,
    ladder: { type: 'tempo', start: 72, target: 144, step: 6 },
    instructions: [
      'Tongue "tu-ku tu-ku" (or "da-ga" for a softer style) on each group of four.',
      'The "ku" must match the "tu" in clarity and weight. Practise the group on "ku" alone at first if it is weak.',
      'Keep the air moving forward: double tonguing fails when the air stops.',
    ],
    build(ctx) {
      const { key, T, d } = keyed(ctx, 'major', 11);
      const s = new Score({ meter: '4/4', key, title: 'Double tongue arp' });
      const list = upDown(arpDegrees(T));
      list.forEach((x, i) => s.run([d(x), d(x), d(x), d(x)], 1, { first: i === 0 ? { deco: ['mf'], below: 'T K T K' } : {} }));
      s.end(d(0));
      return s;
    },
  },
  {
    id: 'double-tongue-scale',
    title: 'Double Tonguing: Moving Notes',
    cat: 'articulation',
    level: 'Grade 8+',
    source: ARBAN + ': double tonguing',
    keyed: true,
    ladder: { type: 'tempo', start: 66, target: 132, step: 6 },
    instructions: [
      'Each scale note twice ("tu-ku"), so the note changes on every "tu".',
      'Coordinate the fingers exactly with the "tu". This is the hardest part of double tonguing in real music.',
    ],
    build(ctx) {
      const { key, tonic, T, d } = keyed(ctx, 'major', 11);
      const s = new Score({ meter: '4/4', key, title: 'Double tongue scale' });
      const list = [...seq(0, T), ...seq(T - 1, 1)];
      list.forEach((x, i) => s.run([d(x), d(x)], 1, { first: i === 0 ? { deco: ['mf'], below: 'T K' } : {} }));
      s.end(tonic);
      return s;
    },
  },
  {
    id: 'triple-tongue-arpeggio',
    title: 'Triple Tonguing on the Arpeggio',
    cat: 'articulation',
    level: 'Grade 8',
    source: ARBAN + ': triple tonguing',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 112, step: 4 },
    instructions: [
      'Tongue "tu-tu-ku" on every group of three. (Some players prefer "tu-ku-tu": choose one and be consistent.)',
      'The beat (dotted crotchet) is clicked: feel one pulse per group, not three.',
      'Keep the "ku" forward in the mouth so that it matches the "tu".',
    ],
    build(ctx) {
      const { key, T, d } = keyed(ctx);
      const s = new Score({ meter: '12/8', key, title: 'Triple tongue arp' });
      upDown(arpDegrees(Math.min(T, 11))).forEach((x, i) => {
        s.run([d(x), d(x), d(x)], 2, { first: i === 0 ? { deco: ['mf'], below: 'T T K' } : {} });
        s.run([d(x), d(x), d(x)], 2);
      });
      s.end(d(0));
      return s;
    },
  },
  {
    id: 'triple-tongue-scale',
    title: 'Triple Tonguing on the Scale',
    cat: 'articulation',
    level: 'Grade 8+',
    source: ARBAN + ': triple tonguing',
    keyed: true,
    ladder: { type: 'tempo', start: 56, target: 108, step: 4 },
    instructions: ['Each scale note tongued three times, "tu-tu-ku".', 'Change the fingers on the first "tu" of each group, cleanly and precisely.'],
    build(ctx) {
      const { key, T, d } = keyed(ctx, 'major', 11);
      const s = new Score({ meter: '12/8', key, title: 'Triple tongue scale' });
      [...seq(0, T), ...seq(T - 1, 1)].forEach((x, i) => s.run([d(x), d(x), d(x)], 2, { first: i === 0 ? { deco: ['mf'], below: 'T T K' } : {} }));
      s.end(d(0));
      return s;
    },
  },
  {
    id: 'mixed-articulation',
    title: 'Mixed Articulation Patterns',
    cat: 'articulation',
    level: 'Grade 8',
    source: ARBAN + ': articulation studies (slur two, tongue two, and other patterns)',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 120, step: 6 },
    instructions: [
      'The same scale with a different articulation pattern in each bar: slur two and tongue two, tongue two and slur two, slur three and tongue one, and so on.',
      'The last note of a slur should not be clipped short. Tongued notes after a slur must not be accented.',
      'Band parts mix articulations constantly, so precision here is directly useful.',
    ],
    build(ctx) {
      const { key, tonic, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Mixed articulation' });
      const notes = [...seq(0, 7), ...seq(7, 0)].map((x) => d(x));
      // slur spans within each group of 4: [start, end] indices
      const patterns = [[[0, 1]], [[2, 3]], [[0, 2]], [[1, 3]], [[0, 1], [2, 3]], [[0, 3]]];
      patterns.forEach((pat) => {
        notes.forEach((n, i) => {
          const g = i % 4;
          const o = {};
          for (const [a, b] of pat) {
            if (g === a) o.slur = '(';
            if (g === b) o.slur = ')';
          }
          const slurred = pat.some(([a, b]) => g >= a && g <= b);
          if (!slurred) o.deco = ['.'];
          s.note(n, 1, o);
        });
      });
      s.end(tonic);
      return s;
    },
  },
  {
    id: 'articulation-styles',
    title: 'Staccato, Tenuto, Accent and Legato',
    cat: 'articulation',
    level: 'Grade 7+',
    source: ARBAN + ': studies in style and articulation',
    keyed: true,
    ladder: { type: 'tempo', start: 72, target: 132, step: 6 },
    instructions: [
      'The same arpeggio figure four times: staccato (short and light), tenuto (full length, gently separated), accented (strong attack, then a quick decay) and legato (slurred).',
      'Make the four styles really contrast, as a band audience should hear the difference from the back of the hall.',
    ],
    build(ctx) {
      const { key, tonic, T, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Styles' });
      const fig = (T >= 9 ? [0, 2, 4, 7, 9, 7, 4, 2] : [0, 2, 4, 7, 4, 2, 0, 2]).map((x) => d(x));
      const styles = [['.'], ['tenuto'], ['accent'], null];
      styles.forEach((deco, bi) => {
        if (deco) fig.forEach((n, i) => s.note(n, 2, { deco: bi === 0 && i === 0 ? ['mf', ...deco] : deco }));
        else s.run(fig, 2, { slur: true });
      });
      s.end(tonic);
      return s;
    },
  },
];
