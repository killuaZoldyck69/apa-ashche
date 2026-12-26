let audioCtx: AudioContext | null = null;
let muted = false;

export function setSoundMuted(next: boolean): void {
  muted = next;
}

export function getSoundMuted(): boolean {
  return muted;
}

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') {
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
): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delayMs / 1000;
    const end = start + durationMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(gainValue, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, end);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(end + 0.02);
  } catch {
    // Ignore locked audio context errors.
  }
}

export function playMeetingBell(): void {
  playTone(880, 260, 'sine', 0.12, 0);
  playTone(1318, 320, 'triangle', 0.09, 90);
  playTone(880, 380, 'sine', 0.1, 200);
}

export function playVoteStamp(): void {
  playTone(220, 90, 'square', 0.06, 0);
  playTone(330, 110, 'triangle', 0.07, 45);
}

export function playQuickChatTone(key: string): void {
  switch (key) {
    case '1':
      playTone(523, 110, 'square', 0.05, 0);
      playTone(659, 130, 'square', 0.05, 90);
      break;
    case '2':
      playTone(440, 140, 'triangle', 0.07, 0);
      playTone(392, 160, 'triangle', 0.06, 100);
      break;
    case '3':
      playTone(587, 100, 'sine', 0.07, 0);
      playTone(784, 150, 'sine', 0.07, 80);
      break;
    case '4':
      playTone(349, 120, 'sawtooth', 0.04, 0);
      playTone(466, 160, 'sawtooth', 0.04, 100);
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
