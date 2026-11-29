// breath.js — the closing breathing cue. When the last ring settles the
// rings part outward like a flower opening and the moon becomes a soft
// glowing disc: breathe in 4 s, hold 1 s, breathe out 6 s, three cycles
// of about 11 s each, roughly five slow breaths a minute. Then
// "goodnight" fades in under the moon and stays.

export const BREATH_IN = 4000;
export const BREATH_HOLD = 1000;
export const BREATH_OUT = 6000;
export const BREATH_CYCLES = 3;
export const OPEN_MS = 4000;
export const REST_MS = 20000; // "begin again" appears this long after goodnight

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

export function createBreath() {
  return { phase: 'idle', t: 0, cycle: 0, openT: 0, doneT: 0 };
}

export function startBreath(breath) {
  if (breath.phase !== 'idle') return;
  breath.phase = 'opening';
  breath.t = 0;
  breath.cycle = 0;
  breath.openT = 0;
  breath.doneT = 0;
}

export function updateBreath(breath, dt) {
  if (breath.phase === 'idle') return;
  breath.t += dt;
  if (breath.phase === 'opening') {
    breath.openT = clamp01(breath.t / OPEN_MS);
    if (breath.t >= OPEN_MS) {
      breath.phase = 'in';
      breath.t = 0;
      breath.cycle = 1;
    }
  } else if (breath.phase === 'in') {
    if (breath.t >= BREATH_IN) {
      breath.phase = 'hold';
      breath.t = 0;
    }
  } else if (breath.phase === 'hold') {
    if (breath.t >= BREATH_HOLD) {
      breath.phase = 'out';
      breath.t = 0;
    }
  } else if (breath.phase === 'out') {
    if (breath.t >= BREATH_OUT) {
      breath.cycle += 1;
      if (breath.cycle > BREATH_CYCLES) {
        breath.phase = 'done';
        breath.t = 0;
        breath.doneT = 0;
      } else {
        breath.phase = 'in';
        breath.t = 0;
      }
    }
  } else if (breath.phase === 'done') {
    breath.doneT = breath.t;
  }
}

// How wide the glowing disc sits: 30% at the bottom of a breath, full at
// the top, resting a little past half when the cue has ended.
export function discScale(breath) {
  if (breath.phase === 'idle') return 0.3;
  if (breath.phase === 'opening') return 0.3 + 0.2 * easeInOut(breath.openT);
  if (breath.phase === 'in') return 0.3 + 0.7 * easeInOut(clamp01(breath.t / BREATH_IN));
  if (breath.phase === 'hold') return 1;
  if (breath.phase === 'out') return 1 - 0.7 * easeInOut(clamp01(breath.t / BREATH_OUT));
  return 0.55;
}

// Fade of each cue word: "breathe in" rises at the start of the in-breath,
// "breathe out" crossfades in as the out-breath begins, "goodnight"
// rises once the cycles have ended and stays.
export function cueAlphas(breath) {
  const out = { in: 0, out: 0, goodnight: 0 };
  if (breath.phase === 'in') out.in = clamp01(breath.t / 900);
  else if (breath.phase === 'hold') out.in = 1;
  else if (breath.phase === 'out') {
    out.in = 1 - clamp01(breath.t / 900);
    out.out = clamp01(breath.t / 900);
  } else if (breath.phase === 'done') {
    out.goodnight = clamp01(breath.t / 2500);
  }
  return out;
}

// The breath of noise under the cue: rises with the in-breath, holds,
// falls with the out-breath.
export function breathSoundAmount(breath) {
  if (breath.phase === 'in') return clamp01(breath.t / BREATH_IN);
  if (breath.phase === 'hold') return 1;
  if (breath.phase === 'out') return 1 - clamp01(breath.t / BREATH_OUT);
  return 0;
}

export function breathActive(breath) {
  return breath.phase !== 'idle';
}

export function beginAgainReady(breath) {
  return breath.phase === 'done' && breath.doneT >= REST_MS;
}
