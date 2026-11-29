// main.js — wires the Moon-Lock together: lock, dusk, lullaby, breath,
// input and scene, one slow session from the first turn to goodnight.

import { createLock, updateLock, settledCount, allSettled, progress, nearness } from './lock.js';
import { createDusk, updateDusk } from './dusk.js';
import {
  createLullaby, ensureSound, setDimSound, setNearSound, ringBell,
  setBreathSound, setMuted,
} from './lullaby.js';
import {
  createBreath, startBreath, updateBreath, breathSoundAmount,
  breathActive, beginAgainReady,
} from './breath.js';
import { attachInput } from './input.js';
import { drawScene, VIEW_W, VIEW_H } from './scene.js';
import { applyShot, shotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const soundButton = document.getElementById('sound');
const againButton = document.getElementById('again');

const game = {
  lock: createLock(),
  dusk: createDusk(),
  breath: createBreath(),
  lullaby: createLullaby(),
  selected: 0,
  frozen: false,
  time: 0,
  breathDelay: -1, // counts down to the breathing cue after the last settle
  lastDimSound: -1, // the dim value the drone was last ramped toward
};

game.wakeSound = () => {
  ensureSound(game.lullaby);
  soundButton.textContent = game.lullaby.muted ? 'sound · off' : 'sound · on';
};

game.toggleMute = () => {
  ensureSound(game.lullaby);
  setMuted(game.lullaby, !game.lullaby.muted);
  soundButton.textContent = game.lullaby.muted ? 'sound · off' : 'sound · on';
};

game.beginAgain = () => {
  game.lock = createLock();
  game.dusk = createDusk();
  game.breath = createBreath();
  game.selected = 0;
  game.breathDelay = -1;
  againButton.hidden = true;
};

game.beginAgainReady = () => beginAgainReady(game.breath);

soundButton.addEventListener('click', () => game.toggleMute());
againButton.addEventListener('click', () => game.beginAgain());

attachInput(canvas, game);

function onSettle(index) {
  ringBell(game.lullaby, index);
  if (allSettled(game.lock)) {
    game.breathDelay = 1200; // a breath of quiet, then the cue opens
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, Math.max(0, now - last));
  last = now;
  game.time += dt;

  if (!game.frozen) {
    updateLock(game.lock, dt, onSettle);
    const target = breathActive(game.breath) ? 1 : progress(game.lock, game.selected);
    updateDusk(game.dusk, dt, target);
    // Re-ramp the drone only once the dim value has moved enough to be
    // worth a new ramp; re-anchoring every frame would stall the ramp.
    if (Math.abs(game.dusk.dim - game.lastDimSound) > 0.005) {
      game.lastDimSound = game.dusk.dim;
      setDimSound(game.lullaby, game.dusk.dim);
    }
    const chosen = game.lock.rings[game.selected];
    setNearSound(game.lullaby, chosen && !chosen.settled ? nearness(chosen) : 0);
    updateBreath(game.breath, dt);
    setBreathSound(game.lullaby, breathSoundAmount(game.breath));
    if (game.breathDelay > 0) {
      game.breathDelay -= dt;
      if (game.breathDelay <= 0) {
        game.breathDelay = -1;
        startBreath(game.breath);
      }
    }
    if (beginAgainReady(game.breath)) againButton.hidden = false;
  }

  drawScene(ctx, game);
  requestAnimationFrame(frame);
}

// Screenshot stages, only when the page is opened with ?shot=.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot === 'start' || shot === 'dim' || shot === 'settled' || shot === 'breathe') {
  applyShot(shot, game);
}

// A small handle for checking the session from the console or a test.
window.__lullock = {
  game,
  state: () => ({
    settled: settledCount(game.lock),
    dim: game.dusk.dim,
    breathPhase: game.breath.phase,
    selected: game.selected,
    shot: shotState(game),
  }),
};

requestAnimationFrame(frame);
