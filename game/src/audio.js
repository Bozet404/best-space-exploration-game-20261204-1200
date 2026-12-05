// audio.js — every sound is synthesized with WebAudio. No audio files,
// no network, and one mute switch for all of it.
export function makeAudio() {
  const state = { ctx: null, muted: false, thrustOsc: null, thrustGain: null };

  function ensure() {
    if (!state.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      state.ctx = new AC();
    }
    if (state.ctx.state === 'suspended') state.ctx.resume();
    return state.ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (state.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    setMuted(m) { state.muted = m; if (m) this.stopThrust(); },
    isMuted() { return state.muted; },
    scan() { tone(880, 0.25, 'sine', 0.12, 0, 1760); tone(1320, 0.3, 'sine', 0.07, 0.12); },
    survey() { tone(523, 0.18, 'triangle', 0.14); tone(659, 0.18, 'triangle', 0.14, 0.09); tone(784, 0.3, 'triangle', 0.14, 0.18); },
    discovery() { tone(392, 0.22, 'sine', 0.14); tone(587, 0.22, 'sine', 0.14, 0.11); tone(880, 0.4, 'sine', 0.12, 0.22); },
    hit() { tone(160, 0.25, 'sawtooth', 0.16, 0, 60); },
    dock() { tone(440, 0.15, 'sine', 0.1); tone(660, 0.2, 'sine', 0.1, 0.1); },
    click() { tone(1200, 0.05, 'square', 0.05); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, 'triangle', 0.13, i * 0.13)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.12, i * 0.16)); },
    startThrust() {
      if (state.muted || state.thrustOsc) return;
      const ctx = ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(52, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      state.thrustOsc = osc;
      state.thrustGain = gain;
    },
    stopThrust() {
      if (!state.thrustOsc) return;
      try { state.thrustGain.gain.exponentialRampToValueAtTime(0.0001, state.ctx.currentTime + 0.08); state.thrustOsc.stop(state.ctx.currentTime + 0.12); } catch (e) { /* already stopped */ }
      state.thrustOsc = null;
      state.thrustGain = null;
    },
  };
}
