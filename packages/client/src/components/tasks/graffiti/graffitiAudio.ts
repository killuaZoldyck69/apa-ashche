import { getVolume, isMuted } from '../../../utils/soundboard';

let graffitiCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

interface ActiveHissNodes {
  source: AudioBufferSourceNode;
  bandpass: BiquadFilterNode;
  highpass: BiquadFilterNode;
  gain: GainNode;
}

let activeHiss: ActiveHissNodes | null = null;
let lastDripAtMs = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!graffitiCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      graffitiCtx = new Ctor();
    }
    if (graffitiCtx.state === 'suspended') {
      void graffitiCtx.resume().catch(() => {});
    }
    return graffitiCtx;
  } catch {
    return null;
  }
}

function getWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buf;
  return buf;
}

export function unlockGraffitiAudio(): void {
  getCtx();
}

export function startSprayHiss(): void {
  if (activeHiss) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = getWhiteNoiseBuffer(ctx);
    source.loop = true;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(1800, now);

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(3600, now);
    bandpass.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14 * getVolume(), now + 0.04);

    source.connect(highpass);
    highpass.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(ctx.destination);
    source.start(now);

    activeHiss = { source, highpass, bandpass, gain };
  } catch {
    activeHiss = null;
  }
}

export function modulateSprayHiss(speedPxPerSec: number): void {
  if (!activeHiss || !graffitiCtx) return;
  try {
    const normalized = Math.min(1, Math.max(0, speedPxPerSec / 900));
    const freq = 3200 + normalized * 1000;
    activeHiss.bandpass.frequency.setTargetAtTime(freq, graffitiCtx.currentTime, 0.03);
  } catch {
    // Ignore transient Web Audio param errors
  }
}

export function stopSprayHiss(): void {
  if (!activeHiss) return;
  const nodes = activeHiss;
  activeHiss = null;

  try {
    if (graffitiCtx) {
      const now = graffitiCtx.currentTime;
      nodes.gain.gain.cancelScheduledValues(now);
      nodes.gain.gain.setValueAtTime(Math.max(0.0001, nodes.gain.gain.value), now);
      nodes.gain.gain.linearRampToValueAtTime(0.0001, now + 0.065);
      nodes.source.stop(now + 0.075);
      window.setTimeout(() => {
        try {
          nodes.source.disconnect();
          nodes.highpass.disconnect();
          nodes.bandpass.disconnect();
          nodes.gain.disconnect();
        } catch {
          // Already disconnected
        }
      }, 95);
    } else {
      nodes.source.stop();
      nodes.source.disconnect();
    }
  } catch {
    try {
      nodes.source.disconnect();
      nodes.highpass.disconnect();
      nodes.bandpass.disconnect();
      nodes.gain.disconnect();
    } catch {
      // Ignore cleanup errors
    }
  }
}

export function playCanRattle(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const buf = getWhiteNoiseBuffer(ctx);

    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.07;

      // Metallic mixing-ball chika burst
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(5200 + (i % 2) * 350, start);
      bp.Q.setValueAtTime(4.5, start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.16 * masterVol, start + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.036);

      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(start);
      src.stop(start + 0.042);

      // Tiny tin/glass ball ping
      const ping = ctx.createOscillator();
      const pingGain = ctx.createGain();
      ping.type = 'sine';
      ping.frequency.setValueAtTime(2400 + i * 90, start);
      pingGain.gain.setValueAtTime(0.0001, start);
      pingGain.gain.linearRampToValueAtTime(0.04 * masterVol, start + 0.003);
      pingGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.025);
      ping.connect(pingGain);
      pingGain.connect(ctx.destination);
      ping.start(start);
      ping.stop(start + 0.03);
    }
  } catch {
    // Ignore transient errors
  }
}

export function playDripBloop(): void {
  const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowPerf - lastDripAtMs < 400) return;

  const ctx = getCtx();
  if (!ctx) return;
  lastDripAtMs = nowPerf;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.035);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055 * getVolume(), now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.044);
  } catch {
    // Ignore transient errors
  }
}

export function playStencilPeelVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Crisp cardboard / masking-tape ripping sweep (1100 Hz -> 2900 Hz over 260ms)
    const src = ctx.createBufferSource();
    src.buffer = getWhiteNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.frequency.exponentialRampToValueAtTime(2900, now + 0.26);
    bp.Q.setValueAtTime(2.0, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18 * masterVol, now + 0.025);
    g.gain.setValueAtTime(0.14 * masterVol, now + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.29);

    // Warm celebratory comic chord
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      const start = now + 0.14 + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.095 * masterVol, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  } catch {
    // Ignore transient errors
  }
}

export function playStampPffsh(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();
    const src = ctx.createBufferSource();
    src.buffer = getWhiteNoiseBuffer(ctx);

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(1600, now);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, now);
    bp.Q.setValueAtTime(1.1, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16 * masterVol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    src.connect(hp);
    hp.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.13);
  } catch {
    // Ignore transient errors
  }
}

export function disposeGraffitiAudio(): void {
  if (!activeHiss) return;
  const nodes = activeHiss;
  activeHiss = null;
  try {
    nodes.source.stop();
  } catch {
    // Already stopped
  }
  try {
    nodes.source.disconnect();
    nodes.highpass.disconnect();
    nodes.bandpass.disconnect();
    nodes.gain.disconnect();
  } catch {
    // Already disconnected
  }
}
