// Tiny synthesized sounds with the Web Audio API. No audio files, nothing fetched.
// Everything stays silent until the player first presses a key or clicks (browser
// autoplay rules), and shot mode never creates an audio context at all.

let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

export function ensureAudio() {
  if (ctx || muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch (e) {
    ctx = null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch (e) {
    // Sound is garnish; a failed beep must never break the game.
  }
}

export function soundJump() {
  tone(320, 0.16, 'square', 0.05, 640);
}

export function soundCorn() {
  tone(880, 0.09, 'sine', 0.07, 1320);
}

export function soundHide() {
  tone(240, 0.2, 'triangle', 0.06, 180);
}

export function soundHit() {
  tone(160, 0.25, 'sawtooth', 0.09, 60);
}

export function soundCaught() {
  tone(392, 0.22, 'sawtooth', 0.08, 370);
  setTimeout(() => tone(311, 0.3, 'sawtooth', 0.08, 262), 200);
  setTimeout(() => tone(233, 0.5, 'sawtooth', 0.08, 175), 420);
}

export function soundEscape() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.08), i * 130));
}

export function soundClick() {
  tone(660, 0.06, 'sine', 0.05);
}
