import { detectPitch } from './pitch-detector.js';

// Synthesize a simple mono AudioBuffer with a sine wave at given freq
export async function synthToneAudioBuffer(context, freq = 440, durationSec = 1) {
  const sr = context.sampleRate || 44100;
  const len = Math.floor(durationSec * sr);
  const buffer = context.createBuffer(1, len, sr);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.sin(2 * Math.PI * freq * (i / sr));
  }
  return buffer;
}

export async function runSyntheticTests() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const freqs = [261.63, 329.63, 392.0, 440.0]; // C4, E4, G4, A4
  for (const f of freqs) {
    const buf = await synthToneAudioBuffer(ctx, f, 1.0);
    const notes = await detectPitch(buf);
    console.log('Synthetic', f, 'Hz ->', notes);
  }
}

window.pitchTest = { runSyntheticTests };
