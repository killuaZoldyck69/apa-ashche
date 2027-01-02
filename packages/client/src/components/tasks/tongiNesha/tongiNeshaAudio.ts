import { getVolume, isMuted } from '../../../utils/soundboard';

let neshaCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

interface LoopNodes {
  src: AudioBufferSourceNode;
  bp: BiquadFilterNode;
  gain: GainNode;
}

let inhaleNodes: LoopNodes | null = null;
let sizzleNodes: LoopNodes | null = null;
let lastScrubAtMs = 0;
let lastGlugAtMs = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!neshaCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      neshaCtx = new Ctor();
    }
    if (neshaCtx.state === 'suspended') {
      void neshaCtx.resume().catch(() => {});
    }
    return neshaCtx;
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

function stopLoop(nodes: LoopNodes | null): null {
  if (!nodes) return null;
  try {
    nodes.src.stop();
  } catch {
    // ignore already stopped
  }
  try {
    nodes.src.disconnect();
    nodes.bp.disconnect();
    nodes.gain.disconnect();
  } catch {
    // ignore disconnect errors
  }
  return null;
}

export function unlockTongiNeshaAudio(): void {
  getCtx();
}

export function startInhaleDraw(): void {
  if (inhaleNodes) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(700, now);
    bp.Q.setValueAtTime(1.8, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    inhaleNodes = { src, bp, gain };
  } catch {
    inhaleNodes = null;
  }
}

export function updateInhaleDraw(intensity: number): void {
  if (!inhaleNodes || !neshaCtx) return;
  if (isMuted() || getVolume() <= 0) {
    stopInhaleDraw();
    return;
  }
  try {
    const now = neshaCtx.currentTime;
    const clamped = Math.max(0, Math.min(1, intensity));
    const freq = 700 + clamped * 900;
    const vol = Math.min(0.065, clamped * 0.065) * getVolume();
    inhaleNodes.bp.frequency.setTargetAtTime(freq, now, 0.04);
    inhaleNodes.gain.gain.setTargetAtTime(Math.max(0.0001, vol), now, 0.04);
  } catch {
    // ignore
  }
}

export function stopInhaleDraw(): void {
  inhaleNodes = stopLoop(inhaleNodes);
}

export function playPlasticBagCrinkle(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, now);
    bp.Q.setValueAtTime(3.2, now);

    const gain = ctx.createGain();
    const peak = 0.06 * getVolume();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.3, 0.06);
  } catch {
    // ignore
  }
}

export function playPaperCrushScrub(): void {
  const nowMs = performance.now();
  if (nowMs - lastScrubAtMs < 110) return;
  lastScrubAtMs = nowMs;

  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900, now);
    bp.Q.setValueAtTime(2.4, now);

    const gain = ctx.createGain();
    const peak = 0.055 * getVolume();
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.4, 0.045);
  } catch {
    // ignore
  }
}

export function playLighterFlick(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const master = getVolume();

    // Metallic flint wheel spark click (4800 Hz)
    const sparkOsc = ctx.createOscillator();
    sparkOsc.type = 'triangle';
    sparkOsc.frequency.setValueAtTime(4800, now);
    sparkOsc.frequency.exponentialRampToValueAtTime(1600, now + 0.03);

    const sparkGain = ctx.createGain();
    sparkGain.gain.setValueAtTime(0.09 * master, now);
    sparkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    sparkOsc.connect(sparkGain);
    sparkGain.connect(ctx.destination);
    sparkOsc.start(now);
    sparkOsc.stop(now + 0.04);

    // Warm butane flame puff (650 Hz)
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(650, now + 0.02);
    bp.Q.setValueAtTime(1.2, now + 0.02);

    const puffGain = ctx.createGain();
    puffGain.gain.setValueAtTime(0.0001, now + 0.02);
    puffGain.gain.linearRampToValueAtTime(0.065 * master, now + 0.05);
    puffGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

    src.connect(bp);
    bp.connect(puffGain);
    puffGain.connect(ctx.destination);
    src.start(now + 0.02, Math.random() * 0.2, 0.18);
  } catch {
    // ignore
  }
}

export function playFoilSizzle(active: boolean): void {
  if (!active || isMuted() || getVolume() <= 0) {
    sizzleNodes = stopLoop(sizzleNodes);
    return;
  }
  const ctx = getCtx();
  if (!ctx) return;

  if (!sizzleNodes) {
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(4200, now);
      bp.Q.setValueAtTime(4.0, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);

      sizzleNodes = { src, bp, gain };
    } catch {
      sizzleNodes = null;
      return;
    }
  }

  try {
    const now = ctx.currentTime;
    const freq = 3600 + Math.random() * 1800;
    sizzleNodes.bp.frequency.setTargetAtTime(freq, now, 0.04);
    sizzleNodes.gain.gain.setTargetAtTime(
      Math.min(0.045, 0.04 * getVolume()),
      now,
      0.03,
    );
  } catch {
    // ignore
  }
}

export function playCapTwistClick(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.025);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045 * getVolume(), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  } catch {
    // ignore
  }
}

export function playCapPop(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.09);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11 * getVolume(), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } catch {
    // ignore
  }
}

export function playSyrupGlug(): void {
  const nowMs = performance.now();
  if (nowMs - lastGlugAtMs < 220) return;
  lastGlugAtMs = nowMs;

  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.12);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09 * getVolume(), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  } catch {
    // ignore
  }
}

export function playCoughGag(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const master = getVolume();
    for (let i = 0; i < 2; i++) {
      const start = now + i * 0.16;
      const src = ctx.createBufferSource();
      src.buffer = getNoiseBuffer(ctx);

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(i === 0 ? 520 : 440, start);
      bp.Q.setValueAtTime(1.5, start);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11 * master, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);

      src.connect(bp);
      bp.connect(gain);
      gain.connect(ctx.destination);
      src.start(start, Math.random() * 0.2, 0.12);
    }
  } catch {
    // ignore
  }
}

export function playNeshaCompleteChord(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const master = getVolume();
    const freqs = [261.63, 329.63, 392.0, 523.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 9, now + idx * 0.055);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + idx * 0.055);
      gain.gain.linearRampToValueAtTime(0.075 * master, now + idx * 0.055 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.68);
    });
  } catch {
    // ignore
  }
}

export function disposeTongiNeshaAudio(): void {
  inhaleNodes = stopLoop(inhaleNodes);
  sizzleNodes = stopLoop(sizzleNodes);
}
