import test from 'node:test';
import assert from 'node:assert/strict';
import { byId, DEFAULT_SETTINGS } from '../js/exercises/index.js';
import { recordCorrect, easeBack, rememberTempo, ladderStatus } from '../js/ladder.js';
import { planFor, KEY_CYCLE } from '../js/planner.js';

test('tempo ladder continues from the tempo actually played', () => {
  const ex = byId['scale-major']; // 72 -> 132, step 8
  const prog = {};
  let r = recordCorrect(ex, prog, 72);
  assert.equal(prog.tempo, 80);
  assert.ok(r.advanced);
  // played faster than suggested: next time builds on what they played
  r = recordCorrect(ex, prog, 100);
  assert.equal(prog.tempo, 108);
  assert.match(r.message, /♩ = 100.*♩ = 108/);
  // played slower than suggested: still remembered and built on
  recordCorrect(ex, prog, 90);
  assert.equal(prog.tempo, 98);
  // reaching or passing the target masters it, and the tempo is kept
  r = recordCorrect(ex, prog, 140);
  assert.ok(prog.mastered);
  assert.equal(prog.tempo, 140);
  easeBack(ex, prog);
  assert.equal(prog.tempo, 132);
  assert.equal(prog.mastered, false);
});

test('a tempo chosen with − / + is remembered', () => {
  const ex = byId['scale-major'];
  const prog = {};
  rememberTempo(ex, prog, 96);
  assert.equal(prog.tempo, 96);
  assert.equal(ladderStatus(ex, prog).current, 96);
  const plain = byId['amazing-grace'];
  const p2 = {};
  recordCorrect(plain, p2, 58);
  assert.equal(p2.tempo, 58);
});

test('breath-control ladders get slower', () => {
  const ex = byId['long-phrase']; // 80 -> 48, step -4
  const prog = {};
  recordCorrect(ex, prog, 80);
  assert.equal(prog.tempo, 76);
  assert.ok(ladderStatus(ex, prog).slower);
  recordCorrect(ex, prog, 60);
  assert.equal(prog.tempo, 56);
  recordCorrect(ex, prog, 46);
  assert.ok(prog.mastered);
});

test('range ladder raises the level', () => {
  const ex = byId['range-scale-ladder'];
  const prog = {};
  recordCorrect(ex, prog, 72);
  assert.equal(prog.level, 1);
  assert.match(ladderStatus(ex, prog).label, /top/);
});

test('daily plans cover every area, vary keys and only use known exercises', () => {
  const seen = new Set();
  for (let n = 0; n < 60; n++) {
    const plan = planFor(n, DEFAULT_SETTINGS);
    assert.equal(plan.key, KEY_CYCLE[n % 12]);
    assert.equal(plan.items.length, 10);
    const cats = new Set(plan.items.map((i) => byId[i.id].cat));
    for (const c of ['breathing', 'flexibility', 'scales', 'technique', 'articulation', 'lyrical', 'warmdown']) {
      assert.ok(cats.has(c) || (c === 'technique' && cats.has('studies')), `day ${n} has ${c}`);
    }
    plan.items.forEach((i) => seen.add(i.id));
  }
  // pedal tones only appear for low brass
  assert.ok(!seen.has('pedal-tones'));
  const low = new Set();
  for (let n = 0; n < 12; n++) planFor(n, { ...DEFAULT_SETTINGS, instrument: 'euphonium' }).items.forEach((i) => low.add(i.id));
  assert.ok(low.has('pedal-tones'));
});

test('the player can choose any level up to the highest reached', async () => {
  const { setLevel, recordCorrect, ladderStatus } = await import('../js/ladder.js');
  const { byId } = await import('../js/exercises/index.js');
  const ex = byId['range-harmonics'];
  const prog = {};
  recordCorrect(ex, prog, 60);
  recordCorrect(ex, prog, 60);
  recordCorrect(ex, prog, 60); // finished level 3: next time is level 4
  assert.equal(ladderStatus(ex, prog).index, 3);
  assert.equal(setLevel(ex, prog, 2), 2, 'back to level 3');
  assert.equal(ladderStatus(ex, prog).max, 3, 'level 4 is still unlocked');
  assert.equal(setLevel(ex, prog, 4), 3, 'cannot jump past the highest level reached');
  assert.equal(setLevel(ex, prog, -5), 0);
  recordCorrect(ex, prog, 60); // mastered level 1 again
  assert.equal(prog.level, 1, 'moves on from the level actually played');
  assert.equal(ladderStatus(ex, prog).max, 3, 'the highest level reached is kept');
});

test('older saved progress keeps its level as the highest reached', async () => {
  const { setLevel, ladderStatus } = await import('../js/ladder.js');
  const { byId } = await import('../js/exercises/index.js');
  const ex = byId['range-harmonics'];
  const prog = { level: 3 }; // saved before maxLevel existed
  assert.equal(ladderStatus(ex, prog).max, 3);
  setLevel(ex, prog, 1);
  assert.equal(ladderStatus(ex, prog).max, 3);
  assert.equal(setLevel(ex, prog, 3), 3);
});

test('a mastered top level can be put back down without losing the level', async () => {
  const { setLevel, recordCorrect, ladderStatus } = await import('../js/ladder.js');
  const { byId } = await import('../js/exercises/index.js');
  const ex = byId['range-harmonics'];
  const prog = { level: 4, maxLevel: 4 };
  recordCorrect(ex, prog, 60);
  assert.ok(prog.mastered);
  setLevel(ex, prog, 2);
  assert.equal(prog.mastered, false);
  assert.equal(ladderStatus(ex, prog).max, 4);
});
