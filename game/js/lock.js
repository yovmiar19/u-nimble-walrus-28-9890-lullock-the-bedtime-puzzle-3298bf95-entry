// lock.js — the Moon-Lock: four concentric rings around a crescent moon.
// Each ring carries part of one constellation, a sleeping hare curled
// around the moon. Turn a ring until its star-lines meet the lines of the
// ring inside it; the ring settles, warms to gold, and stays settled.
// Nothing can be undone, so nothing can be lost.

export const RINGS = 4;
export const NOTCHES = 8;
export const NOTCH_MS = 700;
export const SETTLE_MS = 1500;
export const NOTCH_ANGLE = (Math.PI * 2) / NOTCHES;

// How far each ring starts from home, in notches: one ring almost home,
// one a little further, and so on, so the first settle comes soon and the
// last one takes a little looking.
export const START_OFFSETS = [1, 3, 5, 2];

// The sleeping hare: one star per joint of its outline. A star rides on
// the ring named here; its drawn angle is its home angle plus its ring's
// turn. Neighbouring stars are joined by a line, so the hare reads whole
// only when every ring sits at home.
export const HARE = [
  { ring: 3, angle: 250 }, // ear tip
  { ring: 2, angle: 278 }, // ear
  { ring: 2, angle: 308 }, // head
  { ring: 1, angle: 332 }, // muzzle
  { ring: 1, angle: 12 }, // fore-paw
  { ring: 2, angle: 38 }, // chest
  { ring: 2, angle: 78 }, // belly
  { ring: 3, angle: 112 }, // back
  { ring: 3, angle: 158 }, // hind leg
  { ring: 2, angle: 192 }, // tail
  { ring: 1, angle: 222 }, // hind paw
];

// A few small stars scattered on each ring, so every ring feels full of sky.
export const RING_STARS = [
  { ring: 0, angle: 55, size: 1.6 },
  { ring: 0, angle: 140, size: 1.2 },
  { ring: 0, angle: 265, size: 1.4 },
  { ring: 1, angle: 95, size: 1.5 },
  { ring: 1, angle: 175, size: 1.2 },
  { ring: 1, angle: 285, size: 1.6 },
  { ring: 2, angle: 130, size: 1.3 },
  { ring: 2, angle: 235, size: 1.5 },
  { ring: 2, angle: 350, size: 1.2 },
  { ring: 3, angle: 25, size: 1.5 },
  { ring: 3, angle: 200, size: 1.3 },
  { ring: 3, angle: 335, size: 1.4 },
];

const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

function makeRing(offset) {
  return {
    offset,
    angle: offset * NOTCH_ANGLE,
    fromAngle: offset * NOTCH_ANGLE,
    toAngle: offset * NOTCH_ANGLE,
    animT: 0,
    animating: false,
    settling: false,
    settleT: 0,
    settled: false,
    warm: 0, // 0 pale grey lines, 1 soft gold lines
  };
}

export function createLock() {
  return { rings: START_OFFSETS.map((offset) => makeRing(offset)) };
}

// Turn one ring one notch. Returns true when a turn started; a ring that
// is already moving, settling, or settled does not turn.
export function turnRing(lock, index, dir) {
  const ring = lock.rings[index];
  if (!ring || ring.animating || ring.settling || ring.settled) return false;
  ring.offset = (((ring.offset + dir) % NOTCHES) + NOTCHES) % NOTCHES;
  ring.fromAngle = ring.angle;
  ring.toAngle = ring.angle + dir * NOTCH_ANGLE;
  ring.animT = 0;
  ring.animating = true;
  return true;
}

// Ease a dragged ring to its nearest rest position after the player lets go.
export function snapRing(lock, index) {
  const ring = lock.rings[index];
  if (!ring || ring.settling || ring.settled) return false;
  const nearest = Math.round(ring.angle / NOTCH_ANGLE);
  ring.offset = (((nearest % NOTCHES) + NOTCHES) % NOTCHES);
  ring.fromAngle = ring.angle;
  ring.toAngle = nearest * NOTCH_ANGLE;
  ring.animT = 0;
  ring.animating = true;
  return true;
}

// Advance every ring's turn and settle easing. Calls onSettle(index) once
// when a ring finishes settling.
export function updateLock(lock, dt, onSettle) {
  for (let i = 0; i < lock.rings.length; i++) {
    const ring = lock.rings[i];
    if (ring.animating) {
      ring.animT += dt / NOTCH_MS;
      const t = Math.min(ring.animT, 1);
      ring.angle = ring.fromAngle + (ring.toAngle - ring.fromAngle) * easeInOut(t);
      if (ring.animT >= 1) {
        ring.animating = false;
        ring.angle = ring.toAngle;
        if (ring.offset === 0) {
          ring.settling = true;
          ring.settleT = 0;
        }
      }
    } else if (ring.settling) {
      ring.settleT += dt / SETTLE_MS;
      const t = Math.min(ring.settleT, 1);
      ring.warm = easeOut(t);
      if (ring.settleT >= 1) {
        ring.settling = false;
        ring.settled = true;
        ring.warm = 1;
        if (onSettle) onSettle(i);
      }
    }
  }
}

// Notches from home, the short way round: 0 at home, 4 at the far side.
export function distanceToHome(ring) {
  const d = ring.offset % NOTCHES;
  return Math.min(d, NOTCHES - d);
}

// 1 when a ring sits at home, 0 when it sits furthest away. The drone
// warms a little as the chosen ring nears home: a hint you hear, not see.
export function nearness(ring) {
  return 1 - distanceToHome(ring) / (NOTCHES / 2);
}

export function settledCount(lock) {
  return lock.rings.reduce((n, ring) => n + (ring.settled ? 1 : 0), 0);
}

export function allSettled(lock) {
  return lock.rings.every((ring) => ring.settled);
}

// How far the session has drifted toward sleep: settled rings over four,
// plus a small extra while the chosen ring sits near home, so the dimming
// is continuous rather than four steps.
export function progress(lock, selected) {
  const base = settledCount(lock) / RINGS;
  const chosen = lock.rings[selected];
  const extra = chosen && !chosen.settled ? 0.04 * nearness(chosen) : 0;
  return Math.min(1, base + extra);
}
