// The HUD: score, distance to freedom, lives, and the farmer's shadow.
// Everything a screenshot needs to read as "a run in play" lives here.

import { FREEDOM_M, stageFor } from './world.js';

export function drawHud(ctx, state) {
  const W = 1280;
  ctx.save();

  // Top bar.
  ctx.fillStyle = 'rgba(29, 19, 11, 0.72)';
  ctx.fillRect(0, 0, W, 58);

  // Lives as hearts.
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 36;
    const y = 30;
    ctx.fillStyle = i < state.lives ? '#ff4d4d' : 'rgba(255, 255, 255, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x, y + 8);
    ctx.bezierCurveTo(x - 12, y - 4, x - 6, y - 12, x, y - 4);
    ctx.bezierCurveTo(x + 6, y - 12, x + 12, y - 4, x, y + 8);
    ctx.fill();
  }

  // Score.
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE ' + state.score, 150, 38);

  // Stage name.
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(stageFor(state.distM).name, W / 2, 36);

  // Distance to freedom + progress bar.
  const remaining = Math.max(0, FREEDOM_M - state.distM);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(remaining + 'm TO FREEDOM', W - 24, 34);
  const barW = 260;
  const barX = W - 24 - barW;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(barX, 44, barW, 8);
  ctx.fillStyle = '#7fae4e';
  ctx.fillRect(barX, 44, barW * Math.min(1, state.distM / FREEDOM_M), 8);

  // Farmer proximity warning: a red arrow at the left edge when he is close.
  if (state.farmerGap < 220 && state.phase === 'play') {
    const pulse = 0.55 + 0.45 * Math.sin(state.time * 8);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ff2e2e';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('◀ FARMER!', 14, 120);
    ctx.globalAlpha = 1;
  }

  // "HIDE!" prompt when a hay bale is right under the bird.
  if (state.nearBale && state.phase === 'play' && !state.turkey.hidden) {
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOLD ↓ TO HIDE IN THE HAY!', W / 2, 110);
  }

  // "HIDDEN!" while tucked away.
  if (state.turkey.hidden) {
    ctx.fillStyle = '#b6ff9e';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('HIDDEN — HE LOST YOU!', W / 2, 110);
  }

  ctx.restore();
}
