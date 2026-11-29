// lullaby.js — all sound is made in the browser with Web Audio: a soft
// drone, one low bell per settled ring, and a breath of filtered noise.
// Nothing is a file and nothing travels over the network. The drone gets
// quieter and softer as the scene dims, ramped over seconds, never in a
// jump. Sound only begins after the player's first touch, and M fades it
// out over one second.

export const DRONE_DB_START = -14;
export const DRONE_DB_END = -34;
export const FILTER_START_HZ = 2400;
export const FILTER_END_HZ = 600;

const dbToGain = (db) => Math.pow(10, db / 20);

export function createLullaby() {
  return {
    ctx: null,
    master: null,
    droneGain: null,
    filter: null,
    shimmerGain: null,
    noiseGain: null,
    started: false,
    muted: false,
  };
}

// Build the audio graph. Called from the first pointer or key touch, so
// the browser's autoplay rules are already satisfied.
export function ensureSound(lullaby) {
  if (lullaby.started) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  const ctx = new Ctx();
  lullaby.ctx = ctx;

  lullaby.master = ctx.createGain();
  lullaby.master.gain.value = 0;
  lullaby.master.connect(ctx.destination);

  lullaby.filter = ctx.createBiquadFilter();
  lullaby.filter.type = 'lowpass';
  lullaby.filter.frequency.value = FILTER_START_HZ;
  lullaby.filter.Q.value = 0.4;
  lullaby.filter.connect(lullaby.master);

  lullaby.droneGain = ctx.createGain();
  lullaby.droneGain.gain.value = dbToGain(DRONE_DB_START);
  lullaby.droneGain.connect(lullaby.filter);

  // Three soft voices a fifth apart, barely detuned so they breathe.
  const voices = [
    { freq: 98.0, gain: 0.5, detune: -4 },
    { freq: 146.83, gain: 0.28, detune: 3 },
    { freq: 196.0, gain: 0.14, detune: 0 },
  ];
  for (const voice of voices) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = voice.freq;
    osc.detune.value = voice.detune;
    const g = ctx.createGain();
    g.gain.value = voice.gain;
    osc.connect(g);
    g.connect(lullaby.droneGain);
    osc.start();
  }

  // A faint high shimmer that grows as the chosen ring nears home.
  const shimmer = ctx.createOscillator();
  shimmer.type = 'sine';
  shimmer.frequency.value = 659.25;
  lullaby.shimmerGain = ctx.createGain();
  lullaby.shimmerGain.gain.value = 0;
  shimmer.connect(lullaby.shimmerGain);
  lullaby.shimmerGain.connect(lullaby.master);
  shimmer.start();

  // Soft filtered noise for the breathing cue: rises on the in-breath,
  // falls on the out-breath.
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 480;
  band.Q.value = 0.6;
  lullaby.noiseGain = ctx.createGain();
  lullaby.noiseGain.gain.value = 0;
  noise.connect(band);
  band.connect(lullaby.noiseGain);
  lullaby.noiseGain.connect(lullaby.master);
  noise.start();

  lullaby.started = true;
  const now = ctx.currentTime;
  lullaby.master.gain.setValueAtTime(0, now);
  lullaby.master.gain.linearRampToValueAtTime(1, now + 2);
}

// Follow the dimming: quieter and softer, ramped over two seconds.
export function setDimSound(lullaby, dim) {
  if (!lullaby.started) return;
  const ctx = lullaby.ctx;
  const now = ctx.currentTime;
  const db = DRONE_DB_START + (DRONE_DB_END - DRONE_DB_START) * dim;
  const gain = lullaby.droneGain.gain;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(gain.value, now);
  gain.linearRampToValueAtTime(dbToGain(db), now + 2);
  const freq = FILTER_START_HZ + (FILTER_END_HZ - FILTER_START_HZ) * dim;
  const filter = lullaby.filter.frequency;
  filter.cancelScheduledValues(now);
  filter.setValueAtTime(filter.value, now);
  filter.linearRampToValueAtTime(freq, now + 2);
}

// The warmer/colder hint: the shimmer grows as the chosen ring nears home.
export function setNearSound(lullaby, near) {
  if (!lullaby.started) return;
  const now = lullaby.ctx.currentTime;
  const g = lullaby.shimmerGain.gain;
  g.setTargetAtTime(0.045 * near, now, 0.8);
}

// One low bell when a ring settles. Each bell is quieter than the last.
export function ringBell(lullaby, index) {
  if (!lullaby.started) return;
  const ctx = lullaby.ctx;
  const now = ctx.currentTime;
  const loud = 0.32 * Math.pow(0.72, index);
  const partials = [
    { freq: 196.0, gain: 1 },
    { freq: 392.0, gain: 0.35 },
    { freq: 587.33, gain: 0.12 },
  ];
  for (const p of partials) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = p.freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(loud * p.gain, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    osc.connect(g);
    g.connect(lullaby.master);
    osc.start(now);
    osc.stop(now + 3.4);
  }
}

// The breath of noise under the breathing cue: 0 silent, 1 full.
export function setBreathSound(lullaby, amount) {
  if (!lullaby.started) return;
  const now = lullaby.ctx.currentTime;
  lullaby.noiseGain.gain.setTargetAtTime(0.14 * amount, now, 0.8);
}

// M fades the whole sound out over one second, or back in.
export function setMuted(lullaby, muted) {
  lullaby.muted = muted;
  if (!lullaby.started) return;
  const now = lullaby.ctx.currentTime;
  const g = lullaby.master.gain;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(muted ? 0 : 1, now + 1);
}
