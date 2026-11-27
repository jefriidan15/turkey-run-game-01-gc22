// The world the turkey runs through: farmyard, barn, kitchen. Three stages,
// one road, an autumn palette throughout. Everything is drawn from code — no
// images, no network — so the game plays the same offline anywhere.

import { range } from './rng.js';

export const FREEDOM_M = 1200;

export const STAGES = [
  { from: 0, name: 'THE FARMYARD', sky: ['#ffd98a', '#ff9e5e'], ground: '#8a6a3b', grass: '#7fae4e' },
  { from: 400, name: 'THE BARN', sky: ['#e8a06a', '#c96a4a'], ground: '#6e4f2a', grass: '#a8893f' },
  { from: 800, name: 'THE KITCHEN', sky: ['#d98a6a', '#8a4a5a'], ground: '#5d3a28', grass: '#b0703a' },
];

export function stageFor(distM) {
  if (distM >= 800) return STAGES[2];
  if (distM >= 400) return STAGES[1];
  return STAGES[0];
}

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255, 248, 230, 0.9)';
  ctx.beginPath();
  ctx.ellipse(x, y, 42 * s, 16 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 28 * s, y + 4 * s, 30 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 28 * s, y + 5 * s, 26 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBarn(ctx, x, baseY, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 70 * s, baseY - 110 * s, 140 * s, 110 * s);
  ctx.beginPath();
  ctx.moveTo(x - 78 * s, baseY - 110 * s);
  ctx.lineTo(x, baseY - 158 * s);
  ctx.lineTo(x + 78 * s, baseY - 110 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.85)';
  ctx.fillRect(x - 22 * s, baseY - 62 * s, 44 * s, 62 * s);
  ctx.strokeStyle = 'rgba(60, 20, 10, 0.7)';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x - 22 * s, baseY - 62 * s);
  ctx.lineTo(x + 22 * s, baseY);
  ctx.moveTo(x + 22 * s, baseY - 62 * s);
  ctx.lineTo(x - 22 * s, baseY);
  ctx.stroke();
}

function drawHouse(ctx, x, baseY, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 60 * s, baseY - 80 * s, 120 * s, 80 * s);
  ctx.beginPath();
  ctx.moveTo(x - 70 * s, baseY - 80 * s);
  ctx.lineTo(x, baseY - 118 * s);
  ctx.lineTo(x + 70 * s, baseY - 80 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x - 38 * s, baseY - 58 * s, 20 * s, 20 * s);
  ctx.fillRect(x + 18 * s, baseY - 58 * s, 20 * s, 20 * s);
}

function drawTree(ctx, x, baseY, s, leaf) {
  ctx.fillStyle = '#6e4f2a';
  ctx.fillRect(x - 5 * s, baseY - 60 * s, 10 * s, 60 * s);
  ctx.fillStyle = leaf;
  ctx.beginPath();
  ctx.arc(x, baseY - 78 * s, 30 * s, 0, Math.PI * 2);
  ctx.arc(x - 20 * s, baseY - 62 * s, 20 * s, 0, Math.PI * 2);
  ctx.arc(x + 20 * s, baseY - 62 * s, 20 * s, 0, Math.PI * 2);
  ctx.fill();
}

// scrollPx: how far the world has scrolled. time: seconds, for the sun shimmer.
// showBanner: only true while actually playing — the title screen sits at
// scroll 0 too, and must not wear the stage banner.
export function drawWorld(ctx, scrollPx, distM, time, showBanner = true) {
  const stage = stageFor(distM);
  const W = 1280;
  const H = 720;
  const groundY = 620;

  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, stage.sky[0]);
  sky.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, groundY);

  // Low autumn sun.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(1050, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
  ctx.beginPath();
  ctx.arc(1050, 110, 70 + Math.sin(time * 1.4) * 4, 0, Math.PI * 2);
  ctx.fill();

  // Clouds drift slowly.
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 360 - scrollPx * 0.08 + time * 6) % 1500 + 1500) % 1500 - 110;
    drawCloud(ctx, cx, 70 + i * 42, 0.8 + (i % 2) * 0.35);
  }

  // Far silhouettes: barns and farmhouses, slow parallax.
  const far = scrollPx * 0.25;
  for (let i = 0; i < 6; i++) {
    const bx = ((i * 520 - far) % 2600 + 2600) % 2600 - 200;
    if (i % 2 === 0) drawBarn(ctx, bx, groundY, 0.9, 'rgba(122, 74, 38, 0.55)');
    else drawHouse(ctx, bx, groundY, 0.85, 'rgba(96, 62, 40, 0.55)');
  }

  // Near trees, faster parallax.
  const near = scrollPx * 0.55;
  for (let i = 0; i < 8; i++) {
    const tx = ((i * 300 - near) % 2400 + 2400) % 2400 - 100;
    drawTree(ctx, tx, groundY, 0.8 + (i % 3) * 0.2, i % 2 === 0 ? '#c96a2e' : '#a34d1e');
  }

  // Fence posts marching past.
  ctx.fillStyle = '#6e4f2a';
  const postGap = 140;
  const postOff = scrollPx % postGap;
  for (let x = -postOff; x < W + postGap; x += postGap) {
    ctx.fillRect(x, groundY - 44, 8, 44);
  }
  ctx.fillRect(0, groundY - 40, W, 5);

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, groundY, W, 10);
  // Scuffed dirt dashes rushing past.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  const dashGap = 90;
  const dashOff = scrollPx % dashGap;
  for (let x = -dashOff; x < W + dashGap; x += dashGap) {
    ctx.fillRect(x, groundY + 34, 34, 5);
    ctx.fillRect(x + 50, groundY + 66, 22, 4);
  }

  // Stage banner when the stage changes (first 3 seconds of a stage).
  const intoStage = distM - stage.from;
  if (showBanner && intoStage < 26) {
    const a = intoStage < 20 ? 1 : (26 - intoStage) / 6;
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(29, 19, 11, 0.75)';
    ctx.fillRect(0, 300, W, 64);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(stage.name, W / 2, 344);
    ctx.globalAlpha = 1;
  }
}
