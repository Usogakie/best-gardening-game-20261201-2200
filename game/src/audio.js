// audio.js — every sound is synthesised live with WebAudio: no audio files, no network.
// One clear job: bleeps, splashes, chimes and a gentle music loop.

let ctx = null;
let master = null;
let musicTimer = null;
let muted = false;
let musicStep = 0;

// A soft pentatonic garden melody, one note per step.
const MELODY = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0,
  523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 523.25];
const BASS = [130.81, 130.81, 196.0, 146.83, 130.81, 130.81, 196.0, 146.83,
  130.81, 196.0, 146.83, 174.61, 196.0, 146.83, 130.81, 130.81];

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  } catch (e) {
    return false;
  }
}

// Call from the first user gesture: browsers only allow audio after one.
export function unlockAudio() {
  if (ensureAudio()) startMusic();
}

function tone(freq, dur, type, vol, when) {
  if (!ctx || muted) return;
  const t = when || ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 1200;
  const g = ctx.createGain();
  g.gain.value = vol || 0.25;
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start();
}

export function playClick() {
  if (!ensureAudio()) return;
  tone(660, 0.07, 'triangle', 0.15);
}

export function playPlant() {
  if (!ensureAudio()) return;
  tone(392, 0.12, 'sine', 0.2);
  tone(523.25, 0.16, 'sine', 0.18, ctx.currentTime + 0.07);
}

export function playWater() {
  if (!ensureAudio()) return;
  noiseBurst(0.45, 0.3, 900);
  tone(300, 0.3, 'sine', 0.06);
}

export function playHarvest() {
  if (!ensureAudio()) return;
  tone(523.25, 0.12, 'triangle', 0.2);
  tone(659.25, 0.12, 'triangle', 0.2, ctx.currentTime + 0.08);
  tone(783.99, 0.2, 'triangle', 0.22, ctx.currentTime + 0.16);
}

export function playCoin() {
  if (!ensureAudio()) return;
  tone(987.77, 0.09, 'square', 0.08);
  tone(1318.5, 0.16, 'square', 0.08, ctx.currentTime + 0.08);
}

export function playError() {
  if (!ensureAudio()) return;
  tone(180, 0.15, 'sawtooth', 0.1);
}

export function playDayJingle() {
  if (!ensureAudio()) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, ctx.currentTime + i * 0.11));
}

export function playFeatFanfare() {
  if (!ensureAudio()) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((f, i) => tone(f, 0.25, 'triangle', 0.16, ctx.currentTime + i * 0.1));
}

function startMusic() {
  if (musicTimer || !ctx) return;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const step = musicStep % MELODY.length;
    tone(MELODY[step], 0.5, 'sine', 0.05);
    if (step % 4 === 0) tone(BASS[step], 0.9, 'sine', 0.04);
    musicStep++;
  }, 420);
}
