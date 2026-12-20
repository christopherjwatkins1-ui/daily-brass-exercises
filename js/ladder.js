import { currentTempo } from './exercises/index.js';

/** Describe where an exercise is on its ladder. */
export function ladderStatus(ex, prog = {}) {
  const L = ex.ladder;
  if (!L) return { type: 'none', mastered: !!prog.mastered };
  if (L.type === 'tempo') {
    const cur = currentTempo(ex, prog);
    const total = Math.abs(L.target - L.start) || 1;
    const pct = Math.min(1, Math.abs(cur - L.start) / total);
    return { type: 'tempo', current: cur, target: L.target, start: L.start, atTarget: cur === L.target, mastered: !!prog.mastered, pct, slower: L.step < 0 };
  }
  const i = Math.min(prog.level || 0, L.levels.length - 1);
  return {
    type: 'level',
    index: i,
    count: L.levels.length,
    label: L.label(L.levels[i]),
    nextLabel: i + 1 < L.levels.length ? L.label(L.levels[i + 1]) : null,
    atTarget: i === L.levels.length - 1,
    mastered: !!prog.mastered,
    pct: L.levels.length > 1 ? i / (L.levels.length - 1) : 1,
  };
}

/** Did a run at `bpm` count for the ladder (at or beyond the ladder tempo)? */
export function runCounts(ex, prog, bpm) {
  const L = ex.ladder;
  if (!L || L.type !== 'tempo') return true;
  const cur = currentTempo(ex, prog);
  return L.step > 0 ? bpm >= cur : bpm <= cur;
}

/**
 * The player says they played it correctly. Advance the ladder one rung if
 * the run counted. Mutates `prog`; returns a message for the player.
 */
export function recordCorrect(ex, prog, bpm) {
  prog.correct = (prog.correct || 0) + 1;
  prog.last = Date.now();
  const L = ex.ladder;
  if (!L) return { advanced: false, message: 'Well played!' };
  if (!runCounts(ex, prog, bpm)) {
    return { advanced: false, message: `Good, but that run was not at the ladder tempo (♩ = ${currentTempo(ex, prog)}). Your tempo stays the same until you master it at the ladder tempo.` };
  }
  if (L.type === 'tempo') {
    const cur = currentTempo(ex, prog);
    if (cur === L.target) {
      prog.mastered = true;
      return { advanced: false, mastered: true, message: `Mastered at the target tempo ♩ = ${L.target}. Keep it polished!` };
    }
    const next = L.step > 0 ? Math.min(L.target, cur + L.step) : Math.max(L.target, cur + L.step);
    prog.tempo = next;
    return { advanced: true, message: `Mastered at ♩ = ${cur}. Next time: ♩ = ${next}${next === L.target ? ' (target tempo!)' : ''}.` };
  }
  const i = prog.level || 0;
  if (i >= L.levels.length - 1) {
    prog.mastered = true;
    return { advanced: false, mastered: true, message: 'Top level mastered. Brilliant!' };
  }
  prog.level = i + 1;
  return { advanced: true, message: `Level mastered. Next time: ${L.label(L.levels[i + 1])}.` };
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
  prog.level -= 1;
  prog.mastered = false;
  return `Eased back to ${L.label(L.levels[prog.level])}.`;
}
