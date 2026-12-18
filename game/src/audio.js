// Synthesised sounds with WebAudio — no audio files. A tiny blip per
// event; created lazily on the first user gesture so browsers allow it.

let ctx = null;
let muted = false;

export function setMuted(m) {
  muted = m;
}

function ac() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

export const sfx = {
  play: () => tone(520, 0.12, 'triangle', 0.12),
  attack: () => tone(180, 0.15, 'sawtooth', 0.1),
  spell: () => tone(760, 0.2, 'sine', 0.12),
  denied: () => tone(120, 0.12, 'square', 0.08),
  win: () => {
    tone(523, 0.2, 'triangle', 0.12);
    setTimeout(() => tone(659, 0.2, 'triangle', 0.12), 140);
    setTimeout(() => tone(784, 0.3, 'triangle', 0.12), 280);
  },
  loss: () => {
    tone(330, 0.25, 'sawtooth', 0.08);
    setTimeout(() => tone(220, 0.35, 'sawtooth', 0.08), 200);
  },
};
