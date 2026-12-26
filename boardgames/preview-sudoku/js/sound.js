// Short sounds made on the spot, so there are no audio files to load.
let ctx = null;
export function knock(on, kind, took = 0) {
  if (!on) return; try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); const t = ctx.currentTime;
    const tone = (f, at, len, vol, type = 'sine') => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + at + len); g.gain.setValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.001, t + at + len); o.connect(g).connect(ctx.destination); o.start(t + at); o.stop(t + at + len); };
    if (kind === 'end') [523, 659, 784].forEach((f, i) => tone(f, i * 0.13, 0.4, 0.12, 'triangle')); else { tone(kind === 'go' ? 1250 : kind === 'xiangqi' ? 420 : 620, 0, 0.09, 0.3, 'triangle'); if (took) tone(900, 0.07, 0.1, 0.18, 'triangle'); }
  } catch { /* no sound on this device */ }
}
