import { Score } from '../theory.js';
import { keyed, seq } from './util.js';

const PHRASING = 'Shape every phrase toward its high point and taper the ends. Breathe only at the rests, and take full, relaxed breaths in time.';

export default [
  {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    cat: 'lyrical',
    level: 'Grade 7+',
    source: 'Traditional melody "New Britain" (public domain, 1829)',
    tempo: 66,
    tempoRange: [50, 84],
    instructions: [
      'A classic test of pure tone and legato. Play each four-bar phrase in one breath.',
      PHRASING,
      'Aim for a singing, vocal sound. The famous brass band soloists think "words" while they play.',
    ],
    abc: `X:1
M:3/4
L:1/4
K:Bb
!mp!z2 F | (B2 d/B/ | d2 c | B2 G | F2) F | (B2 d/B/ | d2 c/d/ | f3- | f2) d | !mf!(f2 d/B/ | d2 c | B2 G | F2) F | !mp!(B2 d/B/ | d2 c | B3- | B2) z |]
`,
  },
  {
    id: 'greensleeves',
    title: 'Greensleeves',
    cat: 'lyrical',
    level: 'Grade 7+',
    source: 'Traditional English melody (16th century, public domain)',
    tempo: 50,
    tempoRange: [40, 66],
    instructions: [
      'Gentle 6/8 lilt, felt in two beats to the bar. The click is on the dotted crotchet.',
      PHRASING,
      'Do not clip the dotted rhythms. Keep them lazy and flowing, like a folk singer.',
    ],
    abc: `X:1
M:6/8
L:1/8
K:Am
!p!z4 z A | (c2 d e>f e | d2 B G>A B | c2 A A>^G A | B2 ^G E2) A | (c2 d e>f e | d2 B G>A B | c>B A ^G>^F ^G | A3- A2) z | !mf!(g3 g>f e | d2 B G>A B | c2 A A>^G A | B2 ^G E3) | !p!(g3 g>f e | d2 B G>A B | c>B A ^G>^F ^G | A3- A3) |]
`,
  },
  {
    id: 'cantabile-eb',
    title: 'Cantabile in E♭ (breath control)',
    cat: 'lyrical',
    level: 'Grade 8',
    source: 'Original vocalise in the style of Marco Bordogni\'s vocalises (c.1830, public domain)',
    ladder: { type: 'tempo', start: 80, target: 56, step: -4 },
    instructions: [
      'A breath-control ladder: each time you master it, the tempo gets SLOWER, so the four-bar phrases need more air.',
      'Play every phrase in one breath with a full, even sound right to the end of the phrase. Do not run out and "clip" the last note.',
      PHRASING,
    ],
    abc: `X:1
M:4/4
L:1/8
K:Eb
!p!(G3 A B2 e2 | d2 c B A2 G F | E3 F G2 B2 | A2 G2 F2) z2 | !mp!(B3 c d2 e2 | f2 e d c2 =A2 | d2 B2 c2 =A2 | B6) z2 | !mf!(e3 f g2 b2 | !f!a2 g f e2 d c | B2 e2 g2 f e | d2 c2 B2) z2 | !mp!(G3 A B2 e2 | c2 a2 g2 f e | d2 B2 c2 d2 | !p!e6) z2 |]
`,
  },
  {
    id: 'andante-gm',
    title: 'Andante in G minor (breath control)',
    cat: 'lyrical',
    level: 'Grade 8',
    source: 'Original study in the style of Giuseppe Concone\'s Lyrical Studies (c.1840, public domain)',
    ladder: { type: 'tempo', start: 72, target: 50, step: -4 },
    instructions: [
      'The tempo gets slower each time you master it. Sustain the four-bar phrases with an unbroken, singing line.',
      'Make the climax in bars 9–11 really bloom, then fall away to a quiet, controlled finish.',
      PHRASING,
    ],
    abc: `X:1
M:3/4
L:1/8
K:Gm
!mp!(D4 G2 | B3 A G2 | ^F2 G2 A2 | D4) z2 | (d4 c2 | B3 c d2 | c2 B2 A2 | ^F4) z2 | !mf!(G2 B2 d2 | !f!g4 f2 | e2 d2 c2 | B4) z2 | !mp!(e3 d c2 | B2 A2 ^F2 | A2 ^F2 D2 | !p!G6) |]
`,
  },
  {
    id: 'long-phrase',
    title: 'Long Phrase Builder',
    cat: 'lyrical',
    level: 'Grade 7+',
    source: 'Sustained legato scale after Arban (1864): breath control',
    keyed: true,
    ladder: { type: 'tempo', start: 80, target: 48, step: -4 },
    instructions: [
      'One octave up and down in minims, all in ONE breath and slurred. Each time you master it the tempo slows, so the phrase gets longer.',
      'Take a big, relaxed breath in the count-in. Keep the tone full and steady to the very last note: no fading, no wobble.',
      'If you cannot make it, breathe at the comma above the top note and try again next time.',
    ],
    build(ctx) {
      const { key, tonic, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Long phrase' });
      const list = [...seq(0, 7), ...seq(6, 1)];
      list.forEach((x, i) => s.note(d(x), 8, { slur: i === 0 ? '(' : undefined, deco: i === 0 ? ['mp'] : x === 7 ? ['breath'] : undefined }));
      s.end(tonic, { slur: ')' });
      return s;
    },
  },
];
