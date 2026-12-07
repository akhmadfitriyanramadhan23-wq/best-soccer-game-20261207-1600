// All sound is synthesised with WebAudio — no audio files, no network.
// Every function is safe to call before the audio context exists (it no-ops).
let ctx = null;
let crowdGain = null;
let crowdOn = false;

function ensure() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.0;
    crowdGain.connect(ctx.destination);
    // A looped, filtered noise bed is the crowd murmur.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filt = ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 500;
    filt.Q.value = 0.6;
    src.connect(filt);
    filt.connect(crowdGain);
    src.start();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  const c = ensure();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.15, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur + 0.02);
}

function noiseBurst(dur, vol, freq) {
  const c = ensure();
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = freq || 1200;
  const g = c.createGain();
  g.gain.value = vol || 0.2;
  src.connect(filt);
  filt.connect(g);
  g.connect(c.destination);
  src.start();
}

export function unlockAudio() { ensure(); }
export function sfxKick(power) { noiseBurst(0.09, 0.12 + power * 0.25, 900); tone(140, 0.08, 'sine', 0.2, 70); }
export function sfxWhistle(long) {
  tone(2200, long ? 0.7 : 0.22, 'square', 0.06);
  if (long) { setTimeout(() => tone(2200, 0.5, 'square', 0.06), 120); setTimeout(() => tone(2200, 0.7, 'square', 0.06), 320); }
}
export function sfxClick() { tone(660, 0.05, 'triangle', 0.08); }
export function sfxGoal() {
  // A little rising jingle, then the crowd swells.
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.14), i * 90));
  setCrowd(1);
  setTimeout(() => setCrowd(0.35), 2600);
}
export function sfxSave() { noiseBurst(0.15, 0.18, 700); tone(300, 0.12, 'sine', 0.12, 180); }
export function setCrowd(level) {
  const c = ensure();
  if (!c || !crowdGain) return;
  crowdOn = level > 0.05;
  crowdGain.gain.linearRampToValueAtTime(level * 0.06, c.currentTime + 0.4);
}
export function crowdIsOn() { return crowdOn; }
