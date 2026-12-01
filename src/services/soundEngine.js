// Procedural Web Audio API synthesizer for ambient rain, lofi pad, and cozy UI SFX (zero external audio files).

class PloiJaiSoundEngine {
  constructor() {
    this.ctx = null;
    this.rainNodes = null;
    this.padNodes = null;
    this.padTimer = null;
    this.rainEnabled = false;
    this.lofiEnabled = false;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setRain(enabled) {
    this.rainEnabled = Boolean(enabled);
    if (this.rainEnabled) {
      this.startRain();
    } else {
      this.stopRain();
    }
    return this.rainEnabled;
  }

  setLofiPad(enabled) {
    this.lofiEnabled = Boolean(enabled);
    if (this.lofiEnabled) {
      this.startLofiPad();
    } else {
      this.stopLofiPad();
    }
    return this.lofiEnabled;
  }

  startRain() {
    if (this.rainNodes) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Generate 3 seconds of warm pink-brown noise for natural window rain
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.035;
      b6 = white * 0.115926;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1250;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 180;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 1.1);

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(masterGain);
    masterGain.connect(ctx.destination);
    source.start();

    this.rainNodes = { source, masterGain };
  }

  stopRain() {
    if (!this.rainNodes || !this.ctx) return;
    const { source, masterGain } = this.rainNodes;
    const now = this.ctx.currentTime;
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
      setTimeout(() => {
        try {
          source.stop();
          source.disconnect();
        } catch {}
      }, 500);
    } catch {}
    this.rainNodes = null;
  }

  startLofiPad() {
    if (this.padNodes) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Warm Lofi jazz chords: Fmaj7 -> Em7 -> Dm7 -> Cmaj7
    const chords = [
      [174.61, 220.00, 261.63, 329.63],
      [164.81, 196.00, 246.94, 293.66],
      [146.83, 174.61, 220.00, 261.63],
      [130.81, 164.81, 196.00, 246.94],
    ];

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    filter.Q.value = 1.2;

    // Subtle tape wow/flutter LFO on filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.28;
    lfoGain.gain.value = 85;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.11, ctx.currentTime + 1.4);

    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    let chordIdx = 0;
    const playChord = () => {
      if (!this.lofiEnabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const notes = chords[chordIdx % chords.length];
      chordIdx += 1;

      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const voiceGain = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        // Slight analog detune
        osc.detune.value = (idx - 1.5) * 4.5;
        osc.frequency.setValueAtTime(freq, now);

        voiceGain.gain.setValueAtTime(0.0001, now);
        voiceGain.gain.linearRampToValueAtTime(0.22, now + 1.1);
        voiceGain.gain.setValueAtTime(0.2, now + 3.2);
        voiceGain.gain.exponentialRampToValueAtTime(0.0008, now + 4.9);

        osc.connect(voiceGain);
        voiceGain.connect(filter);
        osc.start(now);
        osc.stop(now + 5.0);
      });
    };

    playChord();
    this.padTimer = setInterval(playChord, 4400);
    this.padNodes = { lfo, masterGain, filter };
  }

  stopLofiPad() {
    if (this.padTimer) {
      clearInterval(this.padTimer);
      this.padTimer = null;
    }
    if (!this.padNodes || !this.ctx) return;
    const { lfo, masterGain } = this.padNodes;
    const now = this.ctx.currentTime;
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);
      setTimeout(() => {
        try {
          lfo.stop();
          lfo.disconnect();
        } catch {}
      }, 550);
    } catch {}
    this.padNodes = null;
  }

  playLampClick(turningOn) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(turningOn ? 420 : 310, now);
    osc.frequency.exponentialRampToValueAtTime(turningOn ? 620 : 190, now + 0.06);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playCelestialChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + idx * 0.06;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.75);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  }

  playNotification(kind = 'message') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes =
      kind === 'match'
        ? [440, 554.37, 659.25]
        : kind === 'empathy'
          ? [392, 493.88, 587.33]
          : [587.33, 739.99];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = now + i * 0.075;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.065, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }
}

export const soundEngine = new PloiJaiSoundEngine();
