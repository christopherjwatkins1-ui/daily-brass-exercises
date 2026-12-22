// Renders an exercise with abcjs and plays it: metronome clicks, optional demo
// tones and a cursor that follows the music, all driven by the audio clock.
import * as audio from './audio.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

export class Player {
  constructor({ scroller, paper, onState, onCountIn, onComplete }) {
    this.scroller = scroller;
    this.paper = paper;
    this.onState = onState || (() => {});
    this.onCountIn = onCountIn || (() => {});
    this.onComplete = onComplete || (() => {});
    this.playing = false;
    this.raf = null;
    this.highlighted = [];
  }

  render(abc) {
    this.stop();
    this.abc = abc;
    const width = this.paper.clientWidth || 800;
    const scale = width < 640 ? 0.7 : width < 900 ? 0.8 : width < 1200 ? 0.95 : 1.1;
    const staffwidth = Math.max(280, width / scale - 40);
    const result = window.ABCJS.renderAbc(this.paper, abc, {
      add_classes: true,
      responsive: 'resize',
      scale,
      staffwidth,
      paddingtop: 6,
      paddingbottom: 16,
      paddingleft: 12,
      paddingright: 12,
      wrap: { minSpacing: 1.7, maxSpacing: 2.8, preferredMeasuresPerLine: width < 640 ? 3 : 4 },
      format: { annotationfont: 'Helvetica 11', vocalfont: 'Helvetica 11' },
    });
    this.visualObj = result[0];
    this.warnings = this.visualObj.warnings || [];
    this.beatsPerBar = this.visualObj.getBeatsPerMeasure();
    const meter = this.visualObj.getMeterFraction();
    this.compound = meter.den === 8 && meter.num % 3 === 0 && meter.num > 3;
    try {
      // fills in midiPitches on each note, used for demo playback
      this.visualObj.setUpAudio({});
    } catch (e) {
      /* demo playback unavailable */
    }
    this.svg = this.paper.querySelector('svg');
    this.cursor = document.createElementNS(SVG_NS, 'line');
    this.cursor.setAttribute('class', 'abcjs-cursor');
    this.cursor.setAttribute('x1', 0);
    this.cursor.setAttribute('x2', 0);
    this.cursor.setAttribute('y1', 0);
    this.cursor.setAttribute('y2', 0);
    this.svg.appendChild(this.cursor);
    this.prepare(60);
    this.moveCursor(0, false);
  }

  /** Compute note timings for a tempo (in beats per minute, beat as abcjs defines it). */
  prepare(bpm) {
    this.bpm = bpm;
    const evs = this.visualObj.setTiming(bpm, 0);
    const end = evs[evs.length - 1];
    this.totalMs = end.milliseconds;
    this.events = evs.filter((e) => e.type === 'event');
    this.visible = this.events.filter((e) => e.left !== null && e.left !== undefined);
    this.msPerMeasure = this.visualObj.millisecondsPerMeasure(bpm);
    this.wholeNoteSec = this.msPerMeasure / 1000 / this.visualObj.getBarLength();
  }

  play({ bpm, countInBars = 1, subdivide = false, clickVolume = 0.8, accent = true, metronome = true, demo = false, transpose = 0, loop = false }) {
    this.stop();
    const c = audio.audioContext();
    this.prepare(bpm);
    this.opts = { bpm, subdivide, clickVolume, accent, metronome, demo, transpose, loop };
    this.bus = audio.createBus(1);
    this.beatSec = 60 / bpm;
    const start = c.currentTime + 0.15;
    const countBeats = Math.round(countInBars * this.beatsPerBar);
    for (let i = 0; i < countBeats; i++) {
      audio.click(this.bus, start + i * this.beatSec, i % this.beatsPerBar === 0 ? 'accent' : 'count', clickVolume);
    }
    this.countStart = start;
    this.t0 = start + countBeats * this.beatSec;
    this.nextScheduled = false;
    this.schedulePass(this.t0);
    this.playing = true;
    this.completed = false;
    this.lastLineTop = null;
    this.scroller.scrollTop = 0;
    this.onState(true);
    const tick = () => {
      if (!this.playing) return;
      this.frame();
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }

  schedulePass(t0) {
    const { metronome, subdivide, clickVolume, accent, demo, transpose } = this.opts;
    const totalBeats = Math.round(this.totalMs / 1000 / this.beatSec);
    if (metronome) {
      for (let b = 0; b < totalBeats; b++) {
        const t = t0 + b * this.beatSec;
        audio.click(this.bus, t, accent && b % this.beatsPerBar === 0 ? 'accent' : 'beat', clickVolume);
        if (subdivide) {
          const parts = this.compound ? 3 : 2;
          for (let p = 1; p < parts; p++) audio.click(this.bus, t + (p * this.beatSec) / parts, 'sub', clickVolume);
        }
      }
    }
    if (demo) {
      for (const ev of this.events) {
        if (!ev.midiPitches) continue;
        for (const p of ev.midiPitches) {
          const dur = (p.duration || 0.25) * this.wholeNoteSec;
          audio.tone(this.bus, t0 + ev.milliseconds / 1000, p.pitch + transpose, dur);
        }
      }
    }
  }

  frame() {
    const c = audio.audioContext();
    const now = c.currentTime - audio.outputLatency();
    let t = (now - this.t0) * 1000;
    if (t < 0) {
      const beat = Math.floor((now - this.countStart) / this.beatSec);
      this.onCountIn(beat >= 0 ? (beat % this.beatsPerBar) + 1 : null);
      return;
    }
    this.onCountIn(null);
    const passEnd = this.t0 + this.totalMs / 1000;
    if (this.opts.loop && !this.nextScheduled && c.currentTime > passEnd - 1.0) {
      // schedule the next repetition seamlessly
      this.schedulePass(passEnd);
      this.nextScheduled = true;
    }
    if (t >= this.totalMs) {
      if (!this.completed) {
        this.completed = true;
        this.onComplete({ bpm: this.opts.bpm, demo: this.opts.demo });
      }
      if (this.opts.loop) {
        this.t0 += this.totalMs / 1000;
        this.nextScheduled = false;
        this.lastLineTop = null;
        this.scroller.scrollTop = 0;
        t = (now - this.t0) * 1000;
        this.completed = false;
      } else {
        this.stop();
        return;
      }
    }
    this.moveCursor(t);
  }

  moveCursor(t, highlight = true) {
    const vis = this.visible;
    if (!vis || !vis.length) return;
    let i = vis.length - 1;
    for (let k = 0; k < vis.length; k++) {
      if (vis[k].milliseconds > t) {
        i = Math.max(0, k - 1);
        break;
      }
    }
    const ev = vis[i];
    const next = vis[i + 1];
    const endMs = next ? next.milliseconds : this.totalMs;
    const endX = ev.endX !== undefined ? ev.endX : ev.left + ev.width;
    const frac = Math.max(0, Math.min(1, (t - ev.milliseconds) / Math.max(1, endMs - ev.milliseconds)));
    const x = ev.left + (endX - ev.left) * frac * 0.85;
    this.cursor.setAttribute('x1', x);
    this.cursor.setAttribute('x2', x);
    this.cursor.setAttribute('y1', ev.top - 4);
    this.cursor.setAttribute('y2', ev.top + ev.height + 4);
    if (!highlight) return;
    if (this.currentEv !== ev) {
      this.currentEv = ev;
      this.highlighted.forEach((el) => el.classList.remove('abcjs-hl'));
      this.highlighted = [];
      (ev.elements || []).forEach((set) => (set || []).forEach((el) => { el.classList.add('abcjs-hl'); this.highlighted.push(el); }));
      if (ev.top !== this.lastLineTop) {
        this.lastLineTop = ev.top;
        this.scrollToCursor();
      }
    }
  }

  scrollToCursor() {
    const box = this.cursor.getBoundingClientRect();
    const sc = this.scroller.getBoundingClientRect();
    const margin = sc.height * 0.15;
    if (box.bottom > sc.bottom - margin / 2 || box.top < sc.top) {
      this.scroller.scrollTo({ top: this.scroller.scrollTop + (box.top - sc.top) - margin, behavior: 'smooth' });
    }
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    if (this.bus) this.bus.stop();
    this.bus = null;
    const was = this.playing;
    this.playing = false;
    this.highlighted.forEach((el) => el.classList.remove('abcjs-hl'));
    this.highlighted = [];
    this.currentEv = null;
    this.onCountIn(null);
    if (this.cursor) this.moveCursor(0, false);
    if (was) this.onState(false);
  }
}
