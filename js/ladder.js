import { currentTempo } from './exercises/index.js';

/** Describe where an exercise is on its ladder. */
export function ladderStatus(ex, prog = {}) {
  const L = ex.ladder;
  if (!L) return { type: 'none', mastered: !!prog.mastered };
  if (L.type === 'tempo') {
    const cur = currentTempo(ex, prog);
    const total = Math.abs(L.target - L.start) || 1;
    const pct = Math.min(1, Math.abs(cur - L.start) / total);
    return { type: 'tempo', current: cur, target: L.target, start: L.start, atTarget: reached(L, cur), mastered: !!prog.mastered, pct, slower: L.step < 0 };
  }
  const i = Math.min(prog.level || 0, L.levels.length - 1);
  return {
    type: 'level',
    index: i,
    count: L.levels.length,
    // highest level the player has reached: they may choose any level up to it
    max: Math.min(L.levels.length - 1, Math.max(prog.maxLevel || 0, i)),
    label: L.label(L.levels[i]),
    nextLabel: i + 1 < L.levels.length ? L.label(L.levels[i + 1]) : null,
    atTarget: i === L.levels.length - 1,
    mastered: !!prog.mastered,
    pct: L.levels.length > 1 ? i / (L.levels.length - 1) : 1,
  };
}

const reached = (L, t) => (L.step > 0 ? t >= L.target : t <= L.target);

/**
 * Remember the tempo the player chose as their working tempo for this
 * exercise. Players set a comfortable speed; the app keeps it.
 */
export function rememberTempo(ex, prog, bpm) {
  prog.tempo = bpm;
  const L = ex.ladder;
  if (L && L.type === 'tempo' && !reached(L, bpm)) prog.mastered = false;
}

/**
 * The player says they played it correctly at `bpm`. The ladder continues from
 * the tempo they actually played (faster or slower than suggested), one step
 * further toward the target. Mutates `prog`; returns a message for the player.
 */
export function recordCorrect(ex, prog, bpm) {
  prog.correct = (prog.correct || 0) + 1;
  prog.last = Date.now();
  const L = ex.ladder;
  if (!L) {
    prog.tempo = bpm;
    return { advanced: false, message: `Well played! ♩ = ${bpm} is remembered for next time.` };
  }
  if (L.type === 'tempo') {
    if (reached(L, bpm)) {
      prog.mastered = true;
      prog.tempo = bpm;
      return { advanced: false, mastered: true, message: `Mastered at ♩ = ${bpm}${bpm === L.target ? ', the target tempo' : ', beyond the target tempo'}. Keep it polished!` };
    }
    const next = L.step > 0 ? Math.min(L.target, bpm + L.step) : Math.max(L.target, bpm + L.step);
    prog.tempo = next;
    return { advanced: true, message: `Mastered at ♩ = ${bpm}. Next time: ♩ = ${next}${next === L.target ? ' (target tempo!)' : ''}.` };
  }
  // level (range) ladders: remember the tempo too
  prog.tempo = bpm;
  const i = prog.level || 0;
  if (i >= L.levels.length - 1) {
    prog.mastered = true;
    return { advanced: false, mastered: true, message: 'Top level mastered. Brilliant!' };
  }
  prog.level = i + 1;
  prog.maxLevel = Math.max(prog.maxLevel || 0, prog.level);
  return { advanced: true, message: `Level mastered. Next time: ${L.label(L.levels[i + 1])}.` };
}

/**
 * The player chooses a level on a level ladder: any level up to the highest
 * they have reached (higher ones are earned by playing correctly). Playing the
 * chosen level correctly moves on from there. Returns the new index.
 */
export function setLevel(ex, prog, index) {
  const L = ex.ladder;
  if (!L || L.type !== 'level') return null;
  const st = ladderStatus(ex, prog);
  const i = Math.max(0, Math.min(st.max, index));
  if (i === st.index) return i;
  prog.maxLevel = st.max;
  prog.level = i;
  prog.mastered = false;
  return i;
}

/** Move one rung back down the ladder (if a tempo/level proves too hard). */
export function easeBack(ex, prog) {
  const L = ex.ladder;
  if (!L) return null;
  if (L.type === 'tempo') {
    const cur = currentTempo(ex, prog);
    if (cur === L.start) return null;
    prog.tempo = L.step > 0 ? Math.max(L.start, cur - L.step) : Math.min(L.start, cur - L.step);
    prog.mastered = false;
    return `Tempo eased back to ♩ = ${prog.tempo}.`;
  }
  if (!prog.level) return null;
  prog.maxLevel = Math.max(prog.maxLevel || 0, prog.level);
  prog.level -= 1;
  prog.mastered = false;
  return `Eased back to ${L.label(L.levels[prog.level])}.`;
}
