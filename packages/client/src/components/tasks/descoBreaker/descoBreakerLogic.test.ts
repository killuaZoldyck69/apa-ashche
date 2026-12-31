import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCableBezier,
  createInitialBreakerState,
  evaluatePlugDrop,
  hitTestPlugHandle,
  pickupCable,
  spawnSparkBurst,
  stepSparks,
} from './descoBreakerLogic.js';

function makeRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('createInitialBreakerState starts with 2 VIP-plugged, 2 loose, 0 matched, unique lines, lever locked', () => {
  for (const seed of [1, 7, 42, 99, 2026]) {
    const state = createInitialBreakerState(makeRng(seed));
    assert.equal(state.cables.length, 4);
    assert.equal(state.vipPluggedCount, 2);
    assert.equal(state.matchedWardsCount, 0);
    assert.equal(state.cables.filter((c) => c.status === 'vip_plugged').length, 2);
    assert.equal(state.cables.filter((c) => c.status === 'loose').length, 2);
    assert.equal(state.leverUnlocked, false);

    const cableLines = new Set(state.cables.map((c) => c.lineId));
    const wardLines = new Set(
      state.sockets.filter((s) => s.kind === 'ward').map((s) => s.lineId),
    );
    assert.equal(cableLines.size, 4);
    assert.equal(wardLines.size, 4);
  }
});

test('hitTestPlugHandle grabs loose & VIP-plugged handles, rejects already-matched plugs', () => {
  const state = createInitialBreakerState(makeRng(5));
  const vipCable = state.cables.find((c) => c.status === 'vip_plugged')!;
  const looseCable = state.cables.find((c) => c.status === 'loose')!;

  assert.equal(hitTestPlugHandle(state, vipCable.plugX, vipCable.plugY), vipCable.id);
  assert.equal(hitTestPlugHandle(state, looseCable.plugX, looseCable.plugY), looseCable.id);

  // Match looseCable to its valid ward socket
  const ward = state.sockets.find(
    (s) => s.kind === 'ward' && s.lineId === looseCable.lineId,
  )!;
  pickupCable(state, looseCable.id);
  const res = evaluatePlugDrop(state, looseCable.id, ward.x, ward.y);
  assert.equal(res.kind, 'matched_ward');
  assert.equal(hitTestPlugHandle(state, ward.x, ward.y), null, 'Matched plug must stay locked');
});

test('evaluatePlugDrop handles matched_ward, wrong_voltage, vip_rejected, dropped_loose and unlocks lever only at 4/4 + 0 VIP', () => {
  const state = createInitialBreakerState(makeRng(17));
  const vipSock = state.sockets.find((s) => s.kind === 'vip')!;
  const c0 = state.cables[0];
  const wrongWard = state.sockets.find(
    (s) => s.kind === 'ward' && s.lineId !== c0.lineId,
  )!;

  pickupCable(state, c0.id);
  assert.equal(evaluatePlugDrop(state, c0.id, vipSock.x, vipSock.y).kind, 'vip_rejected');
  assert.equal(evaluatePlugDrop(state, c0.id, wrongWard.x, wrongWard.y).kind, 'wrong_voltage');
  assert.equal(evaluatePlugDrop(state, c0.id, 180, 180).kind, 'dropped_loose');

  // Now properly yank all cables and wire all 4 residential wards
  for (let i = 0; i < state.cables.length; i++) {
    const cable = state.cables[i];
    const match = state.sockets.find(
      (s) => s.kind === 'ward' && s.lineId === cable.lineId,
    )!;
    pickupCable(state, cable.id);
    const out = evaluatePlugDrop(state, cable.id, match.x, match.y);
    assert.equal(out.kind, 'matched_ward');
    if (i < 3) {
      assert.equal(state.leverUnlocked, false, 'Lever must remain locked before all 4 wards matched');
    }
  }

  assert.equal(state.vipPluggedCount, 0);
  assert.equal(state.matchedWardsCount, 4);
  assert.equal(state.leverUnlocked, true);
});

test('computeCableBezier returns finite coordinates with realistic gravity sag', () => {
  const shortCurve = computeCableBezier(58, 128, 136, 136, 1, 0);
  const longCurve = computeCableBezier(58, 128, 398, 240, 1, 0);

  for (const pt of [shortCurve, longCurve]) {
    assert.ok(
      Number.isFinite(pt.cp1x) &&
        Number.isFinite(pt.cp1y) &&
        Number.isFinite(pt.cp2x) &&
        Number.isFinite(pt.cp2y),
    );
  }
  assert.ok(shortCurve.cp1y - 128 > longCurve.cp1y - 128, 'Shorter span should sag more than stretched cable');
});

test('spawnSparkBurst and stepSparks advance and expire cleanly', () => {
  let sparks = spawnSparkBurst(200, 150, 12, 1.0, 'amber', makeRng(9));
  assert.equal(sparks.length, 12);
  sparks = stepSparks(sparks, 0.03);
  assert.ok(sparks.length > 0 && sparks.every((s) => Number.isFinite(s.x) && Number.isFinite(s.y)));

  for (let i = 0; i < 30; i++) {
    sparks = stepSparks(sparks, 0.05);
  }
  assert.equal(sparks.length, 0, 'All sparks must expire cleanly');
});
