# Daily Brass Exercises

A guided daily practice app for advanced brass band players (Grade 7–8 and beyond).
Every exercise is shown in treble clef with a built-in metronome and a cursor that
follows the music. Each day's session works on several techniques in a new key, and
the next exercise unlocks only when you say you have played the current one correctly.

Works in any modern browser on phone, tablet or desktop. It is designed for
**landscape** (more music on screen) and can be installed to the home screen. It also
works offline once it has been opened.

## What a daily session contains

About 10 exercises, in this order (35–45 minutes):

| Slot | Rotates through |
|---|---|
| Breathing | Breathing cycle (in 4 / out 8 … out 16) |
| Tone | Descending and expanding long tones, messa di voce, soft (pp) entries |
| Flexibility | Two- and three-note slurs, arpeggio slurs, triplet and semiquaver flexibility, octave slurs, lip trills |
| Scales | Major scale, thirds, groups of four, triplets, triads through the scale, chromatic |
| Minor & arpeggios | Harmonic and melodic minor, major and minor arpeggios, dominant and diminished 7ths |
| Technique | Clarke-style chromatic and scale-fragment studies, broken thirds, turn figures, sextuplets, chord-progression study |
| Articulation | Single, double and triple tonguing, staccato, mixed slur/tongue patterns, styles |
| Focus | Range building **every other day** (so the lips can recover); intervals and ornaments on the days between |
| Lyrical | Amazing Grace, Greensleeves, Bordogni- and Concone-style cantabiles, long-phrase builder |
| Warm-down | Low register descent, soft low arpeggios |

The **key of the day** rotates through all 12 major keys and their relative minors.
Key-based exercises are generated in that key. Scales go to two octaves where your
written range allows, otherwise to the twelfth or an octave.

## Progression rules

* **Gated:** the next exercise unlocks only after you have played the current one all the
  way through with the metronome *and* pressed **Played it correctly**. **Not yet** lets
  you go again.
* **Your days, not the calendar's:** days are numbered per player. An unfinished day carries
  over, however long you are away, until you finish it. After you complete a day, the next
  one starts the next time you practise. You can also start it straight away.
* **Your tempo:** set any comfortable tempo with − / +, and the app remembers it for that
  exercise.
* **Tempo ladders:** technical exercises suggest a slow start. When you press **Played it
  correctly**, the ladder continues one step on from the tempo you actually played (faster
  or slower than suggested), until you reach the target tempo.
* **Breath-control ladders:** for the lyrical studies and the long-phrase builder, the
  tempo gets *slower* as you master it, so the phrases get longer.
* **Range ladders:** each time you master a range builder, its top note moves up one
  semitone (or one harmonic), up to the range goal set in Settings.
* After two **Not yet** presses you are offered **Ease back a step**.

## Player features

* Notation rendered with [abcjs](https://www.abcjs.net), highlighted note and moving cursor,
  and the score scrolls automatically.
* Metronome with a count-in, accented downbeats, optional subdivision clicks and loop.
* **Listen**: a demonstration at sounding pitch for your instrument.
* **Drone**: a tonic drone at concert pitch for intonation work.
* The screen stays awake while you play (where the browser supports it).
* Instructions and the public-domain source for every exercise (the ⓘ button).

## Settings

Instrument (soprano, cornet, flugel, tenor horn, baritone, euphonium, trombone,
E♭ and B♭ bass, all treble clef), highest written note for scales and technique, range
goal, lowest note, count-in, click volume and accents. Pedal-tone work is added
automatically for low brass. Progress is stored on the device and can be exported or
imported as JSON.

## Sources

All material is original, generated, or traditional, and is written *after* public-domain
methods:

* J.B. Arban, *Complete Conservatory Method for Trumpet (Cornet)* (1864): scales, intervals,
  slurs, tonguing, ornaments
* H.L. Clarke, *Technical Studies for the Cornet* (1912): chromatic and scale-fragment
  studies
* C. Kopprasch, *60 Studies* (c.1830): arpeggio and chord study
* M. Bordogni and G. Concone vocalises (c.1830–1840): lyrical studies (original melodies
  written in their style)
* Traditional melodies: *Amazing Grace* (New Britain), *Greensleeves*

## Running it

It is a static site with no build step. Serve the folder over HTTP (ES modules don't
load from `file://`):

```sh
python3 -m http.server 8080   # then open http://localhost:8080
```

### Live site and branch previews

The workflow `.github/workflows/pages.yml` rebuilds the `gh-pages` branch whenever any branch
is pushed or deleted:

* `main` is the live app: `https://<owner>.github.io/daily-brass-exercises/`
* every other branch is a preview at `…/daily-brass-exercises/preview/<branch-name>/`
  (slashes in the name become dashes). There is a list of previews at `…/preview/`.

GitHub Pages must be set to *Settings → Pages → Deploy from a branch → `gh-pages` / root*.

A preview starts from a copy of your real progress, but anything you do in it is saved
separately, so testing a branch never changes the live app's data. A red **PREVIEW** label
shows when you are in one. Deleting a branch removes its preview at the next rebuild.

## Development

```sh
npm test   # builds every exercise in all 12 keys and checks range, bar lengths, ladders and daily plans
```

Project layout:

```
index.html, css/app.css        UI shell and styles
js/app.js                      views and routing (Today, player, Library, Progress, Settings)
js/player.js                   abcjs rendering, cursor, scheduling
js/audio.js                    metronome, demo voice, drone (Web Audio)
js/theory.js                   keys, spelled notes and the ABC writer
js/exercises/*.js              the exercise library, one file per area
js/planner.js                  daily plan and key rotation
js/ladder.js                   tempo, range and breath-control ladders
sw.js, manifest.webmanifest    offline support and home-screen install
```

To add an exercise, add an object to the right file in `js/exercises/`. Give it either an
`abc` string or a `build(ctx)` function returning a `Score`, then add its id to a pool in
`js/planner.js`. The tests will check it in every key.

## Licence

MIT for the app code. abcjs is MIT-licensed (see `js/vendor/LICENSE.md`).
