// shots.js — screenshot stages. Jumps the session straight to one of the
// four arc moments (start, dim, settled, breathe) so the four screenshots
// share one framing and show the fall from lavender to ink. Used only
// when the page is opened with ?shot=start|dim|settled|breathe, and only
// for taking the entry's screenshots; normal play never calls it.

import { NOTCH_ANGLE, settledCount } from './lock.js';
import { setDusk } from './dusk.js';

export function applyShot(stage, game) {
  const { lock, dusk, breath } = game;
  game.frozen = true;

  if (stage === 'start') {
    // Bright dusk, rings scrambled, the first ring half-turned with its
    // soft selection glow, the moon high in the top right.
    game.selected = 0;
    lock.rings[0].angle = lock.rings[0].angle + NOTCH_ANGLE / 2;
    setDusk(dusk, 0);
    return;
  }

  if (stage === 'dim') {
    // Two rings settled with gold lines, the hare half drawn, the sky
    // noticeably darker, the moon halfway down.
    for (let i = 0; i < 2; i++) {
      lock.rings[i].offset = 0;
      lock.rings[i].angle = 0;
      lock.rings[i].settled = true;
      lock.rings[i].warm = 1;
    }
    game.selected = 2;
    setDusk(dusk, 0.5);
    return;
  }

  if (stage === 'settled') {
    // Very dim indigo, background stars out, three rings settled and the
    // outer ring a notch from home, the moon touching the hill.
    for (let i = 0; i < 3; i++) {
      lock.rings[i].offset = 0;
      lock.rings[i].angle = 0;
      lock.rings[i].settled = true;
      lock.rings[i].warm = 1;
    }
    lock.rings[3].offset = 1;
    lock.rings[3].angle = NOTCH_ANGLE;
    game.selected = 3;
    setDusk(dusk, 0.88);
    return;
  }

  if (stage === 'breathe') {
    // Near-ink scene, the rings parted, the large glowing disc, and
    // "breathe in" clearly legible with the whole constellation above.
    for (const ring of lock.rings) {
      ring.offset = 0;
      ring.angle = 0;
      ring.settled = true;
      ring.warm = 1;
    }
    breath.phase = 'in';
    breath.t = 2200;
    breath.cycle = 1;
    breath.openT = 1;
    setDusk(dusk, 0.97);
  }
}

export function shotState(game) {
  return {
    settled: settledCount(game.lock),
    dim: game.dusk.dim,
    breathPhase: game.breath.phase,
  };
}
