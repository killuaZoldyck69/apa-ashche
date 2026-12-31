import { getVolume, isMuted } from '../../../utils/soundboard';

let teaCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

interface PourAudioNodes {
  src: AudioBufferSourceNode;
  bp: BiquadFilterNode;
  gain: GainNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
}

let activePour: PourAudioNodes | null = null;
let lastSplashAtMs = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!teaCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      teaCtx = new Ctor();
    }
    if (teaCtx.state === 'suspended') {
      void teaCtx.resume().catch(() => {});
    }
    return teaCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.6));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

export function unlockTeaPourAudio(): void {
  getCtx();
}

export function startPourAudio(): void {
  if (activePour) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(390, now);
    bp.Q.setValueAtTime(2.6, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    // Subtle 7 Hz glug LFO for viscous condensed milk
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(7, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0, now);
    lfo.connect(lfoGain);
    lfoGain.connect(bp.frequency);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    lfo.start(now);

    activePour = { src, bp, gain, lfo, lfoGain };
  } catch {
    activePour = null;
  }
}

export function updatePourAudio(
  flowRate: number,
  totalFill: number,
  isMilk: boolean,
  isSplashing: boolean,
): void {
  if (!activePour || !teaCtx) return;
  try {
    const now = teaCtx.currentTime;
    const masterVol = getVolume();
    const fillClamped = Math.min(1, Math.max(0, totalFill));

    if (flowRate <= 0.001) {
      activePour.gain.gain.setTargetAtTime(0.0001, now, 0.03);
      return;
    }

    // Real rising-pitch fill resonance
    const baseFreq = isMilk
      ? 230 + fillClamped * 330
      : 390 + fillClamped * 830;
    activePour.bp.frequency.setTargetAtTime(baseFreq, now, 0.045);
    activePour.lfoGain.gain.setTargetAtTime(isMilk ? 48 : 8, now, 0.05);
    activePour.gain.gain.setTargetAtTime(
      Math.min(0.14, 0.045 + flowRate * 0.16) * masterVol,
      now,
      0.04,
    );

    if (isSplashing) {
      const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (nowPerf - lastSplashAtMs >= 160) {
        lastSplashAtMs = nowPerf;
        const spl = teaCtx.createBufferSource();
        spl.buffer = getNoiseBuffer(teaCtx);
        const hp = teaCtx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(2600 + Math.random() * 1600, now);
        hp.Q.setValueAtTime(2.5, now);
        const sg = teaCtx.createGain();
        sg.gain.setValueAtTime(0.0001, now);
        sg.gain.linearRampToValueAtTime(0.07 * masterVol, now + 0.005);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
        spl.connect(hp);
        hp.connect(sg);
        sg.connect(teaCtx.destination);
        spl.start(now);
        spl.stop(now + 0.04);
      }
    }
  } catch {
    // Ignore transient errors
  }
}

export function stopPourAudio(): void {
  if (!activePour) return;
  const nodes = activePour;
  activePour = null;
  try {
    nodes.src.stop();
    nodes.lfo.stop();
  } catch {
    // Already stopped
  }
  try {
    nodes.src.disconnect();
    nodes.bp.disconnect();
    nodes.gain.disconnect();
    nodes.lfo.disconnect();
    nodes.lfoGain.disconnect();
  } catch {
    // Already disconnected
  }
}

export function playVesselSwap(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    for (const [delay, freq] of [
      [0, 210],
      [0.14, 680],
    ]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + delay + 0.06);
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(0.11 * masterVol, now + delay + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.075);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.08);
    }
  } catch {
    // Ignore errors
  }
}

export function playSpoonClink(clinkIndex: number): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const boost = 1 + Math.min(4, Math.max(0, clinkIndex - 1)) * 0.05;

    for (const [freq, peak] of [
      [2580 * boost, 0.1],
      [4720 * boost, 0.055],
    ]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak * masterVol, now + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    }
  } catch {
    // Ignore errors
  }
}

export function playOverflowSplash(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Wet slosh burst
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(750, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.14 * masterVol, now + 0.015);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.24);

    // Comical woodblock bonk (310 -> 150 Hz)
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(310, now + 0.03);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.18);
    g.gain.setValueAtTime(0.0001, now + 0.03);
    g.gain.linearRampToValueAtTime(0.14 * masterVol, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + 0.03);
    osc.stop(now + 0.22);
  } catch {
    // Ignore errors
  }
}

export function playStageLockChime(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(659.25, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.12 * getVolume(), now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  } catch {
    // Ignore errors
  }
}

export function playTeaServedVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      const start = now + i * 0.075;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.12 * masterVol, start + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  } catch {
    // Ignore errors
  }
}

export function disposeTeaPourAudio(): void {
  stopPourAudio();
  lastSplashAtMs = 0;
}
