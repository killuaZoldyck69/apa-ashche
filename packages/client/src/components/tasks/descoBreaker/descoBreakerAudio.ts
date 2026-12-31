import { getVolume, isMuted } from '../../../utils/soundboard';

let breakerCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

interface HumNodes {
  osc50: OscillatorNode;
  osc100: OscillatorNode;
  gain50: GainNode;
  gain100: GainNode;
  filter: BiquadFilterNode;
}

let activeHum: HumNodes | null = null;
let lastDragTickAtMs = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!breakerCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      breakerCtx = new Ctor();
    }
    if (breakerCtx.state === 'suspended') {
      void breakerCtx.resume().catch(() => {});
    }
    return breakerCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.25));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

export function unlockDescoBreakerAudio(): void {
  getCtx();
}

export function startSubstationHum(): void {
  if (activeHum) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.connect(ctx.destination);

    const osc50 = ctx.createOscillator();
    osc50.type = 'sine';
    osc50.frequency.setValueAtTime(50, now);
    const gain50 = ctx.createGain();
    gain50.gain.setValueAtTime(0.0001, now);
    gain50.gain.linearRampToValueAtTime(0.026 * masterVol, now + 0.16);
    osc50.connect(gain50);
    gain50.connect(filter);

    const osc100 = ctx.createOscillator();
    osc100.type = 'triangle';
    osc100.frequency.setValueAtTime(100, now);
    const gain100 = ctx.createGain();
    gain100.gain.setValueAtTime(0.0001, now);
    gain100.gain.linearRampToValueAtTime(0.015 * masterVol, now + 0.16);
    osc100.connect(gain100);
    gain100.connect(filter);

    osc50.start(now);
    osc100.start(now);
    activeHum = { osc50, osc100, gain50, gain100, filter };
  } catch {
    activeHum = null;
  }
}

export function setHumLoad(poweredWards: number, vipCount: number): void {
  if (!activeHum || !breakerCtx) return;
  try {
    const now = breakerCtx.currentTime;
    const strained = vipCount > 0;
    activeHum.osc100.frequency.setTargetAtTime(strained ? 104 : 100, now, 0.08);
    activeHum.filter.frequency.setTargetAtTime(
      strained ? 235 : 190 + poweredWards * 10,
      now,
      0.08,
    );
    activeHum.gain100.gain.setTargetAtTime(
      (strained ? 0.02 : 0.012) * getVolume(),
      now,
      0.08,
    );
  } catch {
    // Ignore transient errors
  }
}

export function stopSubstationHum(): void {
  if (!activeHum) return;
  const nodes = activeHum;
  activeHum = null;
  try {
    nodes.osc50.stop();
    nodes.osc100.stop();
  } catch {
    // Already stopped
  }
  try {
    nodes.osc50.disconnect();
    nodes.osc100.disconnect();
    nodes.gain50.disconnect();
    nodes.gain100.disconnect();
    nodes.filter.disconnect();
  } catch {
    // Already disconnected
  }
}

export function playVipYankSpark(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const buf = getNoiseBuffer(ctx);

    // 3 rapid highpass electric arc crackles (3800-6500 Hz)
    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.028;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(3800 + i * 1100, start);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.16 * masterVol, start + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.022);
      src.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      src.start(start);
      src.stop(start + 0.026);
    }

    // Descending power-off whine (520 -> 160 Hz)
    const whine = ctx.createOscillator();
    const wg = ctx.createGain();
    whine.type = 'triangle';
    whine.frequency.setValueAtTime(520, now);
    whine.frequency.exponentialRampToValueAtTime(160, now + 0.2);
    wg.gain.setValueAtTime(0.0001, now);
    wg.gain.linearRampToValueAtTime(0.08 * masterVol, now + 0.01);
    wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    whine.connect(wg);
    wg.connect(ctx.destination);
    whine.start(now);
    whine.stop(now + 0.24);
  } catch {
    // Ignore errors
  }
}

export function playPlugSnapSuccess(poweredCount: number): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Solid bakelite CLUNK (140 Hz thump + 820 Hz latch click)
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(140, now);
    thump.frequency.exponentialRampToValueAtTime(62, now + 0.065);
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.linearRampToValueAtTime(0.2 * masterVol, now + 0.005);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);
    thump.connect(tg);
    tg.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.08);

    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(820, now);
    cg.gain.setValueAtTime(0.0001, now);
    cg.gain.linearRampToValueAtTime(0.06 * masterVol, now + 0.002);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    click.connect(cg);
    cg.connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.025);

    // Ascending chime step across wards 1 -> 2 -> 3 -> 4
    const pitches = [440, 523.25, 659.25, 783.99];
    const pitch = pitches[Math.min(3, Math.max(0, poweredCount - 1))];
    const chime = ctx.createOscillator();
    const chg = ctx.createGain();
    chime.type = 'triangle';
    chime.frequency.setValueAtTime(pitch, now + 0.035);
    chg.gain.setValueAtTime(0.0001, now + 0.035);
    chg.gain.linearRampToValueAtTime(0.12 * masterVol, now + 0.048);
    chg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    chime.connect(chg);
    chg.connect(ctx.destination);
    chime.start(now + 0.035);
    chime.stop(now + 0.3);
  } catch {
    // Ignore errors
  }
}

export function playVoltageShortBuzz(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // 100 Hz sawtooth overload buzz (180ms)
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, now);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.14 * masterVol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);

    // Zap crackle
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(3400, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.11 * masterVol, now + 0.005);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    src.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.1);
  } catch {
    // Ignore errors
  }
}

export function playDragSparkTick(): void {
  const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowPerf - lastDragTickAtMs < 260) return;
  const ctx = getCtx();
  if (!ctx) return;
  lastDragTickAtMs = nowPerf;

  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(4600, now);
    bp.Q.setValueAtTime(3.2, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045 * getVolume(), now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.024);
  } catch {
    // Ignore errors
  }
}

export function playMasterLeverVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Heavy mechanical steel switch KA-CHUNK! (95 Hz slam + spring ring)
    const slam = ctx.createOscillator();
    const sg = ctx.createGain();
    slam.type = 'triangle';
    slam.frequency.setValueAtTime(95, now);
    slam.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.24 * masterVol, now + 0.006);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    slam.connect(sg);
    sg.connect(ctx.destination);
    slam.start(now);
    slam.stop(now + 0.17);

    // Bright power-restoration chord sweep
    const notes = [261.63, 329.63, 392.0, 523.25];
    notes.forEach((f, i) => {
      const start = now + 0.08 + i * 0.04;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.1 * masterVol, start + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.5);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.52);
    });
  } catch {
    // Ignore errors
  }
}

export function disposeDescoBreakerAudio(): void {
  stopSubstationHum();
}
