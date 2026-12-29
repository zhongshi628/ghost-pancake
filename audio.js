// ============================================================================
// 16-Bit Cozy Retro Audio Engine (Web Audio API, zero external assets)
// ============================================================================

class RetroAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freq, dur, type = 'square', vol = 0.08, delay = 0, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur = 0.08, vol = 0.06, delay = 0) {
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    src.start(t);
  }

  cook() {
    this.noise(0.11, 0.05);
    this.tone(330, 0.07, 'triangle', 0.08, 0, 440);
  }

  merge(level = 2) {
    const base = 392 * Math.pow(1.12, level - 1);
    this.tone(base, 0.08, 'square', 0.06, 0);
    this.tone(base * 1.25, 0.09, 'square', 0.06, 0.06);
    this.tone(base * 1.5, 0.14, 'triangle', 0.09, 0.12);
  }

  serve() {
    // Classic 16-bit cozy coin chime!
    this.tone(987.77, 0.07, 'square', 0.06, 0);
    this.tone(1318.51, 0.22, 'square', 0.06, 0.07);
  }

  bonk() {
    this.noise(0.07, 0.09, 0);
    this.tone(240, 0.12, 'sawtooth', 0.09, 0, 90);
    this.tone(784, 0.12, 'square', 0.06, 0.08);
  }

  fail() {
    this.tone(280, 0.12, 'sawtooth', 0.07, 0, 180);
    this.tone(180, 0.18, 'sawtooth', 0.07, 0.11, 110);
  }

  click() {
    this.tone(520, 0.04, 'triangle', 0.06, 0, 620);
  }

  nightClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this.tone(n, 0.16, 'square', 0.055, i * 0.09));
  }
}

export const sfx = new RetroAudio();
