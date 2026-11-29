// input.js — keyboard, mouse drag, and wheel turning of the Moon-Lock.
// Every turn moves one notch in about 700 ms with ease-in-out; nothing
// flicks or rushes. Up/down picks a ring, left/right turns it one notch,
// dragging a ring turns it by hand and lets go on the nearest notch,
// the wheel turns the ring under the cursor, M quiets the sound.

import { turnRing, snapRing } from './lock.js';

const RING_RADII = [78, 128, 178, 228];
const CENTER_X = 640;
const CENTER_Y = 330;

// Which ring a point on the canvas belongs to, by how far it sits from
// the lock's centre. Null when the point is between rings or off the lock.
export function ringAt(x, y) {
  const dx = x - CENTER_X;
  const dy = y - CENTER_Y;
  const dist = Math.hypot(dx, dy);
  let best = -1;
  let bestGap = Infinity;
  for (let i = 0; i < RING_RADII.length; i++) {
    const gap = Math.abs(dist - RING_RADII[i]);
    if (gap < bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  return bestGap <= 26 ? best : -1;
}

export function attachInput(canvas, game) {
  const lock = game.lock;
  let dragRing = -1;
  let dragAngle = 0;
  let dragging = false;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    return { x, y };
  }

  function pointerAngle(event) {
    const p = canvasPoint(event);
    return Math.atan2(p.y - CENTER_Y, p.x - CENTER_X);
  }

  function wakeSound() {
    game.wakeSound();
  }

  canvas.addEventListener('pointerdown', (event) => {
    wakeSound();
    const p = canvasPoint(event);
    const ring = ringAt(p.x, p.y);
    if (ring < 0) return;
    const target = lock.rings[ring];
    if (target.settled || target.animating || target.settling) return;
    dragRing = ring;
    dragAngle = pointerAngle(event);
    dragging = true;
    game.selected = ring;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging || dragRing < 0) return;
    const angle = pointerAngle(event);
    let delta = angle - dragAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    dragAngle = angle;
    lock.rings[dragRing].angle += delta;
  });

  canvas.addEventListener('pointerup', () => {
    if (!dragging || dragRing < 0) return;
    dragging = false;
    snapRing(lock, dragRing);
    dragRing = -1;
  });

  canvas.addEventListener('pointercancel', () => {
    if (!dragging || dragRing < 0) return;
    dragging = false;
    snapRing(lock, dragRing);
    dragRing = -1;
  });

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    wakeSound();
    const p = canvasPoint(event);
    const ring = ringAt(p.x, p.y);
    if (ring < 0) return;
    game.selected = ring;
    turnRing(lock, ring, event.deltaY > 0 ? 1 : -1);
  }, { passive: false });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      wakeSound();
      const dir = event.key === 'ArrowUp' ? -1 : 1;
      game.selected = (((game.selected + dir) % 4) + 4) % 4;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      wakeSound();
      turnRing(lock, game.selected, event.key === 'ArrowLeft' ? -1 : 1);
    } else if (event.key === 'm' || event.key === 'M') {
      game.toggleMute();
    } else if ((event.key === 'Enter' || event.key === ' ') && game.beginAgainReady()) {
      event.preventDefault();
      game.beginAgain();
    }
  });
}
