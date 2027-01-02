import { getVolume, isMuted } from '../../../utils/soundboard';

let skimCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
let lastQuackMs = 0;
const activeNodes = new Set<AudioScheduledSourceNode>();

interface SwishLoop {
  src: AudioBufferSourceNode;
  bp: BiquadFilterNode;
  gain: GainNode;
}

let swishLoop: SwishLoop | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!skimCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      skimCtx = new Ctor();
    }
    if (skimCtx.state === 'suspended') {
      void skimCtx.resume().catch(() => {});
    }
    return skimCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.8));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

function trackNode(node: AudioScheduledSourceNode): void {
  activeNodes.add(node);
  node.onended = () => {
    activeNodes.delete(node);
    try {
      node.disconnect();
    } catch {
      // Already disconnected
    }
  };
}

export function unlockHatirSkimAudio(): void {
  getCtx();
}

export function startWaterSwish(): void {
  if (swishLoop) return;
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

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    swishLoop = { src, bp, gain };
  } catch {
    swishLoop = null;
  }
}

export function updateWaterSwish(netSpeedPxSec: number, overWater: boolean): void {
  if (!swishLoop || !skimCtx) return;
  const now = skimCtx.currentTime;
  const ratio = overWater ? Math.min(1, Math.max(0, (netSpeedPxSec - 30) / 380)) : 0;
  try {
    swishLoop.bp.frequency.setTargetAtTime(380 + ratio * 870, now, 0.04); // 380 -> 1250 Hz
    swishLoop.gain.gain.setTargetAtTime(
      Math.max(0.0001, ratio * 0.065 * getVolume()),
      now,
      0.045,
    );
  } catch {
    // Ignore errors
  }
}

export function stopWaterSwish(): void {
  if (!swishLoop) return;
  const nodes = swishLoop;
  swishLoop = null;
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

export function playTrashScoop(netCount: number): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();
    const boost = Math.min(Math.max(netCount - 1, 0), 2) * 85;

    // Bubbly BLOOP! (480Hz -> 760Hz rising per item in same sweep)
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480 + boost, now);
    osc.frequency.exponentialRampToValueAtTime(760 + boost, now + 0.085);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.13 * vol, now + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(ctx.destination);
    trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.12);

    // Subtle crisp plastic crinkle
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.05 * vol, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    trackNode(src);
    src.start(now);
    src.stop(now + 0.05);
  } catch {
    // Ignore errors
  }
}

export function playBasketDump(dumpedCount: number): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Wet plop-clatter
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(210, now);
    thud.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.linearRampToValueAtTime(0.15 * vol, now + 0.006);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    thud.connect(tg);
    tg.connect(ctx.destination);
    trackNode(thud);
    thud.start(now);
    thud.stop(now + 0.13);

    // Ascending marimba chime burst (+arpeggio sparkle for >=2 combo!)
    const notes =
      dumpedCount >= 3
        ? [523.25, 659.25, 783.99, 1046.5]
        : dumpedCount === 2
          ? [523.25, 659.25, 783.99]
          : [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const t = now + 0.04 + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.1 * vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  } catch {
    // Ignore errors
  }
}

export function playDuckQuack(): void {
  const nowMs = performance.now();
  if (nowMs - lastQuackMs < 1000) return;
  lastQuackMs = nowMs;

  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();
    for (const delay of [0, 0.12]) {
      const t = now + delay;
      const osc = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(540, t);
      osc.frequency.exponentialRampToValueAtTime(410, t + 0.08);
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(980, t);
      bp.Q.setValueAtTime(3.2, t);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.1 * vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);

      osc.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  } catch {
    // Ignore errors
  }
}

export function playLakeCleanVictory(): void {
  stopWaterSwish();
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Refreshing breeze whoosh
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(600, now);
    bp.frequency.exponentialRampToValueAtTime(1400, now + 0.5);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.055 * vol, now + 0.12);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    trackNode(src);
    src.start(now);
    src.stop(now + 0.66);

    // Sparkling C5-E5-G5-C6 harp chord
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11 * vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      osc.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  } catch {
    // Ignore errors
  }
}

export function disposeHatirSkimAudio(): void {
  stopWaterSwish();
  lastQuackMs = 0;
  for (const node of [...activeNodes]) {
    try {
      node.stop();
      node.disconnect();
    } catch {
      // Already stopped/disconnected
    }
  }
  activeNodes.clear();
}
