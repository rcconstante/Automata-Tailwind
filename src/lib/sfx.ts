/**
 * Procedural Web Audio API sound effects for Statecraft Studio.
 * Zero external audio files — synthesized cleanly on demand with
 * persisted enable/disable preference.
 */

const SFX_STORAGE_KEY = 'statecraft-sfx-enabled-v1';

// Soft major pentatonic frequencies (C5, D5, E5, G5, A5, C6, D6, E6)
const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

export function loadSfxEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const saved = window.localStorage.getItem(SFX_STORAGE_KEY);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

export function saveSfxEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SFX_STORAGE_KEY, String(enabled));
  } catch {
    // ignore storage errors
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number,
  type: OscillatorType = 'sine',
  endFreq?: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Crisp marimba-like ping as a token glides across a state transition */
export function playStepSfx(stepIndex: number, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const idx = Math.max(0, stepIndex - 1) % PENTATONIC_HZ.length;
  const base = PENTATONIC_HZ[idx];
  playTone(ctx, base, 0, 0.14, 0.065, 'triangle');
  playTone(ctx, base * 2, 0.005, 0.08, 0.018, 'sine');
}

/** Warm ascending major chord chime when input is Accepted */
export function playAcceptSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0.0, 0.28, 0.06, 'sine'); // C5
  playTone(ctx, 659.25, 0.065, 0.3, 0.06, 'sine'); // E5
  playTone(ctx, 783.99, 0.13, 0.36, 0.065, 'triangle'); // G5
  playTone(ctx, 1046.5, 0.19, 0.42, 0.05, 'sine'); // C6
}

/** Soft low muted descending tone when input is Rejected */
export function playRejectSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 260, 0.0, 0.16, 0.075, 'triangle', 195);
  playTone(ctx, 185, 0.11, 0.22, 0.07, 'sine', 140);
}

/** Subtle rising shimmer when compiling a regex or converting an automaton */
export function playBuildSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 440, 0.0, 0.15, 0.045, 'sine', 587.33);
  playTone(ctx, 659.25, 0.07, 0.2, 0.05, 'triangle', 880);
}

/** Light tactile pop when placing a state, drawing an edge, or toggling sound on */
export function playPopSfx(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 420, 0, 0.065, 0.045, 'sine', 620);
}
