// Every sound in Graviflip is generated here with WebAudio: mined blocks crunch, placed blocks thud,
// crystals chime, a gravity flip whooshes, and the win and loss screens play little arpeggios. A quiet
// ambient pad loops underneath it all. No sound files, no samples loaded.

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
    jump2() {
      tone('triangle', 430, 700, 0, 0.08, 0.1);
      crunch(0, 0.08, 0.1, 1600, 1.2);
    },
    fall() {
      tone('triangle', 120, 78, 0, 0.14, 0.16);
      crunch(0, 0.12, 0.16, 420, 1.1);
    },
    star() {
      [784, 988, 1175, 1568].forEach((f, i) => tone('sine', f, f, i * 0.06, 0.3, 0.2));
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

  // --- ambient music: a slow pad and two distant bells, four chords, looping. Quiet by design.
  let musicWanted = false;
  let musicOn = false;
  let musicBus = null;
  let musicTimer = 0;
  let musicStep = 0;
  const CHORDS = [
    [220, 261.63, 329.63, 392], // A minor
    [196, 246.94, 293.66, 349.23], // G
    [174.61, 220, 261.63, 329.63], // F
    [164.81, 196, 246.94, 311.13], // E
  ];
  const BELLS = [659.25, 783.99, 880, 987.77, 783.99, 659.25, 587.33, 493.88];

  function padNote(freq, at, duration) {
    const osc = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(880, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.1, at + duration * 0.38);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(filter).connect(gain).connect(musicBus);
    osc.start(at);
    osc.stop(at + duration + 0.1);
  }

  function bellNote(freq, at) {
    for (const [mult, volume, length] of [[1, 0.09, 1.9], [2.01, 0.035, 1.2]]) {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * mult, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      osc.connect(gain).connect(musicBus);
      osc.start(at);
      osc.stop(at + length + 0.05);
    }
  }

  /** The next eight seconds of the loop, scheduled a little ahead so it never stumbles. */
  function scheduleMusic() {
    if (!musicOn || !context) return;
    const at = context.currentTime + 0.08;
    for (const freq of CHORDS[musicStep % CHORDS.length]) padNote(freq, at, 8.4);
    bellNote(BELLS[musicStep % BELLS.length], at + 1.4);
    bellNote(BELLS[(musicStep + 3) % BELLS.length] / 2, at + 4.6);
    musicStep += 1;
  }

  function startMusic() {
    musicWanted = true;
    if (muted || musicOn) return;
    if (!ensure()) return;
    musicBus = context.createGain();
    musicBus.gain.value = 0.45;
    musicBus.connect(master);
    musicOn = true;
    musicStep = 0;
    scheduleMusic();
    musicTimer = setInterval(scheduleMusic, 8000);
  }

  function stopMusic() {
    if (musicTimer !== 0) clearInterval(musicTimer);
    musicTimer = 0;
    if (musicBus) {
      const old = musicBus;
      try {
        old.gain.setValueAtTime(0, context.currentTime);
      } catch {
        // A closing context takes its nodes with it.
      }
      setTimeout(() => old.disconnect(), 60);
    }
    musicBus = null;
    musicOn = false;
  }

  return {
    play(name) {
      if (muted) return;
      if (!ensure()) return;
      sounds[name]?.();
    },
    startMusic,
    stopMusic,
    toggle() {
      muted = !muted;
      if (muted) stopMusic();
      else if (musicWanted) startMusic();
      return muted;
    },
    setMuted(value) {
      muted = Boolean(value);
      if (muted) stopMusic();
    },
    unlock() {
      ensure();
    },
  };
}
