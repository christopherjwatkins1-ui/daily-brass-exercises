import test from 'node:test';
import assert from 'node:assert/strict';

// minimal localStorage for the store module
const mem = {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => (mem[k] = String(v)) };

const { migrate, load, todayKey } = await import('../js/store.js');
const { today, startNextSession, markDone } = await import('../js/planner.js');

test('an unfinished session carries over and is not skipped', () => {
  const day1 = today();
  assert.equal(day1.n, 0);
  // pretend it was started yesterday and left unfinished
  day1.createdAt = Date.now() - 86400000;
  assert.equal(today(), day1, 'still day 1 the next day');
  // finishing it today keeps showing it as complete until tomorrow
  day1.items.forEach((_, i) => markDone(day1, i));
  assert.equal(today().n, 0);
  // finished on an earlier day -> next practice day is day 2
  day1.completedAt = Date.now() - 86400000;
  const day2 = today();
  assert.equal(day2.n, 1);
  assert.notEqual(day2.key, day1.key);
  // asking to start early while unfinished returns the same session
  assert.equal(startNextSession(), day2);
  assert.equal(load().sessions.length, 2);
});

test('version 1 data is migrated without skipping an unfinished day', () => {
  const item = (done) => ({ id: 'breath-cycle', done });
  const v1 = {
    version: 1,
    settings: {},
    progress: { 'scale-major': { tempo: 88 } },
    days: {
      '2026-12-20': { n: 0, key: 'C', items: [item(false), item(false)], createdAt: 1 },
      '2026-12-21': { n: 1, key: 'F', items: [item(false), item(false)], createdAt: 2 },
    },
  };
  const m = migrate(v1);
  assert.equal(m.sessions.length, 1);
  assert.equal(m.sessions[0].key, 'C');
  assert.equal(m.sessions[0].n, 0);
  assert.equal(m.days, undefined);
  assert.equal(m.progress['scale-major'].tempo, 88);

  // a completed day is kept, and the unfinished day with progress becomes current
  const v1b = {
    days: {
      '2026-12-18': { n: 0, key: 'C', items: [item(true)], completedAt: 5 },
      '2026-12-19': { n: 1, key: 'F', items: [item(true), item(false)] },
      '2026-12-20': { n: 2, key: 'G', items: [item(false), item(false)] },
    },
  };
  const mb = migrate(v1b);
  assert.deepEqual(mb.sessions.map((s) => [s.n, s.key]), [[0, 'C'], [1, 'F']]);
  assert.ok(todayKey());
});
