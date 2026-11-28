// Every sound in Graviflip is generated here with WebAudio: mined blocks crunch, placed blocks thud,
// crystals chime, a gravity flip whooshes, and the win and loss screens play little arpeggios. No
// sound files, no samples loaded.

export function createAudio() {
  let context = null;
  let master = null;
  let noise = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!context) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = 0.22;
      master.connect(context.destination);
      const length = Math.floor(context.sampleRate * 0.5);
      noise = context.createBuffer(1, length, context.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  /** One oscillator note, optionally sweeping from `from` to `to` hertz. */
  function tone(type, from, to, start, duration, volume) {
    const ctx = context;
    const at = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, from), at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain).connect(master);
    osc.start(at);
    osc.stop(at + duration + 0.03);
  }

  /** A filtered burst of noise, for crunches and whooshes. */
  function crunch(start, duration, volume, frequency, q) {
    const ctx = context;
    const at = ctx.currentTime + start;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(frequency, at);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, frequency * 0.4), at + duration);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(at);
    source.stop(at + duration + 0.02);
  }

  const sounds = {
    break() {
      crunch(0, 0.1, 0.5, 1200, 0.9);
      tone('triangle', 140, 70, 0, 0.09, 0.25);
    },
    place() {
      crunch(0, 0.06, 0.22, 500, 1.4);
      tone('square', 190, 120, 0, 0.07, 0.18);
    },
    jump() {
      tone('triangle', 300, 520, 0, 0.09, 0.12);
    },
    pickup() {
      tone('triangle', 520, 520, 0, 0.07, 0.22);
      tone('triangle', 780, 780, 0.06, 0.1, 0.2);
    },
    crystal() {
      tone('sine', 660, 660, 0, 0.16, 0.26);
      tone('sine', 990, 990, 0.08, 0.2, 0.22);
      tone('sine', 1320, 1320, 0.16, 0.3, 0.18);
    },
    fruit() {
      tone('sine', 420, 880, 0, 0.3, 0.2);
      tone('sine', 880, 1320, 0.1, 0.35, 0.12);
    },
    flip() {
      tone('sawtooth', 110, 760, 0, 0.5, 0.12);
      tone('sine', 760, 110, 0.45, 0.35, 0.12);
      crunch(0, 0.55, 0.3, 700, 0.6);
    },
    hurt() {
      tone('square', 160, 60, 0, 0.35, 0.25);
      crunch(0, 0.2, 0.3, 300, 0.8);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, i * 0.13, 0.4, 0.22));
    },
    lose() {
      [330, 262, 196, 131].forEach((f, i) => tone('sawtooth', f, f * 0.98, i * 0.17, 0.5, 0.14));
    },
    start() {
      tone('triangle', 392, 392, 0, 0.12, 0.2);
      tone('triangle', 587, 587, 0.1, 0.18, 0.2);
    },
    warning() {
      tone('square', 880, 880, 0, 0.07, 0.1);
    },
  };

  return {
    play(name) {
      if (muted) return;
      if (!ensure()) return;
      sounds[name]?.();
    },
    toggle() {
      muted = !muted;
      return muted;
    },
    setMuted(value) {
      muted = Boolean(value);
    },
    unlock() {
      ensure();
    },
  };
}
