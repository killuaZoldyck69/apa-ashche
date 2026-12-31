import { getVolume, isMuted } from '../../../utils/soundboard';

let pipeCtx: AudioContext | null = null;
let noiseBuf: AudioBuffer | null = null;
let lastSurgeAtMs = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || isMuted() || getVolume() <= 0) {
    return null;
  }
  try {
    if (!pipeCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      pipeCtx = new Ctor();
    }
    if (pipeCtx.state === 'suspended') {
      void pipeCtx.resume().catch(() => {});
    }
    return pipeCtx;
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

export function unlockWasaPipeAudio(): void {
  getCtx();
}

export function playPipeRotate(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Cast-iron wrench metallic clink (260 -> 410 Hz)
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.045);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11 * masterVol, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);

    // 25ms bandpass friction scrape
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.Q.setValueAtTime(2.8, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.075 * masterVol, now + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.032);
  } catch {
    // Ignore errors
  }
}

export function playLockedClank(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(82, now + 0.08);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.15 * getVolume(), now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  } catch {
    // Ignore errors
  }
}

export function playWaterSurge(isPure: boolean): void {
  const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowPerf - lastSurgeAtMs < 120) return;
  const ctx = getCtx();
  if (!ctx) return;
  lastSurgeAtMs = nowPerf;

  try {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.8, now);
    bp.frequency.setValueAtTime(isPure ? 700 : 350, now);
    bp.frequency.exponentialRampToValueAtTime(isPure ? 1650 : 900, now + 0.16);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.095 * getVolume(), now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.2);
  } catch {
    // Ignore errors
  }
}

export function playFilterActivate(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Bubbling carbon fizz
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1200, now);
    bp.frequency.exponentialRampToValueAtTime(2400, now + 0.24);
    bp.Q.setValueAtTime(2.6, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, now);
    ng.gain.linearRampToValueAtTime(0.08 * masterVol, now + 0.025);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.28);

    // Clean rising chime (587 -> 880 Hz)
    for (const [delay, freq] of [
      [0, 587.33],
      [0.1, 880.0],
    ]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + delay);
      g.gain.setValueAtTime(0.0001, now + delay);
      g.gain.linearRampToValueAtTime(0.11 * masterVol, now + delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.3);
    }
  } catch {
    // Ignore errors
  }
}

export function playSherbetPourVictory(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const masterVol = getVolume();

    // Smooth liquid pouring into glass (rising cavity 340 -> 1050 Hz over 850ms)
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(3.2, now);
    bp.frequency.setValueAtTime(340, now);
    bp.frequency.exponentialRampToValueAtTime(1050, now + 0.85);
    const pg = ctx.createGain();
    pg.gain.setValueAtTime(0.0001, now);
    pg.gain.linearRampToValueAtTime(0.11 * masterVol, now + 0.06);
    pg.gain.setValueAtTime(0.095 * masterVol, now + 0.72);
    pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);
    src.connect(bp);
    bp.connect(pg);
    pg.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.9);

    // Crisp ice-cube glass clink (2800 Hz ping)
    const clink = ctx.createOscillator();
    const cg = ctx.createGain();
    clink.type = 'sine';
    clink.frequency.setValueAtTime(2800, now + 0.65);
    cg.gain.setValueAtTime(0.0001, now + 0.65);
    cg.gain.linearRampToValueAtTime(0.09 * masterVol, now + 0.654);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.79);
    clink.connect(cg);
    cg.connect(ctx.destination);
    clink.start(now + 0.65);
    clink.stop(now + 0.82);

    // Triumphant comic chord
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      const start = now + 0.72 + i * 0.04;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.095 * masterVol, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  } catch {
    // Ignore errors
  }
}

export function disposeWasaPipeAudio(): void {
  // All oscillators & noise sources are finite one-shots; reset throttle timer
  lastSurgeAtMs = 0;
}
