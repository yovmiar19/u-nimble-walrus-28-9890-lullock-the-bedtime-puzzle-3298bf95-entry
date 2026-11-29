// dusk.js — the dimming arc. Brightness follows how much of the lock has
// settled, through exponential smoothing with a ~10 s time constant, so
// the light keeps drifting down for half a minute after a ring settles
// and never jumps. The sky falls from dusty lavender through indigo to
// ink; background stars come out as it darkens; the cottage window dims
// last, like a house going to sleep after you.

export const DIM_TAU_MS = 10000;
export const MAX_DARKNESS = 0.65;

// Sky gradient stops, top then bottom: dusk lavender, indigo, ink.
const SKY_TOP = [
  [0x8e, 0x86, 0xb5],
  [0x4a, 0x4a, 0x72],
  [0x1e, 0x20, 0x33],
];
const SKY_BOTTOM = [
  [0x74, 0x6e, 0xa0],
  [0x38, 0x38, 0x5c],
  [0x17, 0x18, 0x2a],
];

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function mix(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function css(rgb, alpha) {
  const r = Math.round(rgb[0]);
  const g = Math.round(rgb[1]);
  const b = Math.round(rgb[2]);
  return alpha === undefined ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Pick a colour along the three-stop arc: 0 lavender, 0.5 indigo, 1 ink.
function along(stops, dim) {
  if (dim <= 0.5) return mix(stops[0], stops[1], dim * 2);
  return mix(stops[1], stops[2], (dim - 0.5) * 2);
}

export function createDusk() {
  return { dim: 0, target: 0 };
}

export function updateDusk(dusk, dt, target) {
  dusk.target = target;
  const k = 1 - Math.exp(-dt / DIM_TAU_MS);
  dusk.dim += (target - dusk.dim) * k;
}

// Jump straight to a dim value (used only by the screenshot stages).
export function setDusk(dusk, value) {
  dusk.dim = value;
  dusk.target = value;
}

export function skyTop(dusk) {
  return css(along(SKY_TOP, dusk.dim));
}

export function skyBottom(dusk) {
  return css(along(SKY_BOTTOM, dusk.dim));
}

// The full-scene overlay darkness, 0 at dusk to about 65% at the dim end.
export function darkness(dusk) {
  return MAX_DARKNESS * dusk.dim;
}

// Background stars fade in as the sky darkens.
export function starOpacity(dusk) {
  return Math.pow(dusk.dim, 1.5);
}

// The cottage window holds its light until late in the session, then
// dims gently: it is the last light to go out.
export function windowGlow(dusk) {
  const t = clamp01((dusk.dim - 0.55) / 0.45);
  const eased = t * t * (3 - 2 * t);
  return 1 - 0.75 * eased;
}

// 0 when the progress moon rides high, 1 when it rests on the hill.
export function moonHeight(dusk) {
  return dusk.dim;
}
