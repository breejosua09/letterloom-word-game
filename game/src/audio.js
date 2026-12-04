// audio.js — tiny WebAudio bleeps, generated in code, no sound files.
// All sounds are optional: a missing AudioContext never breaks the game.
let audioContext = null;
let muted = false;

function ensureContext() {
  if (audioContext) return audioContext;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  audioContext = new Ctor();
  return audioContext;
}

/** Play one short tone (frequency in Hz, seconds, sine or triangle wave). */
export function playTone(freq, seconds = 0.08, type = 'sine', volume = 0.05) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function playPick() { playTone(520, 0.05, 'sine', 0.04); }
export function playAccept() { playTone(660, 0.09, 'sine', 0.06); playTone(880, 0.12, 'sine', 0.05); }
export function playChain() { playTone(660, 0.07, 'triangle', 0.06); playTone(990, 0.12, 'triangle', 0.06); }
export function playReject() { playTone(180, 0.15, 'sawtooth', 0.04); }
export function playEnd() { playTone(523, 0.12, 'sine', 0.06); playTone(392, 0.12, 'sine', 0.06); playTone(330, 0.2, 'sine', 0.06); }

/** Toggle sound on/off; returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() { return muted; }
