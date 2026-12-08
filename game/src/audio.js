// Tiny WebAudio synth: whistle, kick thump, post ping, crowd swell on goals.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type, gain, slideTo) {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
export const sfx = {
  kick(power = 0.5) { tone(120 + power * 60, 0.12, 'sine', 0.25, 55); },
  whistle() { tone(2200, 0.35, 'square', 0.05); setTimeout(() => tone(2200, 0.5, 'square', 0.05), 380); },
  post() { tone(1400, 0.4, 'triangle', 0.18, 900); },
  tackle() { tone(200, 0.1, 'sawtooth', 0.08, 90); },
  goal() {
    tone(523, 0.22, 'triangle', 0.16); setTimeout(() => tone(659, 0.22, 'triangle', 0.16), 160);
    setTimeout(() => tone(784, 0.5, 'triangle', 0.2), 320);
    const a = ac(); if (!a) return;
    const len = a.sampleRate * 1.2, buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) * 0.12;
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900;
    src.connect(f).connect(a.destination); src.start();
  },
};
