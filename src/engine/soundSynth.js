/**
 * Offline Web Audio synthesizer for CodeAsthram Stage notes and game feedback.
 * Zero external audio assets required; degrades silently when AudioContext is unavailable.
 */

const NOTE_FREQUENCIES = {
  C4: 261.63,
  'C#4': 277.18,
  D4: 293.66,
  'D#4': 311.13,
  E4: 329.63,
  F4: 349.23,
  'F#4': 369.99,
  G4: 392.0,
  'G#4': 415.3,
  A4: 440.0,
  'A#4': 466.16,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  G5: 783.99,
};

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume?.().catch(() => {});
  }
  return sharedAudioCtx;
}

export function getFrequencyForNote(note = 'C4') {
  return NOTE_FREQUENCIES[String(note).toUpperCase()] || NOTE_FREQUENCIES.C4;
}

export function playSynthTone(note = 'C4', beats = 0.5, options = {}) {
  if (options.muted) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  const freq = typeof note === 'number' ? note : getFrequencyForNote(note);
  const durationSec = Math.max(0.08, Math.min(2.0, (Number(beats) || 0.5) * 0.42));
  const now = ctx.currentTime;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = options.wave || 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(options.volume ?? 0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
    return true;
  } catch {
    return false;
  }
}

export function playSuccessChime(muted = false) {
  if (muted) return;
  const notes = ['C4', 'E4', 'G4', 'C5'];
  notes.forEach((n, idx) => {
    setTimeout(() => playSynthTone(n, 0.35, { volume: 0.12 }), idx * 85);
  });
}

export { NOTE_FREQUENCIES };
