import { getVolume, isMuted } from '../../../utils/soundboard';

let waxCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
let lastDripMs = 0;
const activeNodes = new Set<AudioScheduledSourceNode>();

interface HissLoop {
  src: AudioBufferSourceNode;
  bp: BiquadFilterNode;
  gain: GainNode;
}

let hissLoop: HissLoop | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!waxCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      waxCtx = new Ctor();
    }
    if (waxCtx.state === 'suspended') {
      void waxCtx.resume().catch(() => {});
    }
    return waxCtx;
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

export function unlockWaxSealAudio(): void {
  getCtx();
}

export function playWaxDripPlop(puddleRadius: number): void {
  const nowMs = performance.now();
  if (nowMs - lastDripMs < 85) return;
  lastDripMs = nowMs;

  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();
    const warmShift = Math.min(40, puddleRadius * 0.8);

    // Syrupy bloop-plop (310 -> 215 Hz)
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310 + warmShift, now);
    osc.frequency.exponentialRampToValueAtTime(215 + warmShift * 0.6, now + 0.08);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11 * vol, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(g);
    g.connect(ctx.destination);
    trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.105);

    // Tiny wet click
    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = 'sine';
    click.frequency.setValueAtTime(950, now);
    cg.gain.setValueAtTime(0.03 * vol, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    click.connect(cg);
    cg.connect(ctx.destination);
    trackNode(click);
    click.start(now);
    click.stop(now + 0.025);
  } catch {
    // Ignore errors
  }
}

export function playWaxOverflowSplat(): void {
  stopSealHiss();
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Thick wet splat
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1100, now);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.15 * vol, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    src.connect(lp);
    lp.connect(sg);
    sg.connect(ctx.destination);
    trackNode(src);
    src.start(now);
    src.stop(now + 0.15);

    // Double woody gavel knock (190 Hz)
    for (const delay of [0.06, 0.18]) {
      const t = now + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.07);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16 * vol, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  } catch {
    // Ignore errors
  }
}

export function playWaxReadyChime(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(783.99, now); // G5 warm brass bell
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.1 * getVolume(), now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(g);
    g.connect(ctx.destination);
    trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.36);
  } catch {
    // Ignore errors
  }
}

export function startSealHiss(): void {
  if (hissLoop) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Initial brass-into-soft-wax THUD-SQUISH
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(110, now);
    thud.frequency.exponentialRampToValueAtTime(58, now + 0.09);
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.linearRampToValueAtTime(0.2 * vol, now + 0.005);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    thud.connect(tg);
    tg.connect(ctx.destination);
    trackNode(thud);
    thud.start(now);
    thud.stop(now + 0.13);

    const squish = ctx.createOscillator();
    const sqg = ctx.createGain();
    squish.type = 'triangle';
    squish.frequency.setValueAtTime(420, now);
    squish.frequency.exponentialRampToValueAtTime(180, now + 0.08);
    sqg.gain.setValueAtTime(0.0001, now);
    sqg.gain.linearRampToValueAtTime(0.08 * vol, now + 0.006);
    sqg.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    squish.connect(sqg);
    sqg.connect(ctx.destination);
    trackNode(squish);
    squish.start(now);
    squish.stop(now + 0.1);

    // Thermal cooling steam hiss loop
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(4400, now);
    bp.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11 * vol, now + 0.04);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    hissLoop = { src, bp, gain };
  } catch {
    hissLoop = null;
  }
}

export function updateSealHiss(coolProgress: number): void {
  if (!hissLoop || !waxCtx) return;
  const p = Math.min(Math.max(coolProgress, 0), 1);
  const now = waxCtx.currentTime;
  const freq = 4400 - p * 2200; // 4400 -> 2200 Hz
  const targetGain = Math.max(0.0001, (0.11 - p * 0.095) * getVolume()); // 0.11 -> 0.015
  try {
    hissLoop.bp.frequency.setTargetAtTime(freq, now, 0.04);
    hissLoop.gain.gain.setTargetAtTime(targetGain, now, 0.04);
  } catch {
    // Ignore errors
  }
}

export function stopSealHiss(): void {
  if (!hissLoop) return;
  const nodes = hissLoop;
  hissLoop = null;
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

export function playEarlyLiftSquish(): void {
  stopSealHiss();
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.055);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09 * getVolume(), now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    osc.connect(g);
    g.connect(ctx.destination);
    trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.075);
  } catch {
    // Ignore errors
  }
}

export function playHighCourtGavelVictory(): void {
  stopSealHiss();
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Brass lift ring (1320 Hz)
    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(1320, now);
    rg.gain.setValueAtTime(0.0001, now);
    rg.gain.linearRampToValueAtTime(0.075 * vol, now + 0.005);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    ring.connect(rg);
    rg.connect(ctx.destination);
    trackNode(ring);
    ring.start(now);
    ring.stop(now + 0.26);

    // Hardwood High Court Gavel double-bang (145 Hz)
    for (const delay of [0.1, 0.26]) {
      const t = now + delay;
      const gavel = ctx.createOscillator();
      const gg = ctx.createGain();
      gavel.type = 'triangle';
      gavel.frequency.setValueAtTime(165, t);
      gavel.frequency.exponentialRampToValueAtTime(75, t + 0.08);
      gg.gain.setValueAtTime(0.0001, t);
      gg.gain.linearRampToValueAtTime(0.24 * vol, t + 0.005);
      gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      gavel.connect(gg);
      gg.connect(ctx.destination);
      trackNode(gavel);
      gavel.start(t);
      gavel.stop(t + 0.13);
    }

    // Dignified 3-note brass chord (D4 - F#4 - A4)
    const chord = [293.66, 369.99, 440];
    chord.forEach((freq, idx) => {
      const t = now + 0.34 + idx * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.085 * vol, t + 0.015);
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

export function disposeWaxSealAudio(): void {
  stopSealHiss();
  lastDripMs = 0;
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
