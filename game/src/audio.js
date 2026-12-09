// Synthesized WebAudio pinball sounds — no audio files, no network.
let ctx = null, master = null, muted = false;
export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.32; master.connect(ctx.destination);
  } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.32; return muted; }
function tone(freq, dur = 0.09, type = 'sine', vol = 0.5, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur = 0.06, vol = 0.35, freq = 1800) {
  if (!ctx || muted) return;
  const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start();
}
export const sfx = {
  flipper: () => { noise(0.045, 0.28, 900); tone(150, 0.05, 'square', 0.16, -60); },
  bumper: () => { tone(880, 0.12, 'triangle', 0.5, 520); noise(0.05, 0.3, 3200); },
  sling: () => { tone(320, 0.08, 'square', 0.3, 240); noise(0.04, 0.25, 1400); },
  target: () => { tone(660, 0.09, 'triangle', 0.45, 330); },
  rollover: () => tone(1180, 0.1, 'sine', 0.4, 300),
  ramp: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'triangle', 0.42), i * 65)); },
  launch: () => { noise(0.16, 0.4, 600); tone(180, 0.2, 'sawtooth', 0.18, 420); },
  drain: () => tone(420, 0.5, 'sawtooth', 0.25, -320),
  jackpot: () => { [784, 988, 1175, 1568, 2093].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.5), i * 80)); },
  multiball: () => { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'square', 0.28), i * 70)); },
  wall: () => noise(0.03, 0.12, 1100),
};
