import { CATEGORIES, EXERCISES, byId, buildExercise, currentTempo, tempoLimits, keyLabelFor } from './exercises/index.js';
import { majorKey, relativeMinor, tonicNote, midiOf, midiLabel, MAJOR_KEYS } from './theory.js';
import { load, save, progressFor, streak, resetAll, replaceAll, todayKey, PREVIEW } from './store.js';
import { today, startNextSession, currentIndex, markDone, markSkipped, settled, KEY_CYCLE } from './planner.js';
import { ladderStatus, recordCorrect, easeBack, rememberTempo } from './ladder.js';
import { Player } from './player.js';
import { startDrone } from './audio.js';
import { setLevel } from './ladder.js';

export const INSTRUMENTS = [
  { id: 'soprano', name: 'Soprano Cornet (E♭)', transpose: 3 },
  { id: 'cornet', name: 'Cornet (B♭)', transpose: -2 },
  { id: 'flugel', name: 'Flugelhorn (B♭)', transpose: -2 },
  { id: 'tenorhorn', name: 'Tenor Horn (E♭)', transpose: -9 },
  { id: 'baritone', name: 'Baritone (B♭, treble clef)', transpose: -14 },
  { id: 'euphonium', name: 'Euphonium (B♭, treble clef)', transpose: -14 },
  { id: 'trombone', name: 'Tenor Trombone (B♭, treble clef)', transpose: -14 },
  { id: 'ebbass', name: 'E♭ Bass (treble clef)', transpose: -21 },
  { id: 'bbbass', name: 'B♭ Bass (treble clef)', transpose: -26 },
];

const app = document.getElementById('app');
const catById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
let activePlayer = null;
let stopDrone = null;
let wakeLock = null;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const keyText = (name) => majorKey(name).label;
const keyPair = (name) => `${majorKey(name).label} / ${relativeMinor(majorKey(name)).label}`;

function toast(msg, action) {
  const el = document.getElementById('toast');
  el.innerHTML = `<span>${esc(msg)}</span>`;
  if (action) {
    const b = document.createElement('button');
    b.textContent = action.label;
    b.onclick = () => { action.run(); el.classList.remove('show'); };
    el.appendChild(b);
  }
  el.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), action ? 7000 : 4500);
}

function cleanupPlayer() {
  if (activePlayer) activePlayer.stop();
  activePlayer = null;
  if (stopDrone) stopDrone();
  stopDrone = null;
  releaseWakeLock();
  document.body.classList.remove('in-player');
}

async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator && !wakeLock) wakeLock = await navigator.wakeLock.request('screen');
  } catch (e) { /* not available */ }
}
function releaseWakeLock() {
  if (wakeLock) wakeLock.release().catch(() => {});
  wakeLock = null;
}

function ladderText(ex, prog) {
  const st = ladderStatus(ex, prog);
  const sym = ex.meterSymbol || '♩';
  if (st.type === 'tempo') {
    if (st.mastered) return `${sym} = ${st.current} · mastered`;
    if (st.atTarget) return `${sym} = ${st.current} · target ${st.target}`;
    return `${sym} = ${st.current} → ${st.target}${st.slower ? ' (slower)' : ''}`;
  }
  if (st.type === 'level') return st.mastered ? `${st.label} · mastered` : `${st.label} (level ${st.index + 1}/${st.count})`;
  return `${sym} = ${currentTempo(ex, prog)}`;
}

// Work out beat symbol (crotchet or dotted crotchet) once from the generated ABC
function annotateMeters() {
  for (const ex of EXERCISES) {
    try {
      const { abc } = buildExercise(ex, { keyName: 'C', settings: load().settings, state: {} });
      ex.meterSymbol = /M:(6|9|12)\/8/.test(abc) ? '♩.' : '♩';
    } catch (e) {
      ex.meterSymbol = '♩';
    }
  }
}

// ---------------------------------------------------------------- views

function viewToday() {
  const day = today();
  const cur = currentIndex(day);
  const done = day.items.filter((i) => i.done).length;
  const skipped = day.items.filter((i) => i.skipped && !i.done).length;
  const complete = day.items.every(settled);
  const st = streak();
  const started = new Date(day.createdAt || Date.now());
  const carried = !complete && todayKey(started) !== todayKey() ? started.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) : null;
  const items = day.items.map((it, i) => {
    const ex = byId[it.id];
    const prog = progressFor(it.id);
    const cat = catById[ex.cat];
    const state = it.done ? 'done' : it.skipped ? 'skipped' : i === cur ? 'current' : 'locked';
    const key = keyLabelFor(ex, day.key);
    return `<li class="item ${state}">
      <a ${state === 'locked' ? '' : `href="#/day/${i}"`} class="item-link">
        <span class="num">${it.done ? '✓' : it.skipped ? '⤼' : i + 1}</span>
        <span class="cat-icon" aria-hidden="true">${cat.icon}</span>
        <span class="item-main">
          <span class="item-title">${esc(ex.title)}</span>
          <span class="item-sub">${it.retry ? '↻ Back from last time · ' : ''}${esc(it.slot)}${key ? ' · ' + esc(key) : ''} · ${esc(ladderText(ex, prog))}</span>
        </span>
        <span class="item-state">${state === 'locked' ? '🔒' : state === 'current' ? '<span class="go">Start ▶</span>' : state === 'skipped' ? 'Skipped · try it' : 'Replay'}</span>
      </a></li>`;
  }).join('');
  app.innerHTML = `<section class="page today">
    <div class="today-head">
      <div>
        <h1>Day ${day.n + 1}</h1>
        <p class="muted">Key of the day: <strong>${esc(keyPair(day.key))}</strong></p>
      </div>
      <div class="stats">
        <div class="stat"><b>${done}/${day.items.length}</b><span>${skipped ? `today · ${skipped} skipped` : 'today'}</span></div>
        <div class="stat"><b>${st}🔥</b><span>day streak</span></div>
      </div>
    </div>
    <div class="bar"><div style="width:${(done / day.items.length) * 100}%"></div><div class="skip" style="width:${(skipped / day.items.length) * 100}%"></div></div>
    ${complete ? `<div class="banner success">🎉 Day ${day.n + 1} complete. ${skipped ? `${skipped === 1 ? 'The exercise you skipped comes' : `The ${skipped} exercises you skipped come`} back next time, and you can still try ${skipped === 1 ? 'it' : 'them'} today.` : 'Superb work!'} Rest the lips: Day ${day.n + 2} (new key, new exercises) will be waiting next time you practise.
        <div class="banner-actions"><button class="btn" id="start-next">Start Day ${day.n + 2} now</button></div></div>` :
      `<p class="hint">${carried ? `Carried over from ${esc(carried)}: your day only moves on when you finish it. ` : ''}Work through the exercises in order. Each one unlocks when you have played the previous one correctly, or skipped it.</p>`}
    <ol class="items">${items}</ol>
    ${complete ? '' : `<a class="btn primary big" href="#/day/${cur}">${done ? 'Continue' : 'Start'} Day ${day.n + 1} ▶</a>`}
  </section>`;
  const nextBtn = document.getElementById('start-next');
  if (nextBtn) nextBtn.onclick = () => { startNextSession(); viewToday(); };
}

function viewLibrary(params) {
  const s = load();
  const day = today();
  const keyName = params.get('key') || day.key;
  const keyOpts = KEY_CYCLE.map((k) => `<option value="${k}" ${k === keyName ? 'selected' : ''}>${esc(keyPair(k))}</option>`).join('');
  const groups = CATEGORIES.map((c) => {
    const list = EXERCISES.filter((e) => e.cat === c.id && (!e.instruments || e.instruments.includes(s.settings.instrument)));
    if (!list.length) return '';
    return `<details class="cat" open><summary><span>${c.icon}</span> ${esc(c.name)} <small>${list.length}</small></summary><ul>
      ${list.map((e) => {
        const prog = progressFor(e.id);
        return `<li><a href="#/ex/${e.id}?key=${keyName}"><span class="item-title">${esc(e.title)}${prog.mastered ? ' <span class="badge">mastered</span>' : ''}</span>
        <span class="item-sub">${esc(e.level)}${e.keyed ? ' · ' + esc(keyLabelFor(e, keyName)) : ''} · ${esc(ladderText(e, prog))}</span></a></li>`;
      }).join('')}
    </ul></details>`;
  }).join('');
  app.innerHTML = `<section class="page library">
    <div class="lib-head"><h1>Library</h1>
      <label>Key for key-based exercises <select id="lib-key">${keyOpts}</select></label></div>
    <p class="hint">Free practice: play anything, in any key. Mastering an exercise here also moves its tempo ladder on.</p>
    ${groups}
  </section>`;
  document.getElementById('lib-key').onchange = (e) => (location.hash = `#/library?key=${e.target.value}`);
}

function viewProgress() {
  const s = load();
  const days = [...s.sessions].reverse();
  const completed = days.filter((d) => d.completedAt).length;
  const rows = EXERCISES.filter((e) => e.ladder).map((e) => {
    const prog = progressFor(e.id);
    const st = ladderStatus(e, prog);
    return `<tr><td>${catById[e.cat].icon} ${esc(e.title)}</td><td>${esc(ladderText(e, prog))}</td>
      <td><div class="mini-bar"><div style="width:${st.mastered ? 100 : Math.round(st.pct * 100)}%"></div></div></td><td>${prog.correct || 0}</td></tr>`;
  }).join('');
  const sk = (d) => d.items.filter((i) => i.skipped && !i.done).length;
  const hist = days.slice(0, 14).map((d) => {
    const n = d.items.filter((i) => i.done).length;
    return `<li><span>${todayKey(new Date(d.completedAt || d.createdAt))}</span><span>Day ${d.n + 1} · ${esc(keyText(d.key))}</span><span>${d.completedAt ? `✓ complete${sk(d) ? ` · ${sk(d)} skipped` : ''}` : `${n}/${d.items.length}`}</span></li>`;
  }).join('');
  app.innerHTML = `<section class="page progress">
    <h1>Progress</h1>
    <div class="stats row">
      <div class="stat"><b>${completed}</b><span>sessions completed</span></div>
      <div class="stat"><b>${streak()}🔥</b><span>day streak</span></div>
      <div class="stat"><b>${EXERCISES.filter((e) => progressFor(e.id).mastered).length}/${EXERCISES.filter((e) => e.ladder).length}</b><span>ladders mastered</span></div>
    </div>
    <h2>Recent days</h2><ul class="history">${hist || '<li class="muted">No sessions yet.</li>'}</ul>
    <h2>Ladders</h2>
    <div class="table-wrap"><table><thead><tr><th>Exercise</th><th>Current</th><th>Progress</th><th>✓</th></tr></thead><tbody>${rows}</tbody></table></div>
  </section>`;
}

function viewSettings() {
  const s = load().settings;
  const noteOpts = (from, to, val) => {
    let o = '';
    for (let m = from; m <= to; m++) o += `<option value="${m}" ${m === val ? 'selected' : ''}>${midiLabel(m)}</option>`;
    return o;
  };
  app.innerHTML = `<section class="page settings">
    <h1>Settings</h1>
    <form id="settings">
      <label>Instrument <select name="instrument">${INSTRUMENTS.map((i) => `<option value="${i.id}" ${i.id === s.instrument ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</select>
        <small>Used for the "Listen" demo and drone (sounding pitch). The music is always written in treble clef.</small></label>
      <label>Highest note for scales &amp; technique (written) <select name="ceiling">${noteOpts(77, 89, s.ceiling)}</select>
        <small>Scales go to two octaves where this allows, otherwise to the twelfth or an octave.</small></label>
      <label>Range goal for range builders (written) <select name="rangeTop">${noteOpts(79, 93, s.rangeTop)}</select></label>
      <label>Lowest note (written) <select name="floor">${noteOpts(52, 58, s.floor)}</select></label>
      <label>Count-in <select name="countInBars">${[0, 1, 2].map((n) => `<option value="${n}" ${n === s.countInBars ? 'selected' : ''}>${n} bar${n === 1 ? '' : 's'}</option>`).join('')}</select></label>
      <label>Click volume <input type="range" name="clickVolume" min="0.1" max="1" step="0.05" value="${s.clickVolume}"></label>
      <label class="check"><input type="checkbox" name="accent" ${s.accent ? 'checked' : ''}> Accent the first beat of each bar</label>
      <label class="check"><input type="checkbox" name="subdivide" ${s.subdivide ? 'checked' : ''}> Subdivide the click by default</label>
    </form>
    <h2>Your data</h2>
    <p class="muted">Progress is stored on this device only.</p>
    <div class="row-btns">
      <button class="btn" id="export">Export progress</button>
      <label class="btn">Import progress<input type="file" id="import" accept="application/json" hidden></label>
      <button class="btn danger" id="reset">Reset all progress</button>
    </div>
    <h2>About</h2>
    <p class="muted">Exercises are original arrangements and generated studies after public-domain methods: J.B. Arban's <em>Complete Conservatory Method</em> (1864), H.L. Clarke's <em>Technical Studies</em> (1912), and the vocalises of Bordogni and Concone, plus traditional melodies. Notation by <a href="https://www.abcjs.net" target="_blank" rel="noopener">abcjs</a>.</p>
  </section>`;
  const form = document.getElementById('settings');
  form.onchange = () => {
    const f = new FormData(form);
    const st = load().settings;
    st.instrument = f.get('instrument');
    ['ceiling', 'rangeTop', 'floor', 'countInBars'].forEach((k) => (st[k] = Number(f.get(k))));
    st.clickVolume = Number(f.get('clickVolume'));
    st.accent = f.get('accent') === 'on';
    st.subdivide = f.get('subdivide') === 'on';
    save();
    toast('Settings saved');
  };
  document.getElementById('export').onclick = () => {
    const blob = new Blob([JSON.stringify(load(), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `daily-brass-progress-${todayKey()}.json`;
    a.click();
  };
  document.getElementById('import').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || typeof data !== 'object' || !(data.days || data.sessions)) throw new Error('bad file');
      replaceAll(data);
      toast('Progress imported');
      viewSettings();
    } catch (err) {
      toast('That file could not be read as Daily Brass progress.');
    }
  };
  document.getElementById('reset').onclick = () => {
    if (confirm('Reset all progress, tempo ladders and history? This cannot be undone.')) {
      resetAll();
      toast('Progress reset');
      viewSettings();
    }
  };
}

// ---------------------------------------------------------------- player view

function viewPlayer({ ex, keyName, dayIndex = null }) {
  const s = load();
  const settings = s.settings;
  const prog = progressFor(ex.id);
  const day = dayIndex !== null ? today() : null;
  const inst = INSTRUMENTS.find((i) => i.id === settings.instrument) || INSTRUMENTS[1];
  const keyLabel = keyLabelFor(ex, keyName);
  let bpm = currentTempo(ex, prog);
  const [tMin, tMax] = tempoLimits(ex);
  const opts = { loop: false, subdivide: settings.subdivide, drone: false };
  let runOk = false; // completed a full metronome run
  let lastRunBpm = null;
  let notYetCount = 0;
  const alreadyDone = day ? settled(day.items[dayIndex]) : false;

  document.body.classList.add('in-player');
  const sub = day ? `Day ${day.n + 1} · ${dayIndex + 1} of ${day.items.length}` : 'Free practice';
  app.innerHTML = `<section class="player">
    <div class="pbar">
      <a class="icon-btn" href="${day ? '#/' : '#/library?key=' + keyName}" aria-label="Back">←</a>
      <div class="ptitle"><div class="t">${catById[ex.cat].icon} ${esc(ex.title)}</div>
        <div class="sub">${esc(sub)}${keyLabel ? ' · ' + esc(keyLabel) : ''} · <span id="ladder">${esc(ladderText(ex, prog))}</span></div></div>
      <button class="icon-btn" id="info-btn" aria-label="Instructions">ⓘ</button>
    </div>
    <div class="score-wrap" id="scroller"><div class="score" id="paper"></div><div class="countin" id="countin"></div></div>
    <div class="controls">
      <div class="grp">
        <button class="btn primary" id="play">▶ Play</button>
        <div class="tempo"><button class="btn" id="slower" aria-label="Slower">−</button><span id="bpm"></span><button class="btn" id="faster" aria-label="Faster">+</button></div>
        ${ex.ladder && ex.ladder.type === 'level' ? '<div class="tempo level" title="Choose a level, up to the highest you have reached"><button class="btn" id="lvdown" aria-label="Lower level">−</button><span id="lvl"></span><button class="btn" id="lvup" aria-label="Higher level">+</button></div>' : ''}
        <button class="btn toggle" id="listen" title="Hear a demonstration (does not count as your play-through)">🔊<span class="lbl"> Listen</span></button>
        <button class="btn toggle" id="loop" title="Repeat continuously">⟲<span class="lbl"> Loop</span></button>
        <button class="btn toggle ${opts.subdivide ? 'on' : ''}" id="subdiv" title="Click on subdivisions">⋯<span class="lbl"> Sub</span></button>
        ${ex.keyed ? '<button class="btn toggle" id="drone" title="Tonic drone at concert pitch">◉<span class="lbl"> Drone</span></button>' : ''}
      </div>
      <div class="grp verdict">
        ${day && !settled(day.items[dayIndex]) ? '<button class="btn" id="skip" title="Skip for today: no progress on this exercise, and it comes back next time">⤼<span class="lbl"> Skip</span><span class="lbl-short"> Skip</span></button>' : ''}
        <button class="btn" id="notyet" title="Not yet: go again">↺<span class="lbl"> Not yet</span></button>
        <button class="btn success" id="correct" disabled title="Play it through with the metronome first">✓ <span class="lbl">Played it correctly</span><span class="lbl-short">Correct</span></button>
        ${day ? `<button class="btn primary" id="next" ${alreadyDone ? '' : 'hidden'}>Next →</button>` : ''}
      </div>
    </div>
    <aside class="info-panel" id="info" hidden>
      <button class="icon-btn close" id="info-close" aria-label="Close">✕</button>
      <h2>${esc(ex.title)}</h2>
      <p class="muted">${esc(ex.level)} · ${esc(catById[ex.cat].name)}</p>
      <ul>${ex.instructions.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
      ${ex.ladder ? `<p class="ladder-note">${ex.ladder.type === 'tempo'
        ? `Tempo ladder: starts at ${ex.meterSymbol} = ${ex.ladder.start} and moves ${ex.ladder.step > 0 ? 'up' : 'down'} by ${Math.abs(ex.ladder.step)} each time you master it, until ${ex.meterSymbol} = ${ex.ladder.target}.`
        : 'Level ladder: each time you master it, it moves up a level. Use Lv − / + to go back to an easier level, or up again to the highest level you have reached.'}</p>` : ''}
      <p class="source">Source: ${esc(ex.source)}</p>
    </aside>
  </section>`;

  const $ = (id) => document.getElementById(id);
  const updateBpm = () => ($('bpm').textContent = `${ex.meterSymbol} = ${bpm}`);
  updateBpm();

  let { abc } = buildExercise(ex, { keyName, settings, state: prog });
  const updateLevel = () => {
    if (!$('lvl')) return;
    const st = ladderStatus(ex, prog);
    $('lvl').textContent = `Lv ${st.index + 1}/${st.count}`;
    $('lvdown').disabled = st.index === 0;
    $('lvup').disabled = st.index >= st.max;
    $('lvup').title = st.index >= st.max ? 'Higher levels unlock when you play this level correctly' : '';
  };
  updateLevel();
  const player = new Player({
    scroller: $('scroller'),
    paper: $('paper'),
    onState: (playing) => {
      $('play').textContent = playing ? '■ Stop' : '▶ Play';
      $('play').classList.toggle('stop', playing);
      $('listen').classList.toggle('on', playing && player.opts && player.opts.demo);
      if (playing) requestWakeLock(); else releaseWakeLock();
    },
    onCountIn: (n) => {
      const el = $('countin');
      if (!el) return;
      el.textContent = n || '';
      el.classList.toggle('show', !!n);
    },
    onComplete: ({ bpm: played, demo }) => {
      if (demo) return;
      prog.plays = (prog.plays || 0) + 1;
      save();
      runOk = true;
      lastRunBpm = played;
      $('correct').disabled = false;
      $('correct').title = '';
      $('correct').classList.add('pulse');
    },
  });
  activePlayer = player;
  player.render(abc);
  if (player.warnings.length) console.warn('abcjs warnings', ex.id, player.warnings);

  const start = (demo) => {
    if (player.playing) {
      const wasDemo = player.opts.demo;
      player.stop();
      if (wasDemo === demo) return;
    }
    player.play({
      bpm,
      countInBars: settings.countInBars,
      subdivide: opts.subdivide,
      clickVolume: settings.clickVolume,
      accent: settings.accent,
      demo,
      transpose: inst.transpose,
      loop: opts.loop,
    });
  };
  $('play').onclick = () => start(false);
  $('listen').onclick = () => start(true);
  const setTempo = (v) => {
    bpm = Math.max(tMin, Math.min(tMax, v));
    updateBpm();
    // remember the player's chosen tempo for this exercise
    rememberTempo(ex, prog, bpm);
    save();
    $('ladder').textContent = ladderText(ex, prog);
    if (player.playing) start(player.opts.demo);
  };
  const chooseLevel = (delta) => {
    const st = ladderStatus(ex, prog);
    if (setLevel(ex, prog, st.index + delta) === st.index) return;
    save();
    player.stop();
    runOk = false;
    $('correct').disabled = true;
    $('correct').classList.remove('pulse');
    abc = buildExercise(ex, { keyName, settings, state: prog }).abc;
    player.render(abc);
    $('ladder').textContent = ladderText(ex, prog);
    updateLevel();
  };
  if ($('lvdown')) {
    $('lvdown').onclick = () => chooseLevel(-1);
    $('lvup').onclick = () => chooseLevel(1);
  }
  $('slower').onclick = () => setTempo(bpm - 2);
  $('faster').onclick = () => setTempo(bpm + 2);
  $('loop').onclick = () => { opts.loop = !opts.loop; $('loop').classList.toggle('on', opts.loop); };
  $('subdiv').onclick = () => { opts.subdivide = !opts.subdivide; $('subdiv').classList.toggle('on', opts.subdivide); };
  if ($('drone')) {
    $('drone').onclick = () => {
      if (stopDrone) { stopDrone(); stopDrone = null; $('drone').classList.remove('on'); return; }
      const k = ex.mode === 'minor' ? relativeMinor(majorKey(keyName)) : majorKey(keyName);
      let m = midiOf(tonicNote(k, settings.floor)) + inst.transpose;
      while (m > 57) m -= 12;
      while (m < 45) m += 12;
      stopDrone = startDrone(m);
      $('drone').classList.add('on');
    };
  }
  $('info-btn').onclick = () => ($('info').hidden = !$('info').hidden);
  $('info-close').onclick = () => ($('info').hidden = true);

  $('notyet').onclick = () => {
    player.stop();
    notYetCount++;
    runOk = false;
    $('correct').disabled = true;
    $('correct').classList.remove('pulse');
    const st = ladderStatus(ex, prog);
    if (notYetCount >= 2 && ex.ladder && !(st.type === 'tempo' && st.current === st.start) && !(st.type === 'level' && st.index === 0)) {
      toast('Keep going. Slow, correct practice builds fast playing.', {
        label: 'Ease back a step',
        run: () => {
          const msg = easeBack(ex, prog);
          save();
          if (msg) { viewPlayer({ ex, keyName, dayIndex }); toast(msg); }
        },
      });
    } else {
      toast('No problem. Go again, and take it slower with − if you need to.');
    }
  };

  $('correct').onclick = () => {
    if (!runOk) return;
    player.stop();
    const res = recordCorrect(ex, prog, lastRunBpm);
    save();
    $('ladder').textContent = ladderText(ex, prog);
    if (day) {
      markDone(day, dayIndex);
      if ($('skip')) $('skip').remove();
      const nextBtn = $('next');
      nextBtn.hidden = false;
      nextBtn.focus();
    }
    runOk = false;
    $('correct').disabled = true;
    $('correct').classList.remove('pulse');
    toast(res.message);
    // If the ladder moved, re-render at the new tempo / level so they can try it straight away.
    if (res.advanced) {
      bpm = currentTempo(ex, prog);
      updateBpm();
      if (ex.ladder.type === 'level') {
        abc = buildExercise(ex, { keyName, settings, state: prog }).abc;
        player.render(abc);
        updateLevel();
      }
    }
  };
  const goNext = () => {
    const d = today();
    const nxt = currentIndex(d);
    location.hash = nxt >= d.items.length ? '#/' : `#/day/${nxt}`;
  };
  if ($('skip')) {
    $('skip').onclick = () => {
      player.stop();
      if (!confirm(`Skip ${ex.title} for today?\n\nIts ${ex.ladder ? 'ladder stays where it is' : 'progress stays as it is'}, and it comes back in your next session.`)) return;
      markSkipped(day, dayIndex);
      toast(`Skipped. ${ex.title} comes back next time.`);
      goNext();
    };
  }
  if ($('next')) {
    $('next').onclick = () => {
      player.stop();
      const d = today();
      const nxt = currentIndex(d);
      location.hash = nxt >= d.items.length ? '#/' : `#/day/${nxt}`;
    };
  }

  // Re-layout on resize / rotation (when not playing)
  let rt;
  player.onResize = () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (!player.playing && activePlayer === player) player.render(abc); }, 250);
  };
}

window.addEventListener('resize', () => activePlayer && activePlayer.onResize && activePlayer.onResize());

// ---------------------------------------------------------------- router

function route() {
  cleanupPlayer();
  const [path, query] = location.hash.replace(/^#/, '').split('?');
  const params = new URLSearchParams(query || '');
  const parts = (path || '/').split('/').filter(Boolean);
  document.querySelectorAll('.topbar nav a').forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#/' + (parts[0] || '')));
  window.scrollTo(0, 0);
  if (parts[0] === 'day') {
    const day = today();
    const i = Number(parts[1]);
    const cur = currentIndex(day);
    if (!(i >= 0 && i < day.items.length) || i > cur) {
      location.hash = cur < day.items.length ? `#/day/${cur}` : '#/';
      return;
    }
    return viewPlayer({ ex: byId[day.items[i].id], keyName: day.key, dayIndex: i });
  }
  if (parts[0] === 'ex' && byId[parts[1]]) {
    const keyName = MAJOR_KEYS.some((k) => k.name === params.get('key')) ? params.get('key') : today().key;
    return viewPlayer({ ex: byId[parts[1]], keyName });
  }
  if (parts[0] === 'library') return viewLibrary(params);
  if (parts[0] === 'progress') return viewProgress();
  if (parts[0] === 'settings') return viewSettings();
  return viewToday();
}

// Portrait hint (dismissible)
const hint = document.getElementById('rotate-hint');
document.getElementById('rotate-dismiss').onclick = () => {
  sessionStorage.setItem('rotateDismissed', '1');
  hint.classList.add('dismissed');
};
if (sessionStorage.getItem('rotateDismissed')) hint.classList.add('dismissed');

if (PREVIEW) {
  const tag = document.createElement('a');
  tag.id = 'preview-tag';
  tag.href = '../';
  tag.title = 'Branch preview: progress here is separate from the live app. Tap to see all previews.';
  tag.textContent = `PREVIEW · ${PREVIEW}`;
  document.body.appendChild(tag);
}

annotateMeters();
window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
