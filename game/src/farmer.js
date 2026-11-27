// The farmer: overalls, straw hat, pitchfork, and a grudge. He never stops
// walking. The gap between him and the turkey is the real health bar — stumble
// and he gains, grab corn or hide and he falls behind.

export const CATCH_GAP = 42;

export function makeFarmer() {
  return {
    gap: 320, // px behind the turkey
    state: 'chase', // chase | search | corner
    searchT: 0,
    walkPhase: 0,
    armSwing: 0,
  };
}

export function resetFarmer(f) {
  f.gap = 320;
  f.state = 'chase';
  f.searchT = 0;
  f.walkPhase = 0;
}

// dt seconds; speedPx is the world's scroll speed; turkeyHidden this frame.
export function updateFarmer(f, dt, speedPx, turkeyHidden) {
  f.walkPhase += dt * 9;
  f.armSwing = Math.sin(f.walkPhase) * 0.5;
  if (f.state === 'search') {
    f.searchT -= dt;
    // Puzzled farmer shuffles in place, scanning the hay.
    if (f.searchT <= 0) f.state = 'chase';
    return;
  }
  // He closes in slowly as the run gets faster, and faster when close.
  const closing = 5 + speedPx * 0.012 + (f.gap < 160 ? 14 : 0);
  f.gap -= closing * dt;
  if (turkeyHidden) {
    // He lost the scent: falls back and starts searching.
    f.gap += 150;
    f.state = 'search';
    f.searchT = 1.8;
  }
  f.state = f.gap < 150 ? 'corner' : 'chase';
}

// Draw at screen x (already computed by the caller). Feet at groundY.
export function drawFarmer(ctx, x, groundY, f, time) {
  if (x < -110) return; // off the left edge: the HUD arrow speaks for him
  const bob = Math.sin(f.walkPhase) * 2;
  ctx.save();
  ctx.translate(x, groundY + bob);

  // Legs (blue overalls).
  const swing = Math.sin(f.walkPhase) * 9;
  ctx.strokeStyle = '#2e4a7a';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, -34);
  ctx.lineTo(-7 + swing, 0);
  ctx.moveTo(7, -34);
  ctx.lineTo(7 - swing, 0);
  ctx.stroke();

  // Body: overalls + red shirt.
  ctx.fillStyle = '#b03a2e';
  ctx.beginPath();
  ctx.ellipse(0, -52, 19, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e4a7a';
  ctx.fillRect(-15, -58, 30, 26);

  // Arm + pitchfork, held forward, jabbing as he closes in.
  const reach = f.state === 'corner' ? 14 : 6;
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(12, -58);
  ctx.lineTo(34 + reach + Math.sin(time * 6) * 3, -78);
  ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(34 + reach + i * 5, -78);
    ctx.lineTo(38 + reach + i * 5, -92);
    ctx.stroke();
  }

  // Head + straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(2, -76, 12, 0, Math.PI * 2);
  ctx.fill();
  // Moustache.
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(-4, -70, 14, 4);
  // Eyes: angry when cornering.
  ctx.fillStyle = '#1d130b';
  ctx.beginPath();
  ctx.arc(5, -79, 1.8, 0, Math.PI * 2);
  ctx.arc(11, -79, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e8c95a';
  ctx.beginPath();
  ctx.ellipse(2, -84, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-8, -98, 20, 12);
  ctx.fillStyle = '#b03a2e';
  ctx.fillRect(-8, -88, 20, 4);

  // "!" when he is about to grab the bird.
  if (f.state === 'corner') {
    ctx.fillStyle = '#ff2e2e';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 2, -116);
  }
  ctx.restore();
}
