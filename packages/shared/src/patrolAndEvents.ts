import { CORE_OFFSET_X, CORE_OFFSET_Y, type ZoneId } from './map.js';

export const PATROL_CONFIG = {
  DEPLOY_PANIC_THRESHOLD: 50,
  WITHDRAW_PANIC_THRESHOLD: 40,
  SPEED: 155,
  SWEEP_RADIUS: 135,
  HOLD_DURATION_MS: 8_000,
  HEAT_WINDOW_MS: 12_000,
  IMMUNITY_AFTER_RELEASE_MS: 10_000,
} as const;

export interface PatrolWaypoint {
  x: number;
  y: number;
}

/**
 * 22-point closed loop traversing all 6 Dhaka Ward 10 zones via exact
 * doorway midpoints, skirting Prajanma Chattar (Shahbagh), the Gol-Table
 * Plaza (Secretariat), and the wide L-shaped roads in Ward Office, Local Thana & Bus Stand.
 * shahbagh -> bus_stand -> karwan_bazar -> secretariat -> ward_office -> local_thana -> shahbagh
 */
function coreWp(x: number, y: number): PatrolWaypoint {
  return { x: x + CORE_OFFSET_X, y: y + CORE_OFFSET_Y };
}

export const PATROL_WAYPOINTS: readonly PatrolWaypoint[] = [
  coreWp(1200, 1024), // shahbagh north plaza
  coreWp(1296, 1048), // shahbagh NE roundabout arc
  coreWp(1600, 1120), // doorway: shahbagh <-> bus_stand
  coreWp(1658, 1120), // bus_stand west entry
  coreWp(1964, 1090), // bus_stand L-curve midpoint
  coreWp(1994, 804),  // bus_stand north exit
  coreWp(1994, 750),  // doorway: bus_stand <-> karwan_bazar
  coreWp(1994, 380),  // karwan_bazar
  coreWp(1600, 380),  // doorway: karwan_bazar <-> secretariat
  coreWp(1324, 316),  // secretariat east arc around Gol-Table
  coreWp(1200, 274),  // secretariat north avenue past South Plaza steps
  coreWp(1076, 316),  // secretariat west arc around Gol-Table
  coreWp(800, 380),   // doorway: secretariat <-> ward_office
  coreWp(742, 380),   // ward_office east entry
  coreWp(436, 410),   // ward_office L-curve midpoint
  coreWp(406, 696),   // ward_office south exit
  coreWp(406, 750),   // doorway: ward_office <-> local_thana
  coreWp(406, 804),   // local_thana north road entry
  coreWp(428, 1070),  // local_thana L-curve midpoint
  coreWp(742, 1120),  // local_thana east approach
  coreWp(800, 1120),  // doorway: local_thana <-> shahbagh
  coreWp(1104, 1048), // shahbagh NW roundabout arc
] as const;

export type BazaarEventKind = 'lpg_shortage' | 'fuel_hike' | 'tcb_subsidy_drop';

export const ALL_BAZAAR_EVENTS: readonly BazaarEventKind[] = [
  'lpg_shortage',
  'fuel_hike',
  'tcb_subsidy_drop',
] as const;

export interface BazaarEventMeta {
  kind: BazaarEventKind;
  label: string;
  banglaLabel: string;
  zoneId: ZoneId;
  interactableId: string;
  actionLabel: string;
  initialInflationDelta: number;
  stabilizeInflationDelta: number;
  stabilizePanicDelta: number;
  expirePanicDelta: number;
  rewardTk: number;
}

export const BAZAAR_EVENTS: Record<BazaarEventKind, BazaarEventMeta> = {
  lpg_shortage: {
    kind: 'lpg_shortage',
    label: 'LPG Cylinder Syndicate',
    banglaLabel: 'এলপিজি সিন্ডিকেট সংকট',
    zoneId: 'karwan_bazar',
    interactableId: 'lpg_cage',
    actionLabel: 'BREAK LPG SYNDICATE',
    initialInflationDelta: 0.25,
    stabilizeInflationDelta: -0.2,
    stabilizePanicDelta: 0,
    expirePanicDelta: 6,
    rewardTk: 200,
  },
  fuel_hike: {
    kind: 'fuel_hike',
    label: 'Octane & Diesel Price Hike',
    banglaLabel: 'জ্বালানি তেলের মূল্যবৃদ্ধি',
    zoneId: 'bus_stand',
    interactableId: 'bus_chada_booth',
    actionLabel: 'SUBSIDIZE PUMP',
    initialInflationDelta: 0.2,
    stabilizeInflationDelta: -0.15,
    stabilizePanicDelta: 0,
    expirePanicDelta: 5,
    rewardTk: 200,
  },
  tcb_subsidy_drop: {
    kind: 'tcb_subsidy_drop',
    label: 'Emergency TCB Truck Arrived',
    banglaLabel: 'টিসিবি ট্রাক এসেছে!',
    zoneId: 'ward_office',
    interactableId: 'family_card_desk',
    actionLabel: 'CLAIM TCB RELIEF',
    initialInflationDelta: 0,
    stabilizeInflationDelta: -0.18,
    stabilizePanicDelta: -5,
    expirePanicDelta: 0,
    rewardTk: 300,
  },
};

export const BAZAAR_CONFIG = {
  FIRST_EVENT_DELAY_MS: 30_000,
  INTERVAL_MS: 55_000,
  DURATION_MS: 25_000,
  HIGH_INFLATION_PANIC_THRESHOLD: 1.75,
  HIGH_INFLATION_PANIC_PER_SEC: 0.4,
  FUEL_HIKE_SPEED_MULT: 0.88,
  FUEL_HIKE_MUSCLE_BONUS_TK: 250,
} as const;

export interface CurfewStoppedPayload {
  sessionId: string;
  playerName: string;
  zoneId: ZoneId;
  releasedAt: number;
}

export interface BazaarEventSyncPayload {
  kind: BazaarEventKind | null;
  endsAt: number;
}

export interface PatrolStepResult {
  x: number;
  y: number;
  targetIdx: number;
  facingLeft: boolean;
}

export function stepPatrolAlongWaypoints(
  x: number,
  y: number,
  targetIdx: number,
  waypoints: readonly PatrolWaypoint[],
  speed: number,
  deltaSec: number,
  currentFacingLeft: boolean = false,
): PatrolStepResult {
  if (waypoints.length === 0) {
    return { x, y, targetIdx: 0, facingLeft: currentFacingLeft };
  }
  const safeLen = waypoints.length;
  let idx = ((Math.floor(targetIdx) % safeLen) + safeLen) % safeLen;
  let cx = Number.isFinite(x) ? x : waypoints[0].x;
  let cy = Number.isFinite(y) ? y : waypoints[0].y;
  let facingLeft = currentFacingLeft;

  if (!Number.isFinite(speed) || speed <= 0 || !Number.isFinite(deltaSec) || deltaSec <= 0) {
    return { x: cx, y: cy, targetIdx: idx, facingLeft };
  }

  let remaining = speed * deltaSec;
  for (let hops = 0; hops < safeLen + 1 && remaining > 0; hops += 1) {
    const wp = waypoints[idx];
    const dx = wp.x - cx;
    const dy = wp.y - cy;
    const dist = Math.hypot(dx, dy);

    if (dist <= 1e-6) {
      idx = (idx + 1) % safeLen;
      continue;
    }

    if (Math.abs(dx) > 0.5) {
      facingLeft = dx < 0;
    }

    if (remaining >= dist) {
      cx = wp.x;
      cy = wp.y;
      remaining -= dist;
      idx = (idx + 1) % safeLen;
    } else {
      cx += (dx / dist) * remaining;
      cy += (dy / dist) * remaining;
      remaining = 0;
    }
  }

  return { x: cx, y: cy, targetIdx: idx, facingLeft };
}

export function shouldTriggerCurfewHold(params: {
  dist: number;
  sweepRadius: number;
  hasHeat: boolean;
  isDetained: boolean;
  isFrozen: boolean;
  hasImmunity: boolean;
}): boolean {
  if (
    !Number.isFinite(params.dist) ||
    !Number.isFinite(params.sweepRadius) ||
    params.sweepRadius < 0
  ) {
    return false;
  }
  if (
    !params.hasHeat ||
    params.isDetained ||
    params.isFrozen ||
    params.hasImmunity
  ) {
    return false;
  }
  return params.dist <= params.sweepRadius;
}

export function getInflationPanicDriftPerSec(inflation: number): number {
  if (!Number.isFinite(inflation)) {
    return 0;
  }
  return inflation >= BAZAAR_CONFIG.HIGH_INFLATION_PANIC_THRESHOLD
    ? BAZAAR_CONFIG.HIGH_INFLATION_PANIC_PER_SEC
    : 0;
}

export function getEffectivePlayerSpeed(
  baseSpeed: number,
  activeBazaarEvent: string,
  modifiers?: { isAdrenaline?: boolean; isSlowed?: boolean; isFlooded?: boolean },
): number {
  if (!Number.isFinite(baseSpeed) || baseSpeed <= 0) {
    return 0;
  }
  let speed =
    activeBazaarEvent === 'fuel_hike'
      ? baseSpeed * BAZAAR_CONFIG.FUEL_HIKE_SPEED_MULT
      : baseSpeed;
  if (modifiers?.isAdrenaline) {
    speed *= 269 / 240;
  }
  if (modifiers?.isSlowed) {
    speed *= 0.6;
  }
  if (modifiers?.isFlooded) {
    speed *= 0.78;
  }
  return speed;
}
