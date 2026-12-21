// Synthesized sound: a puttering engine whose pitch follows the
// throttle, wind that rises with speed, a lantern chime for each
// ring, and a soft thud for the hull. No audio files, all WebAudio.

export class MailAudio {
  constructor() {
    this.ctx = null;
    this.engine = null;
    this.windGain = null;
  }

  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const ctx = this.ctx;
    this.engine = ctx.createOscillator();
    this.engine.type = 'sawtooth';
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.0;
    this.engine.connect(engineFilter).connect(this.engineGain).connect(ctx.destination);
    this.engine.start();

    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 900;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.0;
    wind.connect(windFilter).connect(this.windGain).connect(ctx.destination);
    wind.start();
  }

  update(flight) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const flying = flight.state === 'flying';
    this.engine.frequency.setTargetAtTime(52 + flight.throttle * 74, t, 0.1);
    this.engineGain.gain.setTargetAtTime(flying ? 0.035 + flight.throttle * 0.05 : 0, t, 0.2);
    this.windGain.gain.setTargetAtTime(flying ? Math.max(0, (flight.speed - 60)) / 2600 : 0, t, 0.3);
  }

  tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const start = ctx.currentTime + when;
    g.gain.setValueAtTime(gain, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  play(event) {
    this.ensure();
    if (!this.ctx) return;
    if (event === 'chime') { this.tone(880, 0.5); this.tone(1318, 0.7, 'sine', 0.09, 0.09); }
    if (event === 'thud') this.tone(72, 0.35, 'triangle', 0.22);
    if (event === 'fanfare') [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.12, i * 0.14));
  }
}
