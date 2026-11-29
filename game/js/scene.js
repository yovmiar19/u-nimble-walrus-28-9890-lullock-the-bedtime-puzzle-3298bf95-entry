// scene.js — drawing the Moon-Lock: a dusty lavender dusk, a low hill
// with one glowing cottage window, four pewter rings around a crescent
// moon, and a sleeping hare drawn in star-lines. No pure white, no pure
// black, no hard edges: every glow is blurred and every change is eased.

import { HARE, RING_STARS, RINGS } from './lock.js';
import {
  skyTop, skyBottom, darkness, starOpacity, windowGlow, moonHeight,
} from './dusk.js';
import { discScale, cueAlphas, breathActive } from './breath.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const CENTER_X = 640;
export const CENTER_Y = 330;
export const RING_RADII = [78, 128, 178, 228];
const MOON_R = 30;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const deg = (d) => (d * Math.PI) / 180;

// A quiet field of background stars, seeded once so the sky is steady.
const SKY_STARS = [];
{
  let seed = 20261129;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 110; i++) {
    SKY_STARS.push({
      x: next() * VIEW_W,
      y: next() * 560,
      r: 0.6 + next() * 1.4,
      phase: next() * Math.PI * 2,
    });
  }
}

function pointOnRing(ringIndex, angleDeg, ringAngle, radiusScale, cx, cy) {
  const a = deg(angleDeg) + ringAngle;
  const r = RING_RADII[ringIndex] * radiusScale;
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function drawSky(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, skyTop(game.dusk));
  grad.addColorStop(1, skyBottom(game.dusk));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const alpha = starOpacity(game.dusk);
  if (alpha > 0.01) {
    for (const star of SKY_STARS) {
      const twinkle = 0.55 + 0.45 * Math.sin(game.time * 0.0006 + star.phase);
      ctx.globalAlpha = alpha * twinkle;
      ctx.fillStyle = '#D8D3E8';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// The progress moon: high in the top-right sky at dusk, sinking toward
// the hill as the rings settle. A picture, not a number.
function drawProgressMoon(ctx, game) {
  const h = moonHeight(game.dusk);
  const x = 1150;
  const y = 95 + 480 * h;
  const r = 26;
  ctx.save();
  ctx.shadowColor = 'rgba(232, 201, 138, 0.55)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#EAD9A8';
  // A crescent drawn as one path: the full disc minus an offset disc.
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x - 16, y - 9, r * 0.85, 0, Math.PI * 2);
  ctx.fill('evenodd');
  ctx.restore();
}

function drawHill(ctx, game) {
  const dim = game.dusk.dim;
  const hillTop = [0x3a, 0x3a, 0x58];
  const hillEnd = [0x1a, 0x1b, 0x2e];
  const mix = hillTop.map((v, i) => Math.round(v + (hillEnd[i] - v) * dim));
  ctx.fillStyle = `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`;
  ctx.beginPath();
  ctx.moveTo(0, 660);
  ctx.bezierCurveTo(260, 600, 520, 592, 760, 622);
  ctx.bezierCurveTo(980, 648, 1140, 640, 1280, 668);
  ctx.lineTo(1280, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();

  // The cottage: a small dark shape with one warm window, the last
  // light to dim.
  const glow = windowGlow(game.dusk);
  ctx.fillStyle = `rgb(${Math.round(38 + 10 * dim)}, ${Math.round(38 + 8 * dim)}, ${Math.round(58 + 6 * dim)})`;
  ctx.beginPath();
  ctx.moveTo(150, 622);
  ctx.lineTo(150, 578);
  ctx.lineTo(196, 556);
  ctx.lineTo(242, 578);
  ctx.lineTo(242, 622);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.shadowColor = 'rgba(241, 215, 166, 0.8)';
  ctx.shadowBlur = 18 * glow + 2;
  ctx.fillStyle = `rgba(241, 215, 166, ${0.25 + 0.75 * glow})`;
  ctx.beginPath();
  ctx.arc(196, 596, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRings(ctx, game) {
  const openT = game.breath.openT;
  const radiusScale = 1 + 0.38 * openT;
  const ringAlpha = 1 - 0.45 * openT;
  for (let i = 0; i < RINGS; i++) {
    const ring = game.lock.rings[i];
    const r = RING_RADII[i] * radiusScale;
    ctx.save();
    ctx.globalAlpha = ringAlpha;
    ctx.lineWidth = i === game.selected ? 12 : 10;
    ctx.strokeStyle = '#C9C3D9';
    if (i === game.selected && !ring.settled) {
      ctx.shadowColor = 'rgba(232, 201, 138, 0.7)';
      ctx.shadowBlur = 26;
    } else {
      ctx.shadowColor = 'rgba(201, 195, 217, 0.35)';
      ctx.shadowBlur = 10;
    }
    ctx.beginPath();
    ctx.arc(CENTER_X, CENTER_Y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  return radiusScale;
}

function lineColour(ringA, ringB) {
  // A line warms to honey only when both rings it joins have settled;
  // a ring still easing toward gold shows the blend in between.
  const warm = Math.min(ringA.warm, ringB.warm);
  const r = Math.round(185 + (232 - 185) * warm);
  const g = Math.round(180 + (201 - 180) * warm);
  const b = Math.round(204 + (138 - 204) * warm);
  return `rgba(${r}, ${g}, ${b}, ${0.5 + 0.4 * warm})`;
}

function drawConstellation(ctx, game, radiusScale) {
  const lock = game.lock;
  ctx.save();
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < HARE.length - 1; i++) {
    const a = HARE[i];
    const b = HARE[i + 1];
    const pa = pointOnRing(a.ring, a.angle, lock.rings[a.ring].angle, radiusScale, CENTER_X, CENTER_Y);
    const pb = pointOnRing(b.ring, b.angle, lock.rings[b.ring].angle, radiusScale, CENTER_X, CENTER_Y);
    ctx.strokeStyle = lineColour(lock.rings[a.ring], lock.rings[b.ring]);
    ctx.shadowColor = 'rgba(232, 201, 138, 0.5)';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  // The hare's stars, gold once their ring has settled.
  for (const star of HARE) {
    const ring = lock.rings[star.ring];
    const p = pointOnRing(star.ring, star.angle, ring.angle, radiusScale, CENTER_X, CENTER_Y);
    const warm = ring.warm;
    ctx.fillStyle = warm > 0.5 ? '#E8C98A' : '#CFC9DE';
    ctx.shadowColor = 'rgba(232, 201, 138, 0.6)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  // The small scattered stars on each ring.
  for (const star of RING_STARS) {
    const ring = lock.rings[star.ring];
    const p = pointOnRing(star.ring, star.angle, ring.angle, radiusScale, CENTER_X, CENTER_Y);
    ctx.fillStyle = 'rgba(207, 201, 222, 0.55)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCrescent(ctx, game) {
  ctx.save();
  ctx.shadowColor = 'rgba(234, 217, 168, 0.6)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#EAD9A8';
  // A crescent drawn as one path: the full disc minus an offset disc.
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, MOON_R, 0, Math.PI * 2);
  ctx.arc(CENTER_X - 16, CENTER_Y - 9, MOON_R * 0.85, 0, Math.PI * 2);
  ctx.fill('evenodd');
  ctx.restore();
}

function drawOpeningWords(ctx, game) {
  const dim = game.dusk.dim;
  const settled = game.lock.rings.some((ring) => ring.settled);
  if (!settled) {
    const titleAlpha = clamp01(1 - dim * 3.5) * 0.92;
    if (titleAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = titleAlpha;
      ctx.fillStyle = '#F0EBFF';
      ctx.font = '600 46px Georgia, "Palatino Linotype", serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Lullock', 48, 52);
      ctx.restore();
    }
    const hintAlpha = clamp01(1 - dim * 3) * 0.55;
    if (hintAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = hintAlpha;
      ctx.fillStyle = '#D8D3E8';
      ctx.font = 'italic 21px Georgia, "Palatino Linotype", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('turn the rings · let them settle', CENTER_X, 648);
      ctx.restore();
    }
  }
}

function drawBreath(ctx, game) {
  const breath = game.breath;
  const scale = discScale(breath);
  const radius = 62 + 108 * scale;
  const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, radius * 0.2, CENTER_X, CENTER_Y, radius * 1.7);
  glow.addColorStop(0, 'rgba(241, 215, 166, 0.85)');
  glow.addColorStop(0.45, 'rgba(232, 201, 138, 0.4)');
  glow.addColorStop(1, 'rgba(232, 201, 138, 0)');
  ctx.save();
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius * 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F1D7A6';
  ctx.beginPath();
  ctx.arc(CENTER_X, CENTER_Y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const alphas = cueAlphas(breath);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '34px Georgia, "Palatino Linotype", serif';
  try {
    ctx.letterSpacing = '7px';
  } catch (e) {
    // letterSpacing is a newer canvas property; the words read fine without it.
  }
  if (alphas.in > 0.01) {
    ctx.globalAlpha = alphas.in;
    ctx.fillStyle = '#F1D7A6';
    ctx.fillText('breathe in', CENTER_X, 566);
  }
  if (alphas.out > 0.01) {
    ctx.globalAlpha = alphas.out;
    ctx.fillStyle = '#F1D7A6';
    ctx.fillText('breathe out', CENTER_X, 566);
  }
  if (alphas.goodnight > 0.01) {
    ctx.globalAlpha = alphas.goodnight;
    ctx.fillStyle = '#E8C98A';
    ctx.fillText('goodnight', CENTER_X, 566);
  }
  ctx.restore();
}

// One frame of the session.
export function drawScene(ctx, game) {
  drawSky(ctx, game);
  drawProgressMoon(ctx, game);
  drawHill(ctx, game);
  const radiusScale = drawRings(ctx, game);
  drawConstellation(ctx, game, radiusScale);
  if (!breathActive(game.breath)) drawCrescent(ctx, game);
  drawOpeningWords(ctx, game);

  // The dimming overlay: the whole scene drifts toward ink together.
  const dark = darkness(game.dusk);
  if (dark > 0.001) {
    ctx.fillStyle = `rgba(12, 13, 30, ${dark})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  if (breathActive(game.breath)) drawBreath(ctx, game);
}
