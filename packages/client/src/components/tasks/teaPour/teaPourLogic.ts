export const SCENE_W = 500;
export const SCENE_H = 330;
export const COUNTER_Y = 286;

export const CUP_X = 278;
export const CUP_HEIGHT = 124;
export const CUP_TOP_W = 92;
export const CUP_BOT_W = 68;

export const VESSEL_PIVOT_X = 154;
export const VESSEL_PIVOT_Y = 112;

export const POUR_THRESHOLD_DEG = 22;
export const SWEET_SPOT_MIN_DEG = 26;
export const SWEET_SPOT_MAX_DEG = 52;
export const SPLASH_THRESHOLD_DEG = 55;
export const MAX_TILT_DEG = 74;

export const TILT_ACCEL_HOLD = 165;
export const TILT_ACCEL_RELEASE = -220;

export const LIQUOR_BASE_RATE = 0.28;
export const MILK_BASE_RATE = 0.19;

export const SWAP_VESSEL_MS = 420;
export const RESET_CUP_MS = 650;
export const LIQUOR_SETTLE_MS = 380;
export const MILK_SETTLE_MS = 360;
export const STIR_TARGET_CLINKS = 4;

export type TeaOrderId =
  | 'chini_kom_kora'
  | 'malai_beshi'
  | 'half_half'
  | 'sanoar_special';

export interface TeaOrderPreset {
  id: TeaOrderId;
  labelBn: string;
  liquorMin: number;
  liquorMax: number;
  totalMin: number;
  totalMax: number;
}

export const TEA_ORDERS: readonly TeaOrderPreset[] = [
  {
    id: 'chini_kom_kora',
    labelBn: 'কড়া লিকার, চিনি কম',
    liquorMin: 0.48,
    liquorMax: 0.62,
    totalMin: 0.78,
    totalMax: 0.91,
  },
  {
    id: 'malai_beshi',
    labelBn: 'মালাই-দুধ বেশি দিন মামা!',
    liquorMin: 0.34,
    liquorMax: 0.48,
    totalMin: 0.80,
    totalMax: 0.93,
  },
  {
    id: 'half_half',
    labelBn: 'হাফ লিকার, হাফ দুধ চা',
    liquorMin: 0.42,
    liquorMax: 0.56,
    totalMin: 0.79,
    totalMax: 0.92,
  },
  {
    id: 'sanoar_special',
    labelBn: 'সানোয়ার স্পেশাল মালাই চা',
    liquorMin: 0.38,
    liquorMax: 0.52,
    totalMin: 0.76,
    totalMax: 0.90,
  },
];

export type TeaPourStage =
  | 'pour_liquor'
  | 'swap_vessel'
  | 'pour_milk'
  | 'stir_malai'
  | 'resetting_cup'
  | 'served';

export interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
  color: string;
}

export interface SteamPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
}

export interface TeaPourState {
  order: TeaOrderPreset;
  stage: TeaPourStage;
  liquorFill: number;
  milkFill: number;
  tiltDeg: number;
  tiltVel: number;
  settleMs: number;
  stageTimerMs: number;
  elapsedMs: number;
  lastSplashEventMs: number;
  spillCount: number;
  spillDrops: SplashDrop[];
  steamPuffs: SteamPuff[];
  puddleAmount: number;
  waveAmp: number;
  wavePhase: number;
  stirClinks: number;
  lastStirSide: 'left' | 'right' | null;
  blendRatio: number;
  spoonX: number;
  activeFlowRate: number;
  isSplashing: boolean;
}

export type TeaSimEvent =
  | { type: 'over_tilt_splash' }
  | { type: 'liquor_locked' }
  | { type: 'milk_locked' }
  | { type: 'cup_overflowed'; reason: 'liquor_overshoot' | 'total_overflow' }
  | { type: 'cup_reset_done' };

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

export function pickRandomTeaOrder(
  lastId?: string,
  rng: () => number = Math.random,
): TeaOrderPreset {
  const pool = lastId ? TEA_ORDERS.filter((o) => o.id !== lastId) : TEA_ORDERS;
  const list = pool.length > 0 ? pool : TEA_ORDERS;
  const idx = Math.floor(clamp(rng(), 0, 0.999999) * list.length);
  return list[idx];
}

export function createInitialTeaState(order: TeaOrderPreset): TeaPourState {
  return {
    order,
    stage: 'pour_liquor',
    liquorFill: 0,
    milkFill: 0,
    tiltDeg: 0,
    tiltVel: 0,
    settleMs: 0,
    stageTimerMs: 0,
    elapsedMs: 0,
    lastSplashEventMs: -10_000,
    spillCount: 0,
    spillDrops: [],
    steamPuffs: [],
    puddleAmount: 0,
    waveAmp: 0,
    wavePhase: 0,
    stirClinks: 0,
    lastStirSide: null,
    blendRatio: 0,
    spoonX: 0,
    activeFlowRate: 0,
    isSplashing: false,
  };
}

export function stepTeaPourSimulation(
  state: TeaPourState,
  dtSec: number,
  isHoldingPour: boolean,
  rng: () => number = Math.random,
): TeaSimEvent[] {
  const events: TeaSimEvent[] = [];
  if (!Number.isFinite(dtSec) || dtSec <= 0) return events;

  const dt = Math.min(dtSec, 0.05);
  state.elapsedMs += dt * 1000;
  state.wavePhase += dt * 11;
  state.waveAmp *= Math.pow(0.18, dt);

  state.activeFlowRate = 0;
  state.isSplashing = false;

  if (state.stage === 'swap_vessel') {
    state.stageTimerMs += dt * 1000;
    state.tiltDeg = Math.max(0, state.tiltDeg - 180 * dt);
    if (state.stageTimerMs >= SWAP_VESSEL_MS) {
      state.stage = 'pour_milk';
      state.stageTimerMs = 0;
      state.tiltDeg = 0;
      state.tiltVel = 0;
      state.settleMs = 0;
    }
  } else if (state.stage === 'resetting_cup') {
    state.stageTimerMs += dt * 1000;
    state.tiltDeg = Math.max(0, state.tiltDeg - 200 * dt);
    if (state.stageTimerMs >= RESET_CUP_MS) {
      state.stage = 'pour_liquor';
      state.stageTimerMs = 0;
      state.liquorFill = 0;
      state.milkFill = 0;
      state.waveAmp = 0;
      state.tiltDeg = 0;
      state.tiltVel = 0;
      state.settleMs = 0;
      state.blendRatio = 0;
      state.stirClinks = 0;
      state.lastStirSide = null;
      events.push({ type: 'cup_reset_done' });
    }
  } else if (state.stage === 'pour_liquor' || state.stage === 'pour_milk') {
    // Spring inertia vessel tilt
    const accel = isHoldingPour ? TILT_ACCEL_HOLD : TILT_ACCEL_RELEASE;
    state.tiltVel += accel * dt;
    state.tiltVel *= Math.pow(0.28, dt);
    state.tiltDeg += state.tiltVel * dt;

    if (state.tiltDeg <= 0) {
      state.tiltDeg = 0;
      if (state.tiltVel < 0) state.tiltVel = 0;
    } else if (state.tiltDeg >= MAX_TILT_DEG) {
      state.tiltDeg = MAX_TILT_DEG;
      if (state.tiltVel > 0) state.tiltVel = 0;
    }

    const isMilk = state.stage === 'pour_milk';

    if (state.tiltDeg > POUR_THRESHOLD_DEG) {
      const pourIntensity = clamp((state.tiltDeg - POUR_THRESHOLD_DEG) / 36, 0, 1.45);
      const isSplashing = state.tiltDeg > SPLASH_THRESHOLD_DEG;
      const baseRate = isMilk ? MILK_BASE_RATE : LIQUOR_BASE_RATE;
      const flowRate = baseRate * pourIntensity * (isSplashing ? 1.55 : 1.0);

      state.activeFlowRate = flowRate;
      state.isSplashing = isSplashing;
      state.settleMs = 0;

      if (isMilk) {
        state.milkFill += flowRate * dt;
      } else {
        state.liquorFill += flowRate * dt;
      }

      state.waveAmp = Math.min(isSplashing ? 7.5 : 3.2, state.waveAmp + dt * (isSplashing ? 22 : 8));

      if (isSplashing) {
        state.puddleAmount = Math.min(1, state.puddleAmount + dt * 0.25);
        if (state.spillDrops.length < 30 && rng() < 0.65) {
          const side = rng() > 0.5 ? 1 : -1;
          state.spillDrops.push({
            x: CUP_X + side * (CUP_TOP_W * 0.45),
            y: COUNTER_Y - CUP_HEIGHT + 6,
            vx: side * (55 + rng() * 65),
            vy: -75 - rng() * 65,
            r: 2.5 + rng() * 2.2,
            age: 0,
            life: 0.55 + rng() * 0.25,
            color: isMilk ? '#f5dfb8' : '#b83c18',
          });
        }
        if (state.elapsedMs - state.lastSplashEventMs >= 600) {
          state.lastSplashEventMs = state.elapsedMs;
          state.spillCount += 1;
          events.push({ type: 'over_tilt_splash' });
        }
      }
    }

    const totalFill = state.liquorFill + state.milkFill;

    // Overflow / gross overshoot recovery (zero soft-locks)
    if (
      state.stage === 'pour_liquor' &&
      state.liquorFill > state.order.liquorMax + 0.08
    ) {
      state.stage = 'resetting_cup';
      state.stageTimerMs = 0;
      state.puddleAmount = Math.min(1, state.puddleAmount + 0.35);
      events.push({ type: 'cup_overflowed', reason: 'liquor_overshoot' });
    } else if (totalFill > 0.97) {
      state.stage = 'resetting_cup';
      state.stageTimerMs = 0;
      state.puddleAmount = Math.min(1, state.puddleAmount + 0.45);
      events.push({ type: 'cup_overflowed', reason: 'total_overflow' });
    } else if (state.tiltDeg < 18) {
      // Check settlement inside active green band
      if (
        state.stage === 'pour_liquor' &&
        state.liquorFill >= state.order.liquorMin &&
        state.liquorFill <= state.order.liquorMax
      ) {
        state.settleMs += dt * 1000;
        if (state.settleMs >= LIQUOR_SETTLE_MS) {
          state.settleMs = 0;
          state.stageTimerMs = 0;
          state.stage = 'swap_vessel';
          events.push({ type: 'liquor_locked' });
        }
      } else if (
        state.stage === 'pour_milk' &&
        totalFill >= state.order.totalMin &&
        totalFill <= state.order.totalMax
      ) {
        state.settleMs += dt * 1000;
        if (state.settleMs >= MILK_SETTLE_MS) {
          state.settleMs = 0;
          state.stageTimerMs = 0;
          state.stage = 'stir_malai';
          events.push({ type: 'milk_locked' });
        }
      } else {
        state.settleMs = 0;
      }
    } else {
      state.settleMs = 0;
    }
  }

  // Spawn rising steam puffs from hot tea liquor / served Malai Cha
  const totalFill = state.liquorFill + state.milkFill;
  if (totalFill > 0.15 && state.steamPuffs.length < 18 && rng() < (state.stage === 'served' ? 0.25 : 0.14)) {
    const surfaceY = COUNTER_Y - Math.min(1, totalFill) * (CUP_HEIGHT - 10);
    state.steamPuffs.push({
      x: CUP_X + (rng() - 0.5) * (CUP_TOP_W * 0.5),
      y: surfaceY - 4,
      vx: (rng() - 0.5) * 14,
      vy: -24 - rng() * 18,
      r: 5 + rng() * 5,
      age: 0,
      life: 1.1 + rng() * 0.6,
    });
  }

  // Step splash droplets
  for (let i = state.spillDrops.length - 1; i >= 0; i--) {
    const d = state.spillDrops[i];
    d.age += dt;
    if (d.age >= d.life) {
      state.spillDrops.splice(i, 1);
      continue;
    }
    d.vy += 420 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    if (d.y > COUNTER_Y - 2) {
      d.y = COUNTER_Y - 2;
      d.vy *= -0.25;
      d.vx *= 0.6;
    }
  }

  // Step rising steam puffs
  for (let i = state.steamPuffs.length - 1; i >= 0; i--) {
    const p = state.steamPuffs[i];
    p.age += dt;
    if (p.age >= p.life) {
      state.steamPuffs.splice(i, 1);
      continue;
    }
    p.x += (p.vx + Math.sin(state.elapsedMs * 0.004 + p.r) * 8) * dt;
    p.y += p.vy * dt;
    p.r += 8 * dt;
  }

  return events;
}

export function applySpoonStirInput(
  state: TeaPourState,
  normalizedX: number,
): { clinked: boolean; completed: boolean } {
  if (state.stage !== 'stir_malai') {
    return { clinked: false, completed: false };
  }

  state.spoonX = clamp(normalizedX, -1, 1);
  let clinked = false;

  if (state.spoonX <= -0.62 && state.lastStirSide !== 'left') {
    state.lastStirSide = 'left';
    state.stirClinks += 1;
    clinked = true;
  } else if (state.spoonX >= 0.62 && state.lastStirSide !== 'right') {
    state.lastStirSide = 'right';
    state.stirClinks += 1;
    clinked = true;
  }

  if (clinked) {
    state.blendRatio = Math.min(1, state.stirClinks / STIR_TARGET_CLINKS);
    state.waveAmp = Math.min(6, state.waveAmp + 2.8);
    if (state.stirClinks >= STIR_TARGET_CLINKS) {
      state.stage = 'served';
      state.blendRatio = 1;
      return { clinked: true, completed: true };
    }
  }

  return { clinked, completed: false };
}
