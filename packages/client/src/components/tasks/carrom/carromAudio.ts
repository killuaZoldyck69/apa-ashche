import { getVolume, isMuted } from '../../../utils/soundboard';

let carromAudioCtx: AudioContext | null = null;
let cachedNoiseBuffer: AudioBuffer | null = null;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getCarromCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!carromAudioCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      carromAudioCtx = new Ctor();
    }
    if (carromAudioCtx.state === 'suspended') {
      void carromAudioCtx.resume().catch(() => {});
    }
    return carromAudioCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedNoiseBuffer && cachedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedNoiseBuffer;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.08));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  cachedNoiseBuffer = buffer;
  return buffer;
}

export function unlockCarromAudio(): void {
  getCarromCtx();
}

export function playCarromClack(impactSpeed: number): void {
  const ctx = getCarromCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const intensity = clamp(impactSpeed / 950, 0.12, 1.0);
    const pitchJitter = 1 + (Math.random() * 2 - 1) * 0.06;

    // 14ms bandpass-filtered acrylic snap noise
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400 * pitchJitter, now);
    filter.Q.setValueAtTime(2.6, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.24 * intensity * masterVol, now + 0.002);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.02);

    // Dual high-Q wood/acrylic resonant pings (~1750 Hz & ~3350 Hz)
    const freqs = [1750 * pitchJitter, 3350 * pitchJitter];
    for (let i = 0; i < freqs.length; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqs[i], now);
      osc.frequency.exponentialRampToValueAtTime(freqs[i] * 0.86, now + 0.026);

      const peak = (i === 0 ? 0.11 : 0.065) * intensity * masterVol;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.0018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.032);
    }
  } catch {
    // Ignore transient Web Audio errors
  }
}

export function playCarromRailBounce(impactSpeed: number): void {
  const ctx = getCarromCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const intensity = clamp(impactSpeed / 950, 0.14, 1.0);

    // Hollow rosewood bumper thud (~310 Hz)
    const oscLow = ctx.createOscillator();
    const gainLow = ctx.createGain();
    oscLow.type = 'triangle';
    oscLow.frequency.setValueAtTime(310, now);
    oscLow.frequency.exponentialRampToValueAtTime(165, now + 0.045);

    gainLow.gain.setValueAtTime(0.0001, now);
    gainLow.gain.linearRampToValueAtTime(0.16 * intensity * masterVol, now + 0.003);
    gainLow.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    oscLow.connect(gainLow);
    gainLow.connect(ctx.destination);
    oscLow.start(now);
    oscLow.stop(now + 0.055);

    // Muffled wooden knock (~680 Hz)
    const oscMid = ctx.createOscillator();
    const gainMid = ctx.createGain();
    oscMid.type = 'sine';
    oscMid.frequency.setValueAtTime(680, now);
    oscMid.frequency.exponentialRampToValueAtTime(420, now + 0.026);

    gainMid.gain.setValueAtTime(0.0001, now);
    gainMid.gain.linearRampToValueAtTime(0.075 * intensity * masterVol, now + 0.002);
    gainMid.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    oscMid.connect(gainMid);
    gainMid.connect(ctx.destination);
    oscMid.start(now);
    oscMid.stop(now + 0.034);
  } catch {
    // Ignore transient Web Audio errors
  }
}

export function playCarromPocket(isQueen: boolean): void {
  const ctx = getCarromCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Hollow net/cup drop (440 Hz -> 150 Hz)
    const drop = ctx.createOscillator();
    const dropGain = ctx.createGain();
    drop.type = 'triangle';
    drop.frequency.setValueAtTime(440, now);
    drop.frequency.exponentialRampToValueAtTime(150, now + 0.14);

    dropGain.gain.setValueAtTime(0.0001, now);
    dropGain.gain.linearRampToValueAtTime(0.19 * masterVol, now + 0.008);
    dropGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    drop.connect(dropGain);
    dropGain.connect(ctx.destination);
    drop.start(now);
    drop.stop(now + 0.17);

    // Subtle secondary wooden rattle tap
    const tap = ctx.createOscillator();
    const tapGain = ctx.createGain();
    tap.type = 'sine';
    tap.frequency.setValueAtTime(290, now + 0.08);
    tap.frequency.exponentialRampToValueAtTime(185, now + 0.13);

    tapGain.gain.setValueAtTime(0.0001, now + 0.08);
    tapGain.gain.linearRampToValueAtTime(0.09 * masterVol, now + 0.085);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.135);

    tap.connect(tapGain);
    tapGain.connect(ctx.destination);
    tap.start(now + 0.08);
    tap.stop(now + 0.14);

    // Triumphant 3-note Bangla-adda chime chord when the Red Queen drops
    if (isQueen) {
      const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5
      notes.forEach((freq, idx) => {
        const delay = 0.09 + idx * 0.075;
        const chime = ctx.createOscillator();
        const chimeGain = ctx.createGain();
        chime.type = 'triangle';
        chime.frequency.setValueAtTime(freq, now + delay);

        chimeGain.gain.setValueAtTime(0.0001, now + delay);
        chimeGain.gain.linearRampToValueAtTime(0.16 * masterVol, now + delay + 0.015);
        chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.38);

        chime.connect(chimeGain);
        chimeGain.connect(ctx.destination);
        chime.start(now + delay);
        chime.stop(now + delay + 0.4);
      });
    }
  } catch {
    // Ignore transient Web Audio errors
  }
}

export function playCarromFoul(): void {
  const ctx = getCarromCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const knocks = [
      { delay: 0, startFreq: 195, endFreq: 120 },
      { delay: 0.11, startFreq: 155, endFreq: 95 },
    ];
    for (const k of knocks) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, now + k.delay);

      osc.frequency.setValueAtTime(k.startFreq, now + k.delay);
      osc.frequency.exponentialRampToValueAtTime(k.endFreq, now + k.delay + 0.09);

      gain.gain.setValueAtTime(0.0001, now + k.delay);
      gain.gain.linearRampToValueAtTime(0.12 * masterVol, now + k.delay + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + k.delay + 0.11);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + k.delay);
      osc.stop(now + k.delay + 0.12);
    }
  } catch {
    // Ignore transient Web Audio errors
  }
}
