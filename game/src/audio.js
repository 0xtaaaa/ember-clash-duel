// audio.js — all sound is synthesized with WebAudio oscillators and noise.
// No audio files, no network. Created lazily on the first user gesture so the
// browser's autoplay policy is satisfied; demo/attract mode stays silent.

let ctx = null;
let master = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, lowpass) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
}

// Named sound effects used by combat.js and game.js.
export const sfx = {
  jab() { noiseBurst(0.07, 0.5, 2600); tone(190, 0.06, 'square', 0.18, 90); },
  heavy() { noiseBurst(0.14, 0.7, 1500); tone(120, 0.16, 'sawtooth', 0.28, 45); },
  sweep() { noiseBurst(0.1, 0.55, 1200); tone(150, 0.1, 'triangle', 0.25, 60); },
  block() { tone(420, 0.07, 'square', 0.2, 300); noiseBurst(0.05, 0.3, 4000); },
  jump() { tone(260, 0.12, 'sine', 0.16, 520); },
  ko() {
    tone(90, 0.5, 'sawtooth', 0.35, 40);
    noiseBurst(0.4, 0.6, 900);
    tone(55, 0.6, 'sine', 0.3, 30);
  },
  round() { tone(523, 0.1, 'square', 0.2); tone(784, 0.18, 'square', 0.2); },
  super() {
    tone(180, 0.35, 'sawtooth', 0.3, 720);
    noiseBurst(0.3, 0.5, 3000);
  },
};
