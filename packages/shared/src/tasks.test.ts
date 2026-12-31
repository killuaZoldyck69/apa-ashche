import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLLISION_RECTS,
  INTERACTABLES,
  ZONE_RECTS,
  getZoneMeta,
  resolveCircleWallCollisions,
  type ZoneId,
} from './map.js';
import {
  ALL_TASKS,
  TASK_DEFINITIONS,
  assignMatchTasks,
  getInteractableById,
  getTaskByInteractableId,
} from './mechanics.js';

const NEW_TASK_IDS = [
  'sec_mosquito_bill',
  'sec_shredder_rescue',
  'shahbagh_graffiti',
  'shahbagh_rally_mic',
  'thana_gd_desk',
  'thana_exhibit_sort',
  'bus_half_pass',
  'bus_bumper_jam',
  'hatir_tiktok_bridge',
  'hatir_lake_skim',
] as const;

test('All 19 zones have >= 1 working task and total catalog is 31 tasks', () => {
  const defs = Object.values(TASK_DEFINITIONS);
  assert.equal(defs.length, 31);
  assert.equal(ALL_TASKS.length, 31);

  const zonesWithTasks = new Set<ZoneId>();
  for (const def of defs) {
    zonesWithTasks.add(def.zoneId);
    const inter = getInteractableById(def.interactableId);
    assert.ok(inter, `Missing interactable ${def.interactableId} for task ${def.id}`);
    assert.equal(inter.kind, 'task', `Interactable ${inter.id} should have kind='task'`);
    assert.equal(inter.zoneId, def.zoneId, `Zone mismatch for task ${def.id}`);
  }

  for (const z of ZONE_RECTS) {
    assert.ok(zonesWithTasks.has(z.id), `Zone ${z.id} has 0 working tasks`);
  }
});

test('Zero disconnected kind=task interactables remain in INTERACTABLES', () => {
  const taskInteractables = INTERACTABLES.filter((i) => i.kind === 'task');
  assert.equal(taskInteractables.length, 31);
  for (const item of taskInteractables) {
    const def = getTaskByInteractableId(item.id);
    assert.ok(def, `Disconnected kind='task' interactable: ${item.id}`);
  }
});

test('All 10 new task interactables are inside zone bounds, collision-free, and >= 90px spaced', () => {
  const clearance = 22;
  for (const id of NEW_TASK_IDS) {
    const item = getInteractableById(id);
    assert.ok(item, `Missing new interactable ${id}`);
    const z = getZoneMeta(item.zoneId);
    assert.ok(
      item.x >= z.x + clearance &&
        item.x <= z.x + z.w - clearance &&
        item.y >= z.y + clearance &&
        item.y <= z.y + z.h - clearance,
      `New task ${id} outside zone ${item.zoneId} bounds`,
    );

    const resolved = resolveCircleWallCollisions(
      item.x,
      item.y,
      clearance,
      COLLISION_RECTS,
    );
    assert.ok(
      Math.hypot(resolved.x - item.x, resolved.y - item.y) < 1e-6,
      `New task ${id} overlaps COLLISION_RECTS`,
    );

    for (const other of INTERACTABLES) {
      if (other.id === item.id || other.zoneId !== item.zoneId) continue;
      const dist = Math.hypot(other.x - item.x, other.y - item.y);
      assert.ok(
        dist >= 90,
        `New task ${id} too close (${dist.toFixed(1)}px) to sibling ${other.id}`,
      );
    }
  }
});

test('assignMatchTasks scales loadouts (5/6/7), shares 1 common task, zero dupes/zone clustering', () => {
  const mkRng = (seed: number) => {
    let s = seed;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  };

  const cases = [
    { size: 5, expectedLen: 5, expectedCore: 2, expectedOuter: 2 },
    { size: 6, expectedLen: 5, expectedCore: 2, expectedOuter: 2 },
    { size: 7, expectedLen: 6, expectedCore: 3, expectedOuter: 2 },
    { size: 9, expectedLen: 6, expectedCore: 3, expectedOuter: 2 },
    { size: 10, expectedLen: 7, expectedCore: 3, expectedOuter: 3 },
    { size: 12, expectedLen: 7, expectedCore: 3, expectedOuter: 3 },
  ];

  for (const c of cases) {
    for (const seed of [17, 42, 99, 2026]) {
      const ids = Array.from({ length: c.size }, (_, i) => `p${i + 1}`);
      const assigned = assignMatchTasks(ids, c.size, mkRng(seed));
      assert.equal(assigned.size, c.size);

      const firstCommon = assigned.get('p1')![0];
      assert.equal(TASK_DEFINITIONS[firstCommon].tier, 'common');

      for (const id of ids) {
        const list = assigned.get(id)!;
        assert.equal(list.length, c.expectedLen, `size=${c.size} player=${id} len`);
        assert.equal(list[0], firstCommon, 'All players must share the same Common Task');
        assert.equal(new Set(list).size, list.length, 'Duplicate taskId assigned');

        const zones = list.map((tid) => TASK_DEFINITIONS[tid].zoneId);
        assert.equal(new Set(zones).size, zones.length, 'Duplicate zoneId assigned');

        const coreCount = list.filter((tid) => TASK_DEFINITIONS[tid].tier === 'core').length;
        const outerCount = list.filter((tid) => TASK_DEFINITIONS[tid].tier === 'outer').length;
        assert.equal(coreCount, c.expectedCore);
        assert.equal(outerCount, c.expectedOuter);
      }
    }
  }
});

test('Special task metadata invariants (minDurationMs & descoPowerDelta)', () => {
  assert.equal(TASK_DEFINITIONS.deliver_tcb_oil.minDurationMs, 2_200);
  assert.equal(TASK_DEFINITIONS.swipe_family_card.minDurationMs, 450);
  assert.equal(TASK_DEFINITIONS.desco_recharge.descoPowerDelta, 100);
  assert.equal(TASK_DEFINITIONS.desco_master_breaker.descoPowerDelta, 20);
  for (const def of Object.values(TASK_DEFINITIONS)) {
    assert.ok(def.minDurationMs > 0);
  }
});
