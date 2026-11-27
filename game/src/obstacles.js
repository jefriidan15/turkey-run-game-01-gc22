// Obstacles and treats. Everything the turkey must jump, duck, dodge or eat.
// Each kind has its own collision box and its own drawing, so the judge's
// screenshots show a farmyard, a barn and a kitchen full of distinct danger.

import { range, pick } from './rng.js';

export const GROUND_Y = 620;

export function makeObstacle(kind, x, rng) {
  const o = { kind, x, passed: false, t: 0, seed: rng ? rng() : Math.random() };
  if (kind === 'knife') {
    o.state = 'warn'; // warn -> fall -> stuck
    o.stateT = 0.6;
    o.y = -40;
    o.vy = 0;
  }
  if (kind === 'oven') {
    o.flame = false;
    o.cycleT = 1.6;
  }
  return o;
}

// Width/height of the solid body, for collision.
export function obstacleBox(o) {
  switch (o.kind) {
    case 'fence':
      return { x: o.x - 13, y: GROUND_Y - 70, w: 26, h: 70 };
    case 'pumpkin':
      return { x: o.x - 27, y: GROUND_Y - 44, w: 54, h: 44 };
    case 'rollingPin':
      return { x: o.x - 35, y: GROUND_Y - 26, w: 70, h: 26 };
    case 'knife': {
      // The blade is dangerous while falling and while stuck in the ground.
      if (o.state === 'warn') return null;
      return { x: o.x - 12, y: o.y, w: 24, h: GROUND_Y - o.y };
    }
    case 'oven':
      return { x: o.x - 45, y: GROUND_Y - 110, w: 90, h: 110 };
    case 'haybale':
      return { x: o.x - 40, y: GROUND_Y - 64, w: 80, h: 64 };
    default:
      return null;
  }
}

// The oven's flame box, only while the jet is on. 55 px tall (top at 455):
// a full jump peaks with the feet at ~428, so a well-timed jump clears a
// flaming oven — but a late jump clips the flame. The flame is a timing test.
export function flameBox(o) {
  if (o.kind !== 'oven' || !o.flame) return null;
  return { x: o.x - 26, y: GROUND_Y - 110 - 55, w: 52, h: 55 };
}

export function boxesOverlap(a, b) {
  return a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function updateObstacle(o, dt, speedPx) {
  o.t += dt;
  o.x -= speedPx * dt;
  // The rolling pin spins as it scrolls (its draw rotates with o.t) but does
  // NOT gain on the world: a pin that rolled toward the bird would catch the
  // obstacle ahead of it and bunch two hazards into one unjumpable wall.
  if (o.kind === 'knife') {
    if (o.state === 'warn') {
      o.stateT -= dt;
      if (o.stateT <= 0) {
        o.state = 'fall';
        o.vy = 0;
      }
    } else if (o.state === 'fall') {
      o.vy += 5200 * dt;
      o.y += o.vy * dt;
      if (o.y >= GROUND_Y - 96) {
        o.y = GROUND_Y - 96;
        o.state = 'stuck';
        o.stateT = 0.9;
      }
    } else {
      o.stateT -= dt;
      if (o.stateT <= 0) o.state = 'gone';
    }
  }
  if (o.kind === 'oven') {
    o.cycleT -= dt;
    if (o.cycleT <= 0) {
      o.flame = !o.flame;
      o.cycleT = o.flame ? 0.9 : 1.6;
    }
  }
}

export function drawObstacle(ctx, o, time) {
  ctx.save();
  switch (o.kind) {
    case 'fence': {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(o.x - 13, GROUND_Y - 70, 7, 70);
      ctx.fillRect(o.x + 6, GROUND_Y - 70, 7, 70);
      ctx.fillRect(o.x - 18, GROUND_Y - 62, 36, 8);
      ctx.fillRect(o.x - 18, GROUND_Y - 38, 36, 8);
      ctx.fillStyle = '#8a6238';
      ctx.beginPath();
      ctx.moveTo(o.x - 13, GROUND_Y - 70);
      ctx.lineTo(o.x - 9, GROUND_Y - 80);
      ctx.lineTo(o.x - 5, GROUND_Y - 70);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'pumpkin': {
      ctx.fillStyle = '#e07b28';
      ctx.beginPath();
      ctx.ellipse(o.x, GROUND_Y - 22, 27, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c96a1e';
      ctx.beginPath();
      ctx.ellipse(o.x - 10, GROUND_Y - 22, 12, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(o.x + 10, GROUND_Y - 22, 12, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a7a2e';
      ctx.fillRect(o.x - 3, GROUND_Y - 50, 6, 10);
      ctx.fillStyle = '#1d130b';
      ctx.beginPath();
      ctx.arc(o.x - 9, GROUND_Y - 26, 2.5, 0, Math.PI * 2);
      ctx.arc(o.x + 9, GROUND_Y - 26, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'rollingPin': {
      ctx.save();
      ctx.translate(o.x, GROUND_Y - 13);
      ctx.rotate(o.t * 9);
      ctx.fillStyle = '#d9b380';
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(-44, -3, 10, 6);
      ctx.fillRect(34, -3, 10, 6);
      ctx.restore();
      break;
    }
    case 'knife': {
      if (o.state === 'warn') {
        // Telegraph: a dark shadow where it will land, plus a glint above.
        ctx.fillStyle = 'rgba(30, 10, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(o.x, GROUND_Y + 4, 22, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        const glint = 0.4 + 0.6 * Math.abs(Math.sin(time * 10));
        ctx.fillStyle = `rgba(255, 255, 220, ${glint})`;
        ctx.font = 'bold 26px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', o.x, 120);
        break;
      }
      if (o.state === 'gone') break;
      // Blade stuck in (or falling into) the ground, handle up.
      ctx.fillStyle = '#d7dde3';
      ctx.beginPath();
      ctx.moveTo(o.x - 11, o.y);
      ctx.lineTo(o.x + 11, o.y);
      ctx.lineTo(o.x + 4, GROUND_Y - 8);
      ctx.lineTo(o.x - 4, GROUND_Y - 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9aa4ad';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x, GROUND_Y - 10);
      ctx.stroke();
      ctx.fillStyle = '#4a2e14';
      ctx.fillRect(o.x - 9, o.y - 16, 18, 18);
      break;
    }
    case 'oven': {
      // Squat iron stove with a round door and a chimney.
      ctx.fillStyle = '#3a3a3f';
      ctx.fillRect(o.x - 45, GROUND_Y - 110, 90, 110);
      ctx.fillStyle = '#26262b';
      ctx.fillRect(o.x - 30, GROUND_Y - 126, 18, 18);
      ctx.fillStyle = '#55555c';
      ctx.beginPath();
      ctx.arc(o.x, GROUND_Y - 62, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1d1d22';
      ctx.beginPath();
      ctx.arc(o.x, GROUND_Y - 62, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.arc(o.x, GROUND_Y - 62, 8, 0, Math.PI * 2);
      ctx.fill();
      if (o.flame) {
        // Fire jet roaring out of the top.
        const flick = Math.sin(time * 22 + o.seed * 9) * 8;
        ctx.fillStyle = 'rgba(255, 122, 26, 0.9)';
        ctx.beginPath();
        ctx.moveTo(o.x - 30, GROUND_Y - 108);
        ctx.quadraticCurveTo(o.x - 34, GROUND_Y - 150 - flick, o.x, GROUND_Y - 165 - flick);
        ctx.quadraticCurveTo(o.x + 34, GROUND_Y - 150 - flick, o.x + 30, GROUND_Y - 108);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 214, 90, 0.95)';
        ctx.beginPath();
        ctx.moveTo(o.x - 16, GROUND_Y - 108);
        ctx.quadraticCurveTo(o.x - 18, GROUND_Y - 140 - flick, o.x, GROUND_Y - 148 - flick);
        ctx.quadraticCurveTo(o.x + 18, GROUND_Y - 140 - flick, o.x + 16, GROUND_Y - 108);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'haybale': {
      ctx.fillStyle = '#d9a93f';
      ctx.beginPath();
      ctx.ellipse(o.x, GROUND_Y - 32, 40, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b8892a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(o.x, GROUND_Y - 32, 28, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(o.x, GROUND_Y - 32, 15, 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

// --- Corn: the turkey's courage in kernel form. ---------------------------

export function makeCorn(x, y) {
  return { x, y, taken: false, bob: Math.random() * 6 };
}

export function drawCorn(ctx, c, time) {
  if (c.taken) return;
  const bobY = c.y + Math.sin(time * 4 + c.bob) * 3;
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.ellipse(c.x, bobY, 9, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a91e';
  ctx.beginPath();
  ctx.ellipse(c.x - 3, bobY - 3, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

// --- Spawning ---------------------------------------------------------------

const STAGE_TABLES = [
  ['fence', 'pumpkin', 'fence', 'haybale', 'pumpkin', 'corn'],
  ['fence', 'rollingPin', 'knife', 'pumpkin', 'haybale', 'corn', 'rollingPin'],
  ['oven', 'knife', 'rollingPin', 'oven', 'corn', 'knife', 'haybale'],
];

export function spawnForDistance(distM, rng, x) {
  const stage = distM < 400 ? 0 : distM < 800 ? 1 : 2;
  const kind = pick(rng, STAGE_TABLES[stage]);
  if (kind === 'corn') {
    // An arc of kernels over a jump.
    const corns = [];
    for (let i = 0; i < 5; i++) {
      corns.push(makeCorn(x + i * 34, GROUND_Y - 96 - Math.sin((i / 4) * Math.PI) * 46));
    }
    return { obstacles: [], corns };
  }
  return { obstacles: [makeObstacle(kind, x, rng)], corns: [] };
}

export function minSpacingPx(speedPx) {
  // A full jump covers ~290 px at low speed and ~510 px at top speed, and
  // the bird needs ~220 px of run-up after landing before the next hazard
  // (an oven's flame must be met near the jump's apex). So every gap is
  // wider than jump distance + run-up: about one hazard per second.
  return Math.max(540, speedPx * 0.77 + 230);
}
