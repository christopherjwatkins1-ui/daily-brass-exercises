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

test('skipping lets the day finish, leaves the ladder alone and brings the exercise back', async () => {
  const { markSkipped, currentIndex } = await import('../js/planner.js');
  const { progressFor } = await import('../js/store.js');
  const s = load();
  s.sessions = [];
  s.retries = [];
  const day = today();
  const tech = day.items.findIndex((it) => it.slot === 'Technique');
  const techId = day.items[tech].id;
  const before = JSON.stringify(progressFor(techId));
  day.items.forEach((_, i) => i < tech && markDone(day, i));
  markSkipped(day, tech);
  assert.equal(currentIndex(day), tech + 1, 'the next exercise unlocks');
  assert.equal(JSON.stringify(progressFor(techId)), before, 'no ladder progress');
  day.items.forEach((it, i) => !it.done && !it.skipped && markDone(day, i));
  assert.ok(day.completedAt, 'a day with a skipped item still completes');
  day.completedAt = Date.now() - 86400000;
  const next = today();
  const back = next.items.find((it) => it.slot === 'Technique');
  assert.equal(back.id, techId, 'skipped exercise comes back in its slot');
  assert.ok(back.retry);
  assert.deepEqual(load().retries, []);
});

test('a skipped exercise played later the same day does not come back', async () => {
  const { markSkipped } = await import('../js/planner.js');
  const s = load();
  s.sessions = [];
  s.retries = [];
  const day = today();
  markSkipped(day, 0);
  assert.equal(load().retries.length, 1);
  markDone(day, 0);
  assert.equal(day.items[0].skipped, undefined);
  assert.deepEqual(load().retries, []);
});

test('a skipped range exercise waits for the next range day', async () => {
  const { markSkipped } = await import('../js/planner.js');
  const s = load();
  s.sessions = [];
  s.retries = [];
  const d0 = today(); // session 0 is a range day
  const f = d0.items.findIndex((it) => it.slot === 'Focus');
  const rangeId = d0.items[f].id;
  d0.items.forEach((_, i) => (i === f ? markSkipped(d0, i) : markDone(d0, i)));
  d0.completedAt = Date.now() - 86400000;
  const d1 = today();
  assert.notEqual(d1.items.find((it) => it.slot === 'Focus').id, rangeId, 'rest day keeps its intervals work');
  d1.items.forEach((_, i) => markDone(d1, i));
  d1.completedAt = Date.now() - 86400000;
  const d2 = today();
  assert.equal(d2.items.find((it) => it.slot === 'Focus').id, rangeId, 'back on the next range day');
});
