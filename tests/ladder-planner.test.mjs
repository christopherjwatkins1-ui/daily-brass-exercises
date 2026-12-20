import test from 'node:test';
import assert from 'node:assert/strict';
import { byId, DEFAULT_SETTINGS } from '../js/exercises/index.js';
import { recordCorrect, easeBack, runCounts, ladderStatus } from '../js/ladder.js';
import { planFor, KEY_CYCLE } from '../js/planner.js';

test('tempo ladder climbs one step per mastery and stops at the target', () => {
  const ex = byId['scale-major'];
  const prog = {};
  let r = recordCorrect(ex, prog, 72);
  assert.equal(prog.tempo, 80);
  assert.ok(r.advanced);
  // a slower run does not advance the ladder
  r = recordCorrect(ex, prog, 76);
  assert.equal(prog.tempo, 80);
  assert.equal(r.advanced, false);
  for (let i = 0; i < 20; i++) recordCorrect(ex, prog, prog.tempo);
  assert.equal(prog.tempo, ex.ladder.target);
  assert.equal(prog.mastered, true);
  easeBack(ex, prog);
  assert.equal(prog.tempo, ex.ladder.target - ex.ladder.step);
  assert.equal(prog.mastered, false);
});

test('breath-control ladders get slower', () => {
  const ex = byId['long-phrase'];
  const prog = {};
  assert.ok(runCounts(ex, prog, 80));
  assert.ok(!runCounts(ex, prog, 84));
  recordCorrect(ex, prog, 80);
  assert.equal(prog.tempo, 76);
  assert.ok(ladderStatus(ex, prog).slower);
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
