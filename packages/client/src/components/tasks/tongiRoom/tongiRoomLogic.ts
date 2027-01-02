export type TongiRoomStage = 'pay_entry' | 'rhythm_room' | 'finished';
export type RaidState = 'none' | 'warning' | 'sweeping' | 'resolved';
export type MoanVariant = 'ahh' | 'mmmh' | 'ooh';
export type CreakLabel = 'গয়াক!' | 'গয়াক গয়াক!' | 'ক্যাঁচ!' | 'কোঁঁচ!' | 'উফ!';
export type SighLabel = 'আহ্~' | 'উহ্~' | 'হুম্ম~ ❤️';

export const SCENE_W = 520;
export const SCENE_H = 330;

export const PAY_TRAY_RECT = { x: 328, y: 146, w: 142, h: 122 } as const;
export const TRACK_X = 456;
export const TRACK_TOP_Y = 74;
export const TRACK_BOT_Y = 264;

export const TEMPO_MIN = 0.42;
export const TEMPO_MAX = 1.08;
export const TEMPO_OVERHEAT = 1.18;
export const TEMPO_MAX_CLAMP = 1.5;
export const TEMPO_DECAY_PER_SEC = 1.85;
export const PLEASURE_GAIN_PER_SEC = 0.21;
export const SPACE_TAP_IMPULSE = 0.38;

export const RAID_TRIGGER_PROGRESS = 0.45;
export const RAID_WARNING_SEC = 0.65;
export const RAID_SWEEP_SEC = 1.35;
export const RAID_SAFE_TEMPO = 0.24;
export const RAID_PENALTY_DELTA = 0.14;
export const RAID_MIN_PROGRESS = 0.2;
export const RAID_CAUGHT_FREEZE_MS = 550;
export const RAID_DODGE_BONUS = 0.08;

export interface BanknoteItem {
  id: string;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  w: number;
  h: number;
  paid: boolean;
  rot: number;
}

export interface FloatingHeart {
  x: number;
  y: number;
  vx: number;
  vy: number;
  scale: number;
  age: number;
  life: number;
  color: string;
}

export interface SweatDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  radius: number;
}

export interface CreakText {
  x: number;
  y: number;
  vy: number;
  text: CreakLabel;
  age: number;
  life: number;
  rot: number;
}

export interface SighWisp {
  x: number;
  y: number;
  vy: number;
  text: SighLabel;
  age: number;
  life: number;
}

export interface TongiRoomInput {
  pointerDown: boolean;
  pointerX: number;
  pointerY: number;
  pointerDy: number;
  rhythmKeyTapped: boolean;
}

export type TongiRoomEvent =
  | { type: 'cash_paid'; paidCount: number }
  | { type: 'door_latched' }
  | { type: 'bed_creak'; tempo: number; isDownstroke: boolean }
  | { type: 'stroke_gwak'; tempo: number; intensity: number }
  | { type: 'seductive_sigh'; variant: MoanVariant; intensity: number }
  | { type: 'raid_warning' }
  | { type: 'raid_sweep_start' }
  | { type: 'raid_caught_moving' }
  | { type: 'raid_dodged' }
  | { type: 'room_completed' };

export interface TongiRoomState {
  stage: TongiRoomStage;
  elapsedSec: number;
  notes: BanknoteItem[];
  pleasureProgress: number;
  strokeTempo: number;
  overheatWarning: boolean;
  raidState: RaidState;
  raidTriggered: boolean;
  raidTimerSec: number;
  raidCaughtThisSweep: boolean;
  raidPenalties: number;
  caughtFreezeMs: number;
  beamProgress: number;
  cotBounceY: number;
  cotBounceVy: number;
  cotTiltRad: number;
  cotTiltVel: number;
  puckY: number;
  tapPhaseDir: -1 | 1;
  lastStrokeDir: -1 | 0 | 1;
  creakCooldownSec: number;
  gwakCooldownSec: number;
  sighCooldownSec: number;
  sighMilestonesBitmask: number;
  fanAngleRad: number;
  completed: boolean;
  hearts: FloatingHeart[];
  sweatDrops: SweatDrop[];
  creakTexts: CreakText[];
  sighWisps: SighWisp[];
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

const CREAK_LABELS: readonly CreakLabel[] = [
  'গয়াক!',
  'গয়াক গয়াক!',
  'ক্যাঁচ!',
  'কোঁঁচ!',
  'উফ!',
];
const GWAK_LABELS: readonly CreakLabel[] = ['গয়াক!', 'গয়াক গয়াক!', 'ক্যাঁচ!'];
const MOAN_VARIANTS: readonly MoanVariant[] = ['ahh', 'mmmh', 'ooh'];
const SIGH_LABEL_BY_VARIANT: Record<MoanVariant, SighLabel> = {
  ahh: 'আহ্~',
  ooh: 'উহ্~',
  mmmh: 'হুম্ম~ ❤️',
};

export function createInitialTongiRoomState(
  rng: () => number = Math.random,
): TongiRoomState {
  return {
    stage: 'pay_entry',
    elapsedSec: 0,
    notes: [
      {
        id: 'note_1',
        homeX: 108,
        homeY: 224,
        x: 108,
        y: 224,
        w: 96,
        h: 48,
        paid: false,
        rot: -0.08 + (rng() - 0.5) * 0.04,
      },
      {
        id: 'note_2',
        homeX: 136,
        homeY: 248,
        x: 136,
        y: 248,
        w: 96,
        h: 48,
        paid: false,
        rot: 0.06 + (rng() - 0.5) * 0.04,
      },
    ],
    pleasureProgress: 0,
    strokeTempo: 0,
    overheatWarning: false,
    raidState: 'none',
    raidTriggered: false,
    raidTimerSec: 0,
    raidCaughtThisSweep: false,
    raidPenalties: 0,
    caughtFreezeMs: 0,
    beamProgress: 0,
    cotBounceY: 0,
    cotBounceVy: 0,
    cotTiltRad: 0,
    cotTiltVel: 0,
    puckY: (TRACK_TOP_Y + TRACK_BOT_Y) / 2,
    tapPhaseDir: -1,
    lastStrokeDir: 0,
    creakCooldownSec: 0,
    gwakCooldownSec: 0,
    sighCooldownSec: 0.9,
    sighMilestonesBitmask: 0,
    fanAngleRad: rng() * Math.PI * 2,
    completed: false,
    hearts: [],
    sweatDrops: [],
    creakTexts: [],
    sighWisps: [],
  };
}

export function hitTestBanknote(
  state: TongiRoomState,
  px: number,
  py: number,
): string | null {
  if (state.stage !== 'pay_entry') return null;
  const pad = 10;
  for (let i = state.notes.length - 1; i >= 0; i--) {
    const n = state.notes[i];
    if (n.paid) continue;
    if (
      px >= n.x - n.w / 2 - pad &&
      px <= n.x + n.w / 2 + pad &&
      py >= n.y - n.h / 2 - pad &&
      py <= n.y + n.h / 2 + pad
    ) {
      return n.id;
    }
  }
  return null;
}

export function releaseBanknote(
  prev: TongiRoomState,
  noteId: string,
  x: number,
  y: number,
): { state: TongiRoomState; events: TongiRoomEvent[] } {
  const events: TongiRoomEvent[] = [];
  if (prev.stage !== 'pay_entry') {
    return { state: prev, events };
  }

  const tol = 12;
  const insideTray =
    x >= PAY_TRAY_RECT.x - tol &&
    x <= PAY_TRAY_RECT.x + PAY_TRAY_RECT.w + tol &&
    y >= PAY_TRAY_RECT.y - tol &&
    y <= PAY_TRAY_RECT.y + PAY_TRAY_RECT.h + tol;

  let changed = false;
  const notes = prev.notes.map((n) => {
    if (n.id !== noteId || n.paid) return n;
    changed = true;
    if (insideTray) {
      return {
        ...n,
        paid: true,
        x: PAY_TRAY_RECT.x + PAY_TRAY_RECT.w / 2,
        y: PAY_TRAY_RECT.y + PAY_TRAY_RECT.h / 2,
      };
    }
    return { ...n, x: n.homeX, y: n.homeY };
  });

  if (!changed) return { state: prev, events };

  let stage: TongiRoomStage = prev.stage;
  if (insideTray) {
    const paidCount = notes.filter((n) => n.paid).length;
    events.push({ type: 'cash_paid', paidCount });
    if (paidCount === notes.length) {
      stage = 'rhythm_room';
      events.push({ type: 'door_latched' });
    }
  }

  return {
    state: { ...prev, notes, stage },
    events,
  };
}

function updateFx(
  hearts: FloatingHeart[],
  sweatDrops: SweatDrop[],
  creakTexts: CreakText[],
  sighWisps: SighWisp[],
  dtSec: number,
): {
  hearts: FloatingHeart[];
  sweatDrops: SweatDrop[];
  creakTexts: CreakText[];
  sighWisps: SighWisp[];
} {
  const nextHearts: FloatingHeart[] = [];
  for (const h of hearts) {
    const age = h.age + dtSec;
    if (age >= h.life) continue;
    nextHearts.push({
      ...h,
      age,
      x: h.x + h.vx * dtSec,
      y: h.y + h.vy * dtSec,
    });
  }

  const nextDrops: SweatDrop[] = [];
  for (const d of sweatDrops) {
    const age = d.age + dtSec;
    if (age >= d.life) continue;
    nextDrops.push({
      ...d,
      age,
      x: d.x + d.vx * dtSec,
      y: d.y + d.vy * dtSec,
      vy: d.vy + 140 * dtSec,
    });
  }

  const nextCreaks: CreakText[] = [];
  for (const c of creakTexts) {
    const age = c.age + dtSec;
    if (age >= c.life) continue;
    nextCreaks.push({ ...c, age, y: c.y + c.vy * dtSec });
  }

  const nextWisps: SighWisp[] = [];
  for (const w of sighWisps) {
    const age = w.age + dtSec;
    if (age >= w.life) continue;
    nextWisps.push({ ...w, age, y: w.y + w.vy * dtSec });
  }

  return {
    hearts: nextHearts.length > 26 ? nextHearts.slice(-26) : nextHearts,
    sweatDrops: nextDrops.length > 24 ? nextDrops.slice(-24) : nextDrops,
    creakTexts: nextCreaks.length > 10 ? nextCreaks.slice(-10) : nextCreaks,
    sighWisps: nextWisps.length > 8 ? nextWisps.slice(-8) : nextWisps,
  };
}

export function stepTongiRoomSimulation(
  prev: TongiRoomState,
  rawDtSec: number,
  input: TongiRoomInput,
  rng: () => number = Math.random,
): { state: TongiRoomState; events: TongiRoomEvent[] } {
  const dtSec = clamp(rawDtSec, 0, 0.05);
  const events: TongiRoomEvent[] = [];

  const fx = updateFx(
    prev.hearts,
    prev.sweatDrops,
    prev.creakTexts,
    prev.sighWisps,
    dtSec,
  );
  const state: TongiRoomState = {
    ...prev,
    elapsedSec: prev.elapsedSec + dtSec,
    fanAngleRad: prev.fanAngleRad + dtSec * 5.2,
    notes: prev.notes.map((n) => ({ ...n })),
    hearts: fx.hearts,
    sweatDrops: fx.sweatDrops,
    creakTexts: fx.creakTexts,
    sighWisps: fx.sighWisps,
  };

  // Damped 2nd-order spring for wooden chouki cot
  const kBounce = 180;
  const cBounce = 14;
  state.cotBounceVy += (-kBounce * state.cotBounceY - cBounce * state.cotBounceVy) * dtSec;
  state.cotBounceY += state.cotBounceVy * dtSec;

  const kTilt = 160;
  const cTilt = 12;
  state.cotTiltVel += (-kTilt * state.cotTiltRad - cTilt * state.cotTiltVel) * dtSec;
  state.cotTiltRad += state.cotTiltVel * dtSec;

  if (state.stage === 'finished') {
    if (rng() < dtSec * 9) {
      state.hearts.push({
        x: 190 + rng() * 140,
        y: 225,
        vx: (rng() - 0.5) * 32,
        vy: -50 - rng() * 35,
        scale: 0.75 + rng() * 0.45,
        age: 0,
        life: 1.35,
        color: rng() < 0.5 ? '#fb7185' : '#f472b6',
      });
    }
    return { state, events };
  }

  if (state.stage !== 'rhythm_room') {
    return { state, events };
  }

  state.caughtFreezeMs = Math.max(0, state.caughtFreezeMs - dtSec * 1000);
  state.creakCooldownSec = Math.max(0, state.creakCooldownSec - dtSec);
  state.gwakCooldownSec = Math.max(0, state.gwakCooldownSec - dtSec);
  state.sighCooldownSec = Math.max(0, state.sighCooldownSec - dtSec);

  // Build tempo from vertical pointer stroking and/or Space taps
  let impulse = 0;
  let strokeDir: -1 | 0 | 1 = 0;
  if (input.pointerDown && Math.abs(input.pointerDy) > 0.5) {
    impulse += Math.min(0.42, Math.abs(input.pointerDy) * 0.022);
    strokeDir = input.pointerDy > 0 ? 1 : -1;
    state.puckY = clamp(input.pointerY, TRACK_TOP_Y, TRACK_BOT_Y);
  }
  if (input.rhythmKeyTapped) {
    impulse += SPACE_TAP_IMPULSE;
    state.tapPhaseDir = state.tapPhaseDir === -1 ? 1 : -1;
    strokeDir = state.tapPhaseDir;
    state.puckY = state.tapPhaseDir === -1 ? TRACK_TOP_Y + 26 : TRACK_BOT_Y - 26;
  }

  state.strokeTempo = clamp(
    state.strokeTempo - TEMPO_DECAY_PER_SEC * dtSec + impulse,
    0,
    TEMPO_MAX_CLAMP,
  );
  state.overheatWarning = state.strokeTempo > TEMPO_OVERHEAT;

  // Kick cot spring & spawn creak/hearts on stroke reversal or Space tap
  const reversed =
    strokeDir !== 0 && (strokeDir !== state.lastStrokeDir || input.rhythmKeyTapped);
  if (strokeDir !== 0) {
    state.lastStrokeDir = strokeDir;
  }

  if (
    reversed &&
    state.strokeTempo > 0.16 &&
    state.caughtFreezeMs <= 0 &&
    state.raidState !== 'sweeping'
  ) {
    const isDownstroke = strokeDir === 1;
    const kickScale = clamp(state.strokeTempo, 0.35, 1.35);
    state.cotBounceVy += (isDownstroke ? 1 : -1) * 145 * kickScale;
    state.cotTiltVel += (isDownstroke ? 1 : -1) * 1.15 * kickScale;

    if (state.strokeTempo >= 0.35 && state.gwakCooldownSec <= 0) {
      state.gwakCooldownSec = 0.16;
      const gwakIntensity = clamp(0.45 + state.strokeTempo * 0.55, 0.4, 1.1);
      events.push({
        type: 'stroke_gwak',
        tempo: state.strokeTempo,
        intensity: gwakIntensity,
      });

      const gwakLabel =
        GWAK_LABELS[Math.floor(rng() * GWAK_LABELS.length)] ?? 'গয়াক!';
      state.creakTexts.push({
        x: 155 + rng() * 175,
        y: 162 + rng() * 44,
        vy: -28 - rng() * 14,
        text: gwakLabel,
        age: 0,
        life: 0.75,
        rot: (rng() - 0.5) * 0.22,
      });
    }

    if (state.creakCooldownSec <= 0) {
      state.creakCooldownSec = 0.18;
      events.push({
        type: 'bed_creak',
        tempo: state.strokeTempo,
        isDownstroke,
      });

      const label =
        CREAK_LABELS[Math.floor(rng() * CREAK_LABELS.length)] ?? 'ক্যাঁচ!';
      if (state.strokeTempo < 0.35) {
        state.creakTexts.push({
          x: 155 + rng() * 175,
          y: 165 + rng() * 48,
          vy: -26 - rng() * 14,
          text: label,
          age: 0,
          life: 0.78,
          rot: (rng() - 0.5) * 0.25,
        });
      }

      if (state.strokeTempo >= TEMPO_MIN && state.strokeTempo <= TEMPO_MAX) {
        state.hearts.push({
          x: 185 + rng() * 135,
          y: 175,
          vx: (rng() - 0.5) * 28,
          vy: -42 - rng() * 25,
          scale: 0.7 + rng() * 0.4,
          age: 0,
          life: 1.05,
          color: rng() < 0.4 ? '#fda4af' : '#fb7185',
        });
      }

      if (state.overheatWarning) {
        state.sweatDrops.push({
          x: 205 + rng() * 90,
          y: 190,
          vx: (rng() - 0.5) * 90,
          vy: -70 - rng() * 35,
          age: 0,
          life: 0.55,
          radius: 3 + rng() * 2,
        });
      }
    }
  }

  // Patrol Flashlight Raid State Machine
  if (!state.raidTriggered && state.pleasureProgress >= RAID_TRIGGER_PROGRESS) {
    state.raidTriggered = true;
    state.raidState = 'warning';
    state.raidTimerSec = RAID_WARNING_SEC;
    events.push({ type: 'raid_warning' });
  } else if (state.raidState === 'warning') {
    state.raidTimerSec -= dtSec;
    if (state.raidTimerSec <= 0) {
      state.raidState = 'sweeping';
      state.raidTimerSec = RAID_SWEEP_SEC;
      state.beamProgress = 0;
      state.raidCaughtThisSweep = false;
      events.push({ type: 'raid_sweep_start' });
    }
  } else if (state.raidState === 'sweeping') {
    state.raidTimerSec -= dtSec;
    state.beamProgress = clamp(1 - Math.max(0, state.raidTimerSec) / RAID_SWEEP_SEC, 0, 1);

    if (
      state.strokeTempo > RAID_SAFE_TEMPO &&
      state.caughtFreezeMs <= 0 &&
      !state.raidCaughtThisSweep
    ) {
      state.raidCaughtThisSweep = true;
      state.caughtFreezeMs = RAID_CAUGHT_FREEZE_MS;
      state.pleasureProgress = Math.max(
        RAID_MIN_PROGRESS,
        state.pleasureProgress - RAID_PENALTY_DELTA,
      );
      state.raidPenalties += 1;
      state.strokeTempo = 0;
      state.cotBounceVy += 210;
      events.push({ type: 'raid_caught_moving' });
    }

    if (state.raidTimerSec <= 0) {
      state.raidState = 'resolved';
      state.beamProgress = 0;
      if (!state.raidCaughtThisSweep) {
        state.pleasureProgress = Math.min(1, state.pleasureProgress + RAID_DODGE_BONUS);
        events.push({ type: 'raid_dodged' });
      }
    }
  }

  // Advance progress when not frozen or hiding from flashlight sweep
  if (state.caughtFreezeMs <= 0 && state.raidState !== 'sweeping') {
    const prevProg = state.pleasureProgress;
    if (state.strokeTempo >= TEMPO_MIN && state.strokeTempo <= TEMPO_MAX) {
      state.pleasureProgress = Math.min(
        1,
        state.pleasureProgress + PLEASURE_GAIN_PER_SEC * dtSec,
      );
    } else if (state.strokeTempo > TEMPO_OVERHEAT) {
      state.pleasureProgress = Math.min(
        1,
        state.pleasureProgress + PLEASURE_GAIN_PER_SEC * 0.4 * dtSec,
      );
    } else if (state.strokeTempo > TEMPO_MAX) {
      state.pleasureProgress = Math.min(
        1,
        state.pleasureProgress + PLEASURE_GAIN_PER_SEC * 0.75 * dtSec,
      );
    }

    // Periodic & milestone seductive vocalizations (strictly silent during raid sweep)
    let emitSigh = false;
    let sighIntensity = clamp(0.45 + state.pleasureProgress * 0.5, 0.4, 1);

    const milestones: readonly [number, number][] = [
      [0.3, 1],
      [0.65, 2],
      [0.88, 4],
    ];
    for (const [mVal, bit] of milestones) {
      if (
        prevProg < mVal &&
        state.pleasureProgress >= mVal &&
        (state.sighMilestonesBitmask & bit) === 0
      ) {
        state.sighMilestonesBitmask |= bit;
        emitSigh = true;
        sighIntensity = clamp(0.55 + mVal * 0.45, 0.5, 1);
      }
    }

    if (
      !emitSigh &&
      state.sighCooldownSec <= 0 &&
      state.strokeTempo >= TEMPO_MIN &&
      state.strokeTempo <= TEMPO_MAX
    ) {
      emitSigh = true;
    }

    if (emitSigh) {
      state.sighCooldownSec = 1.4 + rng() * 0.7;
      const variant =
        MOAN_VARIANTS[Math.floor(rng() * MOAN_VARIANTS.length)] ?? 'ahh';
      events.push({
        type: 'seductive_sigh',
        variant,
        intensity: sighIntensity,
      });
      state.sighWisps.push({
        x: 165 + rng() * 145,
        y: 148 + rng() * 24,
        vy: -32 - rng() * 14,
        text: SIGH_LABEL_BY_VARIANT[variant],
        age: 0,
        life: 1.35,
      });
    }
  }

  if (state.pleasureProgress >= 1) {
    state.pleasureProgress = 1;
    state.stage = 'finished';
    state.completed = true;
    events.push({ type: 'room_completed' });
  }

  return { state, events };
}
