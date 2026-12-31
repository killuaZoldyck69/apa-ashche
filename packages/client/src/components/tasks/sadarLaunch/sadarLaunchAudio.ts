import { getVolume, isMuted } from '../../../utils/soundboard';

let launchCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

interface RiverNodes {
  src: AudioBufferSourceNode;
  bp: BiquadFilterNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  gain: GainNode;
}

let riverLoop: RiverNodes | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!launchCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      launchCtx = new Ctor();
    }
    if (launchCtx.state === 'suspended') {
      void launchCtx.resume().catch(() => {});
    }
    return launchCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.7));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

export function unlockSadarLaunchAudio(): void {
  getCtx();
}

export function startRiverAmbience(): void {
  if (riverLoop) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(380, now);
    bp.Q.setValueAtTime(1.1, now);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.45, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(120, now);
    lfo.connect(lfoGain);
    lfoGain.connect(bp.frequency);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.026 * getVolume(), now + 0.25);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    lfo.start(now);

    riverLoop = { src, bp, lfo, lfoGain, gain };
  } catch {
    riverLoop = null;
  }
}

export function stopRiverAmbience(): void {
  if (!riverLoop) return;
  const nodes = riverLoop;
  riverLoop = null;
  try {
    nodes.src.stop();
    nodes.lfo.stop();
  } catch {
    // Already stopped
  }
  try {
    nodes.src.disconnect();
    nodes.bp.disconnect();
    nodes.lfo.disconnect();
    nodes.lfoGain.disconnect();
    nodes.gain.disconnect();
  } catch {
    // Already disconnected
  }
}

export function playCargoGrab(weightKg: number): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const heavy = Math.min(1, weightKg / 170);

    const thump = ctx.createOscillator();
    const g = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(150 - heavy * 35, now);
    thump.frequency.exponentialRampToValueAtTime(60, now + 0.065);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime((0.1 + heavy * 0.06) * getVolume(), now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    thump.connect(g);
    g.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.08);
  } catch {
    // Ignore errors
  }
}

export function playCargoThrow(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(240, now);
    bp.frequency.exponentialRampToValueAtTime(620, now + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11 * getVolume(), now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.11);
  } catch {
    // Ignore errors
  }
}

export function playDockLand(dockedCount: number): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Solid concrete pontoon thump (110 -> 52 Hz)
    const punch = ctx.createOscillator();
    const pg = ctx.createGain();
    punch.type = 'sine';
    punch.frequency.setValueAtTime(110, now);
    punch.frequency.exponentialRampToValueAtTime(52, now + 0.09);
    pg.gain.setValueAtTime(0.0001, now);
    pg.gain.linearRampToValueAtTime(0.2 * masterVol, now + 0.005);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    punch.connect(pg);
    pg.connect(ctx.destination);
    punch.start(now);
    punch.stop(now + 0.11);

    // Subtle ascending progress tick
    const chime = ctx.createOscillator();
    const cg = ctx.createGain();
    chime.type = 'triangle';
    const freq = 440 + Math.min(6, dockedCount) * 45;
    chime.frequency.setValueAtTime(freq, now + 0.02);
    cg.gain.setValueAtTime(0.0001, now + 0.02);
    cg.gain.linearRampToValueAtTime(0.08 * masterVol, now + 0.03);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    chime.connect(cg);
    cg.connect(ctx.destination);
    chime.start(now + 0.02);
    chime.stop(now + 0.21);
  } catch {
    // Ignore errors
  }
}

export function playRoofBounce(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.11);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14 * getVolume(), now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Ignore errors
  }
}

export function playRiverSplash(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Cartoonish KER-PLUNK glug (190 -> 90 Hz)
    const glug = ctx.createOscillator();
    const gg = ctx.createGain();
    glug.type = 'sine';
    glug.frequency.setValueAtTime(190, now);
    glug.frequency.exponentialRampToValueAtTime(90, now + 0.12);
    gg.gain.setValueAtTime(0.0001, now);
    gg.gain.linearRampToValueAtTime(0.18 * masterVol, now + 0.01);
    gg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    glug.connect(gg);
    gg.connect(ctx.destination);
    glug.start(now);
    glug.stop(now + 0.15);

    // 180ms sparkling splash spray
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1400, now + 0.02);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now + 0.02);
    ng.gain.linearRampToValueAtTime(0.11 * masterVol, now + 0.035);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now + 0.02);
    src.stop(now + 0.22);
  } catch {
    // Ignore errors
  }
}

export function playLaunchFoghornVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Deep Sadarghat river launch air-horn ("ভোঁওওওও!")
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);

    const hornGain = ctx.createGain();
    hornGain.gain.setValueAtTime(0.0001, now);
    hornGain.gain.linearRampToValueAtTime(0.12 * masterVol, now + 0.12);
    hornGain.gain.setValueAtTime(0.11 * masterVol, now + 0.56);
    hornGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

    lp.connect(hornGain);
    hornGain.connect(ctx.destination);

    for (const freq of [116, 146, 174]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(lp);
      osc.start(now);
      osc.stop(now + 0.88);
    }

    // Crisp BIWTA departure whistle
    const wh = ctx.createOscillator();
    const wg = ctx.createGain();
    wh.type = 'sine';
    wh.frequency.setValueAtTime(1760, now + 0.04);
    wg.gain.setValueAtTime(0.0001, now + 0.04);
    wg.gain.linearRampToValueAtTime(0.055 * masterVol, now + 0.06);
    wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    wh.connect(wg);
    wg.connect(ctx.destination);
    wh.start(now + 0.04);
    wh.stop(now + 0.28);
  } catch {
    // Ignore errors
  }
}

export function disposeSadarLaunchAudio(): void {
  stopRiverAmbience();
}
