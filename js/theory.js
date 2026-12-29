// Music theory engine: keys, spelled notes, and an ABC notation writer.
// All pitches here are WRITTEN pitches for treble-clef brass (B♭/E♭ transposing
// instruments). Middle C (C4) is MIDI 60.

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6]; // F C G D A E B
const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3]; // B E A D G C F

export function keySigAlts(sig) {
  const a = [0, 0, 0, 0, 0, 0, 0];
  if (sig > 0) for (let i = 0; i < sig; i++) a[SHARP_ORDER[i]] = 1;
  if (sig < 0) for (let i = 0; i < -sig; i++) a[FLAT_ORDER[i]] = -1;
  return a;
}

const ALT_SYMBOL = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };
const ALT_ASCII = { '-2': 'bb', '-1': 'b', '0': '', '1': '#', '2': '##' };

function mkKey(name, letter, alt, sig, mode) {
  return {
    name, // e.g. 'Eb' or 'Cm'
    mode,
    sig,
    tonic: { letter, alt },
    abc: mode === 'minor' ? name : name,
    label: `${LETTERS[letter]}${ALT_SYMBOL[alt]} ${mode}`,
    short: `${LETTERS[letter]}${ALT_SYMBOL[alt]}${mode === 'minor' ? 'm' : ''}`,
    alts: keySigAlts(sig),
  };
}

export const MAJOR_KEYS = [
  mkKey('C', 0, 0, 0, 'major'),
  mkKey('G', 4, 0, 1, 'major'),
  mkKey('D', 1, 0, 2, 'major'),
  mkKey('A', 5, 0, 3, 'major'),
  mkKey('E', 2, 0, 4, 'major'),
  mkKey('B', 6, 0, 5, 'major'),
  mkKey('F#', 3, 1, 6, 'major'),
  mkKey('F', 3, 0, -1, 'major'),
  mkKey('Bb', 6, -1, -2, 'major'),
  mkKey('Eb', 2, -1, -3, 'major'),
  mkKey('Ab', 5, -1, -4, 'major'),
  mkKey('Db', 1, -1, -5, 'major'),
  mkKey('Gb', 4, -1, -6, 'major'),
];

export function majorKey(name) {
  const k = MAJOR_KEYS.find((k) => k.name === name);
  if (!k) throw new Error('Unknown key ' + name);
  return k;
}

export function relativeMinor(major) {
  const letter = (major.tonic.letter + 5) % 7;
  const alt = major.alts[letter];
  const name = LETTERS[letter] + ALT_ASCII[alt] + 'm';
  return mkKey(name, letter, alt, major.sig, 'minor');
}

export const C_MAJOR = MAJOR_KEYS[0];

// ---- Notes ---------------------------------------------------------------

// A note is { step, alt } where step = octave * 7 + letterIndex (C4 => 28).
export function note(letter, alt, octave) {
  return { step: octave * 7 + letter, alt };
}
export const letterOf = (n) => ((n.step % 7) + 7) % 7;
export const octaveOf = (n) => Math.floor(n.step / 7);
export function midiOf(n) {
  return 12 * (octaveOf(n) + 1) + LETTER_PC[letterOf(n)] + n.alt;
}
export function noteName(n) {
  return LETTERS[letterOf(n)] + ALT_SYMBOL[n.alt] + octaveOf(n);
}

const SHARP_SPELL = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
const FLAT_SPELL = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];

/** Spell a MIDI pitch using sharps or flats. */
export function spell(midi, preferFlat = false) {
  const pc = ((midi % 12) + 12) % 12;
  const [letter, alt] = (preferFlat ? FLAT_SPELL : SHARP_SPELL)[pc];
  const octave = Math.floor((midi - alt) / 12) - 1;
  return note(letter, alt, octave);
}

/** Major key whose tonic has the given pitch class (fewest accidentals). */
export function majorKeyForPc(pc) {
  const names = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  return majorKey(names[((pc % 12) + 12) % 12]);
}

// ---- Scales --------------------------------------------------------------

/** Tonic placed in the lowest octave at or above `floor` (MIDI). */
export function tonicNote(key, floor = 54) {
  for (let oct = 2; oct < 7; oct++) {
    const n = note(key.tonic.letter, key.tonic.alt, oct);
    if (midiOf(n) >= floor) return n;
  }
  throw new Error('no tonic');
}

/**
 * Scale degree `d` (0 = tonic, may be negative or > 7) in `key`, relative to
 * the tonic note `tonic`. `variant`: 'natural' | 'harmonic' | 'melodic'
 * (melodic = ascending form). `extraAlt` adds a chromatic alteration.
 */
export function degree(key, tonic, d, variant = 'natural', extraAlt = 0) {
  const step = tonic.step + d;
  const letter = ((step % 7) + 7) % 7;
  let alt = key.alts[letter];
  const deg = ((d % 7) + 7) % 7;
  if (key.mode === 'minor') {
    if (variant === 'harmonic' && deg === 6) alt += 1;
    if (variant === 'melodic' && (deg === 5 || deg === 6)) alt += 1;
  }
  return { step, alt: alt + extraAlt };
}

/**
 * How far a scale from `tonic` may extend given the written ceiling:
 * two octaves (14), a twelfth (11) or one octave (7).
 */
export function scaleSpan(tonic, ceiling, extraAbove = 0) {
  const m = midiOf(tonic);
  if (m + 24 + extraAbove <= ceiling) return 14;
  if (m + 19 + extraAbove <= ceiling) return 11;
  return 7;
}

// ---- ABC writer ----------------------------------------------------------

const TICKS = 12; // ticks per sixteenth (L:1/16)

function accidentalText(alt) {
  return { '-2': '__', '-1': '_', '0': '=', '1': '^', '2': '^^' }[alt];
}

function pitchText(n) {
  const letter = LETTERS[letterOf(n)];
  const oct = octaveOf(n);
  if (oct >= 5) return letter.toLowerCase() + "'".repeat(oct - 5);
  return letter + ','.repeat(4 - oct);
}

function lenText(len) {
  if (len === 1) return '';
  if (Number.isInteger(len)) return String(len);
  if (len === 0.5) return '/';
  if (len === 1.5) return '3/2';
  throw new Error('Unsupported length ' + len);
}

/**
 * Builds an ABC tune. Lengths are in sixteenth notes (L:1/16).
 * Bar lines and beat-grouping spaces are inserted automatically; a note
 * may never cross a bar line (an error is thrown so tests catch it).
 */
export class Score {
  constructor({ meter = '4/4', key = C_MAJOR, title = '' } = {}) {
    this.meter = meter;
    this.key = key;
    this.title = title;
    const [num, den] = meter.split('/').map(Number);
    this.num = num;
    this.den = den;
    this.barTicks = (num * 16 * TICKS) / den;
    const compound = den === 8 && num % 3 === 0 && num > 3;
    this.beatTicks = compound ? 6 * TICKS : (16 / den) * TICKS;
    this.items = []; // {type:'note'|'rest'|'raw', ...}
  }

  /** Add a note. opts: slur:'(' | ')' | '()' , tie, deco:[], text, below, grace:[notes], tup:3|6, tupStart, tupLen */
  note(n, len, opts = {}) {
    this.items.push({ type: 'note', n, len, ...opts });
    return this;
  }
  rest(len, opts = {}) {
    this.items.push({ type: 'rest', len, ...opts });
    return this;
  }
  /** Add notes all with the same length; slurred if opts.slur === true. */
  run(notes, len, opts = {}) {
    notes.forEach((n, i) => {
      const o = { ...(opts.each || {}) };
      if (opts.slur && notes.length > 1) {
        if (i === 0) o.slur = '(';
        if (i === notes.length - 1) o.slur = ')';
      }
      if (i === 0 && opts.first) Object.assign(o, opts.first);
      if (i === notes.length - 1 && opts.last) Object.assign(o, opts.last);
      this.note(n, len, o);
    });
    return this;
  }
  /** Tuplet group: `notes` played in the time of (count-1) for triplets etc. */
  tuplet(notes, len, opts = {}) {
    const p = notes.length;
    notes.forEach((n, i) => {
      const o = { ...(opts.each || {}), tup: p };
      if (i === 0) o.tupStart = true;
      if (opts.slur) {
        if (i === 0) o.slur = '(';
        if (i === p - 1) o.slur = ')';
      }
      if (i === 0 && opts.first) Object.assign(o, opts.first);
      this.note(n, len, o);
    });
    return this;
  }

  get ticks() {
    return this.items.reduce((s, it) => s + itemTicks(it), 0);
  }

  /** Fill the rest of the current bar with a note (or rest if n is null). */
  fillBar(n, opts = {}) {
    const used = this.ticks % this.barTicks;
    if (used === 0) return this;
    const parts = splitLength((this.barTicks - used) / TICKS);
    parts.forEach((len, i) => {
      const o = {};
      if (i === 0) {
        if (opts.deco) o.deco = opts.deco;
        if (opts.text) o.text = opts.text;
        if (opts.slur === '(') o.slur = '(';
      }
      const last = i === parts.length - 1;
      if (last && opts.slur === ')') o.slur = ')';
      if (n) {
        if (!last) o.tie = true;
        this.note(n, len, o);
      } else this.rest(len, o);
    });
    return this;
  }

  /** Finish with a long final note: fills the current bar, or a whole bar if at a bar line. */
  end(n, opts = {}) {
    const used = this.ticks % this.barTicks;
    if (used === 0) {
      const parts = splitLength(this.barTicks / TICKS);
      if (parts.length === 1) return this.note(n, parts[0], { ...opts, deco: [...(opts.deco || []), 'fermata'] });
      this.note(n, parts[0], { ...opts, tie: true });
      return this.fillBar(n, {});
    }
    return this.fillBar(n, { ...opts, deco: [...(opts.deco || []), 'fermata'] });
  }

  /** Add a full bar rest. */
  barRest(opts = {}) {
    this.items.push({ type: 'rest', len: this.barTicks / TICKS, ...opts });
    return this;
  }

  toAbc({ tempo } = {}) {
    let out = '';
    let pos = 0; // ticks into current bar
    let barAcc = {}; // step -> alt in this bar
    let letterTouched = {}; // letter -> Set of octaves altered in bar
    let tupletRemaining = 0;
    let tupletFactor = 1;
    const keyAlt = (letter) => this.key.alts[letter];
    const writeNote = (n, track = true) => {
      const letter = letterOf(n);
      const cur = barAcc[n.step] !== undefined ? barAcc[n.step] : keyAlt(letter);
      let acc = '';
      // courtesy accidental when another octave of this letter was altered in the bar
      const courtesy = letterTouched[letter] && barAcc[n.step] === undefined && n.alt === keyAlt(letter);
      if (n.alt !== cur || courtesy) acc = accidentalText(n.alt);
      if (track) {
        barAcc[n.step] = n.alt;
        if (n.alt !== keyAlt(letter)) letterTouched[letter] = true;
      }
      return acc + pitchText(n);
    };
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.type === 'raw') { out += it.text; continue; }
      const t = itemTicks(it);
      // beat grouping: space at beat boundaries
      if (pos % this.beatTicks === 0 && tupletRemaining === 0) out += ' ';
      if (it.breakBefore) out += '\n';
      let tok = '';
      if (it.tupStart) {
        // explicit p:q:r: a bare "(6" means six in the time of TWO in ABC, not four
        tok += it.tup === 6 ? '(6:4:6' : `(${it.tup}`;
        tupletRemaining = it.tup;
      }
      if (it.slur === '(' || it.slur === '()') tok = '(' + tok;
      if (it.text) tok += `"^${it.text}"`;
      if (it.below) tok += `"_${it.below}"`;
      if (it.deco) tok += it.deco.map((d) => (d === '.' ? '.' : `!${d}!`)).join('');
      if (it.grace && it.grace.length) tok += '{' + (it.graceSlash ? '/' : '') + it.grace.map((g) => writeNote(g, false)).join('') + '}';
      if (it.type === 'rest') tok += (it.invisible ? 'x' : 'z') + lenText(it.len);
      else tok += writeNote(it.n) + lenText(it.len);
      if (it.tie) tok += '-';
      if (it.slur === ')' || it.slur === '()') tok += ')';
      out += tok;
      if (tupletRemaining > 0) tupletRemaining--;
      pos += t;
      if (pos > this.barTicks) throw new Error(`Note crosses bar line at item ${i} in "${this.title}"`);
      if (pos === this.barTicks) {
        out += ' |';
        pos = 0;
        barAcc = {};
        letterTouched = {};
      }
    }
    if (pos !== 0) throw new Error(`Incomplete final bar (${pos}/${this.barTicks} ticks) in "${this.title}"`);
    out = out.replace(/\|$/, '|]');
    const header = [
      'X:1',
      `M:${this.meter}`,
      'L:1/16',
      tempo ? `Q:${this.beatTicks === 6 * TICKS ? '3/8' : '1/' + this.den}=${tempo}` : null,
      `K:${this.key.abc}`,
    ].filter(Boolean);
    return header.join('\n') + '\n' + out.trim() + '\n';
  }

  /** Lowest and highest MIDI pitch used. */
  range() {
    let lo = Infinity, hi = -Infinity;
    for (const it of this.items) {
      if (it.type !== 'note') continue;
      const m = midiOf(it.n);
      lo = Math.min(lo, m);
      hi = Math.max(hi, m);
    }
    return [lo, hi];
  }
}

function itemTicks(it) {
  if (it.type === 'raw') return 0;
  let t = it.len * TICKS;
  if (it.tup === 3) t = (t * 2) / 3;
  if (it.tup === 6) t = (t * 4) / 6;
  return t;
}

function splitLength(len) {
  const parts = [];
  const sizes = [16, 12, 8, 6, 4, 3, 2, 1];
  while (len > 0) {
    const s = sizes.find((x) => x <= len);
    parts.push(s);
    len -= s;
  }
  return parts;
}

export const MIDI = {
  // handy written-pitch constants
  Fs3: 54, G3: 55, C4: 60, G4: 67, C5: 72, G5: 79, C6: 84, D6: 86, E6: 88, F6: 89, G6: 91,
};

export function midiLabel(m) {
  const n = spell(m, [3, 8, 10].includes(((m % 12) + 12) % 12));
  return noteName(n);
}
