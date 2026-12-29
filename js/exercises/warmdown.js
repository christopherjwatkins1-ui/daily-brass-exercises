import { Score, C_MAJOR, spell, midiOf } from '../theory.js';
import { keyed, upDown, arpDegrees } from './util.js';

export default [
  {
    id: 'low-register',
    title: 'Low Register Descent',
    cat: 'warmdown',
    level: 'All levels',
    source: 'Warm-down practice after H.L. Clarke and the brass band tradition',
    tempo: 60,
    tempoRange: [48, 76],
    instructions: [
      'Very soft, slurred minims down into the bottom of the range, then a low arpeggio.',
      'Let the lips relax and vibrate freely. This undoes the tension of high and loud work.',
      'Keep the sound full and dark even at pp.',
    ],
    build() {
      const s = new Score({ meter: '4/4', key: C_MAJOR, title: 'Low register' });
      const notes = [67, 65, 64, 62, 60, 59, 58, 57, 56, 55].map((m) => spell(m, true));
      notes.forEach((n, i) => s.note(n, 8, { slur: i === 0 ? '(' : i === notes.length - 1 ? ')' : undefined, deco: i === 0 ? ['pp'] : undefined }));
      s.end(spell(54));
      [55, 59, 62, 67, 62, 59].forEach((m, i) => s.note(spell(m), 4, { slur: i === 0 ? '(' : undefined }));
      s.end(spell(55), { slur: ')' });
      return s;
    },
  },
  {
    id: 'soft-low-arpeggio',
    title: 'Soft Low Arpeggios',
    cat: 'warmdown',
    level: 'All levels',
    source: 'Warm-down practice in the brass band tradition',
    keyed: true,
    tempo: 60,
    tempoRange: [48, 76],
    instructions: [
      'Today\'s tonic arpeggio in the low octave, pp and slurred.',
      'Relax, breathe slowly, and let the sound be warm and easy. Finish the session feeling loose, not tired.',
    ],
    build(ctx) {
      const { key, tonic, d } = keyed(ctx);
      const s = new Score({ meter: '4/4', key, title: 'Soft low arpeggio' });
      let list = upDown(arpDegrees(7));
      if (midiOf(d(-3)) >= ctx.settings.floor) list = [...list, -3];
      list.forEach((x, i) => s.note(d(x), 8, { slur: i === 0 ? '(' : undefined, deco: i === 0 ? ['pp'] : undefined }));
      s.end(tonic, { slur: ')' });
      return s;
    },
  },
];
