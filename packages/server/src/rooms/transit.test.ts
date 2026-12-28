import assert from 'node:assert/strict';
import test from 'node:test';
import {
  TOILET_CONFIG,
  TRANSIT_CONFIG,
  getPublicToiletById,
  getTransitStationById,
} from '@apa-ashche/shared';
import {
  canBoardTransit,
  canEnterToilet,
  hasExceededBoardingMoveLimit,
} from './transit.js';

test('canBoardTransit allows valid same-network trips and blocks invalid ones', () => {
  const shahbaghMrt = getTransitStationById('transit_mrt_shahbagh')!;
  const airportMrt = getTransitStationById('transit_mrt_airport')!;
  const waterHatir = getTransitStationById('transit_water_hatirjheel')!;
  const waterSadar = getTransitStationById('transit_water_sadarghat')!;
  const shuttleGulshan = getTransitStationById('transit_shuttle_gulshan')!;
  const shuttleRooppur = getTransitStationById('transit_shuttle_rooppur')!;

  const base = {
    phase: 'street' as const,
    isDetained: false,
    isDisconnected: false,
    isWatchingCctv: false,
    hiddenInToiletId: '',
    curfewFrozenUntil: 0,
    now: 10_000,
    x: shahbaghMrt.x,
    y: shahbaghMrt.y,
    transitReadyAt: 0,
    activeSabotage: '' as const,
    stationId: shahbaghMrt.id,
    targetStationId: airportMrt.id,
    hasPendingBoarding: false,
  };

  assert.equal(canBoardTransit(base).ok, true);

  // MRT-6 disabled during DESCO Blackout
  const blackoutMrt = canBoardTransit({ ...base, activeSabotage: 'desco_blackout' });
  assert.equal(blackoutMrt.ok, false);

  // Water Taxi and Grid Shuttle stay ONLINE during DESCO Blackout
  const blackoutWater = canBoardTransit({
    ...base,
    x: waterHatir.x,
    y: waterHatir.y,
    stationId: waterHatir.id,
    targetStationId: waterSadar.id,
    activeSabotage: 'desco_blackout',
  });
  assert.equal(blackoutWater.ok, true);

  const blackoutShuttle = canBoardTransit({
    ...base,
    x: shuttleGulshan.x,
    y: shuttleGulshan.y,
    stationId: shuttleGulshan.id,
    targetStationId: shuttleRooppur.id,
    activeSabotage: 'desco_blackout',
  });
  assert.equal(blackoutShuttle.ok, true);

  // Cross-network rejected
  assert.equal(
    canBoardTransit({ ...base, targetStationId: waterSadar.id }).ok,
    false,
  );
  // Same station rejected
  assert.equal(
    canBoardTransit({ ...base, targetStationId: shahbaghMrt.id }).ok,
    false,
  );
  // Cooldown rejected
  assert.equal(
    canBoardTransit({ ...base, transitReadyAt: 10_000 + TRANSIT_CONFIG.COOLDOWN_MS }).ok,
    false,
  );
  // Out of range rejected
  assert.equal(canBoardTransit({ ...base, x: shahbaghMrt.x + 250 }).ok, false);
  // Detained rejected
  assert.equal(canBoardTransit({ ...base, isDetained: true }).ok, false);
  // Hidden in toilet rejected
  assert.equal(canBoardTransit({ ...base, hiddenInToiletId: 'toilet_bus_stand' }).ok, false);
});

test('hasExceededBoardingMoveLimit enforces 28px cancel radius', () => {
  assert.equal(hasExceededBoardingMoveLimit(100, 100, 128, 100), false);
  assert.equal(hasExceededBoardingMoveLimit(100, 100, 129, 100), true);
  assert.equal(hasExceededBoardingMoveLimit(100, 100, Number.NaN, 100), true);
});

test('canEnterToilet enforces occupancy, cooldown, proximity, and status guards', () => {
  const booth = getPublicToiletById('toilet_bus_stand')!;
  const base = {
    phase: 'street' as const,
    isDetained: false,
    isDisconnected: false,
    isWatchingCctv: false,
    hiddenInToiletId: '',
    curfewFrozenUntil: 0,
    hasPendingBoarding: false,
    now: 50_000,
    x: booth.x,
    y: booth.y,
    toiletReadyAt: 0,
    toiletId: booth.id,
    isOccupied: false,
  };

  assert.equal(canEnterToilet(base).ok, true);
  assert.equal(canEnterToilet({ ...base, isOccupied: true }).ok, false);
  assert.equal(
    canEnterToilet({ ...base, toiletReadyAt: 50_000 + TOILET_CONFIG.COOLDOWN_MS }).ok,
    false,
  );
  assert.equal(canEnterToilet({ ...base, x: booth.x + 200 }).ok, false);
  assert.equal(canEnterToilet({ ...base, isDetained: true }).ok, false);
  assert.equal(canEnterToilet({ ...base, curfewFrozenUntil: 60_000 }).ok, false);
  assert.equal(canEnterToilet({ ...base, hasPendingBoarding: true }).ok, false);
});
