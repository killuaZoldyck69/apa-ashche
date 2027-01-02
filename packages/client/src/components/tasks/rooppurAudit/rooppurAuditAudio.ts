import { getVolume, isMuted } from '../../../utils/soundboard';

let auditCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
let lastGlideMs = 0;
const activeNodes = new Set<AudioNode>();

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!auditCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      auditCtx = new Ctor();
    }
    if (auditCtx.state === 'suspended') {
      void auditCtx.resume().catch(() => {});
    }
    return auditCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.14));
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

export function unlockRooppurAuditAudio(): void {
  getCtx();
}

export function playLensGlideTick(): void {
  const nowMs = performance.now();
  if (nowMs - lastGlideMs < 220) return;
  lastGlideMs = nowMs;

  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.Q.setValueAtTime(2.6, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.022 * getVolume(), now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    trackNode(src);
    src.start(now);
    src.stop(now + 0.06);
  } catch {
    // Ignore audio errors
  }
}

export function playScamExposed(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [987.77, 1479.98]; // B5 -> F#6 detective glass ping
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.095 * getVolume(), t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      osc.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  } catch {
    // Ignore audio errors
  }
}

export function playLegitVerified(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.055 * getVolume(), now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g);
    g.connect(ctx.destination);
    trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.05);
  } catch {
    // Ignore audio errors
  }
}

export function playHeavyStampSlam(stampCount: number): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // 1. Desk low-end thud (115Hz -> 48Hz)
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(115, now);
    thud.frequency.exponentialRampToValueAtTime(48, now + 0.09);
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.linearRampToValueAtTime(0.24 * vol, now + 0.005);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    thud.connect(tg);
    tg.connect(ctx.destination);
    trackNode(thud);
    thud.start(now);
    thud.stop(now + 0.12);

    // 2. Wet rubber-on-paper slap (900Hz bandpass noise)
    const slap = ctx.createBufferSource();
    slap.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, now);
    bp.Q.setValueAtTime(1.4, now);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.18 * vol, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
    slap.connect(bp);
    bp.connect(sg);
    sg.connect(ctx.destination);
    trackNode(slap);
    slap.start(now);
    slap.stop(now + 0.042);

    // 3. Rising confirmation tone (C5 / E5 / G5 across stamps 1 -> 3)
    const confirmFreqs = [523.25, 659.25, 783.99];
    const freq = confirmFreqs[Math.min(Math.max(stampCount - 1, 0), 2)];
    const chime = ctx.createOscillator();
    const cg = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(freq, now + 0.03);
    cg.gain.setValueAtTime(0.0001, now + 0.03);
    cg.gain.linearRampToValueAtTime(0.09 * vol, now + 0.038);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    chime.connect(cg);
    cg.connect(ctx.destination);
    trackNode(chime);
    chime.start(now + 0.03);
    chime.stop(now + 0.2);
  } catch {
    // Ignore audio errors
  }
}

export function playWrongStampTap(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, now);

    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.12);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09 * getVolume(), now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.14);
  } catch {
    // Ignore audio errors
  }
}

export function playAuditVictory(): void {
  playHeavyStampSlam(3);
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Second heavy master-seal slam shortly after
    const thud2 = ctx.createOscillator();
    const t2g = ctx.createGain();
    thud2.type = 'sine';
    thud2.frequency.setValueAtTime(102, now + 0.14);
    thud2.frequency.exponentialRampToValueAtTime(42, now + 0.24);
    t2g.gain.setValueAtTime(0.0001, now + 0.14);
    t2g.gain.linearRampToValueAtTime(0.24 * vol, now + 0.146);
    t2g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    thud2.connect(t2g);
    t2g.connect(ctx.destination);
    trackNode(thud2);
    thud2.start(now + 0.14);
    thud2.stop(now + 0.27);

    // Triumphant 3-note courtroom/auditor chord (C5 - E5 - G5)
    const chord = [523.25, 659.25, 783.99];
    chord.forEach((freq, idx) => {
      const t = now + 0.2 + idx * 0.07;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.1 * vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      osc.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  } catch {
    // Ignore audio errors
  }
}

export function disposeRooppurAuditAudio(): void {
  lastGlideMs = 0;
  for (const node of [...activeNodes]) {
    try {
      if ('stop' in node && typeof node.stop === 'function') {
        node.stop();
      }
      node.disconnect();
    } catch {
      // Already stopped/disconnected
    }
  }
  activeNodes.clear();
}
