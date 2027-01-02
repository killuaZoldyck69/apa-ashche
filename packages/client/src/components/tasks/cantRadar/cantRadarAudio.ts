import { getVolume, isMuted } from '../../../utils/soundboard';

let radarCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

interface HumNodes {
  osc60: OscillatorNode;
  osc120: OscillatorNode;
  gain120: GainNode;
  masterGain: GainNode;
}

let humLoop: HumNodes | null = null;
let lastPingMs = 0;
let lastLockChirpMs = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!radarCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      radarCtx = new Ctor();
    }
    if (radarCtx.state === 'suspended') {
      void radarCtx.resume().catch(() => {});
    }
    return radarCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.08));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

export function unlockCantRadarAudio(): void {
  getCtx();
}

export function startRadarHum(): void {
  if (humLoop) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc60 = ctx.createOscillator();
    osc60.type = 'sine';
    osc60.frequency.setValueAtTime(60, now);

    const osc120 = ctx.createOscillator();
    osc120.type = 'sine';
    osc120.frequency.setValueAtTime(120, now);

    const gain120 = ctx.createGain();
    gain120.gain.setValueAtTime(0.32, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.022 * getVolume(), now + 0.25);

    osc60.connect(masterGain);
    osc120.connect(gain120);
    gain120.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc60.start(now);
    osc120.start(now);

    humLoop = { osc60, osc120, gain120, masterGain };
  } catch {
    humLoop = null;
  }
}

export function stopRadarHum(): void {
  if (!humLoop) return;
  const nodes = humLoop;
  humLoop = null;
  try {
    nodes.osc60.stop();
    nodes.osc120.stop();
  } catch {
    // Already stopped
  }
  try {
    nodes.osc60.disconnect();
    nodes.osc120.disconnect();
    nodes.gain120.disconnect();
    nodes.masterGain.disconnect();
  } catch {
    // Already disconnected
  }
}

export function playBlipPing(isChopper: boolean): void {
  const nowMs = performance.now();
  if (nowMs - lastPingMs < 180) return;
  lastPingMs = nowMs;

  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const freq = isChopper ? 1280 : 1720;
    const dur = isChopper ? 0.11 : 0.055;
    const peak = (isChopper ? 0.085 : 0.04) * getVolume();

    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  } catch {
    // Ignore audio errors
  }
}

export function updateLockEscalation(lockProgress: number, isTracking: boolean): void {
  if (!isTracking || lockProgress <= 0.04 || lockProgress >= 1) {
    return;
  }

  const nowMs = performance.now();
  const clamped = Math.max(0, Math.min(1, lockProgress));
  const intervalMs = 190 - clamped * 135; // 190ms -> 55ms
  if (nowMs - lastLockChirpMs < intervalMs) {
    return;
  }
  lastLockChirpMs = nowMs;

  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const freq = 620 + clamped * 860; // 620Hz -> 1480Hz
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = clamped > 0.6 ? 'square' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);

    const peak = (0.045 + clamped * 0.03) * getVolume();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

    osc.connect(filter);
    filter.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.042);
  } catch {
    // Ignore audio errors
  }
}

export function playChopperLocked(lockCount: number): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const pitchBoost = Math.min(lockCount - 1, 2) * 30;
    const tones = [1560 + pitchBoost, 2080 + pitchBoost];

    tones.forEach((freq, idx) => {
      const start = now + idx * 0.068;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.12 * getVolume(), start + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.14);
    });

    // Subtle tactical shutter click
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1900, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.08 * getVolume(), now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.035);
  } catch {
    // Ignore audio errors
  }
}

export function playCivilianCaution(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    [0, 0.085].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.08 * getVolume(), t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.056);
    });
  } catch {
    // Ignore audio errors
  }
}

export function playRadarVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    // G5 - B5 - D6 Air Defense Command chord
    const freqs = [783.99, 987.77, 1174.66];
    freqs.forEach((freq, idx) => {
      const t = now + idx * 0.095;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11 * getVolume(), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  } catch {
    // Ignore audio errors
  }
}

export function disposeCantRadarAudio(): void {
  stopRadarHum();
  lastPingMs = 0;
  lastLockChirpMs = 0;
}
