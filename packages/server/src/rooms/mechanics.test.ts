import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACTION_COOLDOWNS_MS,
  ALL_PHASE1_TASKS,
  INTERACT_GRACE_PX,
  SABOTAGE_CONFIG,
  SABOTAGE_DEFINITIONS,
  TASK_DEFINITIONS,
  VENT_ADJACENCY,
  VENT_NETWORKS,
  calculateCivicStability,
  getConnectedVents,
  getEffectivePlayerSpeed,
  getInteractableById,
  getTaskByInteractableId,
  getVentNetworkId,
  isFloodedZone,
  isWithinInteractRange,
} from '@apa-ashche/shared';

test('calculateCivicStability computes clamped integer percentages', () => {
  assert.equal(calculateCivicStability(0, 0), 0);
  assert.equal(calculateCivicStability(0, 3), 0);
  assert.equal(calculateCivicStability(1, 3), 33);
  assert.equal(calculateCivicStability(2, 3), 67);
  assert.equal(calculateCivicStability(3, 3), 100);
  assert.equal(calculateCivicStability(10, 3), 100);
  assert.equal(calculateCivicStability(-2, 3), 0);
});

test('VENT_NETWORKS and VENT_ADJACENCY form 2 symmetric bidirectional 3-vent networks', () => {
  assert.equal(VENT_NETWORKS.core.vents.length, 3);
  assert.equal(VENT_NETWORKS.river.vents.length, 3);

  const allVents = [...VENT_NETWORKS.core.vents, ...VENT_NETWORKS.river.vents];
  assert.equal(new Set(allVents).size, 6);

  for (const v of allVents) {
    const inter = getInteractableById(v);
    assert.ok(inter, `Missing vent interactable ${v}`);
    assert.equal(inter.kind, 'vent');

    const neighbors = getConnectedVents(v);
    assert.equal(neighbors.length, 2, `${v} should connect to 2 vents`);
    for (const n of neighbors) {
      assert.notEqual(n, v);
      assert.ok(
        VENT_ADJACENCY[n]?.includes(v),
        `Asymmetric vent link: ${v} -> ${n} missing reverse edge`,
      );
      assert.equal(
        getVentNetworkId(v),
        getVentNetworkId(n),
        `Cross-network vent leak: ${v} -> ${n}`,
      );
    }
  }
  assert.deepEqual(getConnectedVents('unknown_vent'), []);
});

test('All 4 sabotage definitions and WASA flood speed modifier match spec', () => {
  assert.deepEqual(SABOTAGE_DEFINITIONS.desco_blackout.fixInteractableIds, ['desco_master_breaker']);
  assert.equal(SABOTAGE_DEFINITIONS.desco_blackout.fixZoneId, 'desco_hq');

  assert.deepEqual(SABOTAGE_DEFINITIONS.bus_arson.fixInteractableIds, ['bus_arson_spot']);
  assert.equal(ACTION_COOLDOWNS_MS.BUS_ARSON_DURATION, 50_000);
  assert.equal(SABOTAGE_DEFINITIONS.bus_arson.turboDurationMs, 40_000);

  assert.deepEqual(SABOTAGE_DEFINITIONS.rooppur_grid_trip.fixInteractableIds, [
    'rooppur_console_left',
    'rooppur_console_right',
  ]);
  assert.equal(SABOTAGE_DEFINITIONS.rooppur_grid_trip.durationMs, 65_000);
  assert.equal(SABOTAGE_DEFINITIONS.rooppur_grid_trip.turboDurationMs, 55_000);
  assert.equal(SABOTAGE_DEFINITIONS.rooppur_grid_trip.expirePanicDelta, 35);

  assert.deepEqual(SABOTAGE_DEFINITIONS.wasa_flood.fixInteractableIds, ['wasa_pressure_valve']);
  assert.equal(SABOTAGE_DEFINITIONS.wasa_flood.triggerPanicDelta, 5);
  assert.equal(SABOTAGE_CONFIG.WASA_FLOOD_SPEED_MULT, 0.78);
  assert.equal(isFloodedZone('wasa_hq'), true);
  assert.equal(isFloodedZone('sadarghat'), true);
  assert.equal(isFloodedZone('rooppur_atomic'), false);

  assert.equal(getEffectivePlayerSpeed(240, '', { isFlooded: true }), 240 * 0.78);
  assert.equal(getEffectivePlayerSpeed(240, '', { isFlooded: false }), 240);
});

test('isWithinInteractRange applies +24px network latency grace buffer', () => {
  assert.equal(isWithinInteractRange(100, 100, 100, 100, 90), true);
  assert.equal(isWithinInteractRange(100 + 90, 100, 100, 100, 90), true);
  assert.equal(
    isWithinInteractRange(100 + 90 + INTERACT_GRACE_PX, 100, 100, 100, 90),
    true,
  );
  assert.equal(
    isWithinInteractRange(100 + 90 + INTERACT_GRACE_PX + 1, 100, 100, 100, 90),
    false,
  );
  assert.equal(isWithinInteractRange(Number.NaN, 100, 100, 100, 90), false);
});

test('Milon Football Ground registers all 3 football tasks in shared pool and catalog', () => {
  const milonTasks = [
    'milon_penalty_kick',
    'milon_pump_football',
    'milon_cone_drill',
  ] as const;

  for (const id of milonTasks) {
    assert.ok(ALL_PHASE1_TASKS.includes(id), `Missing ${id} in ALL_PHASE1_TASKS`);
    const def = TASK_DEFINITIONS[id];
    assert.ok(def, `Missing ${id} in TASK_DEFINITIONS`);
    assert.equal(def.zoneId, 'khilkhet_lake_city');
    const inter = getInteractableById(def.interactableId);
    assert.ok(inter, `Missing interactable ${def.interactableId}`);
    assert.equal(getTaskByInteractableId(def.interactableId)?.id, id);
  }
});

test('Tongi Shona Banu Mazar Bosti registers all 3 tasks in shared pool and catalog', () => {
  const tongiTasks = [
    'tongi_raid_evidence',
    'tongi_informant_tip',
    'tongi_mazar_candle',
  ] as const;

  for (const id of tongiTasks) {
    assert.ok(ALL_PHASE1_TASKS.includes(id), `Missing ${id} in ALL_PHASE1_TASKS`);
    const def = TASK_DEFINITIONS[id];
    assert.ok(def, `Missing ${id} in TASK_DEFINITIONS`);
    assert.equal(def.zoneId, 'tongi_mazar_bosti');
    const inter = getInteractableById(def.interactableId);
    assert.ok(inter, `Missing interactable ${def.interactableId}`);
    assert.equal(getTaskByInteractableId(def.interactableId)?.id, id);
  }
});
