# CLAUDE.md

Guidance for Claude (and other contributors) working on Daily Brass Exercises.

## What this is

A static, no-build web app (vanilla ES modules plus a vendored abcjs) for guided daily
brass band practice at Grade 7–8 and beyond. It is served as-is by GitHub Pages from
`main` / root. Never add a build step, framework or bundler unless asked: the site must
keep working when served directly from the repository.

## Commands

```sh
npm test                      # node --test tests/*.test.mjs (no dependencies needed)
python3 -m http.server 8080   # run locally; ES modules do not load from file://
```

Run `npm test` before every commit. For UI changes, also check the app in a browser at
desktop size (1366×800), tablet size (1024×768) and phone-landscape size (about 844×390),
with no console errors.

## Architecture

- `js/theory.js`: keys, spelled notes (`{step, alt}`, where step = octave*7 + letter and
  C4 is step 28 / MIDI 60), and `Score`, the ABC writer. Lengths are in semiquavers
  (`L:1/16`). `Score` inserts bar lines and beat-grouping spaces, and handles accidentals
  per bar, including courtesy accidentals. It **throws** if a note crosses a bar line or
  the last bar is incomplete; fix the exercise, never the check.
- `js/exercises/*.js`: one file per practice area. Each exercise has `id`, `title`, `cat`,
  `level`, `source`, `instructions[]`, and either `abc` (a fixed ABC string) or
  `build(ctx)` returning a `Score`. Optional fields: `keyed` (follows the key of the day),
  `mode: 'minor'` (relative minor), `ladder`, `tempo` / `tempoRange`, `instruments`
  (low brass only) and `belowFloor`.
  `ctx` = `{ key, minor, settings: {floor, ceiling, rangeTop, ...}, level }`.
  Helpers live in `js/exercises/util.js` (`keyed`, `seq`, `upDown`, `arpDegrees`,
  `lipSlurScore`, `POSITIONS`, `PARTIAL`) and in `patternScale` in `scales.js`.
- `js/exercises/index.js`: the registry, `CATEGORIES`, `DEFAULT_SETTINGS` and `buildExercise`.
- `js/planner.js`: the daily plan (10 slots, each rotating through its pool) and the
  `KEY_CYCLE` key rotation. Range work comes every other day. Sessions belong to the
  player, not the calendar: `state.sessions` is an ordered list, and an unfinished session
  carries over until it is complete. A new session starts on the next practice day after
  completion, or at once through `startNextSession()`. Never key sessions by date.
- `js/ladder.js`: tempo ladders (a negative `step` means a breath-control ladder that
  slows down), level ladders (range), `recordCorrect` and `easeBack`. On a level ladder
  the player can choose any level up to the highest reached (`setLevel`, `prog.maxLevel`;
  older data falls back to `prog.level`). Playing correctly moves on from the level played.
- `js/player.js`: abcjs rendering (`responsive: 'resize'`), `setTiming` for events, and a
  cursor driven by `AudioContext.currentTime` (not timers).
- `js/audio.js`: Web Audio clicks, the demo voice and the drone. Everything is scheduled on
  the audio clock.
- `js/app.js`: hash-routed views (`#/`, `#/day/<i>`, `#/ex/<id>?key=`, `#/library`,
  `#/progress`, `#/settings`).
- `js/store.js`: localStorage under `dailyBrassExercises.v1` (schema version 2).
  `migrate()` upgrades older data. Keep old saved data loadable: add fields with
  defaults, and extend `migrate()` and its tests for any change of shape.
- `sw.js`: offline cache. **Add every new file to `FILES` and bump `CACHE`** when shipping
  changes.

## Musical rules

- All pitches are **written** treble-clef pitches. Concert pitch is applied only for the
  Listen demo and the drone, using `transpose` in `INSTRUMENTS` (`app.js`).
- Generated material must stay within `settings.floor` (default F♯3) and
  `settings.ceiling` (default C6). Range exercises use `settings.rangeTop` (default E6)
  instead. The tests build every exercise in all 12 keys and every ladder level to check
  this.
- Spell notes correctly for the key. Use `degree()` for diatonic notes, and `spell()` only
  for chromatic or fixed material.
- Tuplets other than triplets must be written with explicit `p:q:r`. In ABC a bare
  `(6` means six notes in the time of **two**, so sextuplets are written as `(6:4:6`.
  `tests/abc-timing.test.mjs` uses the real abcjs parser to check that every bar of every
  exercise lasts exactly one bar when played. Keep that test passing.
- The player re-flows the music with explicit line breaks (`breakEvery` /
  `notesPerBar` in `js/player.js`), so dense passages get fewer bars per line. Exercises
  should be written on a single line of ABC, with no hand-made line breaks.
- Write every bar so it is complete. Avoid anacruses: pad the first bar with rests, so the
  metronome clicks stay aligned with the bar lines.
- Content must be original, generated, or genuinely public domain (Arban 1864,
  Clarke 1912, Kopprasch, Bordogni, Concone, traditional tunes). Credit the source in
  `source`. Do not copy copyrighted methods or modern arrangements.
- Exercises should suit Grade 7–8 and beyond. Instructions should be practical, written
  in UK brass band terminology (crotchet, quaver, semiquaver, bar).

## Adding an exercise

1. Add the object to the right file in `js/exercises/`.
2. Add its id to a pool in `SLOTS` in `js/planner.js`, if it should appear in daily plans.
3. Run `npm test`, then check how it renders in the browser.

## Behaviour that must not regress

- The next daily exercise unlocks only after a **complete metronome run** (not the Listen
  demo) **and** a press of "Played it correctly".
- The player chooses the tempo. A tempo set with − / + is remembered per exercise
  (`rememberTempo`). On "Played it correctly", a tempo ladder continues one step on from the
  tempo actually played, never from a fixed suggestion.
- Days never skip: an unfinished day carries over.
- The player can **Skip** a daily exercise (after confirming). A skipped item counts as
  settled, so the next exercise unlocks and the day can complete, but its ladder does not
  move. It is queued in `state.retries` and comes back in the same slot in the next
  session (`applyRetries` in `planner.js`). Skipped range work waits for the next range
  day, so the every-other-day rest is kept. Playing a skipped item correctly later the
  same day removes it from the queue.
- The app is landscape-first: the player must fit phone-landscape screens without
  horizontal scrolling of the score, and the verdict buttons must stay visible.

## Git workflow

- **Never commit or push directly to `main`.** Put every change on a new branch (for
  example `claude/<short-topic>`), push the branch, and tell the owner its name so they can
  test it before merging.
- Only open a pull request when the owner asks for one. The owner does the merging into
  `main`.
- GitHub Pages serves the `gh-pages` branch, which `.github/workflows/pages.yml` rebuilds
  from all branches on every push (`.github/scripts/build-pages.sh`). `main` is the live
  site, and each other branch is a preview at `/preview/<branch-with-dashes>/`. After
  pushing a branch, give the owner its preview link. Nothing reaches the live site until
  it is merged.
- Never commit to `gh-pages` by hand: it is regenerated and force-pushed on every run.
- Previews keep their own copy of the saved data (`PREVIEW` in `js/store.js`). Do not
  remove this isolation.
