import { getVolume, isMuted } from '../../../utils/soundboard';

let shredCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

interface MotorNodes {
  oscSaw: OscillatorNode;
  oscTri: OscillatorNode;
  motorFilter: BiquadFilterNode;
  motorGain: GainNode;
  grindSrc: AudioBufferSourceNode;
  grindFilter: BiquadFilterNode;
  grindGain: GainNode;
}

let activeMotor: MotorNodes | null = null;
let lastTearAtMs = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!shredCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      shredCtx = new Ctor();
    }
    if (shredCtx.state === 'suspended') {
      void shredCtx.resume().catch(() => {});
    }
    return shredCtx;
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

export function unlockShredderAudio(): void {
  getCtx();
}

export function startShredderMotor(): void {
  if (activeMotor) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    const motorFilter = ctx.createBiquadFilter();
    motorFilter.type = 'bandpass';
    motorFilter.frequency.setValueAtTime(260, now);
    motorFilter.Q.setValueAtTime(1.6, now);

    const motorGain = ctx.createGain();
    motorGain.gain.setValueAtTime(0.0001, now);
    motorGain.gain.linearRampToValueAtTime(0.03 * masterVol, now + 0.12);

    const oscSaw = ctx.createOscillator();
    oscSaw.type = 'sawtooth';
    oscSaw.frequency.setValueAtTime(92, now);

    const oscTri = ctx.createOscillator();
    oscTri.type = 'triangle';
    oscTri.frequency.setValueAtTime(184, now);

    oscSaw.connect(motorFilter);
    oscTri.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(ctx.destination);

    // Dynamic gritty paper-chewing noise layer
    const grindSrc = ctx.createBufferSource();
    grindSrc.buffer = getNoiseBuffer(ctx);
    grindSrc.loop = true;

    const grindFilter = ctx.createBiquadFilter();
    grindFilter.type = 'bandpass';
    grindFilter.frequency.setValueAtTime(1350, now);
    grindFilter.Q.setValueAtTime(1.4, now);

    const grindGain = ctx.createGain();
    grindGain.gain.setValueAtTime(0.0001, now);

    grindSrc.connect(grindFilter);
    grindFilter.connect(grindGain);
    grindGain.connect(ctx.destination);

    oscSaw.start(now);
    oscTri.start(now);
    grindSrc.start(now);

    activeMotor = {
      oscSaw,
      oscTri,
      motorFilter,
      motorGain,
      grindSrc,
      grindFilter,
      grindGain,
    };
  } catch {
    activeMotor = null;
  }
}

export function updateShredderMotor(
  biting: boolean,
  jammed: boolean,
  tension: number,
): void {
  if (!activeMotor || !shredCtx) return;
  try {
    const now = shredCtx.currentTime;
    const masterVol = getVolume();

    if (jammed) {
      activeMotor.oscSaw.frequency.setTargetAtTime(38, now, 0.04);
      activeMotor.oscTri.frequency.setTargetAtTime(76, now, 0.04);
      activeMotor.motorGain.gain.setTargetAtTime(0.012 * masterVol, now, 0.04);
      activeMotor.grindGain.gain.setTargetAtTime(0.0001, now, 0.03);
      return;
    }

    const freqBase = biting ? 96 + tension * 14 : 92;
    activeMotor.oscSaw.frequency.setTargetAtTime(freqBase, now, 0.05);
    activeMotor.oscTri.frequency.setTargetAtTime(freqBase * 2, now, 0.05);
    activeMotor.motorGain.gain.setTargetAtTime(
      (biting ? 0.042 : 0.03) * masterVol,
      now,
      0.05,
    );
    activeMotor.grindFilter.frequency.setTargetAtTime(
      900 + tension * 1000,
      now,
      0.04,
    );
    activeMotor.grindGain.gain.setTargetAtTime(
      biting ? (0.065 + tension * 0.025) * masterVol : 0.0001,
      now,
      0.04,
    );
  } catch {
    // Ignore transient errors
  }
}

export function stopShredderMotor(): void {
  if (!activeMotor) return;
  const nodes = activeMotor;
  activeMotor = null;
  try {
    nodes.oscSaw.stop();
    nodes.oscTri.stop();
    nodes.grindSrc.stop();
  } catch {
    // Already stopped
  }
  try {
    nodes.oscSaw.disconnect();
    nodes.oscTri.disconnect();
    nodes.motorFilter.disconnect();
    nodes.motorGain.disconnect();
    nodes.grindSrc.disconnect();
    nodes.grindFilter.disconnect();
    nodes.grindGain.disconnect();
  } catch {
    // Already disconnected
  }
}

export function playPaperGrab(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11 * getVolume(), now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.062);
  } catch {
    // Ignore errors
  }
}

export function playPaperTensionTear(): void {
  const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowPerf - lastTearAtMs < 260) return;
  const ctx = getCtx();
  if (!ctx) return;
  lastTearAtMs = nowPerf;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, now);
    bp.Q.setValueAtTime(2.6, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075 * getVolume(), now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.054);
  } catch {
    // Ignore errors
  }
}

export function playAuditRescued(closeCall: boolean): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Manila-folder slap + ascending chime
    const slap = ctx.createOscillator();
    const sg = ctx.createGain();
    slap.type = 'triangle';
    slap.frequency.setValueAtTime(220, now);
    slap.frequency.exponentialRampToValueAtTime(95, now + 0.055);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.14 * masterVol, now + 0.004);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    slap.connect(sg);
    sg.connect(ctx.destination);
    slap.start(now);
    slap.stop(now + 0.068);

    const notes = closeCall ? [523.25, 659.25, 880] : [523.25, 659.25];
    notes.forEach((f, i) => {
      const start = now + 0.04 + i * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.11 * masterVol, start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  } catch {
    // Ignore errors
  }
}

export function playAuditShredded(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Harsh rip burst
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.15 * masterVol, now + 0.01);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.18);

    // Low descending buzzer (240 -> 130 Hz)
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.24);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now + 0.04);
    g.gain.setValueAtTime(0.0001, now + 0.04);
    g.gain.linearRampToValueAtTime(0.11 * masterVol, now + 0.055);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now + 0.04);
    osc.stop(now + 0.28);
  } catch {
    // Ignore errors
  }
}

export function playJunkShredded(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1900, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08 * getVolume(), now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.1);
  } catch {
    // Ignore errors
  }
}

export function playJamSwitch(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Heavy red-button CLACK!
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.09);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16 * masterVol, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);

    // Brief mechanical brake screech
    const sc = ctx.createOscillator();
    const scg = ctx.createGain();
    sc.type = 'sawtooth';
    sc.frequency.setValueAtTime(620, now + 0.02);
    sc.frequency.exponentialRampToValueAtTime(210, now + 0.18);
    scg.gain.setValueAtTime(0.0001, now + 0.02);
    scg.gain.linearRampToValueAtTime(0.045 * masterVol, now + 0.04);
    scg.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    sc.connect(scg);
    scg.connect(ctx.destination);
    sc.start(now + 0.02);
    sc.stop(now + 0.22);
  } catch {
    // Ignore errors
  }
}

export function playShredderVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Heavy desk-stamp slam
    const slam = ctx.createOscillator();
    const sg = ctx.createGain();
    slam.type = 'triangle';
    slam.frequency.setValueAtTime(135, now);
    slam.frequency.exponentialRampToValueAtTime(48, now + 0.12);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.22 * masterVol, now + 0.006);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    slam.connect(sg);
    sg.connect(ctx.destination);
    slam.start(now);
    slam.stop(now + 0.14);

    // Triumphant 3-note comic chord
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((f, i) => {
      const start = now + 0.08 + i * 0.05;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.11 * masterVol, start + 0.015);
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

export function disposeShredderRescueAudio(): void {
  stopShredderMotor();
  lastTearAtMs = 0;
}
