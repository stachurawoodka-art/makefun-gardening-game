// Sunvale Garden — sound. One job: tiny WebAudio synth blips for plant, water,
// harvest, coins and the day-end chime. No audio files, no network.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, seconds, type, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }
  function noise(seconds, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const len = Math.floor(ac.sampleRate * seconds);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const g = ac.createGain();
    g.gain.value = gain;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t0);
  }
  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; },
    plant() { tone(220, 0.12, 'triangle', 0.18); tone(330, 0.1, 'triangle', 0.12, 0.05); },
    water() { noise(0.35, 0.16); tone(520, 0.2, 'sine', 0.05, 0.05); },
    harvest() { tone(523, 0.12, 'triangle', 0.16); tone(659, 0.12, 'triangle', 0.16, 0.08); tone(784, 0.18, 'triangle', 0.16, 0.16); },
    coin() { tone(988, 0.1, 'square', 0.07); tone(1319, 0.16, 'square', 0.07, 0.07); },
    weed() { noise(0.15, 0.12); },
    dayEnd() { tone(392, 0.15, 'sine', 0.14); tone(523, 0.15, 'sine', 0.14, 0.12); tone(659, 0.3, 'sine', 0.14, 0.24); },
    error() { tone(160, 0.15, 'sawtooth', 0.08); },
  };
}
