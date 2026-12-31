import { getVolume, isMuted } from '../../../utils/soundboard';
import type { BusBrand } from './busJamLogic';

let busJamAudioCtx: AudioContext | null = null;
let lastHonkAtMs = 0;

function getBusCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!busJamAudioCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      busJamAudioCtx = new Ctor();
    }
    if (busJamAudioCtx.state === 'suspended') {
      void busJamAudioCtx.resume().catch(() => {});
    }
    return busJamAudioCtx;
  } catch {
    return null;
  }
}

export function unlockBusJamAudio(): void {
  getBusCtx();
}

function playDualHornBlast(
  ctx: AudioContext,
  startAt: number,
  durationSec: number,
  freqA: number,
  freqB: number,
  filterCutoff: number,
  gainPeak: number,
): void {
  const masterVol = getVolume();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterCutoff, startAt);
  filter.Q.setValueAtTime(1.4, startAt);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, startAt);
  env.gain.linearRampToValueAtTime(gainPeak * masterVol, startAt + 0.015);
  env.gain.setValueAtTime(gainPeak * 0.9 * masterVol, startAt + durationSec - 0.025);
  env.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

  filter.connect(env);
  env.connect(ctx.destination);

  for (const freq of [freqA, freqB]) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startAt);
    osc.connect(filter);
    osc.start(startAt);
    osc.stop(startAt + durationSec + 0.01);
  }
}

export function playBusHonk(brand: BusBrand): void {
  const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowPerf - lastHonkAtMs < 240) return;

  const ctx = getBusCtx();
  if (!ctx) return;
  lastHonkAtMs = nowPerf;

  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    if (brand === 'cng') {
      // Cheeky double-pip auto-rickshaw horn (740 Hz, two 65ms beeps)
      for (const offset of [0, 0.09]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(740, now + offset);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1650, now + offset);

        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.linearRampToValueAtTime(0.075 * masterVol, now + offset + 0.008);
        gain.gain.setValueAtTime(0.065 * masterVol, now + offset + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.065);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.072);
      }
      return;
    }

    if (brand === 'brtc' || brand === 'anabil') {
      // Deep iconic Dhaka dual-tone air horn (~310 Hz + 392 Hz, 180ms)
      playDualHornBlast(ctx, now, 0.18, 310, 392, 1120, 0.085);
      return;
    }

    // Mid dual-tone local bus horn (raida / turag / victor: 370 Hz + 466 Hz, 150ms)
    playDualHornBlast(ctx, now, 0.15, 370, 466, 1280, 0.08);
  } catch {
    // Ignore transient Web Audio errors
  }
}

export function playBumperBump(): void {
  const ctx = getBusCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.07);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22 * masterVol, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  } catch {
    // Ignore transient Web Audio errors
  }
}

export function playCellSnap(): void {
  const ctx = getBusCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.022);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.075 * masterVol, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.028);
  } catch {
    // Ignore transient Web Audio errors
  }
}

export function playExitVictory(): void {
  const ctx = getBusCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Cheerful diesel engine rev sweep
    const engine = ctx.createOscillator();
    const engineFilter = ctx.createBiquadFilter();
    const engineGain = ctx.createGain();
    engine.type = 'sawtooth';
    engine.frequency.setValueAtTime(68, now);
    engine.frequency.exponentialRampToValueAtTime(165, now + 0.45);
    engineFilter.type = 'lowpass';
    engineFilter.frequency.setValueAtTime(260, now);
    engineFilter.frequency.exponentialRampToValueAtTime(520, now + 0.45);

    engineGain.gain.setValueAtTime(0.0001, now);
    engineGain.gain.linearRampToValueAtTime(0.07 * masterVol, now + 0.08);
    engineGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);

    engine.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engine.start(now);
    engine.stop(now + 0.58);

    // Triumphant 3-blast Dhaka bus melody horn (pa-pa-PAAA!)
    playDualHornBlast(ctx, now + 0.02, 0.11, 310, 392, 1200, 0.085);
    playDualHornBlast(ctx, now + 0.16, 0.11, 310, 392, 1200, 0.085);
    playDualHornBlast(ctx, now + 0.30, 0.28, 392, 494, 1380, 0.1);
  } catch {
    // Ignore transient Web Audio errors
  }
}
