import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CCTV_CAMERAS,
  CCTV_CONFIG,
  buildSuspectVoiceprintPool,
  isFrequencyMatched,
  stepDescoPower,
} from './cctv.js';

test('CCTV constants and 2-page camera definitions match spec', () => {
  assert.equal(CCTV_CONFIG.DRAIN_PER_SEC, 2);
  assert.equal(CCTV_CONFIG.RADAR_DRAIN_PER_SEC, 1.5);
  assert.equal(CCTV_CONFIG.RECHARGE_PER_SEC, 1.5);
  assert.equal(CCTV_CONFIG.MIN_POWER_TO_OPEN, 10);
  assert.equal(CCTV_CONFIG.MAX_STAMPED_EVIDENCE, 3);
  assert.equal(CCTV_CONFIG.MAX_INTERCEPTED_TAPES, 6);
  assert.equal(CCTV_CONFIG.MAX_TRANSIT_LOGS, 5);
  assert.equal(CCTV_CAMERAS.length, 8);
  assert.equal(CCTV_CAMERAS.filter((c) => c.page === 1).length, 4);
  assert.equal(CCTV_CAMERAS.filter((c) => c.page === 2).length, 4);
  assert.equal(CCTV_CAMERAS.filter((c) => c.online).length, 7);
  assert.equal(CCTV_CAMERAS[3].zoneId, 'karwan_bazar');
  assert.equal(CCTV_CAMERAS[3].online, false);
  const page2Zones = CCTV_CAMERAS.filter((c) => c.page === 2).map((c) => c.zoneId);
  assert.deepEqual(page2Zones, ['hsia_airport', 'sadarghat', 'rooppur_atomic', 'tongi_mazar_bosti']);
});

test('stepDescoPower drains additively with CCTV & Radar, recharges when idle, zeroes on blackout', () => {
  assert.equal(stepDescoPower(100, 1, false, 5), 90);
  assert.equal(stepDescoPower(100, 3, false, 5), 90); // constant -2%/s when 1+ CCTV viewing
  assert.equal(stepDescoPower(100, 0, false, 4, 1), 94); // -1.5%/s when Radar only
  assert.equal(stepDescoPower(100, 1, false, 2, 1), 93); // -3.5%/s additive when both viewing
  assert.equal(stepDescoPower(50, 0, false, 4, 0), 56); // +1.5%/s only when both 0
  assert.equal(stepDescoPower(99, 0, false, 10), 100);
  assert.equal(stepDescoPower(2, 1, false, 5), 0);
  assert.equal(stepDescoPower(80, 0, true, 5), 0);
  assert.equal(stepDescoPower(Number.NaN, 0, false, 2), 3);
  assert.equal(stepDescoPower(60, 1, false, -3), 60);
});

test('buildSuspectVoiceprintPool returns culprit + 1 decoy, shuffled deterministically', () => {
  const culprit = { sessionId: 's1', name: 'Hasina', color: '#ef4444' };
  const players = [
    culprit,
    { sessionId: 's2', name: 'Rahim', color: '#22c55e' },
    { sessionId: 's3', name: 'Karim', color: '#3b82f6' },
  ];

  const poolFirst = buildSuspectVoiceprintPool(culprit, players, () => 0.1);
  assert.equal(poolFirst.length, 2);
  assert.equal(poolFirst[0].name, 'Hasina');
  assert.equal(poolFirst[1].name, 'Rahim');

  const poolSecond = buildSuspectVoiceprintPool(culprit, players, () => 0.9);
  assert.equal(poolSecond.length, 2);
  assert.equal(poolSecond[0].name, 'Karim');
  assert.equal(poolSecond[1].name, 'Hasina');

  const soloPool = buildSuspectVoiceprintPool(culprit, [culprit], () => 0.5);
  assert.deepEqual(soloPool, [{ name: 'Hasina', color: '#ef4444' }]);
});

test('isFrequencyMatched checks tolerance bounds and rejects non-finite inputs', () => {
  assert.equal(isFrequencyMatched(440, 440), true);
  assert.equal(isFrequencyMatched(440, 475), true);
  assert.equal(isFrequencyMatched(440, 405), true);
  assert.equal(isFrequencyMatched(440, 476), false);
  assert.equal(isFrequencyMatched(440, 404), false);
  assert.equal(isFrequencyMatched(440, 450, 5), false);
  assert.equal(isFrequencyMatched(Number.NaN, 440), false);
  assert.equal(isFrequencyMatched(440, Number.POSITIVE_INFINITY), false);
  assert.equal(isFrequencyMatched(440, 440, -1), false);
});
