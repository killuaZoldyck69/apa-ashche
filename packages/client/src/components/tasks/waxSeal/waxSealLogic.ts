export const SCENE_W = 520;
export const SCENE_H = 330;

export const SHEET_RECT = { x: 64, y: 20, w: 392, h: 290 } as const;
export const SEAL_CX = 278;
export const SEAL_CY = 214;

export const TARGET_MIN_R = 34;
export const TARGET_MAX_R = 45;
export const OVERFLOW_R = 52;

export const LADLE_POUR_TILT_DEG = 46;
export const LADLE_DRIP_START_DEG = 20;
export const LADLE_SETTLE_MAX_DEG = 14;
export const DROP_SPAWN_INTERVAL_SEC = 0.095;
export const DROP_RADIUS_GROWTH_PX = 2.4;
export const POUR_SETTLE_MS = 260;
export const RESET_SHEET_DURATION_MS = 620;

export const STAMP_ALIGN_TOLERANCE_PX = 26;
export const STAMP_MAGNET_RADIUS_PX = 38;
export const COOL_HOLD_SEC = 1.35;
export const EARLY_LIFT_DECAY_PER_SEC = 0.35;
export const EARLY_LIFT_PENALTY = 0.22;
export const LIFT_DURATION_SEC = 0.42;
export const LOBE_COUNT = 12;

export const LADLE_SPOUT_X = SEAL_CX - 4;
export const LADLE_SPOUT_Y = SEAL_CY - 74;
export const SEAL_REST_X = 430;
export const SEAL_REST_Y = 168;

export interface HighCourtWritCase {
  id: string;
  docketNoBn: string;
  titleBn: string;
  clauseBn: string;
  petitionerBn: string;
}

export const WRIT_CASES: readonly HighCourtWritCase[] = [
  {
    id: 'midnight_bail',
    docketNoBn: 'আগাম জামিন #৪২০',
    titleBn: 'রাত ১২:০৫-এ বিশেষ জামিন আদেশ',
    clauseBn: 'থানায় হাজিরার আগেই জামিন কার্যকর',
    petitionerBn: 'আবেদনকারী: ভিআইপি ঠিকাদার সমিতি',
  },
  {
    id: 'balish_stay',
    docketNoBn: 'রিট পিটিশন #৫৯৫৭',
    titleBn: 'বালিশ অডিটের ওপর স্থগিতাদেশ',
    clauseBn: 'পরবর্তী শুনানির তারিখ: ১২ ফেব্রুয়ারি ২০৩১',
    petitionerBn: 'আবেদনকারী: রূপপুর সরবরাহ সিন্ডিকেট',
  },
  {
    id: 'begumpara_rule',
    docketNoBn: 'জরুরি রুল নিশি #৭১',
    titleBn: 'বেগমপাড়ার পাসপোর্ট জব্দ আদেশ',
    clauseBn: 'বিমানবন্দর ইমিগ্রেশনে অবিলম্বে প্রেরণ',
    petitionerBn: 'আবেদনকারী: দুর্নীতি বিরোধী নাগরিক মঞ্চ',
  },
  {
    id: 'chada_injunction',
    docketNoBn: 'হাইকোর্ট নিষেধাজ্ঞা #০৯',
    titleBn: 'স্ট্যান্ড-বাজি চাঁদা বন্ধের রুল',
    clauseBn: 'বাস স্ট্যান্ড ও ঘাটে তাৎক্ষণিক কার্যকর',
    petitionerBn: 'আবেদনকারী: সাধারণ যাত্রী কল্যাণ পরিষদ',
  },
];

export type WaxSealStage =
  | 'pour_wax'
  | 'resetting_sheet'
  | 'stamp_ready'
  | 'stamping_cool'
  | 'lifting_seal'
  | 'sealed';

export interface WaxDrop {
  x: number;
  y: number;
  vy: number;
  r: number;
}

export interface SteamWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  ageSec: number;
  maxAgeSec: number;
}

export interface SparklePuff {
  x: number;
  y: number;
  r: number;
  ageSec: number;
  maxAgeSec: number;
}

export type WaxEvent =
  | { type: 'wax_drip_landed'; puddleRadius: number }
  | { type: 'wax_overflowed' }
  | { type: 'wax_poured_ready' }
  | { type: 'stamp_pressed' }
  | { type: 'stamp_lifted_early' }
  | { type: 'seal_cured' }
  | { type: 'writ_sealed' };

export interface WaxStepInput {
  holding: boolean;
  pointerX: number;
  pointerY: number;
  pointerActive: boolean;
  autoCenter?: boolean;
}

export interface WaxSealState {
  writCase: HighCourtWritCase;
  stage: WaxSealStage;
  lobeNoise: number[];
  ladleTiltDeg: number;
  puddleRadius: number;
  puddleRipple: number;
  waxTemp: number;
  settleMs: number;
  resetMs: number;
  sealX: number;
  sealY: number;
  pressDepth: number; // 0 raised -> 1 pressed flat
  coolProgress: number; // 0 -> 1
  liftProgress: number; // 0 -> 1
  dropCooldownSec: number;
  steamCooldownSec: number;
  drops: WaxDrop[];
  steamWisps: SteamWisp[];
  sparklePuffs: SparklePuff[];
  earlyLifts: number;
  overflows: number;
  elapsedSec: number;
  completed: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

export function pickRandomWritCase(
  lastId?: string,
  rng: () => number = Math.random,
): HighCourtWritCase {
  const pool =
    lastId && WRIT_CASES.length > 1
      ? WRIT_CASES.filter((c) => c.id !== lastId)
      : WRIT_CASES;
  return pool[Math.floor(rng() * pool.length) % pool.length];
}

export function createInitialWaxState(
  writCase: HighCourtWritCase,
  rng: () => number = Math.random,
): WaxSealState {
  const lobeNoise: number[] = [];
  for (let i = 0; i < LOBE_COUNT; i++) {
    lobeNoise.push(0.94 + rng() * 0.12); // 0.94..1.06 organic scalloped rim
  }

  return {
    writCase,
    stage: 'pour_wax',
    lobeNoise,
    ladleTiltDeg: 0,
    puddleRadius: 0,
    puddleRipple: 0,
    waxTemp: 1.0,
    settleMs: 0,
    resetMs: 0,
    sealX: SEAL_REST_X,
    sealY: SEAL_REST_Y,
    pressDepth: 0,
    coolProgress: 0,
    liftProgress: 0,
    dropCooldownSec: 0,
    steamCooldownSec: 0,
    drops: [],
    steamWisps: [],
    sparklePuffs: [],
    earlyLifts: 0,
    overflows: 0,
    elapsedSec: 0,
    completed: false,
  };
}

export function stepWaxSimulation(
  state: WaxSealState,
  dtSec: number,
  input: WaxStepInput,
  rng: () => number = Math.random,
): WaxEvent[] {
  const dt = clamp(dtSec, 0, 0.033);
  if (dt <= 0) return [];

  const events: WaxEvent[] = [];
  state.elapsedSec += dt;

  // Decay glossy puddle ripple
  if (state.puddleRipple > 0) {
    state.puddleRipple = Math.max(0, state.puddleRipple - dt * 3.5);
  }

  if (state.stage === 'pour_wax') {
    if (input.holding) {
      state.ladleTiltDeg = Math.min(LADLE_POUR_TILT_DEG, state.ladleTiltDeg + 175 * dt);
      state.settleMs = 0;
    } else {
      state.ladleTiltDeg = Math.max(0, state.ladleTiltDeg - 210 * dt);
    }

    // Spawn molten droplets while ladle is tilted past 20°
    state.dropCooldownSec = Math.max(0, state.dropCooldownSec - dt);
    if (state.ladleTiltDeg >= LADLE_DRIP_START_DEG && state.dropCooldownSec <= 0) {
      state.dropCooldownSec = DROP_SPAWN_INTERVAL_SEC;
      state.drops.push({
        x: LADLE_SPOUT_X + (rng() - 0.5) * 4,
        y: LADLE_SPOUT_Y,
        vy: 220,
        r: 4.2 + rng() * 1.6,
      });
    }

    // Advance falling drops
    for (let i = state.drops.length - 1; i >= 0; i--) {
      const d = state.drops[i];
      d.vy += 980 * dt;
      d.y += d.vy * dt;
      if (d.y >= SEAL_CY) {
        state.drops.splice(i, 1);
        state.puddleRadius += DROP_RADIUS_GROWTH_PX;
        state.waxTemp = 1.0;
        state.puddleRipple = 1.0;
        events.push({ type: 'wax_drip_landed', puddleRadius: state.puddleRadius });
      }
    }

    // Overflow recovery
    if (state.puddleRadius > OVERFLOW_R) {
      state.overflows += 1;
      state.drops.length = 0;
      state.stage = 'resetting_sheet';
      state.resetMs = RESET_SHEET_DURATION_MS;
      events.push({ type: 'wax_overflowed' });
    } else if (
      !input.holding &&
      state.ladleTiltDeg < LADLE_SETTLE_MAX_DEG &&
      state.drops.length === 0 &&
      state.puddleRadius >= TARGET_MIN_R
    ) {
      if (state.puddleRadius <= TARGET_MAX_R) {
        state.settleMs += dt * 1000;
        if (state.settleMs >= POUR_SETTLE_MS) {
          state.stage = 'stamp_ready';
          state.settleMs = 0;
          events.push({ type: 'wax_poured_ready' });
        }
      } else {
        // Zero soft-lock safeguard: settled slightly past sweet spot triggers clean reset
        state.overflows += 1;
        state.stage = 'resetting_sheet';
        state.resetMs = RESET_SHEET_DURATION_MS;
        events.push({ type: 'wax_overflowed' });
      }
    }
  } else if (state.stage === 'resetting_sheet') {
    state.resetMs -= dt * 1000;
    state.ladleTiltDeg = Math.max(0, state.ladleTiltDeg - 260 * dt);
    if (state.resetMs <= 0) {
      state.puddleRadius = 0;
      state.ladleTiltDeg = 0;
      state.settleMs = 0;
      state.resetMs = 0;
      state.drops.length = 0;
      state.stage = 'pour_wax';
    }
  } else if (state.stage === 'stamp_ready') {
    // Gently decay leftover cooling progress if lifted early
    if (state.coolProgress > 0) {
      state.coolProgress = Math.max(
        0,
        state.coolProgress - EARLY_LIFT_DECAY_PER_SEC * dt,
      );
    }
    state.pressDepth = Math.max(0, state.pressDepth - 10 * dt);

    // Move brass seal smoothly
    let tx = SEAL_CX + 62;
    let ty = SEAL_CY - 22;
    if (input.autoCenter) {
      tx = SEAL_CX;
      ty = SEAL_CY;
    } else if (input.pointerActive) {
      const distToCenter = Math.hypot(input.pointerX - SEAL_CX, input.pointerY - SEAL_CY);
      if (distToCenter <= STAMP_MAGNET_RADIUS_PX) {
        tx = SEAL_CX;
        ty = SEAL_CY;
      } else {
        tx = clamp(input.pointerX, 90, SCENE_W - 70);
        ty = clamp(input.pointerY, 70, SCENE_H - 60);
      }
    }
    const follow = 1 - Math.exp(-16 * dt);
    state.sealX += (tx - state.sealX) * follow;
    state.sealY += (ty - state.sealY) * follow;

    // Begin stamping if holding while aligned (or autoCenter via Space/button)
    const dist = Math.hypot(state.sealX - SEAL_CX, state.sealY - SEAL_CY);
    if (input.holding && (input.autoCenter || dist <= STAMP_ALIGN_TOLERANCE_PX)) {
      state.sealX = SEAL_CX;
      state.sealY = SEAL_CY;
      state.stage = 'stamping_cool';
      events.push({ type: 'stamp_pressed' });
    }
  } else if (state.stage === 'stamping_cool') {
    state.sealX = SEAL_CX;
    state.sealY = SEAL_CY;

    if (input.holding) {
      state.pressDepth = Math.min(1, state.pressDepth + 9 * dt);
      state.coolProgress = Math.min(1, state.coolProgress + dt / COOL_HOLD_SEC);
      state.waxTemp = Math.max(0.15, 1 - state.coolProgress * 0.85);

      // Emit hot-wax cooling steam wisps around brass base
      state.steamCooldownSec = Math.max(0, state.steamCooldownSec - dt);
      if (state.steamCooldownSec <= 0) {
        state.steamCooldownSec = 0.075;
        const ang = rng() * Math.PI * 2;
        state.steamWisps.push({
          x: SEAL_CX + Math.cos(ang) * (state.puddleRadius * 0.92),
          y: SEAL_CY + Math.sin(ang) * (state.puddleRadius * 0.65),
          vx: Math.cos(ang) * (12 + rng() * 14),
          vy: -(22 + rng() * 20),
          phase: rng() * Math.PI * 2,
          ageSec: 0,
          maxAgeSec: 0.65 + rng() * 0.35,
        });
      }

      if (state.coolProgress >= 1) {
        state.stage = 'lifting_seal';
        state.liftProgress = 0;
        events.push({ type: 'seal_cured' });
      }
    } else {
      // Early lift!
      state.stage = 'stamp_ready';
      state.pressDepth = 0;
      state.earlyLifts += 1;
      state.coolProgress = Math.max(0, state.coolProgress - EARLY_LIFT_PENALTY);
      events.push({ type: 'stamp_lifted_early' });
    }
  } else if (state.stage === 'lifting_seal') {
    state.liftProgress = Math.min(1, state.liftProgress + dt / LIFT_DURATION_SEC);
    const ease = 1 - Math.pow(1 - state.liftProgress, 2);
    state.pressDepth = Math.max(0, 1 - ease * 1.4);
    state.sealX = SEAL_CX + (SEAL_REST_X + 8 - SEAL_CX) * ease;
    state.sealY = SEAL_CY + (SEAL_REST_Y - 16 - SEAL_CY) * ease;

    if (rng() < 0.35) {
      const ang = rng() * Math.PI * 2;
      const rr = 14 + rng() * 34;
      state.sparklePuffs.push({
        x: SEAL_CX + Math.cos(ang) * rr,
        y: SEAL_CY + Math.sin(ang) * rr,
        r: 2.5 + rng() * 2.5,
        ageSec: 0,
        maxAgeSec: 0.45 + rng() * 0.25,
      });
    }

    if (state.liftProgress >= 1) {
      state.stage = 'sealed';
      state.completed = true;
      events.push({ type: 'writ_sealed' });
    }
  }

  // Step steam wisps
  for (let i = state.steamWisps.length - 1; i >= 0; i--) {
    const w = state.steamWisps[i];
    w.ageSec += dt;
    if (w.ageSec >= w.maxAgeSec) {
      state.steamWisps.splice(i, 1);
      continue;
    }
    w.x += w.vx * dt;
    w.y += w.vy * dt;
  }

  // Step sparkle puffs
  for (let i = state.sparklePuffs.length - 1; i >= 0; i--) {
    const s = state.sparklePuffs[i];
    s.ageSec += dt;
    if (s.ageSec >= s.maxAgeSec) {
      state.sparklePuffs.splice(i, 1);
    }
  }

  return events;
}
