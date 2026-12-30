// Sounds are made as they are needed, not played back from files. There is one: the
// breaking of something. It is a crack of noise, a thump under it, and the clatter of
// the pieces coming down, each shaped by what broke and how big it was.
export class Sound {
  constructor() {
    this.ctx = null;
  }

  // Browsers only let sound start from something the player did. Call this from any
  // key, click or touch.
  unlock() {
    if (!this.ctx) {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return;
      this.ctx = new Context();
      const length = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, length, length);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      this.out = this.ctx.createDynamicsCompressor();
      this.out.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  // A burst of noise through one filter, loud at `at` and gone `life` seconds later.
  burst(at, life, loud, type, frequency, q = 0.8) {
    const source = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter(), gain = this.ctx.createGain();
    source.buffer = this.noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(loud, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + life);
    source.connect(filter).connect(gain).connect(this.out);
    source.start(at, Math.random() * 0.8);
    source.stop(at + life + 0.02);
  }

  // `kind` is what broke ('door', 'wood', 'cloth'); `weight` runs from about 0.5 for a
  // bench to 1.5 for a door or a cart.
  smash(kind, weight) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime, loud = Math.min(1, 0.45 * weight);
    if (kind === 'cloth') {
      this.burst(now, 0.16, loud, 'lowpass', 320);
      this.burst(now + 0.02, 0.32, loud * 0.35, 'highpass', 3200);
      return;
    }
    this.burst(now, 0.07, loud, 'highpass', 1700);                          // the crack
    this.burst(now, 0.2 + 0.1 * weight, loud * 0.9, 'bandpass', 380 / weight, 1.1);   // the body of it giving way
    const thump = this.ctx.createOscillator(), gain = this.ctx.createGain();
    thump.frequency.setValueAtTime(150 / weight, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    gain.gain.setValueAtTime(loud * 0.9, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    thump.connect(gain).connect(this.out);
    thump.start(now);
    thump.stop(now + 0.22);
    const pieces = Math.round(4 + 4 * weight);                               // the pieces landing
    for (let i = 0; i < pieces; i++) {
      this.burst(now + 0.07 + Math.random() * (0.25 + 0.2 * weight), 0.05, loud * (0.12 + Math.random() * 0.2), 'bandpass', 600 + Math.random() * 2200, 6);
    }
  }
}
