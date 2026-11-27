// Gobble Dash — Turkey's Last Thanksgiving.
// A turkey runs 1,200 metres from the farmyard, through the barn, out of the
// kitchen, with a farmer on its tail. Jump the fences, dodge the knives, mind
// the oven, hide in the hay, eat the corn, and don't become dinner.

import { makeRng, hashSeed, clamp } from './rng.js';
import {
  makeTurkey, resetTurkey, turkeyBox, updateTurkey, drawTurkey,
} from './turkey.js';
import { makeFarmer, resetFarmer, updateFarmer, drawFarmer, CATCH_GAP } from './farmer.js';
import {
  GROUND_Y, makeObstacle, obstacleBox, flameBox, boxesOverlap,
  updateObstacle, drawObstacle, drawCorn, spawnForDistance, minSpacingPx,
} from './obstacles.js';
import { drawWorld, FREEDOM_M, stageFor } from './world.js';
import { drawHud } from './hud.js';
import {
  shotParams, buildPlayShot, buildStartShot, buildEndShot,
} from './shots.js';
import {
  ensureAudio, setMuted, isMuted, soundJump, soundCorn, soundHide,
  soundHit, soundCaught, soundEscape, soundClick,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  phase: 'title', // title | play | caught | escaped
  time: 0,
  score: 0,
  distM: 0,
  lives: 3,
  speedPx: 0,
  scrollPx: 0,
  farmerGap: 320,
  turkey: makeTurkey(),
  farmer: makeFarmer(),
  obstacles: [],
  corns: [],
  nearBale: false,
  shakeT: 0,
  flashT: 0,
  lastSpawnPx: 0,
  bestM: 0,
  muted: false,
};

try {
  state.bestM = Number(window.localStorage.getItem('gobble-best-m') || 0) || 0;
} catch (e) {
  state.bestM = 0;
}

function saveBest() {
  try {
    if (state.distM > state.bestM) {
      state.bestM = Math.floor(state.distM);
      window.localStorage.setItem('gobble-best-m', String(state.bestM));
    }
  } catch (e) {
    // Offline play without storage is still play.
  }
}

const keys = new Set();
let jumpQueued = false;

function resetRun() {
  state.phase = 'play';
  state.time = 0;
  state.score = 0;
  state.distM = 0;
  state.speedPx = 380;
  state.scrollPx = 0;
  state.farmerGap = 320;
  state.obstacles = [];
  state.corns = [];
  state.lastSpawnPx = 0;
  state.shakeT = 0;
  state.flashT = 0;
  resetTurkey(state.turkey, GROUND_Y);
  resetFarmer(state.farmer);
  state.lives = 3;
}

function endRun(escaped) {
  state.phase = escaped ? 'escaped' : 'caught';
  if (escaped) {
    state.score += 500;
    soundEscape();
  } else {
    soundCaught();
  }
  saveBest();
}

function stumble() {
  const t = state.turkey;
  if (t.invulnT > 0) return;
  state.lives -= 1;
  t.lives = state.lives;
  t.invulnT = 1.6;
  state.farmerGap = Math.max(0, state.farmerGap - 90);
  state.shakeT = 0.35;
  state.flashT = 0.25;
  soundHit();
  if (state.lives <= 0) endRun(false);
}

function spawnAhead(rng) {
  const spacing = minSpacingPx(state.speedPx);
  if (state.scrollPx - state.lastSpawnPx < spacing) return;
  state.lastSpawnPx = state.scrollPx;
  const { obstacles, corns } = spawnForDistance(state.distM, rng, 1400);
  state.obstacles.push(...obstacles);
  state.corns.push(...corns);
}

function update(dt) {
  state.time += dt;
  if (state.phase !== 'play') return;

  const rng = update._rng || (update._rng = makeRng(hashSeed('gobble-run')));
  state.speedPx = Math.min(660, 380 + state.distM * 0.22);
  state.scrollPx += state.speedPx * dt;
  state.distM = state.scrollPx / 48;
  state.score += (state.speedPx * dt) / 48;

  const wantJump = jumpQueued;
  jumpQueued = false;
  const wantDuck = keys.has('ArrowDown') || keys.has('KeyS');
  const wasGrounded = state.turkey.grounded;
  updateTurkey(state.turkey, dt, GROUND_Y, wantJump, wantDuck);
  if (wantJump && wasGrounded && !state.turkey.hidden) soundJump();

  updateFarmer(state.farmer, dt, state.speedPx, state.turkey.hidden);
  state.farmerGap = clamp(state.farmer.gap, 0, 900);
  if (state.farmerGap <= CATCH_GAP) {
    endRun(false);
    return;
  }

  spawnAhead(rng);

  const tBox = turkeyBox(state.turkey);
  // "HOLD ↓ TO HIDE" telegraph: a bale is coming up, not already touching.
  state.nearBale = state.obstacles.some(
    (o) => o.kind === 'haybale' && o.x > state.turkey.x && o.x - state.turkey.x < 280,
  );

  // Obstacles: move, collide, clean up.
  for (const o of state.obstacles) {
    updateObstacle(o, dt, state.speedPx);
    const box = obstacleBox(o);
    if (o.kind === 'haybale') {
      // A hay bale is a hiding place, never a hazard: duck into it to vanish,
      // run past it otherwise. It never costs a life.
      if (box && boxesOverlap(tBox, box)) {
        if (state.turkey.ducking && !state.turkey.hidden) {
          state.turkey.hidden = true;
          state.turkey.hiddenT = 1.8;
          soundHide();
        }
      }
      continue;
    }
    if (state.turkey.hidden) continue;
    if (box && boxesOverlap(tBox, box)) {
      stumble();
      if (state.phase !== 'play') return;
      // Knock the obstacle aside so one hit cannot chain into two.
      o.x = -9999;
      continue;
    }
    const flame = flameBox(o);
    if (flame && boxesOverlap(tBox, flame)) {
      stumble();
      if (state.phase !== 'play') return;
      o.flame = false;
      o.cycleT = 1.6;
    }
  }
  state.obstacles = state.obstacles.filter((o) => o.x > -220 && o.state !== 'gone');

  // Corn: collect.
  for (const c of state.corns) {
    c.x -= state.speedPx * dt;
    if (!c.taken && !state.turkey.hidden) {
      const cb = { x: c.x - 12, y: c.y - 14, w: 24, h: 28 };
      if (boxesOverlap(tBox, cb)) {
        c.taken = true;
        state.score += 10;
        state.farmerGap = Math.min(900, state.farmerGap + 5);
        soundCorn();
      }
    }
  }
  state.corns = state.corns.filter((c) => c.x > -40 && !c.taken);

  if (state.shakeT > 0) state.shakeT -= dt;
  if (state.flashT > 0) state.flashT -= dt;

  if (state.distM >= FREEDOM_M) endRun(true);
}

function drawTitle() {
  ctx.save();
  ctx.fillStyle = 'rgba(29, 19, 11, 0.55)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('GOBBLE DASH', 640, 210);
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'italic bold 34px Georgia, serif';
  ctx.fillText("Turkey's Last Thanksgiving", 640, 262);
  ctx.fillStyle = '#ffffff';
  ctx.font = '24px Georgia, serif';
  ctx.fillText('Outrun the farmer. Dodge the oven and the carving knife.', 640, 330);
  ctx.fillText('Hide in the hay. Eat the corn. Reach the forest — 1,200 m to freedom.', 640, 364);
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#b6ff9e';
  ctx.fillText('SPACE / ↑ / CLICK — jump      ↓ — duck & hide      R — restart      M — mute', 640, 430);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillText('PRESS SPACE TO RUN', 640, 500);
  }
  if (state.bestM > 0) {
    ctx.fillStyle = '#ffd76a';
    ctx.font = '22px Georgia, serif';
    ctx.fillText('Best escape so far: ' + state.bestM + ' m', 640, 548);
  }
  ctx.restore();
}

function drawEnd(escaped) {
  ctx.save();
  ctx.fillStyle = escaped ? 'rgba(20, 60, 20, 0.62)' : 'rgba(40, 8, 8, 0.66)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#b6ff9e' : '#ff8a7a';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 260);
  ctx.fillStyle = '#ffffff';
  ctx.font = '26px Georgia, serif';
  ctx.fillText(
    escaped
      ? 'You made it to the forest. Thanksgiving is cancelled — for you.'
      : 'The farmer got you... Thanksgiving dinner is served.',
    640, 322,
  );
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('SCORE ' + Math.floor(state.score) + '   ·   ' + Math.floor(state.distM) + ' m', 640, 386);
  if (state.bestM > 0) {
    ctx.font = '22px Georgia, serif';
    ctx.fillText('Best: ' + state.bestM + ' m', 640, 428);
  }
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('PRESS R TO RUN AGAIN', 640, 500);
  }
  ctx.restore();
}

function draw() {
  ctx.save();
  if (state.shakeT > 0) {
    ctx.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10);
  }
  drawWorld(ctx, state.scrollPx, state.distM, state.time, state.phase === 'play');
  for (const c of state.corns) drawCorn(ctx, c, state.time);
  for (const o of state.obstacles) drawObstacle(ctx, o, state.time);
  const farmerX = state.turkey.x - state.farmerGap;
  drawFarmer(ctx, farmerX, GROUND_Y, state.farmer, state.time);
  drawTurkey(ctx, state.turkey, state.time);
  ctx.restore();

  if (state.flashT > 0) {
    ctx.fillStyle = `rgba(255, 40, 40, ${state.flashT * 1.2})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
  if (state.phase === 'play') drawHud(ctx, state);
  if (state.phase === 'title') drawTitle();
  if (state.phase === 'caught') drawEnd(false);
  if (state.phase === 'escaped') drawEnd(true);
}

function frame(now) {
  const rawDt = (now - (frame._last || now)) / 1000 || 0.016;
  const dt = Math.min(1 / 30, Math.max(0, rawDt));
  frame._last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

function startGame() {
  ensureAudio();
  if (state.phase === 'title' || state.phase === 'caught' || state.phase === 'escaped') {
    soundClick();
    resetRun();
  }
}

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  ensureAudio();
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (state.phase === 'play') jumpQueued = true;
    else startGame();
  }
  if (e.code === 'Enter') startGame();
  if (e.code === 'KeyR' && (state.phase === 'caught' || state.phase === 'escaped')) startGame();
  if (e.code === 'KeyM') {
    setMuted(!isMuted());
    state.muted = isMuted();
  }
  keys.add(e.code);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

canvas.addEventListener('pointerdown', () => {
  ensureAudio();
  if (state.phase === 'play') jumpQueued = true;
  else startGame();
});

// Screenshot mode: a frozen, deterministic frame, rendered once.
const shot = shotParams();
if (shot) {
  const frozen =
    shot.shot === 'play' ? buildPlayShot(shot.seed)
    : shot.shot === 'end' ? buildEndShot()
    : buildStartShot();
  Object.assign(state, frozen);
  state.turkey = { ...makeTurkey(), ...frozen.turkey };
  state.farmer = { ...makeFarmer(), gap: frozen.farmerGap, state: frozen.farmerState };
  document.title = 'shot-' + shot.shot;
  window.__gobble = state;
  window.__shot = shot.shot;
  draw();
} else {
  resetTurkey(state.turkey, GROUND_Y);
  window.__gobble = state;
  requestAnimationFrame(frame);
}
