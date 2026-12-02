// Small WebAudio sounds made from oscillators only — no audio files.
// The engine is a sawtooth whose pitch follows the player's speed; the
// countdown, lap and finish cues are short beep patterns. Everything is
// created lazily on the first user gesture, and every failure is silent:
// a browser that refuses audio must never break the race.

export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function beep(freq, at, dur, type = 'square', vol = 0.12) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, ctx.currentTime + at);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    /** speedRatio 0..1, racing: whether the race clock is running. */
    engine(speedRatio, racing) {
      if (!ctx || !engineOsc) return;
      const target = racing ? 0.028 + speedRatio * 0.02 : 0;
      engineOsc.frequency.setTargetAtTime(52 + speedRatio * 165, ctx.currentTime, 0.06);
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.09);
    },
    count(final) {
      if (!ensure()) return;
      beep(final ? 880 : 440, 0, final ? 0.34 : 0.16);
    },
    lap() {
      if (!ensure()) return;
      beep(660, 0, 0.1);
      beep(990, 0.1, 0.16);
    },
    finish(win) {
      if (!ensure()) return;
      const notes = win ? [523, 659, 784, 1046] : [392, 330, 262];
      notes.forEach((n, i) => beep(n, i * 0.13, 0.22, 'triangle', 0.14));
    },
    bump() {
      if (!ensure()) return;
      beep(90, 0, 0.12, 'sawtooth', 0.16);
    },
  };
}
