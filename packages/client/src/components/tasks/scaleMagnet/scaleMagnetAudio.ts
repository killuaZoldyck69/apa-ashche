import { getVolume, isMuted } from '../../../utils/soundboard';

let scaleCtx: AudioContext | null = null;
const activeNodes = new Set<AudioScheduledSourceNode>();

interface StrainLoop {
  osc: OscillatorNode;
  harm: OscillatorNode;
  harmGain: GainNode;
  masterGain: GainNode;
}

let strainLoop: StrainLoop | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!scaleCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      scaleCtx = new Ctor();
    }
    if (scaleCtx.state === 'suspended') {
      void scaleCtx.resume().catch(() => {});
    }
    return scaleCtx;
  } catch {
    return null;
  }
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

export function unlockScaleMagnetAudio(): void {
  getCtx();
}

export function startStrainHum(): void {
  if (strainLoop) return;
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(115, now);

    const harm = ctx.createOscillator();
    harm.type = 'sine';
    harm.frequency.setValueAtTime(230, now);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.25, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);

    osc.connect(masterGain);
    harm.connect(harmGain);
    harmGain.connect(masterGain);
    masterGain.connect(ctx.destination);

    osc.start(now);
    harm.start(now);

    strainLoop = { osc, harm, harmGain, masterGain };
  } catch {
    strainLoop = null;
  }
}

export function updateStrainHum(strain: number): void {
  if (!strainLoop || !scaleCtx) return;
  const s = Math.min(Math.max(strain, 0), 1);
  const now = scaleCtx.currentTime;
  const freq = 115 + s * 180; // 115 -> 295 Hz
  try {
    strainLoop.osc.frequency.setTargetAtTime(freq, now, 0.03);
    strainLoop.harm.frequency.setTargetAtTime(freq * 2.02, now, 0.03);
    strainLoop.masterGain.gain.setTargetAtTime(
      Math.max(0.0001, s * 0.06 * getVolume()),
      now,
      0.03,
    );
  } catch {
    // Ignore errors
  }
}

export function stopStrainHum(): void {
  if (!strainLoop) return;
  const nodes = strainLoop;
  strainLoop = null;
  try {
    nodes.osc.stop();
    nodes.harm.stop();
  } catch {
    // Already stopped
  }
  try {
    nodes.osc.disconnect();
    nodes.harm.disconnect();
    nodes.harmGain.disconnect();
    nodes.masterGain.disconnect();
  } catch {
    // Already disconnected
  }
}

export function playMagnetBreakaway(): void {
  stopStrainHum();
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Elastic SNAP-POP (380Hz -> 960Hz pitch whip)
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(960, now + 0.075);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16 * vol, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g);
    g.connect(ctx.destination);
    trackNode(osc);
    osc.start(now);
    osc.stop(now + 0.13);

    // Metallic zing overtone
    const zing = ctx.createOscillator();
    const zg = ctx.createGain();
    zing.type = 'sine';
    zing.frequency.setValueAtTime(1640, now + 0.02);
    zing.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
    zg.gain.setValueAtTime(0.0001, now + 0.02);
    zg.gain.linearRampToValueAtTime(0.065 * vol, now + 0.028);
    zg.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    zing.connect(zg);
    zg.connect(ctx.destination);
    trackNode(zing);
    zing.start(now + 0.02);
    zing.stop(now + 0.16);
  } catch {
    // Ignore errors
  }
}

export function playMagnetSnapBackClang(): void {
  stopStrainHum();
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Heavy mechanical impact thud
    const thud = ctx.createOscillator();
    const tg = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(135, now);
    thud.frequency.exponentialRampToValueAtTime(62, now + 0.09);
    tg.gain.setValueAtTime(0.0001, now);
    tg.gain.linearRampToValueAtTime(0.2 * vol, now + 0.005);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    thud.connect(tg);
    tg.connect(ctx.destination);
    trackNode(thud);
    thud.start(now);
    thud.stop(now + 0.13);

    // Stainless-steel pan inharmonic bell pair (460 / 1130 / 1890 Hz)
    const partials: ReadonlyArray<[number, number, number]> = [
      [460, 0.12, 0.21],
      [1130, 0.09, 0.18],
      [1890, 0.06, 0.14],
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

export function playBinConfiscate(removedCount: number): void {
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Galvanized tin bucket double rattle
    const rattle: ReadonlyArray<[number, number]> = [
      [240, 0],
      [760, 0.015],
      [310, 0.065],
      [820, 0.075],
    ];
    for (const [freq, delay] of rattle) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + delay);
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(0.08 * vol, now + delay + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.075);
      osc.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(now + delay);
      osc.stop(now + delay + 0.085);
    }

    // Ascending progress chime step (1 -> 3)
    const chimeNotes = [523.25, 659.25, 783.99];
    const f = chimeNotes[Math.min(Math.max(removedCount - 1, 0), 2)];
    const chime = ctx.createOscillator();
    const cg = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(f, now + 0.09);
    cg.gain.setValueAtTime(0.0001, now + 0.09);
    cg.gain.linearRampToValueAtTime(0.11 * vol, now + 0.1);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    chime.connect(cg);
    cg.connect(ctx.destination);
    trackNode(chime);
    chime.start(now + 0.09);
    chime.stop(now + 0.3);
  } catch {
    // Ignore errors
  }
}

export function playTareVictory(): void {
  stopStrainHum();
  const ctx = getCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const vol = getVolume();

    // Electronic scale BEEP-BEEP! (2150 Hz)
    for (const delay of [0, 0.09]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(2800, now + delay);
      osc.frequency.setValueAtTime(2150, now + delay);
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(0.065 * vol, now + delay + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.062);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(now + delay);
      osc.stop(now + delay + 0.07);
    }

    // Celebratory chord (C5 - E5 - G5 - C6)
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      const t = now + 0.18 + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09 * vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(g);
      g.connect(ctx.destination);
      trackNode(osc);
      osc.start(t);
      osc.stop(t + 0.44);
    });
  } catch {
    // Ignore errors
  }
}

export function disposeScaleMagnetAudio(): void {
  stopStrainHum();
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
