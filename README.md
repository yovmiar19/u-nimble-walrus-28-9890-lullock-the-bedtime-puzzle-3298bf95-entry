# Lullock — the bedtime puzzle

[![Lullock](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/yovmiar19/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-entry/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/yovmiar19/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-entry/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

**The Moon-Lock.** Lullock is a lull and a lock, so the game is literally
a lock: four concentric rings around a small crescent moon, holding the
broken pieces of one constellation — a sleeping hare curled around the
moon. Turn the rings until the star-lines join. When the last ring
settles, the lock opens into a short breathing cue, and the session
rests at goodnight.

## How it plays

- **Turn:** drag a ring, scroll the wheel over it, or use the arrow keys
  (up/down picks a ring, left/right turns it one notch, about 700 ms,
  eased). A ring settles when its lines meet the ring inside it: it
  eases home, its lines warm from grey to soft gold, and a single low
  bell rings. A settled ring stays settled. There is no wrong move and
  no undo, so nothing can be lost.
- **Dim:** as rings settle, the scene drifts from dusty lavender dusk
  through indigo to ink, and the drone quiets from −14 dB to −34 dB
  with its lowpass falling from 2.4 kHz to 600 Hz. The change is
  smoothed over about ten seconds, so the light never jumps. The only
  progress cue is a small moon in the top-right sky, sinking toward the
  hill as rings settle — a picture, not a number.
- **Breathe:** when the fourth ring settles, the rings part like a
  flower opening and the moon becomes a soft glowing disc. Breathe in
  for 4 s, hold 1 s, breathe out for 6 s, three cycles, then
  "goodnight" fades in under the moon and stays.

Sound is made entirely in the browser with Web Audio (no files, no
network) and starts only after your first touch. **M** fades the sound
out; the sound button at the bottom right does the same.

## Run it

Open `game/index.html` in a desktop browser. No build step, no network.

## Source

One clear job per file, under `game/`:

- `js/lock.js` — rings, notches, alignment, the sleeping hare
- `js/dusk.js` — the dimming arc (lavender → indigo → ink)
- `js/lullaby.js` — Web Audio: drone, bells, breath noise
- `js/breath.js` — the closing breathing cue
- `js/input.js` — keyboard, mouse drag, wheel
- `js/scene.js` — canvas drawing: dusk, hill, rings, hare, moon
- `js/shots.js` — screenshot stages (`?shot=start|dim|settled|breathe`)
- `js/main.js` — session wiring: turn → dim → breathe → goodnight
- `css/style.css` — the calm frame
