import test from 'node:test';
import assert from 'node:assert/strict';
import { breakEvery, notesPerBar } from '../js/player.js';
import { byId, buildExercise } from '../js/exercises/index.js';

const music = (abc) => abc.split('\n').filter((l) => l && !/^([A-Za-z]:|%%)/.test(l));
const barsOn = (line) => (line.match(/\|/g) || []).length;

test('bars are spread evenly over the lines and the last line is stretched', () => {
  const abc = 'X:1\nM:4/4\nL:1/4\nK:C\n' + Array(13).fill('C4 |').join(' ').replace(/\|$/, '|]') + '\n';
  const out = breakEvery(abc, 4);
  assert.deepEqual(music(out).map(barsOn), [4, 3, 3, 3]);
  assert.match(out, /%%stretchlast 1\nK:C/);
});

test('a light final bar joins the previous line instead of standing alone', () => {
  const abc = 'X:1\nM:4/4\nL:1/16\nK:C\n' + Array(4).fill('CDEF GABc dcBA GFED |').join(' ') + ' C16 |]\n';
  assert.deepEqual(music(breakEvery(abc, 2)).map(barsOn), [2, 3]);
});

test('exact fits and single bars', () => {
  const four = 'X:1\nM:4/4\nL:1/4\nK:C\nC4 | C4 | C4 | C4 |]\n';
  assert.deepEqual(music(breakEvery(four, 2)).map(barsOn), [2, 2]);
  assert.deepEqual(music(breakEvery(four, 1)).map(barsOn), [1, 1, 1, 1]);
  assert.deepEqual(music(breakEvery(four, 5)).map(barsOn), [4]);
});

test('no line ever has fewer than half the bars of the longest line', () => {
  for (const id of ['sextuplets', 'long-tones-desc', 'scale-major', 'clarke-major', 'greensleeves', 'cantabile-eb']) {
    const { abc } = buildExercise(byId[id], { keyName: 'Eb' });
    for (const n of [1, 2, 3, 4, 5]) {
      const counts = music(breakEvery(abc, n)).map(barsOn);
      assert.ok(Math.max(...counts) <= n + 1, `${id} n=${n}: ${counts}`);
      assert.ok(Math.min(...counts) >= Math.max(...counts) / 2, `${id} n=${n}: ${counts}`);
    }
  }
  assert.ok(notesPerBar(buildExercise(byId.sextuplets, { keyName: 'C' }).abc) > 15);
});
