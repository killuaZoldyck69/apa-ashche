const AUDIO_STORAGE_KEY = 'apa_ashche_audio_v1';

interface StoredAudioPrefs {
  muted: boolean;
  volume: number;
}

let audioCtx: AudioContext | null = null;
let lastStepAt = 0;

function loadPrefs(): StoredAudioPrefs {
  if (typeof window === 'undefined') {
    return { muted: false, volume: 0.85 };
  }
  try {
    const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { muted: false, volume: 0.85 };
    const parsed = JSON.parse(raw) as Partial<StoredAudioPrefs>;
    const vol =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(1, parsed.volume))
        : 0.85;
    return {
      muted: Boolean(parsed.muted),
      volume: vol,
    };
  } catch {
    return { muted: false, volume: 0.85 };
  }
}

let prefs: StoredAudioPrefs = loadPrefs();

function savePrefs(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // localStorage may be blocked in restricted contexts.
  }
}

export function isMuted(): boolean {
  return prefs.muted;
}

export function toggleMute(): boolean {
  prefs = { ...prefs, muted: !prefs.muted };
  savePrefs();
  return prefs.muted;
}

export function setVolume(next: number): void {
  if (!Number.isFinite(next)) return;
  prefs = { ...prefs, volume: Math.max(0, Math.min(1, next)) };
  savePrefs();
}

export function getVolume(): number {
  return prefs.volume;
}

// Backward-compatible aliases
export function setSoundMuted(next: boolean): void {
  prefs = { ...prefs, muted: Boolean(next) };
  savePrefs();
}

export function getSoundMuted(): boolean {
  return prefs.muted;
}

function getCtx(): AudioContext | null {
  if (prefs.muted || prefs.volume <= 0 || typeof window === 'undefined') {
    return null;
  }
  try {
    if (!audioCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  durationMs: number,
  type: OscillatorType = 'triangle',
  gainValue = 0.08,
  delayMs = 0,
  freqEnd?: number,
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delayMs / 1000;
    const end = start + durationMs / 1000;
    const scaledGain = Math.max(0.001, gainValue * prefs.volume);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (typeof freqEnd === 'number' && Number.isFinite(freqEnd)) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), end);
    }
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(scaledGain, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.025);
  } catch {
    // Ignore locked audio context errors.
  }
}

export function playStep(): void {
  const now = Date.now();
  if (now - lastStepAt < 260) {
    return;
  }
  lastStepAt = now;
  playTone(95, 36, 'triangle', 0.035, 0, 52);
}

export function playTaskSuccess(): void {
  playTone(523.25, 110, 'triangle', 0.09, 0);
  playTone(659.25, 115, 'triangle', 0.09, 75);
  playTone(783.99, 220, 'sine', 0.1, 155);
}

export function playTaskError(): void {
  playTone(175, 160, 'sawtooth', 0.06, 0, 128);
  playTone(135, 140, 'square', 0.04, 80, 105);
}

export function playKeypadBeep(): void {
  playTone(697, 65, 'sine', 0.045, 0);
  playTone(1209, 65, 'sine', 0.038, 0);
}

export function playBoithokBell(): void {
  // Brass bell harmonics + wooden gavel thud
  playTone(125, 95, 'triangle', 0.13, 0, 62);
  playTone(880, 290, 'sine', 0.11, 20);
  playTone(1318.5, 330, 'triangle', 0.085, 85);
  playTone(1760, 260, 'sine', 0.055, 140);
}

export function playMeetingBell(): void {
  playBoithokBell();
}

export function playSabotageAlarm(): void {
  playTone(520, 160, 'sawtooth', 0.055, 0, 390);
  playTone(520, 160, 'sawtooth', 0.055, 220, 390);
}

export function playPatrolSiren(): void {
  playTone(680, 160, 'sine', 0.07, 0, 920);
  playTone(920, 180, 'sine', 0.07, 160, 680);
  playTone(680, 160, 'sine', 0.055, 340, 880);
}

export function playBkashPing(): void {
  playTone(880, 110, 'sine', 0.085, 0);
  playTone(1318.5, 190, 'sine', 0.095, 95);
}

export function playVictoryFanfare(won: boolean): void {
  if (won) {
    playTone(523.25, 150, 'triangle', 0.1, 0);
    playTone(659.25, 150, 'triangle', 0.1, 110);
    playTone(783.99, 170, 'triangle', 0.1, 220);
    playTone(1046.5, 420, 'sine', 0.12, 340);
  } else {
    playTone(293.66, 170, 'sawtooth', 0.055, 0, 277.18);
    playTone(277.18, 170, 'sawtooth', 0.055, 175, 261.63);
    playTone(261.63, 190, 'sawtooth', 0.055, 350, 246.94);
    playTone(246.94, 380, 'sawtooth', 0.05, 540, 210);
  }
}

export function playVoteStamp(): void {
  playTone(220, 90, 'square', 0.06, 0);
  playTone(330, 110, 'triangle', 0.07, 45);
}

export function playQuickChatTone(key: string): void {
  switch (key) {
    case '1': // Alert horn riff
      playTone(523, 95, 'square', 0.05, 0);
      playTone(659, 110, 'square', 0.05, 85);
      playTone(784, 140, 'triangle', 0.06, 170);
      break;
    case '2': // Accuse dramatic stab
      playTone(440, 120, 'sawtooth', 0.045, 0, 392);
      playTone(349, 180, 'sawtooth', 0.045, 110, 311);
      break;
    case '3': // Defend upbeat chime
      playTone(587, 90, 'sine', 0.07, 0);
      playTone(784, 110, 'sine', 0.07, 75);
      playTone(880, 150, 'triangle', 0.07, 150);
      break;
    case '4': // Question curious bend
      playTone(349, 110, 'triangle', 0.06, 0, 440);
      playTone(466, 180, 'sine', 0.06, 110, 587);
      break;
    default:
      playTone(480, 90, 'triangle', 0.05, 0);
  }
}

export function playEjectionSiren(): void {
  playTone(620, 220, 'sine', 0.07, 0);
  playTone(490, 260, 'sine', 0.07, 220);
  playTone(620, 260, 'sine', 0.06, 480);
}

export function playKillCommotion(loud: boolean): void {
  const peak = loud ? 0.14 : 0.08;
  playTone(loud ? 110 : 140, loud ? 220 : 140, 'sawtooth', peak, 0, 42);
  playTone(loud ? 520 : 420, 95, 'square', peak * 0.55, 25, 190);
  if (loud) {
    playTone(88, 260, 'triangle', 0.12, 90, 38);
  }
}

export function playBreakingNewsSting(): void {
  playTone(659.25, 100, 'square', 0.06, 0);
  playTone(783.99, 100, 'square', 0.06, 90);
  playTone(1046.5, 220, 'triangle', 0.08, 180);
}

/**
 * Subtle ~2.2s bandpass-filtered noise swell mimicking a passing Dhaka MRT-6 train.
 * Respects persistent mute & volume settings cleanly.
 */
export function playMetroWhoosh(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const durationSec = 2.2;
    const sampleCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.6, ctx.currentTime);
    filter.frequency.setValueAtTime(240, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(620, ctx.currentTime + 0.9);
    filter.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + durationSec);

    const gain = ctx.createGain();
    const peak = Math.max(0.001, 0.045 * prefs.volume);
    gain.gain.setValueAtTime(0.0005, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + 0.85);
    gain.gain.exponentialRampToValueAtTime(0.0005, ctx.currentTime + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
    src.stop(ctx.currentTime + durationSec + 0.05);
  } catch {
    // Ignore locked audio context errors.
  }
}

/**
 * Distant Bangladesh Railway diesel horn (280Hz + 350Hz low-pass chord)
 * layered over a subtle rhythmic rail-clack rumble (~2.8s).
 */
export function playRailwayPass(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;

    // 1. Subtle rhythmic rail-clack rumble (~2.8s)
    const durationSec = 2.8;
    const sampleCount = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const t = i / ctx.sampleRate;
      const clack = 0.65 + 0.35 * Math.pow(Math.abs(Math.sin(t * Math.PI * 4.5)), 2);
      data[i] = (Math.random() * 2 - 1) * clack;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;

    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.setValueAtTime(140, now);
    rumbleFilter.frequency.exponentialRampToValueAtTime(220, now + 1.1);
    rumbleFilter.frequency.exponentialRampToValueAtTime(120, now + durationSec);

    const rumbleGain = ctx.createGain();
    const rumblePeak = Math.max(0.001, 0.042 * prefs.volume);
    rumbleGain.gain.setValueAtTime(0.0005, now);
    rumbleGain.gain.exponentialRampToValueAtTime(rumblePeak, now + 0.6);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0005, now + durationSec);

    noiseSrc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleGain);
    rumbleGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + durationSec + 0.05);

    // 2. Warm distant two-tone diesel horn (280Hz + 350Hz, 0.6s)
    const hornStart = now + 0.15;
    const hornDur = 0.6;
    const hornFilter = ctx.createBiquadFilter();
    hornFilter.type = 'lowpass';
    hornFilter.frequency.setValueAtTime(680, hornStart);

    const hornGain = ctx.createGain();
    const hornPeak = Math.max(0.001, 0.038 * prefs.volume);
    hornGain.gain.setValueAtTime(0.0005, hornStart);
    hornGain.gain.linearRampToValueAtTime(hornPeak, hornStart + 0.09);
    hornGain.gain.setValueAtTime(hornPeak * 0.85, hornStart + hornDur - 0.16);
    hornGain.gain.exponentialRampToValueAtTime(0.0005, hornStart + hornDur);

    hornFilter.connect(hornGain);
    hornGain.connect(ctx.destination);

    const freqs: Array<{ hz: number; type: OscillatorType }> = [
      { hz: 280, type: 'sawtooth' },
      { hz: 350, type: 'triangle' },
    ];
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = f.type;
      osc.frequency.setValueAtTime(f.hz, hornStart);
      osc.connect(hornFilter);
      osc.start(hornStart);
      osc.stop(hornStart + hornDur + 0.04);
    }
  } catch {
    // Ignore locked audio context errors.
  }
}

export function playTransitChime(
  network: 'mrt6' | 'water_taxi' | 'shuttle',
): void {
  if (network === 'mrt6') {
    playTone(587.33, 120, 'sine', 0.075, 0);
    playTone(880, 220, 'triangle', 0.08, 100);
  } else if (network === 'water_taxi') {
    playTone(392, 160, 'sine', 0.07, 0, 440);
    playTone(523.25, 240, 'sine', 0.065, 130, 493.88);
  } else {
    playTone(493.88, 95, 'triangle', 0.07, 0);
    playTone(659.25, 110, 'triangle', 0.07, 85);
    playTone(783.99, 170, 'sine', 0.075, 170);
  }
}

export function playToiletDoorSound(entering: boolean): void {
  if (entering) {
    playTone(260, 70, 'square', 0.05, 0, 140);
  } else {
    playTone(180, 65, 'triangle', 0.05, 0, 320);
  }
}

/**
 * Subtle distant Hatirjheel Water Taxi horn (330Hz + 415Hz low-pass chord ~0.45s)
 * paired with a soft lapping water hum. Honors persistent mute & volume prefs.
 */
export function playWaterTaxiHorn(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;

    // 1. Soft filtered water wake hum (~1.2s)
    const humDur = 1.2;
    const sampleCount = Math.floor(ctx.sampleRate * humDur);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const t = i / ctx.sampleRate;
      data[i] = (Math.random() * 2 - 1) * (0.7 + 0.3 * Math.sin(t * Math.PI * 5));
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;

    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.setValueAtTime(320, now);

    const humGain = ctx.createGain();
    const humPeak = Math.max(0.001, 0.024 * prefs.volume);
    humGain.gain.setValueAtTime(0.0005, now);
    humGain.gain.exponentialRampToValueAtTime(humPeak, now + 0.35);
    humGain.gain.exponentialRampToValueAtTime(0.0005, now + humDur);

    noiseSrc.connect(humFilter);
    humFilter.connect(humGain);
    humGain.connect(ctx.destination);
    noiseSrc.start(now);
    noiseSrc.stop(now + humDur + 0.04);

    // 2. Warm distant two-tone ferry horn (330Hz + 415Hz, 0.45s)
    const hornStart = now + 0.08;
    const hornDur = 0.45;
    const hornFilter = ctx.createBiquadFilter();
    hornFilter.type = 'lowpass';
    hornFilter.frequency.setValueAtTime(620, hornStart);

    const hornGain = ctx.createGain();
    const hornPeak = Math.max(0.001, 0.028 * prefs.volume);
    hornGain.gain.setValueAtTime(0.0005, hornStart);
    hornGain.gain.linearRampToValueAtTime(hornPeak, hornStart + 0.08);
    hornGain.gain.setValueAtTime(hornPeak * 0.8, hornStart + hornDur - 0.14);
    hornGain.gain.exponentialRampToValueAtTime(0.0005, hornStart + hornDur);

    hornFilter.connect(hornGain);
    hornGain.connect(ctx.destination);

    const tones: Array<{ hz: number; type: OscillatorType }> = [
      { hz: 330, type: 'triangle' },
      { hz: 415, type: 'sine' },
    ];
    for (const t of tones) {
      const osc = ctx.createOscillator();
      osc.type = t.type;
      osc.frequency.setValueAtTime(t.hz, hornStart);
      osc.connect(hornFilter);
      osc.start(hornStart);
      osc.stop(hornStart + hornDur + 0.04);
    }
  } catch {
    // Ignore locked audio context errors.
  }
}

/**
 * Warm distant two-blast Dhaka river launch foghorn (~138Hz + 174Hz low-pass
 * filtered triangle/sawtooth chord: 0.45s then 0.70s soft fade).
 */
export function playLaunchHorn(): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const blasts: Array<{ startOff: number; dur: number }> = [
      { startOff: 0.05, dur: 0.45 },
      { startOff: 0.68, dur: 0.7 },
    ];

    for (const b of blasts) {
      const start = now + b.startOff;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(380, start);

      const gain = ctx.createGain();
      const peak = Math.max(0.001, 0.032 * prefs.volume);
      gain.gain.setValueAtTime(0.0005, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.08);
      gain.gain.setValueAtTime(peak * 0.82, start + b.dur - 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0005, start + b.dur);

      filter.connect(gain);
      gain.connect(ctx.destination);

      const tones: Array<{ hz: number; type: OscillatorType }> = [
        { hz: 138, type: 'triangle' },
        { hz: 174, type: 'sawtooth' },
      ];
      for (const t of tones) {
        const osc = ctx.createOscillator();
        osc.type = t.type;
        osc.frequency.setValueAtTime(t.hz, start);
        osc.connect(filter);
        osc.start(start);
        osc.stop(start + b.dur + 0.04);
      }
    }
  } catch {
    // Ignore locked audio context errors.
  }
}

export function playRoleRevealCue(
  stage: 'curtain' | 'coalition' | 'underground' | 'syndicate',
): void {
  if (stage === 'curtain') {
    playTone(92, 260, 'triangle', 0.14, 0, 54);
    playTone(440, 220, 'sine', 0.045, 70, 392);
    return;
  }
  if (stage === 'coalition') {
    playTone(261.63, 280, 'triangle', 0.08, 0);
    playTone(329.63, 300, 'triangle', 0.08, 70);
    playTone(392.0, 340, 'sine', 0.09, 140);
    playTone(523.25, 420, 'sine', 0.085, 210);
    return;
  }
  if (stage === 'underground') {
    playTone(110, 420, 'sawtooth', 0.075, 0, 98);
    playTone(130.81, 400, 'sawtooth', 0.065, 60, 123.47);
    playTone(164.81, 460, 'triangle', 0.08, 120, 155.56);
    return;
  }
  // syndicate
  playTone(587.33, 140, 'sine', 0.08, 0);
  playTone(880, 160, 'triangle', 0.09, 85);
  playTone(1174.66, 260, 'sine', 0.075, 165);
}

export function playKillCutsceneSfx(
  killerRole: 'sheikh_hasina' | 'chhatra_league' | 'pm_modi',
): void {
  if (killerRole === 'sheikh_hasina') {
    // Microbus shutter slide + heavy slam at ~600ms
    playTone(260, 420, 'sawtooth', 0.045, 80, 140);
    playTone(95, 200, 'square', 0.14, 610, 42);
    playTone(62, 260, 'triangle', 0.16, 620, 36);
    return;
  }
  if (killerRole === 'chhatra_league') {
    // Dash whoosh + cartoon bonk + dizzy chimes at ~520ms
    playTone(320, 320, 'triangle', 0.055, 80, 740);
    playTone(210, 130, 'square', 0.14, 520, 92);
    playTone(660, 110, 'sine', 0.06, 690, 520);
    playTone(784, 110, 'sine', 0.06, 830, 620);
    return;
  }
  // pm_modi: spotlight chime + heavy wax-seal stamp thud at ~620ms
  playTone(523.25, 220, 'sine', 0.055, 40, 493.88);
  playTone(88, 240, 'triangle', 0.17, 620, 38);
  playTone(165, 140, 'sawtooth', 0.09, 625, 72);
}

export function playKillImpactSfx(loud: boolean, distanceRatio = 0): void {
  const clamped = Number.isFinite(distanceRatio)
    ? Math.max(0, Math.min(1, distanceRatio))
    : 0;
  const atten = 1 - 0.7 * clamped;
  const peak = (loud ? 0.14 : 0.085) * atten;
  playTone(loud ? 115 : 145, loud ? 210 : 135, 'sawtooth', peak, 0, 44);
  playTone(loud ? 520 : 410, 90, 'square', peak * 0.5, 20, 180);
  if (loud) {
    playTone(86, 250, 'triangle', peak * 0.9, 85, 36);
  }
}
