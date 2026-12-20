import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, buildExercise, DEFAULT_SETTINGS, CATEGORIES } from '../js/exercises/index.js';
import { MAJOR_KEYS } from '../js/theory.js';

test('every exercise has the required metadata', () => {
  const cats = new Set(CATEGORIES.map((c) => c.id));
  const ids = new Set();
  for (const ex of EXERCISES) {
    assert.ok(ex.id && !ids.has(ex.id), `unique id ${ex.id}`);
    ids.add(ex.id);
    assert.ok(cats.has(ex.cat), `${ex.id} category`);
    assert.ok(ex.title && ex.source && ex.instructions?.length, `${ex.id} text`);
    assert.ok(ex.build || ex.abc, `${ex.id} content`);
    if (ex.ladder?.type === 'tempo') assert.ok(ex.ladder.step !== 0);
  }
});

for (const ex of EXERCISES) {
  test(`${ex.id} builds in range`, () => {
    const keys = ex.keyed ? MAJOR_KEYS : [MAJOR_KEYS[0]];
    const levels = ex.ladder?.type === 'level' ? ex.ladder.levels.map((_, i) => i) : [0];
    for (const k of keys) {
      for (const level of levels) {
        const { abc, range } = buildExercise(ex, { keyName: k.name, state: { level } });
        assert.match(abc, /^X:1\n/);
        if (!range) continue;
        const [lo, hi] = range;
        const top = ex.cat === 'range' ? DEFAULT_SETTINGS.rangeTop : DEFAULT_SETTINGS.ceiling;
        if (!ex.belowFloor) assert.ok(lo >= DEFAULT_SETTINGS.floor, `${ex.id} in ${k.name}: low ${lo}`);
        assert.ok(hi <= top, `${ex.id} in ${k.name} level ${level}: high ${hi}`);
      }
    }
  });
}
