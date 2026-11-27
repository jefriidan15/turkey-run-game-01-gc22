// The turkey: a plump brown bird with a fanned tail, running for its life.
// Physics live here; drawing lives here too, so the bird looks the same in the
// game and in every screenshot.

import { clamp } from './rng.js';

export const TURKEY_W = 64;
export const TURKEY_H = 58;
export const GRAVITY = 2600;
export const JUMP_V = 1000; // apex ~192 px: feet clear a flaming oven (165 px total) by ~27 px

export function makeTurkey() {
  return {
    x: 260,
    y: 0, // feet y, set by reset()
    vy: 0,
    grounded: true,
    ducking: false,
    hidden: false,
    hiddenT: 0,
    invulnT: 0,
    runPhase: 0,
    lives: 3,
  };
}

export function resetTurkey(t, groundY) {
  t.y = groundY;
  t.vy = 0;
  t.grounded = true;
  t.ducking = false;
  t.hidden = false;
  t.hiddenT = 0;
  t.invulnT = 0;
  t.runPhase = 0;
  t.lives = 3;
}

export function turkeyBox(t) {
  const h = t.ducking ? 34 : TURKEY_H;
  return { x: t.x - 26, y: t.y - h, w: 52, h };
}

export function updateTurkey(t, dt, groundY, wantJump, wantDuck) {
  t.ducking = wantDuck && t.grounded;
  if (wantJump && t.grounded && !t.hidden) {
    t.vy = -JUMP_V;
    t.grounded = false;
    t.ducking = false;
  }
  if (!t.grounded) {
    t.vy += GRAVITY * dt;
    t.y += t.vy * dt;
    if (t.y >= groundY) {
      t.y = groundY;
      t.vy = 0;
      t.grounded = true;
    }
  }
  if (t.hiddenT > 0) {
    t.hiddenT -= dt;
    if (t.hiddenT <= 0) t.hidden = false;
  }
  if (t.invulnT > 0) t.invulnT -= dt;
  t.runPhase += dt * (t.grounded ? 11 : 4);
}

// Draw the bird facing right. (cx, feetY) is the center of its feet.
export function drawTurkey(ctx, t, time) {
  if (t.hidden) return; // tucked behind the hay bale: invisible on purpose
  const blink = t.invulnT > 0 && Math.floor(time * 14) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;
  const cx = t.x;
  const feetY = t.y;
  const duck = t.ducking;
  const legSwing = t.grounded && !duck ? Math.sin(t.runPhase) * 10 : 0;

  ctx.save();
  ctx.translate(cx, feetY);
  if (duck) ctx.scale(1.25, 0.62);

  // Tail feathers, fanned.
  const featherColors = ['#b4552d', '#d97b2f', '#8a4b23', '#e09a3e', '#a35a28'];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.42;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = featherColors[i];
    ctx.beginPath();
    ctx.ellipse(0, -34, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 160, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, -50, 4, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Legs.
  ctx.strokeStyle = '#e8a13c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -6);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(8, -6);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();

  // Body.
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.ellipse(0, -26, 30, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8f5a30';
  ctx.beginPath();
  ctx.ellipse(2, -30, 22, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.fillStyle = '#5d3719';
  ctx.beginPath();
  ctx.ellipse(-4, -24, 16, 11, -0.4 + Math.sin(t.runPhase) * 0.12, 0, Math.PI * 2);
  ctx.fill();

  // Neck + head.
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.ellipse(24, -48, 9, 16, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a34d2d';
  ctx.beginPath();
  ctx.arc(28, -62, 11, 0, Math.PI * 2);
  ctx.fill();

  // Beak, wattle, eye.
  ctx.fillStyle = '#f2b705';
  ctx.beginPath();
  ctx.moveTo(36, -64);
  ctx.lineTo(48, -60);
  ctx.lineTo(36, -57);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d23c2e';
  ctx.beginPath();
  ctx.ellipse(33, -54, 3.5, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(31, -65, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d130b';
  ctx.beginPath();
  ctx.arc(32, -65, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1;
}

export function clampGap(gap) {
  return clamp(gap, 0, 900);
}
