import { getVolume, isMuted } from '../../../utils/soundboard';

let xrayCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;

interface BeltHumNodes {
  osc: OscillatorNode;
  noise: AudioBufferSourceNode;
  oscGain: GainNode;
  noiseGain: GainNode;
  filter: BiquadFilterNode;
}

let beltHum: BeltHumNodes | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!xrayCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      xrayCtx = new Ctor();
    }
    if (xrayCtx.state === 'suspended') {
      void xrayCtx.resume().catch(() => {});
    }
    return xrayCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.4));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuf = buf;
  return buf;
}

export function unlockCustomsXrayAudio(): void {
  getCtx();
}

export function startBeltHum(): void {
  if (beltHum) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(78, now);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(0.032 * masterVol, now + 0.14);

    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.015 * masterVol, now + 0.14);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);

    osc.start(now);
    noise.start(now);

    beltHum = { osc, noise, oscGain, noiseGain, filter };
  } catch {
    beltHum = null;
  }
}

export function setBeltHumSpeed(slow: boolean): void {
  if (!beltHum || !xrayCtx) return;
  try {
    const targetFreq = slow ? 56 : 78;
    const cutoff = slow ? 160 : 220;
    beltHum.osc.frequency.setTargetAtTime(targetFreq, xrayCtx.currentTime, 0.06);
    beltHum.filter.frequency.setTargetAtTime(cutoff, xrayCtx.currentTime, 0.06);
  } catch {
    // Ignore transient Web Audio errors
  }
}

export function stopBeltHum(): void {
  if (!beltHum) return;
  const nodes = beltHum;
  beltHum = null;
  try {
    nodes.osc.stop();
    nodes.noise.stop();
  } catch {
    // Already stopped
  }
  try {
    nodes.osc.disconnect();
    nodes.noise.disconnect();
    nodes.oscGain.disconnect();
    nodes.noiseGain.disconnect();
    nodes.filter.disconnect();
  } catch {
    // Already disconnected
  }
}

export function playBagPickup(isContraband: boolean): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Soft suitcase thump
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(165, now);
    thump.frequency.exponentialRampToValueAtTime(75, now + 0.065);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.14 * masterVol, now + 0.008);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    thump.connect(tGain);
    tGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.08);

    // Subtle heavy metallic gold clink for contraband
    if (isContraband) {
      for (const freq of [1420, 2180]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + 0.01);
        g.gain.setValueAtTime(0.0001, now + 0.01);
        g.gain.linearRampToValueAtTime(0.06 * masterVol, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.058);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + 0.01);
        osc.stop(now + 0.062);
      }
    }
  } catch {
    // Ignore errors
  }
}

export function playXrayPing(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const chirps = [
      { delay: 0, freq: 1850 },
      { delay: 0.036, freq: 2200 },
    ];
    for (const c of chirps) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(c.freq, now + c.delay);
      g.gain.setValueAtTime(0.0001, now + c.delay);
      g.gain.linearRampToValueAtTime(0.045 * masterVol, now + c.delay + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + c.delay + 0.03);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + c.delay);
      osc.stop(now + c.delay + 0.034);
    }
  } catch {
    // Ignore errors
  }
}

export function playSeizeSuccess(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Heavy metal chute slam
    const slam = ctx.createOscillator();
    const sg = ctx.createGain();
    slam.type = 'triangle';
    slam.frequency.setValueAtTime(140, now);
    slam.frequency.exponentialRampToValueAtTime(48, now + 0.12);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.2 * masterVol, now + 0.008);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
    slam.connect(sg);
    sg.connect(ctx.destination);
    slam.start(now);
    slam.stop(now + 0.14);

    // Ascending confirmation + gold bullion clink
    const notes = [587.33, 880, 1174.66];
    notes.forEach((f, i) => {
      const start = now + 0.05 + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.11 * masterVol, start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.22);
    });
  } catch {
    // Ignore errors
  }
}

export function playWrongSeize(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.16);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.12 * masterVol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  } catch {
    // Ignore errors
  }
}

export function playEscapeAlarm(): void {
  playWrongSeize();
}

export function playCustomsVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    // Triumphant 3-tone airport PA ding-dong-DING!
    const chimes = [
      { delay: 0, freq: 523.25, dur: 0.22 },
      { delay: 0.18, freq: 659.25, dur: 0.22 },
      { delay: 0.36, freq: 783.99, dur: 0.42 },
    ];
    for (const c of chimes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(c.freq, now + c.delay);
      g.gain.setValueAtTime(0.0001, now + c.delay);
      g.gain.linearRampToValueAtTime(0.14 * masterVol, now + c.delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + c.delay + c.dur);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + c.delay);
      osc.stop(now + c.delay + c.dur + 0.02);
    }
  } catch {
    // Ignore errors
  }
}

export function disposeCustomsXrayAudio(): void {
  stopBeltHum();
}
