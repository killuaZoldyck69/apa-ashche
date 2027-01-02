import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLLISION_RECTS,
  INTERACTABLES,
  getZoneMeta,
  resolveCircleWallCollisions,
} from '@apa-ashche/shared';
import { TASK_DEFINITIONS } from '@apa-ashche/shared';
import {
  BREAKAWAY_DIST_PX,
  TRASH_DROP_RECT,
  beginPryMagnet,
  createInitialScaleState,
  pressTareButton,
  releaseHeldMagnet,
  stepScaleSimulation,
} from './scaleMagnetLogic';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('karwan_scale_magnet exists in shared INTERACTABLES and TASK_DEFINITIONS, clear of obstacles and siblings', () => {
  const inter = INTERACTABLES.find((i) => i.id === 'karwan_scale_magnet');
  assert.ok(inter, 'Missing karwan_scale_magnet interactable');
  assert.equal(inter.zoneId, 'karwan_bazar');
  assert.equal(inter.kind, 'task');

  const def = TASK_DEFINITIONS.karwan_scale_magnet;
  assert.ok(def, 'Missing karwan_scale_magnet task definition');
  assert.equal(def.zoneId, 'karwan_bazar');
  assert.equal(def.interactableId, 'karwan_scale_magnet');
  assert.equal(def.minDurationMs, 1_500);

  const z = getZoneMeta('karwan_bazar');
  assert.ok(inter.x >= z.x + 22 && inter.x <= z.x + z.w - 22);
  assert.ok(inter.y >= z.y + 22 && inter.y <= z.y + z.h - 22);

  const resolved = resolveCircleWallCollisions(inter.x, inter.y, 22, COLLISION_RECTS);
  assert.ok(Math.hypot(resolved.x - inter.x, resolved.y - inter.y) < 1e-6);

  for (const other of INTERACTABLES) {
    if (other.id === inter.id || other.zoneId !== 'karwan_bazar') continue;
    assert.ok(
      Math.hypot(other.x - inter.x, other.y - inter.y) >= 90,
      `Too close to sibling ${other.id}`,
    );
  }
});

test('createInitialScaleState spawns 3 stuck magnets summing to +350g (1350g total)', () => {
  const state = createInitialScaleState(makeSeededRng(101));
  assert.equal(state.stage, 'prying_magnets');
  assert.equal(state.magnets.length, 3);
  assert.equal(state.displayedGrams, 1350);
  const sumCheat = state.magnets.reduce((acc, m) => acc + m.cheatGrams, 0);
  assert.equal(sumCheat, 350);
  assert.ok(state.magnets.every((m) => m.status === 'stuck'));
});

test('partial pry applies resistance, flickers displayedGrams, and early release snaps back with clang', () => {
  const rng = makeSeededRng(202);
  const state = createInitialScaleState(rng);
  const mag = state.magnets[0];
  beginPryMagnet(state, mag.id);

  const pullDist = 72; // < BREAKAWAY_DIST_PX (112)
  stepScaleSimulation(state, 0.02, { active: true, x: mag.anchorX, y: mag.anchorY + pullDist }, rng);
  assert.equal(mag.status, 'prying');
  assert.ok(mag.strain > 0 && mag.strain < 1);
  // Magnet must lag behind the raw pull distance
  const effectiveDist = Math.hypot(mag.x - mag.anchorX, mag.y - mag.anchorY);
  assert.ok(effectiveDist < pullDist, `Expected magnetic lag (eff=${effectiveDist}, raw=${pullDist})`);
  assert.ok(state.displayedGrams < 1350, 'Displayed grams should decrease while prying');

  // Release early -> snapping_back -> returns to stuck
  releaseHeldMagnet(state, mag.id, 0, 0);
  assert.equal(mag.status, 'snapping_back');

  let snappedBack = false;
  for (let i = 0; i < 60 && !snappedBack; i++) {
    const evs = stepScaleSimulation(state, 0.02, { active: false, x: mag.x, y: mag.y }, rng);
    if (evs.some((e) => e.type === 'magnet_snapped_back')) {
      snappedBack = true;
    }
  }
  assert.equal(snappedBack, true);
  assert.equal(mag.status, 'stuck');
  assert.equal(state.snapBackCount, 1);
});

test('breaking free past threshold and tossing into BSTI bucket advances stage to ready_to_tare', () => {
  const rng = makeSeededRng(303);
  const state = createInitialScaleState(rng);

  let allRemoved = false;
  for (const mag of state.magnets) {
    beginPryMagnet(state, mag.id);
    const farY = mag.anchorY + BREAKAWAY_DIST_PX * 1.55;
    const evs = stepScaleSimulation(state, 0.02, { active: true, x: mag.anchorX, y: farY }, rng);
    assert.ok(evs.some((e) => e.type === 'magnet_broken_free'));
    assert.equal(mag.status, 'free_held');

    // Drag into trash drop rect and release
    const dropX = TRASH_DROP_RECT.x + TRASH_DROP_RECT.w / 2;
    const dropY = TRASH_DROP_RECT.y + 30;
    for (let i = 0; i < 15; i++) {
      stepScaleSimulation(state, 0.02, { active: true, x: dropX, y: dropY }, rng);
    }
    releaseHeldMagnet(state, mag.id, 0, 40);
    assert.equal(mag.status, 'falling_to_bin');

    for (let i = 0; i < 50 && mag.status !== 'confiscated'; i++) {
      const dropEvs = stepScaleSimulation(state, 0.02, { active: false, x: dropX, y: dropY }, rng);
      if (dropEvs.some((e) => e.type === 'all_magnets_removed')) {
        allRemoved = true;
      }
    }
    assert.equal(mag.status, 'confiscated');
  }

  assert.equal(state.removedCount, 3);
  assert.equal(allRemoved, true);
  assert.equal(state.stage, 'ready_to_tare');
  assert.equal(state.displayedGrams, 1008);
});

test('pressTareButton only succeeds in ready_to_tare and calibrates to exact 1000g', () => {
  const rng = makeSeededRng(404);
  const state = createInitialScaleState(rng);

  // Blocked while magnets remain
  assert.equal(pressTareButton(state).type, 'noop');
  assert.equal(state.completed, false);

  // Advance to ready_to_tare
  state.magnets.forEach((m) => {
    m.status = 'confiscated';
  });
  state.removedCount = 3;
  state.stage = 'ready_to_tare';
  state.displayedGrams = 1008;

  const ev = pressTareButton(state);
  assert.equal(ev.type, 'scale_calibrated');
  assert.equal(state.stage, 'calibrated');
  assert.equal(state.displayedGrams, 1000);
  assert.equal(state.completed, true);
});
