// Web Audio: metronome clicks, a simple brass-like demo voice and a drone.
// Everything is scheduled on the AudioContext clock for sample-accurate timing.

let ctx = null;
let master = null;

export function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
    master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Output latency estimate in seconds (used to align the cursor with what is heard). */
export function outputLatency() {
  if (!ctx) return 0;
  return (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
}

/** A bus that can be cut instantly when playback stops. */
export function createBus(volume = 1) {
  const c = audioContext();
  const g = c.createGain();
  g.gain.value = volume;
  g.connect(master);
  return {
    node: g,
    stop() {
      try {
        g.gain.cancelScheduledValues(c.currentTime);
        g.gain.setValueAtTime(g.gain.value, c.currentTime);
        g.gain.linearRampToValueAtTime(0, c.currentTime + 0.03);
        setTimeout(() => g.disconnect(), 100);
      } catch (e) {
        g.disconnect();
      }
    },
  };
}

/** Schedule a metronome click. kind: 'accent' | 'beat' | 'sub' | 'count' */
export function click(bus, time, kind = 'beat', volume = 0.8) {
  const c = audioContext();
  const osc = c.createOscillator();
  const g = c.createGain();
  const freq = { accent: 1760, beat: 1175, sub: 880, count: 1568 }[kind];
  const peak = { accent: 1, beat: 0.7, sub: 0.3, count: 0.8 }[kind] * volume;
  osc.type = 'square';
  osc.frequency.setValueAtTime(freq, time);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(peak * 0.5, time + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 1.5;
  osc.connect(f).connect(g).connect(bus.node);
  osc.start(time);
  osc.stop(time + 0.06);
}

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** A simple brass-like tone for demo playback. */
export function tone(bus, time, midi, duration, volume = 0.25) {
  const c = audioContext();
  const f = mtof(midi);
  const o1 = c.createOscillator();
  const o2 = c.createOscillator();
  o1.type = 'sawtooth';
  o2.type = 'square';
  o1.frequency.value = f;
  o2.frequency.value = f * 1.002;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.8;
  const g = c.createGain();
  const end = time + Math.max(0.05, duration * 0.92);
  const atk = 0.04;
  // brassy "bloom": filter opens after the attack
  lp.frequency.setValueAtTime(f * 1.5, time);
  lp.frequency.linearRampToValueAtTime(f * 5, time + atk * 2);
  lp.frequency.setTargetAtTime(f * 3.5, time + atk * 2, 0.2);
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(volume, time + atk);
  g.gain.setTargetAtTime(volume * 0.75, time + atk, 0.15);
  g.gain.setValueAtTime(volume * 0.75, Math.max(time + atk, end - 0.04));
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  const mix = c.createGain();
  mix.gain.value = 0.5;
  o1.connect(mix);
  o2.connect(mix);
  mix.connect(lp).connect(g).connect(bus.node);
  o1.start(time);
  o2.start(time);
  o1.stop(end + 0.05);
  o2.stop(end + 0.05);
}

/** Sustained drone (concert pitch) for intonation work. Returns a stop function. */
export function startDrone(midi, volume = 0.12) {
  const c = audioContext();
  const bus = createBus(0);
  const now = c.currentTime;
  bus.node.gain.linearRampToValueAtTime(volume, now + 0.6);
  [0, 12, 19].forEach((iv, i) => {
    const o = c.createOscillator();
    o.type = i === 0 ? 'triangle' : 'sine';
    o.frequency.value = mtof(midi + iv);
    const g = c.createGain();
    g.gain.value = [1, 0.35, 0.15][i];
    o.connect(g).connect(bus.node);
    o.start(now);
  });
  return () => bus.stop();
}
