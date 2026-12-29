import { Score, degree, tonicNote, midiOf, spell } from '../theory.js';
import { keyed, seq, arpDegrees, upDown } from './util.js';

const BOTH = 'Play it slurred first, then tongued (light "tu"). Every note should be the same length and weight.';
const ARBAN = 'After J.B. Arban, Complete Conservatory Method (1864): scales';

function scaleExercise(mode, variant) {
  return (ctx) => {
    const { key, tonic, T, d } = keyed(ctx, mode);
    const s = new Score({ meter: '4/4', key, title: `${mode} ${variant} scale` });
    seq(0, T).forEach((x, i) => s.note(d(x, variant), 2, { slur: i === 0 ? '(' : undefined, deco: i === 0 ? ['mf'] : undefined }));
    const downVariant = variant === 'melodic' ? 'natural' : variant;
    seq(T - 1, 1).forEach((x) => s.note(d(x, downVariant), 2));
    s.end(tonic, { slur: ')' });
    return s;
  };
}

function arpeggioExercise(mode) {
  return (ctx) => {
    const { key, tonic, T, d } = keyed(ctx, mode);
    const s = new Score({ meter: '4/4', key, title: `${mode} arpeggio` });
    const list = upDown(arpDegrees(T));
    list.slice(0, -1).forEach((x, i) => s.note(d(x), 2, { slur: i === 0 ? '(' : undefined }));
    s.end(tonic, { slur: ')' });
    return s;
  };
}

/** Broken-pattern scale: for each start degree, play `pattern` offsets. */
export function patternScale(ctx, { mode = 'major', variant = 'natural', capT = 11, up, down, len = 1, meter = '4/4', title, tuplet = 0, slurGroups = true, deco }) {
  const { key, tonic, T, d } = keyed(ctx, mode, capT);
  const s = new Score({ meter, key, title });
  const groups = [];
  const lo = Math.min(...up), hi = Math.max(...up);
  for (let i = -lo; i + hi <= T; i++) groups.push({ notes: up.map((o) => i + o), dir: 1 });
  if (down) {
    const dlo = Math.min(...down), dhi = Math.max(...down);
    for (let i = T - dhi; i + dlo >= 0; i--) groups.push({ notes: down.map((o) => i + o), dir: -1 });
  }
  groups.forEach((g, gi) => {
    const v = variant === 'melodic' ? (g.dir > 0 ? 'melodic' : 'natural') : variant;
    const notes = g.notes.map((x) => d(x, v));
    const first = gi === 0 && deco ? { deco } : {};
    if (tuplet) s.tuplet(notes, len, { slur: slurGroups, first });
    else s.run(notes, len, { slur: slurGroups, first });
  });
  s.end(tonic);
  return s;
}

export default [
  {
    id: 'scale-major',
    title: 'Major Scale',
    cat: 'scales',
    level: 'Grade 7+',
    source: ARBAN,
    keyed: true,
    ladder: { type: 'tempo', start: 72, target: 132, step: 8 },
    instructions: [
      'Two octaves where the range allows, otherwise to the twelfth. The key changes every day.',
      BOTH,
      'Keep the tone identical from bottom to top, with no thinning in the upper octave and no blasting low down.',
    ],
    build: scaleExercise('major', 'natural'),
  },
  {
    id: 'scale-harmonic-minor',
    title: 'Harmonic Minor Scale',
    cat: 'scales',
    level: 'Grade 7+',
    source: ARBAN,
    keyed: true,
    mode: 'minor',
    ladder: { type: 'tempo', start: 72, target: 132, step: 8 },
    instructions: [
      'The relative minor of today\'s key, with a raised 7th going up and coming down.',
      'Tune the augmented 2nd (6th to 7th degree) carefully: it is wider than it feels.',
      BOTH,
    ],
    build: scaleExercise('minor', 'harmonic'),
  },
  {
    id: 'scale-melodic-minor',
    title: 'Melodic Minor Scale',
    cat: 'scales',
    level: 'Grade 7+',
    source: ARBAN,
    keyed: true,
    mode: 'minor',
    ladder: { type: 'tempo', start: 72, target: 132, step: 8 },
    instructions: [
      'Raised 6th and 7th ascending, natural (key signature) notes descending.',
      'Watch the accidentals as the cursor reaches the top. The descending form is the one most often fluffed.',
      BOTH,
    ],
    build: scaleExercise('minor', 'melodic'),
  },
  {
    id: 'arpeggio-major',
    title: 'Major Arpeggio',
    cat: 'scales',
    level: 'Grade 7+',
    source: 'After J.B. Arban (1864): exercises on the perfect chord',
    keyed: true,
    ladder: { type: 'tempo', start: 66, target: 126, step: 6 },
    instructions: [
      'Slur first: the wider intervals demand a smooth, connected air stream. Then tongue.',
      'Hear each note before you play it. Arpeggios are the foundation of accurate pitching in band music.',
    ],
    build: arpeggioExercise('major'),
  },
  {
    id: 'arpeggio-minor',
    title: 'Minor Arpeggio',
    cat: 'scales',
    level: 'Grade 7+',
    source: 'After J.B. Arban (1864): exercises on the perfect chord',
    keyed: true,
    mode: 'minor',
    ladder: { type: 'tempo', start: 66, target: 126, step: 6 },
    instructions: ['The relative minor of today\'s key.', 'Slurred, then tongued. Pitch the minor third carefully: it tends to sit sharp.'],
    build: arpeggioExercise('minor'),
  },
  {
    id: 'dominant-seventh',
    title: 'Dominant 7th Arpeggio',
    cat: 'scales',
    level: 'Grade 8',
    source: 'After J.B. Arban (1864): chords of the dominant seventh',
    keyed: true,
    ladder: { type: 'tempo', start: 66, target: 120, step: 6 },
    instructions: [
      'Starts on the dominant of today\'s key and resolves to the tonic.',
      'Slurred, then tongued. Pitch the 7th accurately: it pulls downward to the 3rd of the tonic chord.',
    ],
    build(ctx) {
      const { key, tonic } = keyed(ctx);
      const floor = ctx.settings.floor;
      let base = 4;
      if (midiOf(degree(key, tonic, -3)) >= floor) base = -3;
      const root = degree(key, tonic, base);
      const two = midiOf(root) + 24 <= ctx.settings.ceiling;
      const offs = two ? [0, 2, 4, 6, 7, 9, 11, 13, 14] : [0, 2, 4, 6, 7];
      const s = new Score({ meter: '4/4', key, title: 'Dominant 7th' });
      const list = upDown(offs);
      list.forEach((o, i) => s.note(degree(key, tonic, base + o), 2, { slur: i === 0 ? '(' : undefined }));
      s.end(degree(key, tonic, base + 3), { slur: ')' });
      return s;
    },
  },
  {
    id: 'diminished-seventh',
    title: 'Diminished 7th Arpeggio',
    cat: 'scales',
    level: 'Grade 8',
    source: 'After J.B. Arban (1864): chords of the diminished seventh',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 116, step: 6 },
    instructions: [
      'Built on the leading note of today\'s key and resolving to the tonic. All the intervals are minor thirds.',
      'This arpeggio has no "home" notes, so hear each pitch before you play it. Slurred, then tongued.',
    ],
    build(ctx) {
      const { key, tonic } = keyed(ctx);
      const dd = (x) => degree(key, tonic, x, 'natural', ((x % 7) + 7) % 7 === 5 ? -1 : 0);
      let base = -1;
      if (midiOf(dd(-1)) < ctx.settings.floor) base = 6;
      const two = midiOf(dd(base)) + 24 <= ctx.settings.ceiling;
      const offs = two ? [0, 2, 4, 6, 7, 9, 11, 13, 14] : [0, 2, 4, 6, 7];
      const s = new Score({ meter: '4/4', key, title: 'Diminished 7th' });
      upDown(offs).forEach((o, i) => s.note(dd(base + o), 2, { slur: i === 0 ? '(' : undefined }));
      s.end(degree(key, tonic, base + 1), { slur: ')' });
      return s;
    },
  },
  {
    id: 'chromatic-scale',
    title: 'Chromatic Scale',
    cat: 'scales',
    level: 'Grade 7+',
    source: 'After J.B. Arban (1864): the chromatic scale',
    keyed: true,
    ladder: { type: 'tempo', start: 56, target: 112, step: 6 },
    instructions: [
      'Starts on today\'s tonic. Two octaves where possible, in semiquavers.',
      'Fingers must move exactly together with the tongue. Watch the awkward cross-fingerings (1+2 to 2+3 and so on).',
      'Slurred, then tongued. Keep it absolutely even: record yourself if you can.',
    ],
    build(ctx) {
      const { key, tonic } = keyed(ctx);
      const m0 = midiOf(tonic);
      const ceil = ctx.settings.ceiling;
      const span = m0 + 24 <= ceil ? 24 : m0 + 19 <= ceil ? 19 : 12;
      const flatKey = key.sig < 0;
      const s = new Score({ meter: '4/4', key, title: 'Chromatic' });
      const spellIn = (m, flats) => (((m - m0) % 12) === 0 ? { step: tonic.step + 7 * ((m - m0) / 12), alt: tonic.alt } : spell(m, flats));
      const ups = seq(m0, m0 + span).map((m) => spellIn(m, flatKey));
      const downs = seq(m0 + span - 1, m0 + 1).map((m) => spellIn(m, true));
      [...ups, ...downs].forEach((n, i) => s.note(n, 1, { slur: i === 0 ? '(' : undefined }));
      s.end(tonic, { slur: ')' });
      return s;
    },
  },
  {
    id: 'scale-thirds',
    title: 'Scale in Thirds',
    cat: 'scales',
    level: 'Grade 8',
    source: 'After J.B. Arban (1864): scales in thirds',
    keyed: true,
    ladder: { type: 'tempo', start: 66, target: 126, step: 6 },
    instructions: ['Broken thirds up to the tenth and back. Slurred in pairs, then all tongued.', 'Pitch every upper note cleanly. Thirds expose any weakness in centring.'],
    build: (ctx) => patternScale(ctx, { up: [0, 2], down: [0, -2], len: 2, capT: 9, title: 'Thirds' }),
  },
  {
    id: 'scale-fours',
    title: 'Scale in Groups of Four',
    cat: 'scales',
    level: 'Grade 8',
    source: 'After J.B. Arban (1864): scale studies',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 120, step: 6 },
    instructions: ['Four-note scale groups rising, then falling. Semiquavers.', 'Accent nothing. Keep the line flowing through each group.'],
    build: (ctx) => patternScale(ctx, { up: [0, 1, 2, 3], down: [0, -1, -2, -3], len: 1, capT: 11, title: 'Fours' }),
  },
  {
    id: 'scale-triplets',
    title: 'Scale in Triplets',
    cat: 'scales',
    level: 'Grade 8',
    source: 'After J.B. Arban (1864): scales in triplets',
    keyed: true,
    ladder: { type: 'tempo', start: 66, target: 132, step: 6 },
    instructions: ['Overlapping three-note groups in quaver triplets.', 'Slurred, then tongued. Triplets must not turn into dotted rhythms.'],
    build: (ctx) => patternScale(ctx, { up: [0, 1, 2], down: [0, -1, -2], len: 2, tuplet: 3, capT: 11, title: 'Triplets' }),
  },
  {
    id: 'minor-triplets',
    title: 'Harmonic Minor in Triplets',
    cat: 'scales',
    level: 'Grade 8',
    source: 'After J.B. Arban (1864): scales in triplets',
    keyed: true,
    mode: 'minor',
    ladder: { type: 'tempo', start: 66, target: 132, step: 6 },
    instructions: ['Relative minor of today\'s key, harmonic form, in overlapping triplets.', 'Slurred, then tongued.'],
    build: (ctx) => patternScale(ctx, { mode: 'minor', variant: 'harmonic', up: [0, 1, 2], down: [0, -1, -2], len: 2, tuplet: 3, capT: 11, title: 'Minor triplets' }),
  },
  {
    id: 'scale-triads',
    title: 'Triads Through the Scale',
    cat: 'scales',
    level: 'Grade 8+',
    source: 'After J.B. Arban (1864): exercises on the perfect chord',
    keyed: true,
    ladder: { type: 'tempo', start: 60, target: 116, step: 6 },
    instructions: [
      'A broken triad on every degree of the scale, in semiquavers.',
      'This builds the ability to "see" and hear chord shapes instantly, which is essential for fast band technique.',
    ],
    build: (ctx) => patternScale(ctx, { up: [0, 2, 4, 2], down: [0, -2, -4, -2], len: 1, capT: 11, title: 'Triads' }),
  },
];
