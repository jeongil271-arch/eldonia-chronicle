/* 아주 가벼운 WebAudio 효과음 — 파일 없이 톤을 합성한다. 설정에서 끌 수 있다. */
let ctx = null;
let enabled = true;

export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try { ctx = new AC(); } catch { ctx = null; }
}
export function setSfx(on) { enabled = !!on; }
export function resumeAudio() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

function tone({ freq = 440, dur = 0.12, type = 'sine', gain = 0.09, slide = 0, delay = 0 }) {
  if (!ctx || !enabled) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  tap() { tone({ freq: 620, dur: 0.06, type: 'triangle', gain: 0.06 }); },
  dice() { tone({ freq: 240, dur: 0.09, type: 'square', gain: 0.05 }); tone({ freq: 340, dur: 0.08, type: 'square', gain: 0.04, delay: 0.08 }); },
  step() { tone({ freq: 520, dur: 0.05, type: 'sine', gain: 0.045 }); },
  hit() { tone({ freq: 180, dur: 0.12, type: 'sawtooth', gain: 0.07, slide: -90 }); },
  crit() { tone({ freq: 760, dur: 0.1, type: 'square', gain: 0.06, slide: 220 }); },
  heal() { tone({ freq: 520, dur: 0.16, type: 'sine', gain: 0.06, slide: 260 }); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.16, type: 'triangle', gain: 0.07, delay: i * 0.1 })); },
  lose() { [420, 340, 260].forEach((f, i) => tone({ freq: f, dur: 0.2, type: 'sine', gain: 0.07, delay: i * 0.12 })); },
  reward() { [880, 1180].forEach((f, i) => tone({ freq: f, dur: 0.12, type: 'triangle', gain: 0.055, delay: i * 0.08 })); },
  fail() { tone({ freq: 200, dur: 0.18, type: 'sawtooth', gain: 0.06, slide: -60 }); },
};
