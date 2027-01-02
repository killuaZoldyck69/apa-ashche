export const SCENE_W = 540;
export const SCENE_H = 330;

export const PAN_TOP_Y = 128;
export const PAN_UNDERSIDE_Y = 148;
export const PAN_LEFT_X = 78;
export const PAN_RIGHT_X = 306;

export const CHASSIS_RECT = { x: 96, y: 212, w: 192, h: 90 } as const;
export const TARE_BTN_RECT = { x: 224, y: 242, w: 52, h: 36 } as const;

export const TRASH_BIN_RECT = { x: 392, y: 184, w: 118, h: 120 } as const;
export const TRASH_DROP_RECT = { x: 378, y: 162, w: 146, h: 148 } as const;

export const ANCHOR_SLOTS = [132, 194, 254] as const;
export const ANCHOR_Y = 158;

export const BASE_WEIGHT_G = 1000;
export const RESIDUAL_TARE_DRIFT_G = 8;

export const BREAKAWAY_DIST_PX = 112;
export const RECAPTURE_RADIUS_PX = 148;
export const FREE_RECAPTURE_DIST_PX = 54;
export const TUG_RESISTANCE_RATIO = 0.44;
export const SNAP_BACK_ACCEL_PX_S2 = 3800;
export const BIN_GRAVITY_PX_S2 = 1150;
export const BIN_BOTTOM_Y = 268;
export const TARGET_MAGNET_COUNT = 3;

export type MagnetShape = 'horseshoe' | 'bar' | 'neodymium_disc';
export type MagnetStatus =
  | 'stuck'
  | 'prying'
  | 'free_held'
  | 'snapping_back'
  | 'falling_to_bin'
  | 'confiscated';
export type ScaleStage = 'prying_magnets' | 'ready_to_tare' | 'calibrated';

export interface ScaleMagnet {
  id: string;
  shape: MagnetShape;
  labelBn: string;
  cheatGrams: number;
  anchorX: number;
  anchorY: number;
  pullStrength: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angleRad: number;
  status: MagnetStatus;
  strain: number;
  binRestOffsetX: number;
}

export interface MagnetSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  ageSec: number;
  maxAgeSec: number;
}

export type ScaleEvent =
  | { type: 'magnet_broken_free'; magnet: ScaleMagnet }
  | { type: 'magnet_snapped_back'; magnet: ScaleMagnet }
  | { type: 'magnet_confiscated'; magnet: ScaleMagnet; removedCount: number }
  | { type: 'all_magnets_removed' }
  | { type: 'scale_calibrated' }
  | { type: 'noop' };

export interface ScaleMagnetState {
  stage: ScaleStage;
  magnets: ScaleMagnet[];
  displayedGrams: number;
  panBounceY: number;
  panBounceVy: number;
  snapBackCount: number;
  removedCount: number;
  sparks: MagnetSpark[];
  shakeMs: number;
  elapsedSec: number;
  completed: boolean;
}

interface MagnetTemplate {
  id: string;
  shape: MagnetShape;
  labelBn: string;
  cheatGrams: number;
  pullStrength: number;
}

const MAGNET_TEMPLATES: readonly MagnetTemplate[] = [
  {
    id: 'mag_horseshoe',
    shape: 'horseshoe',
    labelBn: 'হর্স-শু চুম্বক',
    cheatGrams: 150,
    pullStrength: 1.25,
  },
  {
    id: 'mag_bar',
    shape: 'bar',
    labelBn: 'হেভি বার চুম্বক',
    cheatGrams: 120,
    pullStrength: 1.1,
  },
  {
    id: 'mag_disc',
    shape: 'neodymium_disc',
    labelBn: 'নিওডিমিয়াম ডিস্ক',
    cheatGrams: 80,
    pullStrength: 1.0,
  },
];

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function spawnSparks(
  state: ScaleMagnetState,
  x: number,
  y: number,
  count: number,
  colors: readonly string[],
  rng: () => number,
): void {
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const speed = 55 + rng() * 145;
    state.sparks.push({
      x,
      y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 25,
      r: 1.8 + rng() * 2.4,
      color: colors[i % colors.length],
      ageSec: 0,
      maxAgeSec: 0.28 + rng() * 0.26,
    });
  }
}

export function createInitialScaleState(
  rng: () => number = Math.random,
): ScaleMagnetState {
  const shuffled = shuffleArray([...MAGNET_TEMPLATES], rng);
  const binOffsets = [-24, 0, 24];

  const magnets: ScaleMagnet[] = shuffled.map((tpl, idx) => {
    const anchorX = ANCHOR_SLOTS[idx];
    return {
      id: tpl.id,
      shape: tpl.shape,
      labelBn: tpl.labelBn,
      cheatGrams: tpl.cheatGrams,
      anchorX,
      anchorY: ANCHOR_Y,
      pullStrength: tpl.pullStrength,
      x: anchorX,
      y: ANCHOR_Y,
      vx: 0,
      vy: 0,
      angleRad: 0,
      status: 'stuck',
      strain: 0,
      binRestOffsetX: binOffsets[idx],
    };
  });

  return {
    stage: 'prying_magnets',
    magnets,
    displayedGrams: BASE_WEIGHT_G + 350, // exact 1350 g on frame 1
    panBounceY: 0,
    panBounceVy: 0,
    snapBackCount: 0,
    removedCount: 0,
    sparks: [],
    shakeMs: 0,
    elapsedSec: 0,
    completed: false,
  };
}

export function computeDisplayedGrams(
  state: ScaleMagnetState,
  rng?: () => number,
): number {
  if (state.stage === 'calibrated') {
    return BASE_WEIGHT_G;
  }

  let total = BASE_WEIGHT_G;
  let anyPrying = false;

  for (const m of state.magnets) {
    if (m.status === 'stuck') {
      total += m.cheatGrams;
    } else if (m.status === 'snapping_back') {
      const dist = Math.hypot(m.x - m.anchorX, m.y - m.anchorY);
      const proximity = 1 - clamp(dist / RECAPTURE_RADIUS_PX, 0, 1);
      total += m.cheatGrams * proximity;
    } else if (m.status === 'prying') {
      anyPrying = true;
      total += m.cheatGrams * (1 - m.strain * 0.45);
    }
  }

  if (state.stage === 'ready_to_tare') {
    total += RESIDUAL_TARE_DRIFT_G;
  } else if (anyPrying && rng) {
    total += (rng() * 2 - 1) * 6;
  }

  return Math.max(BASE_WEIGHT_G, Math.round(total));
}

export function hitTestMagnet(
  state: ScaleMagnetState,
  px: number,
  py: number,
  radius = 30,
): string | null {
  let bestId: string | null = null;
  let bestDist = radius;
  for (const m of state.magnets) {
    if (m.status !== 'stuck') continue;
    const d = Math.hypot(m.x - px, m.y - py);
    if (d <= bestDist) {
      bestDist = d;
      bestId = m.id;
    }
  }
  return bestId;
}

export function hitTestTareButton(px: number, py: number): boolean {
  return (
    px >= TARE_BTN_RECT.x &&
    px <= TARE_BTN_RECT.x + TARE_BTN_RECT.w &&
    py >= TARE_BTN_RECT.y &&
    py <= TARE_BTN_RECT.y + TARE_BTN_RECT.h
  );
}

export function beginPryMagnet(
  state: ScaleMagnetState,
  magnetId: string,
): ScaleMagnet | null {
  const magnet = state.magnets.find((m) => m.id === magnetId);
  if (!magnet || magnet.status !== 'stuck') return null;
  magnet.status = 'prying';
  magnet.vx = 0;
  magnet.vy = 0;
  magnet.strain = 0;
  return magnet;
}

export function stepScaleSimulation(
  state: ScaleMagnetState,
  dtSec: number,
  pointer: { active: boolean; x: number; y: number },
  rng: () => number = Math.random,
): ScaleEvent[] {
  const dt = clamp(dtSec, 0, 0.033);
  if (dt <= 0) return [];

  const events: ScaleEvent[] = [];
  state.elapsedSec += dt;

  for (const m of state.magnets) {
    if (m.status === 'prying') {
      const dx = pointer.x - m.anchorX;
      const dy = pointer.y - m.anchorY;
      const pullDist = Math.hypot(dx, dy);

      const dirX = pullDist > 0.001 ? dx / pullDist : 0;
      const dirY = pullDist > 0.001 ? dy / pullDist : 1;

      const progress = clamp(pullDist / (BREAKAWAY_DIST_PX * 1.45), 0, 1);
      const resist = TUG_RESISTANCE_RATIO * (1 - progress) * m.pullStrength;
      const effectiveDist = pullDist * Math.max(0.2, 1 - resist);

      const prevStrain = m.strain;
      m.strain = clamp(effectiveDist / BREAKAWAY_DIST_PX, 0, 1);

      // Slight high-frequency magnetic vibration when strain > 0.55
      const vibAmp = m.strain > 0.55 ? (m.strain - 0.55) * 6.5 : 0;
      const vibX = vibAmp * (rng() * 2 - 1);
      const vibY = vibAmp * (rng() * 2 - 1);

      m.x = m.anchorX + dirX * effectiveDist + vibX;
      m.y = m.anchorY + dirY * effectiveDist + vibY;
      m.angleRad = clamp(dx * 0.003, -0.35, 0.35);

      // Check breakaway threshold (either effectiveDist crosses BREAKAWAY_DIST_PX or cursor exceeds 1.38x)
      if (
        effectiveDist >= BREAKAWAY_DIST_PX ||
        (prevStrain > 0.7 && pullDist >= BREAKAWAY_DIST_PX * 1.38)
      ) {
        m.status = 'free_held';
        m.strain = 0;
        m.x = clamp(pointer.x, 24, SCENE_W - 24);
        m.y = clamp(pointer.y, 24, SCENE_H - 24);
        state.panBounceVy -= 42;
        spawnSparks(
          state,
          m.anchorX,
          m.anchorY,
          10,
          ['#22d3ee', '#fef08a', '#f59e0b'],
          rng,
        );
        events.push({ type: 'magnet_broken_free', magnet: m });
      }
    } else if (m.status === 'free_held') {
      const targetX = clamp(pointer.x, 24, SCENE_W - 24);
      const targetY = clamp(pointer.y, 24, SCENE_H - 24);
      const alpha = 1 - Math.exp(-30 * dt);
      m.x += (targetX - m.x) * alpha;
      m.y += (targetY - m.y) * alpha;
      m.angleRad *= Math.pow(0.05, dt);

      // Accidental drag straight back into magnetic capture field
      const dist = Math.hypot(m.x - m.anchorX, m.y - m.anchorY);
      if (dist < FREE_RECAPTURE_DIST_PX) {
        m.status = 'snapping_back';
        m.vx = 0;
        m.vy = 0;
      }
    } else if (m.status === 'snapping_back') {
      const dx = m.anchorX - m.x;
      const dy = m.anchorY - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 10) {
        // CLANG!
        m.x = m.anchorX;
        m.y = m.anchorY;
        m.vx = 0;
        m.vy = 0;
        m.angleRad = 0;
        m.strain = 0;
        m.status = 'stuck';
        state.snapBackCount += 1;
        state.shakeMs = 170;
        state.panBounceVy = -145;
        spawnSparks(
          state,
          m.anchorX,
          m.anchorY,
          12,
          ['#fef08a', '#fb923c', '#e2e8f0'],
          rng,
        );
        events.push({ type: 'magnet_snapped_back', magnet: m });
      } else {
        const ax = (dx / dist) * SNAP_BACK_ACCEL_PX_S2;
        const ay = (dy / dist) * SNAP_BACK_ACCEL_PX_S2;
        m.vx = (m.vx + ax * dt) * 0.99;
        m.vy = (m.vy + ay * dt) * 0.99;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.angleRad *= 0.85;
      }
    } else if (m.status === 'falling_to_bin') {
      m.vy += BIN_GRAVITY_PX_S2 * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      // Guide horizontally into bucket interior
      const binCenterX =
        TRASH_BIN_RECT.x + TRASH_BIN_RECT.w / 2 + m.binRestOffsetX;
      m.x += (binCenterX - m.x) * (1 - Math.exp(-8 * dt));
      m.angleRad += dt * 3.2;

      if (m.y >= BIN_BOTTOM_Y) {
        m.y = BIN_BOTTOM_Y;
        m.x = binCenterX;
        m.vx = 0;
        m.vy = 0;
        m.status = 'confiscated';
        state.removedCount += 1;
        events.push({
          type: 'magnet_confiscated',
          magnet: m,
          removedCount: state.removedCount,
        });

        if (state.removedCount >= TARGET_MAGNET_COUNT) {
          state.stage = 'ready_to_tare';
          events.push({ type: 'all_magnets_removed' });
        }
      }
    }
  }

  // Harmonic spring on weighing pan
  const springK = 180;
  const damping = 14;
  state.panBounceVy +=
    (-springK * state.panBounceY - damping * state.panBounceVy) * dt;
  state.panBounceY += state.panBounceVy * dt;
  if (Math.abs(state.panBounceY) < 0.05 && Math.abs(state.panBounceVy) < 0.5) {
    state.panBounceY = 0;
    state.panBounceVy = 0;
  }

  // Decay desk micro-shake
  if (state.shakeMs > 0) {
    state.shakeMs = Math.max(0, state.shakeMs - dt * 1000);
  }

  // Advance sparks
  for (let i = state.sparks.length - 1; i >= 0; i--) {
    const s = state.sparks[i];
    s.ageSec += dt;
    if (s.ageSec >= s.maxAgeSec) {
      state.sparks.splice(i, 1);
      continue;
    }
    s.vy += 320 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }

  state.displayedGrams = computeDisplayedGrams(state, rng);
  return events;
}

export function releaseHeldMagnet(
  state: ScaleMagnetState,
  magnetId: string,
  releaseVx = 0,
  releaseVy = 0,
): void {
  const m = state.magnets.find((item) => item.id === magnetId);
  if (!m) return;

  if (m.status === 'prying') {
    m.status = 'snapping_back';
    m.strain = 0;
    m.vx = 0;
    m.vy = 0;
    return;
  }

  if (m.status === 'free_held') {
    const projX = m.x + releaseVx * 0.09;
    const projY = m.y + releaseVy * 0.09;
    const inTrash =
      projX >= TRASH_DROP_RECT.x &&
      projX <= TRASH_DROP_RECT.x + TRASH_DROP_RECT.w &&
      projY >= TRASH_DROP_RECT.y &&
      projY <= TRASH_DROP_RECT.y + TRASH_DROP_RECT.h;

    if (inTrash) {
      m.status = 'falling_to_bin';
      m.vx = clamp(releaseVx * 0.25, -180, 180);
      m.vy = clamp(releaseVy * 0.25, -220, 120);
    } else {
      m.status = 'snapping_back';
      m.vx = 0;
      m.vy = 0;
    }
  }
}

export function pressTareButton(state: ScaleMagnetState): ScaleEvent {
  if (state.stage !== 'ready_to_tare' || state.completed) {
    return { type: 'noop' };
  }
  state.stage = 'calibrated';
  state.displayedGrams = BASE_WEIGHT_G;
  state.completed = true;
  state.panBounceVy = 28;
  return { type: 'scale_calibrated' };
}
