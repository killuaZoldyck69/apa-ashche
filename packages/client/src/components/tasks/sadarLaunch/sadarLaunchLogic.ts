export const SCENE_W = 540;
export const SCENE_H = 330;

export const WATER_Y = 236;
export const DOCK_RECT = {
  x: 10,
  y: 196,
  w: 152,
  h: 112,
} as const;
export const DOCK_DROP_MAX_X = 166;
export const DOCK_SURFACE_Y = 198;

export const LAUNCH_CENTER_X = 356;
export const LAUNCH_BASE_Y = 224;
export const LAUNCH_HULL_W = 248;
export const ROOF_LOCAL_Y = -74;
export const ROOF_HALF_SPAN = 96;

export const SAFE_WEIGHT_KG = 420;
export const SAFE_TILT_DEG = 4.5;
export const HOLD_STABLE_MS = 650;
export const RETURNING_WET_MS = 520;
export const MAX_THROW_SPEED = 920;

export type CargoKind =
  | 'rice_sack'
  | 'onion_sack'
  | 'oil_drum'
  | 'eid_trunk'
  | 'mango_crate';

export type CargoStatus =
  | 'on_roof'
  | 'grabbed'
  | 'airborne'
  | 'on_dock'
  | 'returning_wet';

export interface LaunchCargoItem {
  id: string;
  kind: CargoKind;
  labelBn: string;
  weightKg: number;
  w: number;
  h: number;
  localX: number;
  localY: number;
  homeLocalX: number;
  homeLocalY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angleRad: number;
  angVel: number;
  status: CargoStatus;
  dockSlotIndex?: number;
  returnTimerMs?: number;
  returnStartX?: number;
  returnStartY?: number;
}

export interface LaunchPreset {
  id: string;
  nameBn: string;
  cargo: LaunchCargoItem[];
}

export interface WaterSplash {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
}

export interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
}

export interface HullEquilibrium {
  totalWeightKg: number;
  netTorque: number;
  targetDraftPx: number;
  targetTiltRad: number;
  staticTiltDeg: number;
  isWeightSafe: boolean;
  isTiltSafe: boolean;
}

export interface SadarLaunchState {
  preset: LaunchPreset;
  cargo: LaunchCargoItem[];
  hullX: number;
  hullY: number;
  hullVy: number;
  hullTiltRad: number;
  hullTiltVel: number;
  wavePhase: number;
  stableHoldMs: number;
  dockedCount: number;
  riverSplashCount: number;
  splashes: WaterSplash[];
  dustPuffs: DustPuff[];
  completed: boolean;
}

export type LaunchEvent =
  | { type: 'landed_on_dock'; item: LaunchCargoItem }
  | { type: 'placed_on_roof'; item: LaunchCargoItem }
  | { type: 'river_splash'; item: LaunchCargoItem }
  | { type: 'launch_cleared' };

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

function makeCargo(
  id: string,
  kind: CargoKind,
  labelBn: string,
  weightKg: number,
  w: number,
  h: number,
  localX: number,
  localY: number,
): LaunchCargoItem {
  return {
    id,
    kind,
    labelBn,
    weightKg,
    w,
    h,
    localX,
    localY,
    homeLocalX: localX,
    homeLocalY: localY,
    x: LAUNCH_CENTER_X + localX,
    y: LAUNCH_BASE_Y + ROOF_LOCAL_Y + localY,
    vx: 0,
    vy: 0,
    angleRad: 0,
    angVel: 0,
    status: 'on_roof',
  };
}

export const LAUNCH_PRESETS: readonly LaunchPreset[] = [
  {
    id: 'mv_sundarban',
    nameBn: 'এমভি সুন্দরবন-১৪',
    cargo: [
      makeCargo('s1', 'rice_sack', 'চালের বস্তা', 120, 42, 30, -56, -15),
      makeCargo('s2', 'onion_sack', 'পেঁয়াজের বস্তা', 115, 42, 30, -6, -15),
      makeCargo('s3', 'oil_drum', 'তেলের ড্রাম', 165, 38, 36, 40, -18),
      makeCargo('s4', 'oil_drum', 'তেলের ড্রাম', 160, 38, 36, 80, -18),
      makeCargo('s5', 'onion_sack', 'পেঁয়াজের বস্তা', 115, 42, 28, 38, -50),
      makeCargo('s6', 'mango_crate', 'আমের খাঁচা', 125, 44, 30, 74, -50),
      makeCargo('s7', 'eid_trunk', 'ঈদের ট্রাঙ্ক', 135, 46, 30, 8, -45),
    ],
  },
  {
    id: 'mv_suravi',
    nameBn: 'এমভি সুরভী-৯',
    cargo: [
      makeCargo('u1', 'oil_drum', 'তেলের ড্রাম', 165, 38, 36, -80, -18),
      makeCargo('u2', 'rice_sack', 'চালের বস্তা', 140, 44, 30, -40, -15),
      makeCargo('u3', 'eid_trunk', 'ঈদের ট্রাঙ্ক', 150, 48, 30, -58, -45),
      makeCargo('u4', 'onion_sack', 'পেঁয়াজের বস্তা', 125, 42, 30, 4, -15),
      makeCargo('u5', 'mango_crate', 'আমের খাঁচা', 115, 42, 30, -18, -45),
      makeCargo('u6', 'rice_sack', 'চালের বস্তা', 125, 42, 30, 50, -15),
      makeCargo('u7', 'onion_sack', 'পেঁয়াজের বস্তা', 110, 42, 28, -76, -50),
    ],
  },
  {
    id: 'mv_parabat',
    nameBn: 'এমভি পারাবত-১২',
    cargo: [
      makeCargo('p1', 'rice_sack', 'চালের বস্তা', 115, 42, 30, -64, -15),
      makeCargo('p2', 'mango_crate', 'আমের খাঁচা', 130, 44, 30, 12, -15),
      makeCargo('p3', 'mango_crate', 'আমের খাঁচা', 145, 44, 30, 56, -15),
      makeCargo('p4', 'oil_drum', 'তেলের ড্রাম', 160, 38, 36, 82, -18),
      makeCargo('p5', 'onion_sack', 'পেঁয়াজের বস্তা', 120, 42, 28, 36, -46),
      makeCargo('p6', 'eid_trunk', 'ঈদের ট্রাঙ্ক', 140, 46, 30, 72, -48),
      makeCargo('p7', 'rice_sack', 'চালের বস্তা', 125, 42, 28, -6, -44),
    ],
  },
  {
    id: 'mv_kirtonkhola',
    nameBn: 'এমভি কীর্তনখোলা-১০',
    cargo: [
      makeCargo('k1', 'eid_trunk', 'ঈদের ট্রাঙ্ক', 120, 44, 30, -48, -15),
      makeCargo('k2', 'rice_sack', 'চালের বস্তা', 115, 42, 30, -4, -15),
      makeCargo('k3', 'oil_drum', 'তেলের ড্রাম', 170, 38, 36, 44, -18),
      makeCargo('k4', 'oil_drum', 'তেলের ড্রাম', 170, 38, 36, 82, -18),
      makeCargo('k5', 'onion_sack', 'পেঁয়াজের বস্তা', 115, 42, 28, 60, -50),
      makeCargo('k6', 'mango_crate', 'আমের খাঁচা', 125, 44, 28, 22, -46),
      makeCargo('k7', 'rice_sack', 'চালের বস্তা', 120, 42, 28, -28, -44),
    ],
  },
];

export function pickRandomLaunchPreset(
  lastId?: string,
  rng: () => number = Math.random,
): LaunchPreset {
  const pool = lastId ? LAUNCH_PRESETS.filter((p) => p.id !== lastId) : LAUNCH_PRESETS;
  const list = pool.length > 0 ? pool : LAUNCH_PRESETS;
  const idx = Math.floor(clamp(rng(), 0, 0.999999) * list.length);
  const chosen = list[idx];
  return {
    id: chosen.id,
    nameBn: chosen.nameBn,
    cargo: chosen.cargo.map((c) => ({ ...c })),
  };
}

export function roofLocalToWorld(
  hullX: number,
  hullY: number,
  hullTiltRad: number,
  localX: number,
  localY: number,
): { x: number; y: number } {
  const ox = localX;
  const oy = ROOF_LOCAL_Y + localY;
  const cos = Math.cos(hullTiltRad);
  const sin = Math.sin(hullTiltRad);
  return {
    x: hullX + ox * cos - oy * sin,
    y: hullY + ox * sin + oy * cos,
  };
}

export function computeHullEquilibrium(
  cargo: readonly LaunchCargoItem[],
): HullEquilibrium {
  let totalWeightKg = 0;
  let netTorque = 0;

  for (const item of cargo) {
    if (item.status !== 'on_roof') continue;
    totalWeightKg += item.weightKg;
    netTorque += item.weightKg * (item.localX / ROOF_HALF_SPAN);
  }

  // Map 0..960kg smoothly to -10px (buoyant high) .. +28px (submerged danger)
  const weightRatio = clamp(totalWeightKg / 960, 0, 1.15);
  const targetDraftPx = -10 + weightRatio * 38;

  // Map torque to tilt rad clamped inside [-0.25, +0.25] (~±14.3 deg)
  const targetTiltRad = clamp(netTorque * 0.00068, -0.25, 0.25);
  const staticTiltDeg = (targetTiltRad * 180) / Math.PI;

  return {
    totalWeightKg,
    netTorque,
    targetDraftPx,
    targetTiltRad,
    staticTiltDeg,
    isWeightSafe: totalWeightKg <= SAFE_WEIGHT_KG,
    isTiltSafe: Math.abs(staticTiltDeg) <= SAFE_TILT_DEG,
  };
}

export function createInitialLaunchState(preset: LaunchPreset): SadarLaunchState {
  const cargo = preset.cargo.map((c) => ({ ...c }));
  const eq = computeHullEquilibrium(cargo);
  const hullY = LAUNCH_BASE_Y + eq.targetDraftPx;
  const hullTiltRad = eq.targetTiltRad;

  for (const item of cargo) {
    const pos = roofLocalToWorld(LAUNCH_CENTER_X, hullY, hullTiltRad, item.localX, item.localY);
    item.x = pos.x;
    item.y = pos.y;
    item.angleRad = hullTiltRad;
  }

  return {
    preset: { id: preset.id, nameBn: preset.nameBn, cargo: preset.cargo.map((c) => ({ ...c })) },
    cargo,
    hullX: LAUNCH_CENTER_X,
    hullY,
    hullVy: 0,
    hullTiltRad,
    hullTiltVel: 0,
    wavePhase: 0,
    stableHoldMs: 0,
    dockedCount: 0,
    riverSplashCount: 0,
    splashes: [],
    dustPuffs: [],
    completed: false,
  };
}

export function hitTestRoofCargo(
  state: SadarLaunchState,
  px: number,
  py: number,
): string | null {
  const pad = 8;
  for (let i = state.cargo.length - 1; i >= 0; i--) {
    const item = state.cargo[i];
    if (item.status !== 'on_roof') continue;
    if (
      Math.abs(px - item.x) <= item.w / 2 + pad &&
      Math.abs(py - item.y) <= item.h / 2 + pad
    ) {
      return item.id;
    }
  }
  return null;
}

export function releaseGrabbedCargo(
  state: SadarLaunchState,
  itemId: string,
  releaseVx: number,
  releaseVy: number,
): void {
  const item = state.cargo.find((c) => c.id === itemId);
  if (!item || item.status !== 'grabbed') return;

  const spd = Math.hypot(releaseVx, releaseVy);
  let vx = releaseVx;
  let vy = releaseVy;
  if (spd > MAX_THROW_SPEED) {
    const s = MAX_THROW_SPEED / spd;
    vx *= s;
    vy *= s;
  }

  // If gently released directly above pontoon, drop straight down neatly
  if (
    item.x <= DOCK_DROP_MAX_X &&
    item.y <= DOCK_SURFACE_Y + 12 &&
    Math.abs(vx) < 120
  ) {
    vx = 0;
    vy = Math.max(vy, 160);
  }

  item.vx = vx;
  item.vy = vy;
  item.angVel = clamp(vx * 0.008, -6, 6);
  item.status = 'airborne';
}

function getDockSlotPos(slotIndex: number): { x: number; y: number } {
  const col = slotIndex % 3;
  const row = Math.floor(slotIndex / 3);
  return {
    x: 42 + col * 42,
    y: DOCK_SURFACE_Y - 14 - row * 28,
  };
}

function spawnWaterSplash(state: SadarLaunchState, x: number, rng: () => number): void {
  for (let i = 0; i < 14; i++) {
    if (state.splashes.length > 50) break;
    state.splashes.push({
      x: x + (rng() - 0.5) * 20,
      y: WATER_Y,
      vx: (rng() - 0.5) * 150,
      vy: -90 - rng() * 145,
      r: 3 + rng() * 3.5,
      age: 0,
      life: 0.45 + rng() * 0.25,
    });
  }
}

function spawnDockDust(state: SadarLaunchState, x: number, y: number, rng: () => number): void {
  for (let i = 0; i < 7; i++) {
    if (state.dustPuffs.length > 35) break;
    state.dustPuffs.push({
      x: x + (rng() - 0.5) * 24,
      y: y + 6,
      vx: (rng() - 0.5) * 70,
      vy: -18 - rng() * 30,
      r: 4 + rng() * 4,
      age: 0,
      life: 0.36 + rng() * 0.2,
    });
  }
}

export function stepLaunchSimulation(
  state: SadarLaunchState,
  dtSec: number,
  rng: () => number = Math.random,
): LaunchEvent[] {
  const events: LaunchEvent[] = [];
  if (!Number.isFinite(dtSec) || dtSec <= 0) return events;

  const dt = Math.min(dtSec, 0.033);
  state.wavePhase += dt * 2.4;

  const eq = computeHullEquilibrium(state.cargo);

  // 2nd-order buoyancy & rotational spring-damper
  const targetY =
    LAUNCH_BASE_Y + eq.targetDraftPx + Math.sin(state.wavePhase) * 3.2;
  const targetTilt =
    eq.targetTiltRad + Math.sin(state.wavePhase * 0.85 + 0.7) * 0.022;

  const ay = (targetY - state.hullY) * 24 - state.hullVy * 5.4;
  state.hullVy += ay * dt;
  state.hullY += state.hullVy * dt;

  const at = (targetTilt - state.hullTiltRad) * 28 - state.hullTiltVel * 5.0;
  state.hullTiltVel += at * dt;
  state.hullTiltRad += state.hullTiltVel * dt;

  // Update cargo items
  let anyInTransition = false;
  for (const item of state.cargo) {
    if (item.status === 'on_roof') {
      const pos = roofLocalToWorld(
        state.hullX,
        state.hullY,
        state.hullTiltRad,
        item.localX,
        item.localY,
      );
      item.x = pos.x;
      item.y = pos.y;
      item.angleRad = state.hullTiltRad;
      continue;
    }

    if (item.status === 'grabbed') {
      anyInTransition = true;
      continue;
    }

    if (item.status === 'airborne') {
      anyInTransition = true;
      item.vy += 1080 * dt;
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.angleRad += item.angVel * dt;

      // Case A: Lands on Sadarghat Pontoon Dock
      if (item.x <= DOCK_DROP_MAX_X && item.y + item.h * 0.5 >= DOCK_SURFACE_Y) {
        item.status = 'on_dock';
        item.dockSlotIndex = state.dockedCount;
        const slot = getDockSlotPos(state.dockedCount);
        item.x = slot.x;
        item.y = slot.y;
        item.vx = 0;
        item.vy = 0;
        item.angleRad = 0;
        item.angVel = 0;
        state.dockedCount += 1;
        spawnDockDust(state, item.x, item.y, rng);
        events.push({ type: 'landed_on_dock', item });
        continue;
      }

      // Case B: Lands back onto the launch roof deck
      const roofWorldY = state.hullY + ROOF_LOCAL_Y - 12;
      const onDeckSpan = Math.abs(item.x - state.hullX) <= ROOF_HALF_SPAN + 10;
      if (item.vy > 0 && onDeckSpan && item.y + item.h * 0.5 >= roofWorldY - 8 && item.y < WATER_Y - 24) {
        item.status = 'on_roof';
        item.localX = clamp(item.x - state.hullX, -90, 90);
        item.localY = -16;
        item.vx = 0;
        item.vy = 0;
        item.angVel = 0;
        // Realistic hull downward bounce impulse & torque kick
        state.hullVy += 38;
        state.hullTiltVel += (item.localX / ROOF_HALF_SPAN) * 0.35;
        events.push({ type: 'placed_on_roof', item });
        continue;
      }

      // Case C: Falls into Buriganga River
      if (item.y >= WATER_Y + 6) {
        state.riverSplashCount += 1;
        spawnWaterSplash(state, item.x, rng);
        item.status = 'returning_wet';
        item.returnTimerMs = 0;
        item.returnStartX = item.x;
        item.returnStartY = WATER_Y;
        item.vx = 0;
        item.vy = 0;
        item.angVel = 0;
        events.push({ type: 'river_splash', item });
      }
      continue;
    }

    if (item.status === 'returning_wet') {
      anyInTransition = true;
      item.returnTimerMs = (item.returnTimerMs ?? 0) + dt * 1000;
      const t = Math.min(1, item.returnTimerMs / RETURNING_WET_MS);
      const dest = roofLocalToWorld(
        state.hullX,
        state.hullY,
        state.hullTiltRad,
        item.homeLocalX,
        item.homeLocalY,
      );
      const sx = item.returnStartX ?? dest.x;
      const sy = item.returnStartY ?? WATER_Y;
      item.x = sx + (dest.x - sx) * t;
      item.y = sy + (dest.y - sy) * t - Math.sin(t * Math.PI) * 58;
      item.angleRad = state.hullTiltRad * t;

      if (item.returnTimerMs >= RETURNING_WET_MS) {
        item.status = 'on_roof';
        item.localX = item.homeLocalX;
        item.localY = item.homeLocalY;
        item.x = dest.x;
        item.y = dest.y;
        item.angleRad = state.hullTiltRad;
      }
    }
  }

  // Step water splashes
  for (let i = state.splashes.length - 1; i >= 0; i--) {
    const sp = state.splashes[i];
    sp.age += dt;
    if (sp.age >= sp.life) {
      state.splashes.splice(i, 1);
      continue;
    }
    sp.vy += 460 * dt;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
  }

  // Step dock dust puffs
  for (let i = state.dustPuffs.length - 1; i >= 0; i--) {
    const dp = state.dustPuffs[i];
    dp.age += dt;
    if (dp.age >= dp.life) {
      state.dustPuffs.splice(i, 1);
      continue;
    }
    dp.x += dp.vx * dt;
    dp.y += dp.vy * dt;
    dp.r += 8 * dt;
  }

  // BIWTA clearance stability hold check
  if (!state.completed) {
    if (eq.isWeightSafe && eq.isTiltSafe && !anyInTransition) {
      state.stableHoldMs += dt * 1000;
      if (state.stableHoldMs >= HOLD_STABLE_MS) {
        state.stableHoldMs = HOLD_STABLE_MS;
        state.completed = true;
        events.push({ type: 'launch_cleared' });
      }
    } else {
      state.stableHoldMs = Math.max(0, state.stableHoldMs - dt * 1600);
    }
  }

  return events;
}
