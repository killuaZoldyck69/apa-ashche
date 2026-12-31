import { getVolume, isMuted } from '../../../utils/soundboard';

let mazarCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

interface FlameLoopNodes {
  src: AudioBufferSourceNode;
  bp: BiquadFilterNode;
  gain: GainNode;
}

let flameLoop: FlameLoopNodes | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!mazarCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      mazarCtx = new Ctor();
    }
    if (mazarCtx.state === 'suspended') {
      void mazarCtx.resume().catch(() => {});
    }
    return mazarCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

export function unlockMazarAudio(): void {
  getCtx();
}

export function playMatchStrike(ignited: boolean): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const buf = getNoiseBuffer(ctx);

    // Dry phosphorus sandpaper friction scrape (65ms, 1900 -> 4400 Hz)
    const scrape = ctx.createBufferSource();
    scrape.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900, now);
    bp.frequency.exponentialRampToValueAtTime(4400, now + 0.065);
    bp.Q.setValueAtTime(2.6, now);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.14 * masterVol, now + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);
    scrape.connect(bp);
    bp.connect(sg);
    sg.connect(ctx.destination);
    scrape.start(now);
    scrape.stop(now + 0.08);

    // Warm ignition flare FWOOSH! (150ms, 450 -> 1600 Hz)
    if (ignited) {
      const flare = ctx.createBufferSource();
      flare.buffer = buf;
      const fbp = ctx.createBiquadFilter();
      fbp.type = 'bandpass';
      fbp.frequency.setValueAtTime(450, now + 0.025);
      fbp.frequency.exponentialRampToValueAtTime(1600, now + 0.175);
      fbp.Q.setValueAtTime(1.2, now + 0.025);
      const fg = ctx.createGain();
      fg.gain.setValueAtTime(0.0001, now + 0.025);
      fg.gain.linearRampToValueAtTime(0.18 * masterVol, now + 0.05);
      fg.gain.exponentialRampToValueAtTime(0.0001, now + 0.185);
      flare.connect(fbp);
      fbp.connect(fg);
      fg.connect(ctx.destination);
      flare.start(now + 0.025);
      flare.stop(now + 0.2);
    }
  } catch {
    // Ignore errors
  }
}

export function startFlameLoop(): void {
  if (flameLoop) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.026 * getVolume(), now + 0.08);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    flameLoop = { src, bp, gain };
  } catch {
    flameLoop = null;
  }
}

export function updateFlameLoop(blowoutStress: number): void {
  if (!flameLoop || !mazarCtx) return;
  try {
    const now = mazarCtx.currentTime;
    const stress = Math.min(1, Math.max(0, blowoutStress));
    const freq = stress > 0.25 ? 650 + stress * 750 : 520;
    const vol = stress > 0.25 ? 0.032 + stress * 0.055 : 0.026;
    flameLoop.bp.frequency.setTargetAtTime(freq, now, 0.04);
    flameLoop.gain.gain.setTargetAtTime(vol * getVolume(), now, 0.04);
  } catch {
    // Ignore errors
  }
}

export function stopFlameLoop(): void {
  if (!flameLoop) return;
  const nodes = flameLoop;
  flameLoop = null;
  try {
    nodes.src.stop();
  } catch {
    // Already stopped
  }
  try {
    nodes.src.disconnect();
    nodes.bp.disconnect();
    nodes.gain.disconnect();
  } catch {
    // Already disconnected
  }
}

export function playFlameBlowout(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1150, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14 * getVolume(), now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.155);
    src.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.17);
  } catch {
    // Ignore errors
  }
}

export function playCandleLit(litIndex: 1 | 2 | 3): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const pitches = [523.25, 659.25, 783.99];
    const freq = pitches[litIndex - 1];

    // Serene ascending brass shrine bell ping
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14 * masterVol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);

    // Soft harmonic overtone
    const over = ctx.createOscillator();
    const og = ctx.createGain();
    over.type = 'triangle';
    over.frequency.setValueAtTime(freq * 2, now);
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.045 * masterVol, now + 0.006);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    over.connect(og);
    og.connect(ctx.destination);
    over.start(now);
    over.stop(now + 0.3);
  } catch {
    // Ignore errors
  }
}

export function playMazarVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const chord = [523.25, 659.25, 783.99, 987.77]; // C5 - E5 - G5 - B5
    chord.forEach((f, i) => {
      const start = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.1 * masterVol, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.92);
    });
  } catch {
    // Ignore errors
  }
}

export function disposeMazarCandleAudio(): void {
  stopFlameLoop();
}
