// All sound is synthesised with WebAudio: no audio file is loaded, and nothing
// is created until the player first interacts, so a silent screenshot costs nothing.
// M toggles mute. Every call is safe before the context exists.

/** A short envelope around one oscillator: the building block of every cue. */
function blip(context, destination, frequency, duration, type, gainValue, when = 0) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const start = context.currentTime + when;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

export function createAudio() {
  let context = null;
  let master = null;
  let thrustOscillator = null;
  let thrustGain = null;
  let muted = false;

  /** Build the context on first use (a user gesture), and do nothing when it cannot start. */
  function ensure() {
    if (context !== null) {
      if (context.state === 'suspended') void context.resume();
      return context !== null;
    }
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return false;
      context = new AudioContextClass();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      thrustOscillator = context.createOscillator();
      thrustOscillator.type = 'sawtooth';
      thrustOscillator.frequency.value = 52;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      thrustGain = context.createGain();
      thrustGain.gain.value = 0;
      thrustOscillator.connect(filter);
      filter.connect(thrustGain);
      thrustGain.connect(master);
      thrustOscillator.start();
    } catch {
      context = null;
    }
    return context !== null;
  }

  function toggleMute() {
    muted = !muted;
    if (master !== null && context !== null) master.gain.setTargetAtTime(muted ? 0 : 0.5, context.currentTime, 0.02);
    return muted;
  }

  function setThrust(active) {
    if (!ensure()) return;
    thrustGain.gain.setTargetAtTime(active ? 0.05 : 0, context.currentTime, 0.08);
    thrustOscillator.frequency.setTargetAtTime(active ? 68 : 52, context.currentTime, 0.1);
  }

  function scanPing() {
    if (!ensure()) return;
    blip(context, master, 880, 0.5, 'sine', 0.16);
    blip(context, master, 1320, 0.4, 'sine', 0.1, 0.09);
  }

  function collectChime() {
    if (!ensure()) return;
    blip(context, master, 660, 0.18, 'triangle', 0.12);
    blip(context, master, 990, 0.22, 'triangle', 0.1, 0.07);
  }

  function discoveryFanfare() {
    if (!ensure()) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let index = 0; index < notes.length; index += 1) {
      blip(context, master, notes[index], 0.5, 'triangle', 0.13, index * 0.11);
    }
  }

  function hitThud() {
    if (!ensure()) return;
    blip(context, master, 110, 0.3, 'square', 0.14);
    blip(context, master, 70, 0.35, 'sine', 0.16, 0.02);
  }

  function dockChime() {
    if (!ensure()) return;
    blip(context, master, 440, 0.3, 'sine', 0.1);
    blip(context, master, 587.33, 0.4, 'sine', 0.1, 0.12);
  }

  return { ensure, toggleMute, setThrust, scanPing, collectChime, discoveryFanfare, hitThud, dockChime, isMuted: () => muted };
}
