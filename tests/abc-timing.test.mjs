// Checks every exercise with the real notation library (the one that drives the
// metronome and cursor), so the ABC we write is played exactly as intended.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import { EXERCISES, buildExercise } from '../js/exercises/index.js';
import { MAJOR_KEYS } from '../js/theory.js';

const sandbox = { module: { exports: {} }, console };
sandbox.exports = sandbox.module.exports;
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.runInNewContext(fs.readFileSync(new URL('../js/vendor/abcjs-basic-min.js', import.meta.url), 'utf8'), sandbox);
const ABCJS = sandbox.module.exports;

/** Durations (in whole notes) of each bar, as abcjs will time them. */
function barDurations(abc) {
  const tune = ABCJS.parseOnly(abc)[0];
  const bars = [];
  let cur = 0;
  let mult = 1;
  for (const line of tune.lines) {
    for (const staff of line.staff || []) {
      for (const voice of staff.voices) {
        for (const el of voice) {
          if (el.el_type === 'bar') {
            if (cur > 0) bars.push(cur);
            cur = 0;
          } else if (el.el_type === 'note') {
            if (el.startTriplet) mult = el.tripletMultiplier;
            cur += el.duration * mult;
            if (el.endTriplet) mult = 1;
          }
        }
      }
    }
  }
  if (cur > 0) bars.push(cur);
  return { bars, meter: tune.getMeterFraction() };
}

for (const ex of EXERCISES) {
  test(`${ex.id}: every bar has the right length when played`, () => {
    for (const k of ex.keyed ? MAJOR_KEYS : [MAJOR_KEYS[0]]) {
      const { abc } = buildExercise(ex, { keyName: k.name });
      const { bars, meter } = barDurations(abc);
      const want = meter.num / meter.den;
      bars.forEach((d, i) => {
        // a bar starting with an anacrusis rest is still a full bar here, so all must match
        assert.ok(Math.abs(d - want) < 1e-9, `${ex.id} in ${k.name}: bar ${i + 1} lasts ${d} not ${want}`);
      });
    }
  });
}
