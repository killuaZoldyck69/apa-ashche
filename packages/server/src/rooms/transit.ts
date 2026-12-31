import {
  TOILET_CONFIG,
  TRANSIT_CONFIG,
  getPublicToiletById,
  getTransitStationById,
  isWithinInteractRange,
  type ActiveSabotage,
  type GamePhase,
  type PublicToiletDef,
  type TransitStationDef,
} from '@apa-ashche/shared';

export type TransitValidationResult =
  | { ok: true; station: TransitStationDef; target: TransitStationDef }
  | { ok: false; reason: string; tone: 'warning' | 'danger' };

export function canBoardTransit(params: {
  phase: GamePhase;
  isDetained: boolean;
  isKilled?: boolean;
  isDisconnected: boolean;
  isWatchingCctv: boolean;
  hiddenInToiletId: string;
  curfewFrozenUntil: number;
  now: number;
  x: number;
  y: number;
  transitReadyAt: number;
  activeSabotage: ActiveSabotage;
  stationId: string;
  targetStationId: string;
  hasPendingBoarding: boolean;
  obrodhBlocked?: boolean;
}): TransitValidationResult {
  if (params.phase !== 'lobby' && params.phase !== 'street') {
    return { ok: false, reason: 'Transit is closed during meetings.', tone: 'warning' };
  }
  if (params.isDetained || params.isKilled || params.isDisconnected || params.isWatchingCctv) {
    return { ok: false, reason: 'Cannot board transit right now.', tone: 'warning' };
  }
  if (params.obrodhBlocked) {
    return {
      ok: false,
      reason: '🚧 Station blocked by Street Obrodh barricade!',
      tone: 'danger',
    };
  }
  if (params.hiddenInToiletId !== '') {
    return { ok: false, reason: 'Exit the toilet booth first.', tone: 'warning' };
  }
  if (params.curfewFrozenUntil > params.now) {
    return { ok: false, reason: '🚔 You are in Curfew Hold!', tone: 'warning' };
  }
  if (params.hasPendingBoarding) {
    return { ok: false, reason: 'Already boarding a ride!', tone: 'warning' };
  }
  if (params.now < params.transitReadyAt) {
    const waitSec = Math.ceil((params.transitReadyAt - params.now) / 1000);
    return { ok: false, reason: `Transit cooldown: ${waitSec}s left.`, tone: 'warning' };
  }

  const station = getTransitStationById(params.stationId);
  const target = getTransitStationById(params.targetStationId);
  if (!station || !target) {
    return { ok: false, reason: 'Invalid transit station.', tone: 'warning' };
  }
  if (station.id === target.id) {
    return { ok: false, reason: 'Pick a different destination.', tone: 'warning' };
  }
  if (station.network !== target.network) {
    return { ok: false, reason: 'Stations must be on the same network.', tone: 'warning' };
  }
  if (
    !isWithinInteractRange(
      params.x,
      params.y,
      station.x,
      station.y,
      TRANSIT_CONFIG.INTERACT_RADIUS,
    )
  ) {
    return { ok: false, reason: `Move closer to ${station.label}.`, tone: 'warning' };
  }
  if (station.disabledDuringBlackout && params.activeSabotage === 'desco_blackout') {
    return {
      ok: false,
      reason: '⚡ MRT-6 offline during DESCO Blackout!',
      tone: 'danger',
    };
  }

  return { ok: true, station, target };
}

export function hasExceededBoardingMoveLimit(
  originX: number,
  originY: number,
  x: number,
  y: number,
  maxPx: number = TRANSIT_CONFIG.MAX_MOVE_CANCEL_PX,
): boolean {
  if (
    !Number.isFinite(originX) ||
    !Number.isFinite(originY) ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {
    return true;
  }
  return Math.hypot(x - originX, y - originY) > maxPx;
}

export type ToiletValidationResult =
  | { ok: true; toilet: PublicToiletDef }
  | { ok: false; reason: string; tone: 'warning' | 'danger' };

export function canEnterToilet(params: {
  phase: GamePhase;
  isDetained: boolean;
  isKilled?: boolean;
  isDisconnected: boolean;
  isWatchingCctv: boolean;
  hiddenInToiletId: string;
  curfewFrozenUntil: number;
  hasPendingBoarding: boolean;
  now: number;
  x: number;
  y: number;
  toiletReadyAt: number;
  toiletId: string;
  isOccupied: boolean;
}): ToiletValidationResult {
  if (params.phase !== 'lobby' && params.phase !== 'street') {
    return { ok: false, reason: 'Cannot hide during meetings.', tone: 'warning' };
  }
  if (params.isDetained || params.isKilled || params.isDisconnected || params.isWatchingCctv) {
    return { ok: false, reason: 'Cannot enter booth right now.', tone: 'warning' };
  }
  if (params.curfewFrozenUntil > params.now) {
    return { ok: false, reason: '🚔 You are in Curfew Hold!', tone: 'warning' };
  }
  if (params.hasPendingBoarding) {
    return { ok: false, reason: 'Finish or cancel boarding first.', tone: 'warning' };
  }
  if (params.hiddenInToiletId !== '') {
    return { ok: false, reason: 'Already inside a booth.', tone: 'warning' };
  }
  const toilet = getPublicToiletById(params.toiletId);
  if (!toilet) {
    return { ok: false, reason: 'Unknown public toilet.', tone: 'warning' };
  }
  if (
    !isWithinInteractRange(
      params.x,
      params.y,
      toilet.x,
      toilet.y,
      TOILET_CONFIG.INTERACT_RADIUS,
    )
  ) {
    return { ok: false, reason: 'Move closer to the সুলভ শৌচাগার booth.', tone: 'warning' };
  }
  if (params.isOccupied) {
    return { ok: false, reason: 'ব্যস্ত / OCCUPIED — Wait for it to clear!', tone: 'warning' };
  }
  if (params.now < params.toiletReadyAt) {
    const waitSec = Math.ceil((params.toiletReadyAt - params.now) / 1000);
    return { ok: false, reason: `Booth cooldown: ${waitSec}s left.`, tone: 'warning' };
  }
  return { ok: true, toilet };
}
