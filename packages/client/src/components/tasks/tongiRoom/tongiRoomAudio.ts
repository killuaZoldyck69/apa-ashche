import { getVolume, isMuted } from '../../../utils/soundboard';

export type MoanVariant = 'ahh' | 'mmmh' | 'ooh';

let roomCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

let lastCreakAtMs = 0;
let lastGwakAtMs = 0;
let lastMoanAtMs = 0;

const activeNodes = new Set<AudioNode>();
const scheduledTimeouts = new Set<number>();

interface AmbienceState {
  gain: GainNode;
  filter: BiquadFilterNode;
  oscillators: OscillatorNode[];
  heartbeatIntervalId: number;
  beatIdx: number;
  chordIdx: number;
}

let ambience: AmbienceState | null = null;

function trackNode<T extends AudioNode>(node: T): T {
  activeNodes.add(node);
  return node;
}

function untrackNode(node: AudioNode): void {
  activeNodes.delete(node);
  try {
    node.disconnect();
  } catch {
    // ignore
  }
}

function trackTimeout(fn: () => void, delayMs: number): void {
  const id = window.setTimeout(() => {
    scheduledTimeouts.delete(id);
    fn();
  }, delayMs);
  scheduledTimeouts.add(id);
}

function getMasterOutput(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!roomCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      roomCtx = new Ctor();
    }
    if (roomCtx.state === 'suspended') {
      void roomCtx.resume().catch(() => {});
    }
    if (!masterGain || masterGain.context !== roomCtx) {
      masterGain = roomCtx.createGain();
      masterGain.gain.setValueAtTime(getVolume(), roomCtx.currentTime);
      masterGain.connect(roomCtx.destination);
    } else {
      masterGain.gain.setTargetAtTime(getVolume(), roomCtx.currentTime, 0.02);
    }
    return { ctx: roomCtx, out: masterGain };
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

export function unlockTongiRoomAudio(): void {
  getMasterOutput();
}

export function playCashSlide(): void {
  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  try {
    const now = ctx.currentTime;
    const src = trackNode(ctx.createBufferSource());
    src.buffer = getNoiseBuffer(ctx);

    const bp = trackNode(ctx.createBiquadFilter());
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, now);
    bp.Q.setValueAtTime(2.8, now);

    const gain = trackNode(ctx.createGain());
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.onended = () => {
      untrackNode(src);
      untrackNode(bp);
      untrackNode(gain);
    };
    src.start(now, Math.random() * 0.3, 0.05);
  } catch {
    // ignore
  }
}

export function playDoorLatchBolt(): void {
  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  try {
    const now = ctx.currentTime;

    const thud = trackNode(ctx.createOscillator());
    thud.type = 'sine';
    thud.frequency.setValueAtTime(140, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.14);

    const thudGain = trackNode(ctx.createGain());
    thudGain.gain.setValueAtTime(0.16, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    thud.connect(thudGain);
    thudGain.connect(out);
    thud.onended = () => {
      untrackNode(thud);
      untrackNode(thudGain);
    };
    thud.start(now);
    thud.stop(now + 0.17);

    const bolt = trackNode(ctx.createOscillator());
    bolt.type = 'square';
    bolt.frequency.setValueAtTime(1100, now + 0.12);
    bolt.frequency.exponentialRampToValueAtTime(1480, now + 0.18);

    const boltGain = trackNode(ctx.createGain());
    boltGain.gain.setValueAtTime(0.0001, now + 0.12);
    boltGain.gain.linearRampToValueAtTime(0.055, now + 0.13);
    boltGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    bolt.connect(boltGain);
    boltGain.connect(out);
    bolt.onended = () => {
      untrackNode(bolt);
      untrackNode(boltGain);
    };
    bolt.start(now + 0.12);
    bolt.stop(now + 0.23);
  } catch {
    // ignore
  }
}

export function playBedSpringCreak(tempo: number, isDownstroke: boolean): void {
  const nowMs = performance.now();
  if (nowMs - lastCreakAtMs < 180) return;
  lastCreakAtMs = nowMs;

  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  try {
    const now = ctx.currentTime;
    const vol = Math.min(0.06, 0.028 + tempo * 0.025);

    const carrier = trackNode(ctx.createOscillator());
    carrier.type = 'sawtooth';
    const startHz = isDownstroke ? 480 : 340;
    const endHz = isDownstroke ? 290 : 510;
    carrier.frequency.setValueAtTime(startHz, now);
    carrier.frequency.exponentialRampToValueAtTime(endHz, now + 0.11);

    const mod = trackNode(ctx.createOscillator());
    mod.type = 'sine';
    mod.frequency.setValueAtTime(36, now);
    const modGain = trackNode(ctx.createGain());
    modGain.gain.setValueAtTime(28, now);
    mod.connect(modGain);
    modGain.connect(carrier.frequency);

    const bp = trackNode(ctx.createBiquadFilter());
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isDownstroke ? 620 : 780, now);
    bp.Q.setValueAtTime(3.6, now);

    const gain = trackNode(ctx.createGain());
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    carrier.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    carrier.onended = () => {
      untrackNode(carrier);
      untrackNode(mod);
      untrackNode(modGain);
      untrackNode(bp);
      untrackNode(gain);
    };
    mod.start(now);
    carrier.start(now);
    mod.stop(now + 0.14);
    carrier.stop(now + 0.14);
  } catch {
    // ignore
  }
}

export function playGwakSound(
  tempo: number,
  intensity: number,
  bypassThrottle = false,
): void {
  const nowMs = performance.now();
  const minIntervalMs = Math.max(155, 220 - Math.min(1.2, tempo) * 50);
  if (!bypassThrottle && nowMs - lastGwakAtMs < minIntervalMs) {
    return;
  }
  lastGwakAtMs = nowMs;

  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  try {
    const now = ctx.currentTime;
    const clampedInt = Math.max(0.25, Math.min(1.2, intensity));
    const jitter = 0.92 + Math.random() * 0.16; // ±8% pitch jitter

    // Voice A — Wet Glottal Attack ("Gw-")
    const vAOsc = trackNode(ctx.createOscillator());
    vAOsc.type = 'triangle';
    vAOsc.frequency.setValueAtTime(165 * jitter, now);
    vAOsc.frequency.exponentialRampToValueAtTime(410 * jitter, now + 0.032);
    vAOsc.frequency.exponentialRampToValueAtTime(130 * jitter, now + 0.107);

    const vABp = trackNode(ctx.createBiquadFilter());
    vABp.type = 'bandpass';
    vABp.frequency.setValueAtTime(380 * jitter, now);
    vABp.Q.setValueAtTime(5.5, now);

    const vAGain = trackNode(ctx.createGain());
    vAGain.gain.setValueAtTime(0.0001, now);
    vAGain.gain.linearRampToValueAtTime(0.14 * clampedInt, now + 0.016);
    vAGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    vAOsc.connect(vABp);
    vABp.connect(vAGain);
    vAGain.connect(out);
    vAOsc.onended = () => {
      untrackNode(vAOsc);
      untrackNode(vABp);
      untrackNode(vAGain);
    };
    vAOsc.start(now);
    vAOsc.stop(now + 0.125);

    // Voice B — Throat/Mouth Cavity Formant ("-ak")
    const vBOsc = trackNode(ctx.createOscillator());
    vBOsc.type = 'sawtooth';
    vBOsc.frequency.setValueAtTime(135 * jitter, now + 0.012);
    vBOsc.frequency.exponentialRampToValueAtTime(98 * jitter, now + 0.11);

    const f1 = trackNode(ctx.createBiquadFilter());
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(640 * jitter, now + 0.012);
    f1.Q.setValueAtTime(4.5, now + 0.012);

    const f2 = trackNode(ctx.createBiquadFilter());
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(1180 * jitter, now + 0.012);
    f2.frequency.exponentialRampToValueAtTime(420 * jitter, now + 0.097);
    f2.Q.setValueAtTime(6.0, now + 0.012);

    const vBGain = trackNode(ctx.createGain());
    vBGain.gain.setValueAtTime(0.0001, now + 0.012);
    vBGain.gain.linearRampToValueAtTime(0.1 * clampedInt, now + 0.028);
    vBGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.118);

    vBOsc.connect(f1);
    vBOsc.connect(f2);
    f1.connect(vBGain);
    f2.connect(vBGain);
    vBGain.connect(out);
    vBOsc.onended = () => {
      untrackNode(vBOsc);
      untrackNode(f1);
      untrackNode(f2);
      untrackNode(vBGain);
    };
    vBOsc.start(now + 0.012);
    vBOsc.stop(now + 0.125);

    // Voice C — Wet Saliva/Liquid Squelch (70ms noise burst)
    const vCSrc = trackNode(ctx.createBufferSource());
    vCSrc.buffer = getNoiseBuffer(ctx);

    const vCBp = trackNode(ctx.createBiquadFilter());
    vCBp.type = 'bandpass';
    vCBp.frequency.setValueAtTime(850 * jitter, now);
    vCBp.frequency.exponentialRampToValueAtTime(2450 * jitter, now + 0.028);
    vCBp.frequency.exponentialRampToValueAtTime(1100 * jitter, now + 0.07);
    vCBp.Q.setValueAtTime(7.0, now);

    const vCGain = trackNode(ctx.createGain());
    const peakC = Math.min(0.14, 0.115 * clampedInt);
    vCGain.gain.setValueAtTime(0.0001, now);
    vCGain.gain.linearRampToValueAtTime(peakC, now + 0.014);
    vCGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    vCSrc.connect(vCBp);
    vCBp.connect(vCGain);
    vCGain.connect(out);
    vCSrc.onended = () => {
      untrackNode(vCSrc);
      untrackNode(vCBp);
      untrackNode(vCGain);
    };
    vCSrc.start(now, Math.random() * 0.4, 0.08);
  } catch {
    // ignore
  }
}

export function playGwakBurst(count: 2 | 3 = 3): void {
  for (let i = 0; i < count; i++) {
    trackTimeout(() => {
      playGwakSound(1.15, 0.95, true);
    }, i * 175);
  }
}

function playFormantMoanInternal(
  variant: MoanVariant,
  intensity: number,
  durationScale = 1,
  baseStartHzOverride?: number,
  baseEndHzOverride?: number,
): void {
  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  try {
    const now = ctx.currentTime;
    const clampedInt = Math.max(0.25, Math.min(1.0, intensity));
    const jitter = 0.96 + Math.random() * 0.08;

    const baseFund = (280 + clampedInt * 80) * jitter;
    const f1Hz =
      variant === 'ahh' ? 740 : variant === 'mmmh' ? 340 : 390;
    const f2Hz =
      variant === 'ahh' ? 1280 : variant === 'mmmh' ? 940 : 820;

    const totalSec =
      (variant === 'ahh' ? 0.42 : variant === 'mmmh' ? 0.48 : 0.44) *
      durationScale;
    const atkSec = 0.095 * durationScale;
    const susSec = 0.16 * durationScale;
    const relSec = 0.24 * durationScale;
    const endTime = now + atkSec + susSec + relSec + 0.02;

    const saw = trackNode(ctx.createOscillator());
    saw.type = 'sawtooth';
    const sine = trackNode(ctx.createOscillator());
    sine.type = 'sine';

    if (baseStartHzOverride && baseEndHzOverride) {
      saw.frequency.setValueAtTime(baseStartHzOverride, now);
      saw.frequency.exponentialRampToValueAtTime(baseEndHzOverride, now + totalSec);
      sine.frequency.setValueAtTime(baseStartHzOverride, now);
      sine.frequency.exponentialRampToValueAtTime(baseEndHzOverride, now + totalSec);
    } else if (variant === 'ahh') {
      const start = Math.max(310, baseFund * 1.05);
      saw.frequency.setValueAtTime(start, now);
      saw.frequency.exponentialRampToValueAtTime(255 * jitter, now + totalSec);
      sine.frequency.setValueAtTime(start, now);
      sine.frequency.exponentialRampToValueAtTime(255 * jitter, now + totalSec);
    } else if (variant === 'mmmh') {
      saw.frequency.setValueAtTime(275 * jitter, now);
      saw.frequency.exponentialRampToValueAtTime(230 * jitter, now + totalSec);
      sine.frequency.setValueAtTime(275 * jitter, now);
      sine.frequency.exponentialRampToValueAtTime(230 * jitter, now + totalSec);
    } else {
      saw.frequency.setValueAtTime(310 * jitter, now);
      saw.frequency.exponentialRampToValueAtTime(365 * jitter, now + totalSec * 0.35);
      saw.frequency.exponentialRampToValueAtTime(260 * jitter, now + totalSec);
      sine.frequency.setValueAtTime(310 * jitter, now);
      sine.frequency.exponentialRampToValueAtTime(365 * jitter, now + totalSec * 0.35);
      sine.frequency.exponentialRampToValueAtTime(260 * jitter, now + totalSec);
    }

    // 5.5 Hz vibrato LFO (±9 Hz depth)
    const lfo = trackNode(ctx.createOscillator());
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.5, now);
    const lfoGain = trackNode(ctx.createGain());
    lfoGain.gain.setValueAtTime(9, now);
    lfo.connect(lfoGain);
    lfoGain.connect(saw.frequency);
    lfoGain.connect(sine.frequency);

    const mix = trackNode(ctx.createGain());
    mix.gain.setValueAtTime(0.65, now);
    const sineGain = trackNode(ctx.createGain());
    sineGain.gain.setValueAtTime(0.45, now);
    saw.connect(mix);
    sine.connect(sineGain);
    sineGain.connect(mix);

    // Parallel formant filters
    const f1 = trackNode(ctx.createBiquadFilter());
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(f1Hz, now);
    f1.Q.setValueAtTime(variant === 'mmmh' ? 5.0 : 6.0, now);

    const f2 = trackNode(ctx.createBiquadFilter());
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(f2Hz, now);
    f2.Q.setValueAtTime(6.8, now);

    const warmLp = trackNode(ctx.createBiquadFilter());
    warmLp.type = 'lowpass';
    warmLp.frequency.setValueAtTime(variant === 'mmmh' ? 1150 : 2400, now);

    const vocalEnv = trackNode(ctx.createGain());
    const peak = Math.min(0.16, 0.1 + clampedInt * 0.06);
    vocalEnv.gain.setValueAtTime(0.0001, now);
    vocalEnv.gain.linearRampToValueAtTime(peak, now + atkSec);
    vocalEnv.gain.setValueAtTime(peak * 0.9, now + atkSec + susSec);
    vocalEnv.gain.exponentialRampToValueAtTime(0.0001, now + atkSec + susSec + relSec);

    mix.connect(f1);
    mix.connect(f2);
    f1.connect(warmLp);
    f2.connect(warmLp);
    warmLp.connect(vocalEnv);
    vocalEnv.connect(out);

    // Airy breath layer (highpass 1200 Hz at 0.18x vocal level)
    const breathSrc = trackNode(ctx.createBufferSource());
    breathSrc.buffer = getNoiseBuffer(ctx);
    const breathHp = trackNode(ctx.createBiquadFilter());
    breathHp.type = 'highpass';
    breathHp.frequency.setValueAtTime(1200, now);
    const breathGain = trackNode(ctx.createGain());
    const breathPeak = peak * 0.18;
    breathGain.gain.setValueAtTime(0.0001, now);
    breathGain.gain.linearRampToValueAtTime(breathPeak, now + atkSec);
    breathGain.gain.exponentialRampToValueAtTime(0.0001, now + atkSec + susSec + relSec);

    breathSrc.connect(breathHp);
    breathHp.connect(breathGain);
    breathGain.connect(out);

    saw.onended = () => {
      untrackNode(saw);
      untrackNode(sine);
      untrackNode(lfo);
      untrackNode(lfoGain);
      untrackNode(mix);
      untrackNode(sineGain);
      untrackNode(f1);
      untrackNode(f2);
      untrackNode(warmLp);
      untrackNode(vocalEnv);
      untrackNode(breathSrc);
      untrackNode(breathHp);
      untrackNode(breathGain);
    };

    lfo.start(now);
    saw.start(now);
    sine.start(now);
    breathSrc.start(now, Math.random() * 0.25, Math.min(0.79, endTime - now));
    lfo.stop(endTime);
    saw.stop(endTime);
    sine.stop(endTime);
  } catch {
    // ignore
  }
}

export function playSeductiveMoan(
  variant: MoanVariant,
  intensity: number,
): void {
  const nowMs = performance.now();
  if (nowMs - lastMoanAtMs < 1_150) return;
  lastMoanAtMs = nowMs;
  playFormantMoanInternal(variant, intensity);
}

export function playSultryBreath(): void {
  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  try {
    const now = ctx.currentTime;

    const src = trackNode(ctx.createBufferSource());
    src.buffer = getNoiseBuffer(ctx);
    const bp = trackNode(ctx.createBiquadFilter());
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1550, now);
    bp.frequency.exponentialRampToValueAtTime(880, now + 0.34);
    bp.Q.setValueAtTime(2.8, now);

    const nGain = trackNode(ctx.createGain());
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.075, now + 0.08);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(out);

    const hum = trackNode(ctx.createOscillator());
    hum.type = 'sine';
    hum.frequency.setValueAtTime(260, now);
    hum.frequency.exponentialRampToValueAtTime(225, now + 0.34);

    const hGain = trackNode(ctx.createGain());
    hGain.gain.setValueAtTime(0.0001, now);
    hGain.gain.linearRampToValueAtTime(0.025, now + 0.09);
    hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    hum.connect(hGain);
    hGain.connect(out);

    src.onended = () => {
      untrackNode(src);
      untrackNode(bp);
      untrackNode(nGain);
      untrackNode(hum);
      untrackNode(hGain);
    };

    src.start(now, Math.random() * 0.3, 0.36);
    hum.start(now);
    hum.stop(now + 0.36);
  } catch {
    // ignore
  }
}

export function startSultryAmbience(): void {
  if (ambience) return;
  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;

  try {
    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.35);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);

    filter.connect(gain);
    gain.connect(out);

    // Dm9 voicing (D3, F3, A3, E4)
    const freqs = [146.83, 174.61, 220.0, 329.63];
    const oscillators: OscillatorNode[] = [];
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 6, now);
      osc.connect(filter);
      osc.start(now);
      oscillators.push(osc);
    }

    const state: AmbienceState = {
      gain,
      filter,
      oscillators,
      heartbeatIntervalId: 0,
      beatIdx: 0,
      chordIdx: 0,
    };

    const chords = [
      [146.83, 174.61, 220.0, 329.63], // Dm9
      [110.0, 164.81, 196.0, 246.94],  // Am9
    ];

    state.heartbeatIntervalId = window.setInterval(() => {
      const cur = getMasterOutput();
      if (!cur || !ambience) return;
      const t = cur.ctx.currentTime;
      state.beatIdx += 1;

      // Alternate Dm9 / Am9 every 4 beats
      if (state.beatIdx % 4 === 0) {
        state.chordIdx = (state.chordIdx + 1) % chords.length;
        const notes = chords[state.chordIdx];
        state.oscillators.forEach((osc, i) => {
          osc.frequency.setTargetAtTime(notes[i] ?? notes[0], t, 0.25);
        });
      }

      // Soft heartbeat bass pulse (~73 Hz / ~87 Hz)
      const bassHz = state.chordIdx === 0 ? 73.42 : 87.31;
      const bass = trackNode(cur.ctx.createOscillator());
      bass.type = 'sine';
      bass.frequency.setValueAtTime(bassHz, t);
      bass.frequency.exponentialRampToValueAtTime(bassHz * 0.72, t + 0.24);

      const bGain = trackNode(cur.ctx.createGain());
      bGain.gain.setValueAtTime(0.0001, t);
      bGain.gain.linearRampToValueAtTime(0.32, t + 0.03);
      bGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

      bass.connect(bGain);
      bGain.connect(state.gain);
      bass.onended = () => {
        untrackNode(bass);
        untrackNode(bGain);
      };
      bass.start(t);
      bass.stop(t + 0.3);
    }, 1200);

    ambience = state;
  } catch {
    ambience = null;
  }
}

export function setSultryAmbienceDuck(ducked: boolean): void {
  if (!ambience || !roomCtx) return;
  try {
    const now = roomCtx.currentTime;
    const target = ducked ? 0.005 : 0.042;
    ambience.gain.gain.cancelScheduledValues(now);
    ambience.gain.gain.setTargetAtTime(target, now, ducked ? 0.045 : 0.075);
  } catch {
    // ignore
  }
}

export function stopSultryAmbience(): void {
  if (!ambience) return;
  const amb = ambience;
  ambience = null;

  window.clearInterval(amb.heartbeatIntervalId);
  for (const osc of amb.oscillators) {
    try {
      osc.stop();
    } catch {
      // ignore
    }
    try {
      osc.disconnect();
    } catch {
      // ignore
    }
  }
  try {
    amb.filter.disconnect();
    amb.gain.disconnect();
  } catch {
    // ignore
  }
}

export function playPatrolFootstepsWarning(): void {
  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  try {
    const now = ctx.currentTime;

    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.18;
      const src = trackNode(ctx.createBufferSource());
      src.buffer = getNoiseBuffer(ctx);

      const lp = trackNode(ctx.createBiquadFilter());
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, start);

      const gain = trackNode(ctx.createGain());
      gain.gain.setValueAtTime(0.09, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.08);

      src.connect(lp);
      lp.connect(gain);
      gain.connect(out);
      src.onended = () => {
        untrackNode(src);
        untrackNode(lp);
        untrackNode(gain);
      };
      src.start(start, Math.random() * 0.2, 0.09);
    }

    const wh = trackNode(ctx.createOscillator());
    wh.type = 'sine';
    wh.frequency.setValueAtTime(1750, now + 0.26);
    wh.frequency.linearRampToValueAtTime(1920, now + 0.45);
    const whGain = trackNode(ctx.createGain());
    whGain.gain.setValueAtTime(0.0001, now + 0.26);
    whGain.gain.linearRampToValueAtTime(0.025, now + 0.31);
    whGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
    wh.connect(whGain);
    whGain.connect(out);
    wh.onended = () => {
      untrackNode(wh);
      untrackNode(whGain);
    };
    wh.start(now + 0.26);
    wh.stop(now + 0.58);
  } catch {
    // ignore
  }
}

export function playRaidCaughtBuzz(): void {
  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  try {
    const now = ctx.currentTime;

    const osc = trackNode(ctx.createOscillator());
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(130, now + 0.28);

    const lp = trackNode(ctx.createBiquadFilter());
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(750, now);

    const gain = trackNode(ctx.createGain());
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(out);
    osc.onended = () => {
      untrackNode(osc);
      untrackNode(lp);
      untrackNode(gain);
    };
    osc.start(now);
    osc.stop(now + 0.34);
  } catch {
    // ignore
  }
}

export function playRaidDodgedSigh(): void {
  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  try {
    const now = ctx.currentTime;

    const src = trackNode(ctx.createBufferSource());
    src.buffer = getNoiseBuffer(ctx);
    const bp = trackNode(ctx.createBiquadFilter());
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, now);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.28);
    bp.Q.setValueAtTime(1.5, now);

    const gain = trackNode(ctx.createGain());
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(out);
    src.onended = () => {
      untrackNode(src);
      untrackNode(bp);
      untrackNode(gain);
    };
    src.start(now, Math.random() * 0.2, 0.34);

    const ping = trackNode(ctx.createOscillator());
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(523.25, now + 0.08);
    const pg = trackNode(ctx.createGain());
    pg.gain.setValueAtTime(0.0001, now + 0.08);
    pg.gain.linearRampToValueAtTime(0.065, now + 0.11);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    ping.connect(pg);
    pg.connect(out);
    ping.onended = () => {
      untrackNode(ping);
      untrackNode(pg);
    };
    ping.start(now + 0.08);
    ping.stop(now + 0.4);
  } catch {
    // ignore
  }
}

export function playRoomCompleteChime(): void {
  const audio = getMasterOutput();
  if (!audio) return;
  const { ctx, out } = audio;
  try {
    const now = ctx.currentTime;
    const notes = [293.66, 369.99, 440.0];
    notes.forEach((f, idx) => {
      const start = now + idx * 0.09;
      const osc = trackNode(ctx.createOscillator());
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      osc.detune.setValueAtTime((idx - 1) * 8, start);

      const vib = trackNode(ctx.createOscillator());
      vib.type = 'sine';
      vib.frequency.setValueAtTime(5.5, start);
      const vibG = trackNode(ctx.createGain());
      vibG.gain.setValueAtTime(4, start);
      vib.connect(vibG);
      vibG.connect(osc.frequency);

      const gain = trackNode(ctx.createGain());
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.58);

      osc.connect(gain);
      gain.connect(out);
      osc.onended = () => {
        untrackNode(osc);
        untrackNode(vib);
        untrackNode(vibG);
        untrackNode(gain);
      };
      vib.start(start);
      osc.start(start);
      vib.stop(start + 0.6);
      osc.stop(start + 0.6);
    });
  } catch {
    // ignore
  }
}

export function playClimaxFinish(): void {
  stopSultryAmbience();
  playGwakSound(1.0, 0.85, true);
  playFormantMoanInternal('ahh', 1.0, 1.35, 410, 270);
  trackTimeout(() => {
    playRoomCompleteChime();
  }, 160);
}

export function disposeTongiRoomAudio(): void {
  for (const id of Array.from(scheduledTimeouts)) {
    window.clearTimeout(id);
  }
  scheduledTimeouts.clear();

  stopSultryAmbience();

  for (const node of Array.from(activeNodes)) {
    try {
      if (
        'stop' in node &&
        typeof (node as AudioBufferSourceNode).stop === 'function'
      ) {
        (node as AudioBufferSourceNode).stop();
      }
    } catch {
      // ignore
    }
    try {
      node.disconnect();
    } catch {
      // ignore
    }
  }
  activeNodes.clear();

  if (masterGain && roomCtx) {
    try {
      const now = roomCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(0, now);
    } catch {
      // ignore
    }
  }
}
