// Synthesised sound only: every sound is built with WebAudio oscillators and
// filtered noise, so the game needs no audio files and no network.
let audioContext = null;

export function ensureAudioContext() {
  if (audioContext) return audioContext;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext = new AudioContextClass();
  } catch {
    audioContext = null;
  }
  return audioContext;
}

function playTone(frequency, durationSeconds, type, volume) {
  const context = ensureAudioContext();
  if (!context) return;
  if (context.state === 'suspended') context.resume();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + durationSeconds);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + durationSeconds);
}

function playNoiseBurst(durationSeconds, volume, filterFrequency) {
  const context = ensureAudioContext();
  if (!context) return;
  if (context.state === 'suspended') context.resume();
  const length = Math.floor(context.sampleRate * durationSeconds);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFrequency;
  const gain = context.createGain();
  gain.gain.value = volume;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  source.start();
}

export function playKickSound() {
  playTone(150, 0.12, 'sine', 0.35);
  playNoiseBurst(0.08, 0.2, 900);
}

export function playPassSound() {
  playTone(320, 0.09, 'triangle', 0.22);
}

export function playWhistleSound() {
  playTone(2350, 0.28, 'square', 0.12);
  setTimeout(() => playTone(2350, 0.4, 'square', 0.12), 320);
}

export function playGoalCheerSound() {
  playNoiseBurst(1.4, 0.5, 1400);
  playTone(523, 0.35, 'triangle', 0.2);
  playTone(659, 0.35, 'triangle', 0.2);
  playTone(784, 0.5, 'triangle', 0.22);
}

export function playRainAmbience() {
  playNoiseBurst(0.6, 0.05, 3200);
}
