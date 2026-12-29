import { byId } from './exercises/index.js';
import { load, save, todayKey } from './store.js';


// Keys rotate daily through the 12 major keys (with their relative minors).
export const KEY_CYCLE = ['C', 'F', 'G', 'Bb', 'D', 'Eb', 'A', 'Ab', 'E', 'Db', 'B', 'Gb'];

export const LOW_BRASS = ['baritone', 'euphonium', 'trombone', 'ebbass', 'bbbass'];

const SLOTS = [
  { name: 'Breathing', pool: ['breath-cycle'] },
  { name: 'Tone', pool: ['long-tones-desc', 'messa-di-voce', 'long-tones-expanding', 'soft-entries'] },
  { name: 'Flexibility', pool: ['slurs-two-note', 'slurs-arpeggio', 'slurs-three-note', 'slurs-descending', 'slurs-triplets', 'slurs-semiquaver', 'lip-trills', 'slurs-wide'] },
  { name: 'Scales', pool: ['scale-major', 'scale-thirds', 'scale-fours', 'chromatic-scale', 'scale-triplets', 'scale-triads'] },
  { name: 'Minor & arpeggios', pool: ['scale-harmonic-minor', 'arpeggio-major', 'scale-melodic-minor', 'dominant-seventh', 'arpeggio-minor', 'minor-triplets', 'diminished-seventh'] },
  { name: 'Technique', pool: ['clarke-chromatic', 'clarke-major', 'broken-thirds-fast', 'progression-study', 'turn-figures', 'sextuplets'] },
  { name: 'Articulation', pool: ['single-tongue', 'double-tongue-arpeggio', 'triple-tongue-arpeggio', 'mixed-articulation', 'staccato-scale', 'double-tongue-scale', 'triple-tongue-scale', 'articulation-styles'] },
  {
    name: 'Focus',
    // range work every other day (it needs recovery time); intervals and ornaments in between
    pick: (n, lowBrass) => {
      if (n % 2 === 0) {
        const pool = ['range-scale-ladder', 'range-harmonics', ...(lowBrass ? ['pedal-tones'] : [])];
        return pool[(n / 2) % pool.length];
      }
      const pool = ['intervals-from-tonic', 'measured-trills', 'octave-leaps', 'turns', 'sixths', 'grace-notes', 'fourths-fifths'];
      return pool[((n - 1) / 2) % pool.length];
    },
  },
  { name: 'Lyrical', pool: ['amazing-grace', 'long-phrase', 'greensleeves', 'cantabile-eb', 'andante-gm'] },
  { name: 'Warm-down', pool: ['low-register', 'soft-low-arpeggio'] },
];

const isRange = (id) => byId[id] && byId[id].cat === 'range';

export function planFor(n, settings) {
  const lowBrass = LOW_BRASS.includes(settings.instrument);
  const items = SLOTS.map((slot) => {
    const id = slot.pick ? slot.pick(n, lowBrass) : slot.pool[n % slot.pool.length];
    if (!byId[id]) throw new Error('Unknown exercise in plan: ' + id);
    return { id, slot: slot.name, done: false };
  });
  return { n, key: KEY_CYCLE[n % KEY_CYCLE.length], items };
}

/**
 * The player's current session. Sessions belong to the player, not the calendar:
 * an unfinished session carries over (even across several days) until it is
 * finished. A new one starts on the next day of practice after the last one was
 * completed, or earlier if the player asks for it (startNextSession).
 */
export function today() {
  const s = load();
  const last = s.sessions[s.sessions.length - 1];
  if (last && (!last.completedAt || todayKey(new Date(last.completedAt)) === todayKey())) return last;
  return startNextSession();
}

/** Begin the next session now (also used for "start the next day early"). */
export function startNextSession() {
  const s = load();
  const last = s.sessions[s.sessions.length - 1];
  if (last && !last.completedAt) return last;
  const session = { ...planFor(s.sessions.length, s.settings), createdAt: Date.now() };
  applyRetries(s, session);
  s.sessions.push(session);
  save();
  return session;
}

/**
 * Skipped exercises come back in the next session, in the same slot. Range work
 * keeps its every-other-day rest: a skipped range exercise waits for the next
 * range day instead of displacing the intervals or ornaments day.
 */
function applyRetries(s, session) {
  const keep = [];
  for (const r of s.retries || []) {
    const item = session.items.find((it) => it.slot === r.slot);
    if (item && byId[r.id] && isRange(r.id) === isRange(item.id)) {
      item.id = r.id;
      item.retry = true;
    } else if (byId[r.id]) keep.push(r);
  }
  s.retries = keep;
}

/** An item is settled once it has been played correctly or skipped. */
export const settled = (it) => it.done || it.skipped;

/** Index of the first item not yet settled (or items.length when finished). */
export function currentIndex(day) {
  const i = day.items.findIndex((it) => !settled(it));
  return i === -1 ? day.items.length : i;
}

function checkComplete(day) {
  if (day.items.every(settled) && !day.completedAt) day.completedAt = Date.now();
}

export function markDone(day, index) {
  const it = day.items[index];
  it.done = true;
  it.at = Date.now();
  if (it.skipped) {
    // skipped earlier, then played after all: it no longer needs to come back
    delete it.skipped;
    const s = load();
    s.retries = (s.retries || []).filter((r) => !(r.id === it.id && r.slot === it.slot));
  }
  checkComplete(day);
  save();
}

/**
 * Skip an exercise for today: the day can move on, the exercise's ladder does
 * not, and the exercise comes back next time.
 */
export function markSkipped(day, index) {
  const it = day.items[index];
  if (it.done) return;
  it.skipped = true;
  it.at = Date.now();
  const s = load();
  s.retries = (s.retries || []).filter((r) => r.slot !== it.slot);
  s.retries.push({ id: it.id, slot: it.slot });
  checkComplete(day);
  save();
}
