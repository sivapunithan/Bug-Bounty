// Sounds are generated here, so there are no audio files to load. Only the host screen imports this.
let context = null;
let muted = false;
const listeners = new Set();
const changed = () => listeners.forEach((notify) => notify());

const getContext = () => {
  if (!context) {
    context = new AudioContext();
    context.onstatechange = changed;
  }
  return context;
};

// Browsers keep a page silent until someone clicks or presses a key on it.
export const unlock = () => {
  if (getContext().state === 'suspended') context.resume();
};

export const soundStatus = () => (muted ? 'off' : context?.state === 'running' ? 'on' : 'blocked');
export const subscribeSound = (notify) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};
export const setMuted = (value) => {
  muted = value;
  changed();
};

function tone(frequency, { at = 0, length = 0.15, type = 'square', volume = 0.15 } = {}) {
  // Nothing is queued while blocked, or old sounds would all play on the first click.
  if (muted || context?.state !== 'running') return;
  const start = context.currentTime + at;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + length);
}

const melody = (notes, options) => notes.forEach((f, i) => tone(f, { ...options, at: i * 0.11 }));

export const sounds = {
  start: () => melody([440, 660], { length: 0.12 }),
  correct: () => melody([523, 659, 784, 1047], { length: 0.3, type: 'triangle', volume: 0.3 }),
  lock: () => tone(880, { length: 0.1 }),
  nobody: () => melody([330, 262, 196], { length: 0.35, type: 'sawtooth' }),
  tick: () => tone(1200, { length: 0.03, volume: 0.1 }),
  picked: () => melody([784, 784, 1047], { length: 0.25, type: 'triangle', volume: 0.3 }),
};
