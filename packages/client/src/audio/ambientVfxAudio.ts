import { getVolume, isMuted } from '../utils/soundboard';

function getSafeAudioContext(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    const ctx = new Ctor();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

export interface AmbientAudioController {
  update: (active: boolean, distancePx: number) => void;
  destroy: () => void;
}

/**
 * Lightweight distance-attenuated Web Audio fire rumble + crackle loop (<= 900px).
 * Lazily created only when active & unmuted; cleans up all AudioNodes on destroy.
 */
export function createFireCrackleController(): AmbientAudioController {
  const MAX_DIST = 900;
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let noiseSrc: AudioBufferSourceNode | null = null;
  let crackleTimer: number | null = null;
  let currentLevel = 0;

  const ensureNodes = () => {
    if (ctx) return true;
    ctx = getSafeAudioContext();
    if (!ctx) return false;
    try {
      const sampleRate = ctx.sampleRate;
      const len = sampleRate * 2;
      const buf = ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i += 1) {
        const white = Math.random() * 2 - 1;
        // Soft brown/pink fire rumble
        last = (last + 0.03 * white) / 1.03;
        data[i] = last * 3.0;
      }

      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(340, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);

      src.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(ctx.destination);
      src.start(ctx.currentTime);

      noiseSrc = src;
      masterGain = gain;
      return true;
    } catch {
      destroy();
      return false;
    }
  };

  const triggerCracklePop = () => {
    if (!ctx || !masterGain || currentLevel <= 0.02 || isMuted()) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1400 + Math.random() * 1900, now);
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1800 + Math.random() * 1400, now);
      bp.Q.setValueAtTime(2.5, now);
      const peak = Math.max(0.0002, 0.022 * currentLevel * getVolume());
      g.gain.setValueAtTime(peak, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      osc.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.035);
    } catch {
      // Ignore transient audio context errors.
    }
  };

  const destroy = () => {
    if (crackleTimer !== null) {
      window.clearInterval(crackleTimer);
      crackleTimer = null;
    }
    try {
      noiseSrc?.stop();
    } catch {
      // Already stopped.
    }
    try {
      noiseSrc?.disconnect();
      masterGain?.disconnect();
      void ctx?.close().catch(() => {});
    } catch {
      // Ignore teardown errors.
    }
    noiseSrc = null;
    masterGain = null;
    ctx = null;
    currentLevel = 0;
  };

  const update = (active: boolean, distancePx: number) => {
    if (!active || isMuted() || getVolume() <= 0 || distancePx > MAX_DIST) {
      currentLevel = 0;
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      }
      if (!active && ctx) {
        destroy();
      }
      return;
    }

    if (!ensureNodes() || !ctx || !masterGain) {
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const atten = Math.max(0, 1 - distancePx / MAX_DIST);
    currentLevel = atten * atten;
    const target = Math.max(0.0001, 0.16 * currentLevel * getVolume());
    masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);

    if (crackleTimer === null) {
      crackleTimer = window.setInterval(() => {
        if (Math.random() < 0.48) {
          triggerCracklePop();
        }
      }, 170);
    }
  };

  return { update, destroy };
}

/**
 * Subtle distance-attenuated diesel engine hum + faint warble for the Army Patrol Jeep (<= 650px).
 */
export function createPatrolHumController(): AmbientAudioController {
  const MAX_DIST = 650;
  let ctx: AudioContext | null = null;
  let osc: OscillatorNode | null = null;
  let lfo: OscillatorNode | null = null;
  let masterGain: GainNode | null = null;

  const ensureNodes = () => {
    if (ctx) return true;
    ctx = getSafeAudioContext();
    if (!ctx) return false;
    try {
      const engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.setValueAtTime(58, ctx.currentTime);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, ctx.currentTime);

      const lfoOsc = ctx.createOscillator();
      lfoOsc.type = 'sine';
      lfoOsc.frequency.setValueAtTime(1.6, ctx.currentTime);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(6, ctx.currentTime);
      lfoOsc.connect(lfoGain);
      lfoGain.connect(engineOsc.frequency);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);

      engineOsc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      engineOsc.start(ctx.currentTime);
      lfoOsc.start(ctx.currentTime);

      osc = engineOsc;
      lfo = lfoOsc;
      masterGain = gain;
      return true;
    } catch {
      destroy();
      return false;
    }
  };

  const destroy = () => {
    try {
      osc?.stop();
      lfo?.stop();
    } catch {
      // Already stopped.
    }
    try {
      osc?.disconnect();
      lfo?.disconnect();
      masterGain?.disconnect();
      void ctx?.close().catch(() => {});
    } catch {
      // Ignore teardown errors.
    }
    osc = null;
    lfo = null;
    masterGain = null;
    ctx = null;
  };

  const update = (active: boolean, distancePx: number) => {
    if (!active || isMuted() || getVolume() <= 0 || distancePx > MAX_DIST) {
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.14);
      }
      if (!active && ctx) {
        destroy();
      }
      return;
    }

    if (!ensureNodes() || !ctx || !masterGain) {
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const atten = Math.max(0, 1 - distancePx / MAX_DIST);
    const target = Math.max(0.0001, 0.036 * atten * atten * getVolume());
    masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
  };

  return { update, destroy };
}

/**
 * Distance-attenuated Web Audio glass shatter + fuel ignition "WHOOSH!" SFX (<= 950px).
 * Cleans up and closes its transient AudioContext after playback completes.
 */
export function playMolotovShatterWhoosh(distancePx: number): void {
  const MAX_DIST = 950;
  if (distancePx > MAX_DIST || isMuted() || getVolume() <= 0) {
    return;
  }
  const ctx = getSafeAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const atten = Math.max(0, 1 - distancePx / MAX_DIST);
    const vol = atten * atten * getVolume();

    // 1. Crisp glass shatter burst (high bandpass noise, 110ms)
    const shatterLen = Math.floor(ctx.sampleRate * 0.14);
    const shatterBuf = ctx.createBuffer(1, shatterLen, ctx.sampleRate);
    const sData = shatterBuf.getChannelData(0);
    for (let i = 0; i < shatterLen; i += 1) {
      const env = Math.pow(1 - i / shatterLen, 2.2);
      sData[i] = (Math.random() * 2 - 1) * env;
    }
    const shatterSrc = ctx.createBufferSource();
    shatterSrc.buffer = shatterBuf;
    const shatterBp = ctx.createBiquadFilter();
    shatterBp.type = 'bandpass';
    shatterBp.frequency.setValueAtTime(4200, now);
    shatterBp.Q.setValueAtTime(1.4, now);
    const shatterGain = ctx.createGain();
    shatterGain.gain.setValueAtTime(Math.max(0.001, 0.22 * vol), now);
    shatterSrc.connect(shatterBp);
    shatterBp.connect(shatterGain);
    shatterGain.connect(ctx.destination);
    shatterSrc.start(now);

    // 2. Fuel ignition "WHOOSH!" roar (swept bandpass noise, 480ms)
    const whooshLen = Math.floor(ctx.sampleRate * 0.52);
    const whooshBuf = ctx.createBuffer(1, whooshLen, ctx.sampleRate);
    const wData = whooshBuf.getChannelData(0);
    for (let i = 0; i < whooshLen; i += 1) {
      wData[i] = Math.random() * 2 - 1;
    }
    const whooshSrc = ctx.createBufferSource();
    whooshSrc.buffer = whooshBuf;
    const whooshBp = ctx.createBiquadFilter();
    whooshBp.type = 'bandpass';
    whooshBp.Q.setValueAtTime(1.2, now + 0.05);
    whooshBp.frequency.setValueAtTime(180, now + 0.05);
    whooshBp.frequency.exponentialRampToValueAtTime(720, now + 0.2);
    whooshBp.frequency.exponentialRampToValueAtTime(140, now + 0.53);
    const whooshGain = ctx.createGain();
    whooshGain.gain.setValueAtTime(0.0005, now + 0.04);
    whooshGain.gain.exponentialRampToValueAtTime(Math.max(0.001, 0.28 * vol), now + 0.14);
    whooshGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.55);
    whooshSrc.connect(whooshBp);
    whooshBp.connect(whooshGain);
    whooshGain.connect(ctx.destination);
    whooshSrc.start(now + 0.04);

    window.setTimeout(() => {
      try {
        shatterSrc.disconnect();
        whooshSrc.disconnect();
        void ctx.close().catch(() => {});
      } catch {
        // Ignore teardown errors.
      }
    }, 680);
  } catch {
    try {
      void ctx.close().catch(() => {});
    } catch {
      // Ignore.
    }
  }
}
