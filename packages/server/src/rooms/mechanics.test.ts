import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_PHASE1_TASKS,
  INTERACT_GRACE_PX,
  TASK_DEFINITIONS,
  calculateCivicStability,
  getInteractableById,
  getNextVentId,
  getTaskByInteractableId,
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

test('getNextVentId cycles through all 4 Storm Vents and rejects unknown IDs', () => {
  assert.equal(getNextVentId('vent_karwan'), 'vent_bus');
  assert.equal(getNextVentId('vent_bus'), 'vent_thana');
  assert.equal(getNextVentId('vent_thana'), 'vent_tongi');
  assert.equal(getNextVentId('vent_tongi'), 'vent_karwan');
  assert.equal(getNextVentId('unknown_vent'), null);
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
