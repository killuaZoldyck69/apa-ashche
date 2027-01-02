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
  CHAIN_TASK_IDS,
  TASK_DEFINITIONS,
  assignMatchTasks,
  findAssignedTaskAtInteractable,
  getActiveTaskStep,
  getInteractableById,
  getTaskByInteractableId,
  getTaskTargetInteractableId,
  type TaskId,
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
  'karwan_scale_magnet',
  'tongi_bosti_nesha',
  'tongi_bosti_room',
] as const;

test('All 19 zones have >= 1 working task and total catalog is 37 tasks (34 single + 3 chains)', () => {
  const defs = Object.values(TASK_DEFINITIONS);
  assert.equal(defs.length, 37);
  assert.equal(ALL_TASKS.length, 37);
  assert.equal(CHAIN_TASK_IDS.length, 3);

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
  assert.equal(taskInteractables.length, 34);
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

test('assignMatchTasks scales loadouts (5/6/7), assigns 1 chain, shares 1 common task, zero interactable/zone overlaps', () => {
  const mkRng = (seed: number) => {
    let s = seed;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  };

  const cases = [
    { size: 5, expectedLen: 5, expectedCore: 2, expectedOuterNonChain: 1 },
    { size: 6, expectedLen: 5, expectedCore: 2, expectedOuterNonChain: 1 },
    { size: 7, expectedLen: 6, expectedCore: 3, expectedOuterNonChain: 1 },
    { size: 9, expectedLen: 6, expectedCore: 3, expectedOuterNonChain: 1 },
    { size: 10, expectedLen: 7, expectedCore: 3, expectedOuterNonChain: 2 },
    { size: 12, expectedLen: 7, expectedCore: 3, expectedOuterNonChain: 2 },
  ];

  let sawFamilyCardCommon = false;
  for (const c of cases) {
    for (const seed of [1, 2, 17, 42, 99, 2026]) {
      const ids = Array.from({ length: c.size }, (_, i) => `p${i + 1}`);
      const assigned = assignMatchTasks(ids, c.size, mkRng(seed));
      assert.equal(assigned.size, c.size);

      const firstCommon = assigned.get('p1')![0];
      assert.equal(TASK_DEFINITIONS[firstCommon].tier, 'common');
      if (firstCommon === 'swipe_family_card') {
        sawFamilyCardCommon = true;
      }

      const assignedChains = new Set<TaskId>();
      for (const id of ids) {
        const list = assigned.get(id)!;
        assert.equal(list.length, c.expectedLen, `size=${c.size} player=${id} len`);
        assert.equal(list[0], firstCommon, 'All players must share the same Common Task');
        assert.equal(new Set(list).size, list.length, 'Duplicate taskId assigned');

        const chains = list.filter((tid) => TASK_DEFINITIONS[tid].isChain);
        assert.equal(chains.length, 1, 'Every player must receive exactly 1 chain task');
        assignedChains.add(chains[0]);

        if (firstCommon === 'swipe_family_card') {
          assert.notEqual(
            chains[0],
            'chain_signature_odyssey',
            'chain_signature_odyssey must be excluded when swipe_family_card is Common Task',
          );
        }

        const usedZones: ZoneId[] = [];
        const usedInteractables: string[] = [];
        for (const tid of list) {
          const def = TASK_DEFINITIONS[tid];
          if (def.isChain && def.steps) {
            for (const step of def.steps) {
              usedZones.push(step.zoneId);
              usedInteractables.push(step.interactableId);
            }
          } else {
            usedZones.push(def.zoneId);
            usedInteractables.push(def.interactableId);
          }
        }
        assert.equal(new Set(usedZones).size, usedZones.length, 'Duplicate zoneId assigned (incl. chain steps)');
        assert.equal(
          new Set(usedInteractables).size,
          usedInteractables.length,
          'Duplicate interactableId assigned (incl. chain steps)',
        );

        const coreCount = list.filter((tid) => TASK_DEFINITIONS[tid].tier === 'core').length;
        const nonChainOuterCount = list.filter(
          (tid) => TASK_DEFINITIONS[tid].tier === 'outer' && !TASK_DEFINITIONS[tid].isChain,
        ).length;
        assert.equal(coreCount, c.expectedCore);
        assert.equal(nonChainOuterCount, c.expectedOuterNonChain);
      }

      const expectedDistinctChains = firstCommon === 'swipe_family_card' ? 2 : 3;
      assert.equal(
        assignedChains.size,
        expectedDistinctChains,
        `Expected all ${expectedDistinctChains} eligible chains distributed in lobby of ${c.size}`,
      );
    }
  }
  assert.ok(sawFamilyCardCommon, 'Seed sweep should explicitly test swipe_family_card as Common Task');
});

test('All 3 chain tasks have 3 walkable, collision-free steps and valid step helpers', () => {
  const clearance = 22;
  for (const chainId of CHAIN_TASK_IDS) {
    const def = TASK_DEFINITIONS[chainId];
    assert.equal(def.isChain, true);
    assert.ok(def.steps && def.steps.length === 3, `${chainId} must have 3 steps`);

    for (let i = 0; i < def.steps.length; i += 1) {
      const step = def.steps[i];
      assert.equal(step.stepIndex, i);
      assert.equal(getActiveTaskStep(def, i)?.interactableId, step.interactableId);
      assert.equal(getTaskTargetInteractableId(def, i), step.interactableId);

      const inter = getInteractableById(step.interactableId);
      assert.ok(inter, `Missing interactable ${step.interactableId} for ${chainId}:${i}`);
      assert.equal(inter.zoneId, step.zoneId);

      const z = getZoneMeta(step.zoneId);
      assert.ok(
        inter.x >= z.x + clearance &&
          inter.x <= z.x + z.w - clearance &&
          inter.y >= z.y + clearance &&
          inter.y <= z.y + z.h - clearance,
        `Chain step ${chainId}:${i} outside zone ${step.zoneId} bounds`,
      );
      const resolved = resolveCircleWallCollisions(inter.x, inter.y, clearance, COLLISION_RECTS);
      const pushDist = Math.hypot(resolved.x - inter.x, resolved.y - inter.y);
      assert.ok(
        pushDist < inter.radius - 20,
        `Chain step ${chainId}:${i} unreachable (push=${pushDist.toFixed(1)} vs radius=${inter.radius})`,
      );
    }
  }

  // Verify findAssignedTaskAtInteractable prioritizes active chain step over single-step fallback
  const found0 = findAssignedTaskAtInteractable(
    'family_card_desk',
    ['swipe_family_card', 'chain_signature_odyssey'],
    [],
    { chain_signature_odyssey: 0 },
  );
  assert.equal(found0?.id, 'chain_signature_odyssey');

  // Step 1 should match high_court desk, NOT step 0 or step 2
  const found1 = findAssignedTaskAtInteractable(
    'hc_case_file_desk',
    ['chain_signature_odyssey'],
    [],
    { chain_signature_odyssey: 1 },
  );
  assert.equal(found1?.id, 'chain_signature_odyssey');
  const blocked2 = findAssignedTaskAtInteractable(
    'sec_mosquito_bill',
    ['chain_signature_odyssey'],
    [],
    { chain_signature_odyssey: 1 },
  );
  assert.equal(blocked2, undefined);

  // Completed chain should not match
  const doneMatch = findAssignedTaskAtInteractable(
    'sec_mosquito_bill',
    ['chain_signature_odyssey'],
    ['chain_signature_odyssey'],
    { chain_signature_odyssey: 2 },
  );
  assert.equal(doneMatch, undefined);
});

test('cant_admin_radar, vent_sadarghat, and vent_wasa are inside zones, collision-free, and well-spaced', () => {
  const clearance = 22;
  for (const id of ['cant_admin_radar', 'vent_sadarghat', 'vent_wasa'] as const) {
    const item = getInteractableById(id);
    assert.ok(item, `Missing interactable ${id}`);
    const z = getZoneMeta(item.zoneId);
    assert.ok(
      item.x >= z.x + clearance &&
        item.x <= z.x + z.w - clearance &&
        item.y >= z.y + clearance &&
        item.y <= z.y + z.h - clearance,
      `${id} outside ${item.zoneId} bounds`,
    );
    const resolved = resolveCircleWallCollisions(item.x, item.y, clearance, COLLISION_RECTS);
    assert.ok(
      Math.hypot(resolved.x - item.x, resolved.y - item.y) < 1e-6,
      `${id} overlaps COLLISION_RECTS -> (${resolved.x.toFixed(1)}, ${resolved.y.toFixed(1)})`,
    );
    for (const other of INTERACTABLES) {
      if (other.id === item.id || other.zoneId !== item.zoneId) continue;
      const dist = Math.hypot(other.x - item.x, other.y - item.y);
      assert.ok(
        dist >= 80,
        `${id} too close (${dist.toFixed(1)}px) to sibling ${other.id}`,
      );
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
