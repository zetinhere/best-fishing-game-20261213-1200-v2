// Synthesized sound: sonar ping, splash, reel clicks, strike thump,
// market chime, and a low sea wash. No audio files, all WebAudio.
let ctx = null, muted = false, seaGain = null;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  // Sea wash: filtered noise, breathing slowly.
  const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
  const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
  seaGain = ctx.createGain(); seaGain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(seaGain.gain);
  src.connect(filt); filt.connect(seaGain); seaGain.connect(ctx.destination);
  src.start(); lfo.start();
}
export const toggleMute = () => { muted = !muted; if (seaGain) seaGain.gain.value = muted ? 0 : 0.05; return muted; };
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noiseBurst(dur, freq, vol = 0.14) {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(ctx.destination); src.start();
}

export const sfx = {
  ping() { tone(1180, 0.55, 'sine', 0.13, 1160); tone(2360, 0.3, 'sine', 0.04); },
  stroke(cad) { noiseBurst(0.09, cad === 'dart' ? 2400 : 1500, 0.05); },
  splash() { noiseBurst(0.28, 900, 0.16); tone(320, 0.18, 'sine', 0.06, 140); },
  strike() { tone(96, 0.3, 'triangle', 0.3, 55); noiseBurst(0.2, 700, 0.2); },
  reelclick() { noiseBurst(0.03, 3200, 0.045); },
  turn() { tone(520, 0.12, 'triangle', 0.07, 700); },
  landed() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, null, i * 0.09)); noiseBurst(0.35, 800, 0.12); },
  lost() { tone(300, 0.5, 'sawtooth', 0.07, 90); },
  sold() { [880, 1175, 1568].forEach((f, i) => tone(f, 0.22, 'sine', 0.11, null, i * 0.07)); },
  bought() { tone(660, 0.16, 'triangle', 0.12); tone(990, 0.24, 'triangle', 0.12, null, 0.09); },
  contract() { [587, 880].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, null, i * 0.11)); },
  market() { tone(740, 0.18, 'sine', 0.06); },
  dawn() { [392, 523, 659].forEach((f, i) => tone(f, 0.5, 'sine', 0.08, null, i * 0.16)); },
};
