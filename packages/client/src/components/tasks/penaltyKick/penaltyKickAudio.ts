import { getVolume, isMuted } from '../../../utils/soundboard';

let kickCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
const activeNodes = new Set<AudioScheduledSourceNode>();

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!kickCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      kickCtx = new Ctor();
    }
    if (kickCtx.state === 'suspended') {
      void kickCtx.resume().catch(() => {});
    }
    return kickCtx;
  } catch {
    return null;
  }
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.max(1, Math.floor(ctx.sampleRate * 0.9));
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

export function unlockPenaltyKickAudio(): void {
  getCtx();
}

export function playBootKick(power: number, hasCurve: boolean): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();
    const p = Math.min(Math.max(power, 0.35), 1);

    // Stitched-leather THUMP (135 -> 46 Hz)
    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(135 + p * 20, now);
    thump.frequency.exponentialRampToValueAtTime(46, now + 0.095);
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.linearRampToValueAtTime((0.18 + p * 0.1) * vol, now + 0.005);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    thump.connect(tg);
    tg.connect(ctx.destination);
    trackNode(thump);
    thump.start(now);
    thump.stop(now + 0.13);

    // Turf snap
    const snap = ctx.createBufferSource();
    snap.buffer = getNoiseBuffer(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(950, now);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.11 * p * vol, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
    snap.connect(lp);
    lp.connect(sg);
    sg.connect(ctx.destination);
    trackNode(snap);
    snap.start(now);
    snap.stop(now + 0.055);

    // Airy curve SWOOSH
    if (hasCurve) {
      const sw = ctx.createBufferSource();
      sw.buffer = getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(620, now + 0.03);
      bp.frequency.exponentialRampToValueAtTime(1650, now + 0.24);
      bp.Q.setValueAtTime(1.8, now + 0.03);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.0001, now + 0.03);
      wg.gain.linearRampToValueAtTime(0.065 * vol, now + 0.09);
      wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      sw.connect(bp);
      bp.connect(wg);
      wg.connect(ctx.destination);
      trackNode(sw);
      sw.start(now + 0.03);
      sw.stop(now + 0.28);
    }
  } catch {
    // Ignore errors
  }
}

export function playGoalNetSwish(isTopCorner: boolean): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Nylon net rattle (1200-2800 Hz flutter)
    const net = ctx.createBufferSource();
    net.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1850, now);
    bp.Q.setValueAtTime(1.2, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.14 * vol, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    net.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    trackNode(net);
    net.start(now);
    net.stop(now + 0.18);

    // Crowd cheer swell
    const cheer = ctx.createBufferSource();
    cheer.buffer = getNoiseBuffer(ctx);
    const cbp = ctx.createBiquadFilter();
    cbp.type = 'bandpass';
    cbp.frequency.setValueAtTime(920, now + 0.05);
    cbp.Q.setValueAtTime(0.7, now + 0.05);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, now + 0.05);
    cg.gain.linearRampToValueAtTime(0.12 * vol, now + 0.22);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    cheer.connect(cbp);
    cbp.connect(cg);
    cg.connect(ctx.destination);
    trackNode(cheer);
    cheer.start(now + 0.05);
    cheer.stop(now + 0.75);

    // Jubilant brass horn triad (extra sparkle on top-corner screamers)
    const notes = isTopCorner
      ? [523.25, 659.25, 783.99, 1046.5]
      : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      const t = now + 0.06 + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.1 * vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  } catch {
    // Ignore errors
  }
}

export function playWoodworkClang(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();
    const partials: ReadonlyArray<[number, number, number]> = [
      [420, 0.16, 0.32],
      [890, 0.11, 0.28],
      [1540, 0.07, 0.22],
    ];
    for (const [freq, peak, dur] of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(peak * vol, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  } catch {
    // Ignore errors
  }
}

export function playKeeperSave(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Glove slap (620 Hz)
    const slap = ctx.createOscillator();
    const sg = ctx.createGain();
    slap.type = 'triangle';
    slap.frequency.setValueAtTime(620, now);
    slap.frequency.exponentialRampToValueAtTime(220, now + 0.055);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.16 * vol, now + 0.004);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    slap.connect(sg);
    sg.connect(ctx.destination);
    trackNode(slap);
    slap.start(now);
    slap.stop(now + 0.08);

    // Short comedic crowd groan (320 -> 210 Hz)
    const groan = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gg = ctx.createGain();
    groan.type = 'sawtooth';
    groan.frequency.setValueAtTime(320, now + 0.06);
    groan.frequency.exponentialRampToValueAtTime(210, now + 0.34);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(640, now + 0.06);
    gg.gain.setValueAtTime(0.0001, now + 0.06);
    gg.gain.linearRampToValueAtTime(0.05 * vol, now + 0.1);
    gg.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    groan.connect(lp);
    lp.connect(gg);
    gg.connect(ctx.destination);
    trackNode(groan);
    groan.start(now + 0.06);
    groan.stop(now + 0.38);
  } catch {
    // Ignore errors
  }
}

export function playMissSigh(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.25);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.06 * vol, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    trackNode(src);
    src.start(now);
    src.stop(now + 0.3);
  } catch {
    // Ignore errors
  }
}

export function playPenaltyVictoryWhistle(): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Two short + one long referee pea-trill whistle (2950 Hz AM at 26 Hz)
    const blasts: ReadonlyArray<[number, number]> = [
      [0.0, 0.12],
      [0.18, 0.12],
      [0.36, 0.36],
    ];
    for (const [startOff, dur] of blasts) {
      const t = now + startOff;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2950, t);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(26, t);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(0.03 * vol, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.065 * vol, t + 0.01);
      g.gain.setValueAtTime(0.065 * vol, t + dur - 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      osc.connect(g);
      g.connect(ctx.destination);

      trackNode(osc);
      trackNode(lfo);
      osc.start(t);
      lfo.start(t);
      osc.stop(t + dur + 0.02);
      lfo.stop(t + dur + 0.02);
    }
  } catch {
    // Ignore errors
  }
}

export function disposePenaltyKickAudio(): void {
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
