'use strict';
const Music = (() => {
  let enabled = true;
  let unlocked = false;
  let appActive = true;
  let adCount = 0;
  let track;

  function sync() {
    if (!unlocked || !enabled || !appActive || document.hidden || adCount > 0) {
      track?.pause();
      return;
    }
    if (!track) {
      track = new Audio('assets/audio/bakery-theme.mp3');
      track.loop = true;
    }
    if (track.paused) track.play().catch(() => {});
  }

  document.addEventListener('visibilitychange', sync);
  window.addEventListener('apppause', () => { appActive = false; sync(); });
  window.addEventListener('appresume', () => { appActive = true; sync(); });

  return {
    unlock() { unlocked = true; sync(); },
    set(on) { enabled = on; sync(); },
    async duringAd(showAd) {
      adCount++;
      sync();
      try { return await showAd(); }
      finally { adCount--; sync(); }
    },
  };
})();

/* Synthesised game sound effects. */
const SFX = (() => {
  let ctx = null, enabled = true, master = null;
  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ctx = new C(); master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.3, when = 0, slide = 0) {
    const c = ac(); if (!c || !enabled) return;
    const t0 = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol = 0.2, when = 0, freq = 1200, q = 0.8) {
    const c = ac(); if (!c || !enabled) return;
    const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(master); s.start(c.currentTime + when);
  }
  const P = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5];
  return {
    unlock() { ac(); Music.unlock(); },
    set(on) { enabled = !!on; },
    get on() { return enabled; },
    tap() { tone(330, 0.050, 'sine', 0.18, 0, 0.62); tone(660, 0.026, 'sine', 0.045); },
    spawn() { tone(380, 0.12, 'triangle', 0.22, 0, 1.8); noise(0.08, 0.08, 0, 2500); },
    merge(l = 1) { const b = P[Math.min(l, 7)]; tone(b, 0.16, 'triangle', 0.25); tone(b * 1.5, 0.22, 'sine', 0.18, 0.06); noise(0.12, 0.06, 0, 4000, 2); },
    drop() { tone(260, 0.07, 'sine', 0.15); },
    coin() { tone(1318, 0.07, 'square', 0.08); tone(1760, 0.12, 'square', 0.07, 0.06); },
    star() { [0, 1, 2].forEach(i => tone(P[i * 2 + 2], 0.14, 'triangle', 0.18, i * 0.07)); },
    deliver() { [0, 2, 4, 5].forEach((k, i) => tone(P[k], 0.18, 'triangle', 0.2, i * 0.07)); },
    error() { tone(180, 0.18, 'sawtooth', 0.1, 0, 0.7); },
    rubble() { noise(0.35, 0.25, 0, 400, 0.6); tone(120, 0.2, 'sine', 0.2, 0, 0.5); },
    levelup() { [0, 2, 4, 7].forEach((k, i) => tone(P[k], 0.3, 'triangle', 0.22, i * 0.11)); },
    build() { noise(0.25, 0.18, 0, 600, 0.7); [3, 5, 7].forEach((k, i) => tone(P[k], 0.3, 'sine', 0.18, 0.2 + i * 0.12)); },
    page() { noise(0.25, 0.12, 0, 3000, 0.5); },
    open() { tone(520, 0.08, 'sine', 0.14); tone(780, 0.1, 'sine', 0.12, 0.05); },
    close() { tone(620, 0.08, 'sine', 0.12); tone(420, 0.1, 'sine', 0.1, 0.05); },
  };
})();
