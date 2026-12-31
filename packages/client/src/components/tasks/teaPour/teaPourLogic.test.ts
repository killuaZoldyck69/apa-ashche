import assert from 'node:assert/strict';
import test from 'node:test';
import {
  POUR_THRESHOLD_DEG,
  RESET_CUP_MS,
  SPLASH_THRESHOLD_DEG,
  SWAP_VESSEL_MS,
  TEA_ORDERS,
  applySpoonStirInput,
  createInitialTeaState,
  pickRandomTeaOrder,
  stepTeaPourSimulation,
} from './teaPourLogic.js';

test('createInitialTeaState starts cleanly in pour_liquor at 0 fill and 0 tilt', () => {
  const s = createInitialTeaState(TEA_ORDERS[0]);
  assert.equal(s.stage, 'pour_liquor');
  assert.equal(s.liquorFill, 0);
  assert.equal(s.milkFill, 0);
  assert.equal(s.tiltDeg, 0);
  assert.equal(s.blendRatio, 0);
});

test('Holding pour tilts past POUR_THRESHOLD_DEG, fills liquor, over-tilt splashes, and releasing springs upright', () => {
  const s = createInitialTeaState(TEA_ORDERS[0]);
  let sawSplash = false;

  for (let i = 0; i < 40; i++) {
    const evs = stepTeaPourSimulation(s, 0.04, true, () => 0.5);
    if (evs.some((e) => e.type === 'over_tilt_splash')) sawSplash = true;
  }
  assert.ok(s.tiltDeg > POUR_THRESHOLD_DEG);
  assert.ok(s.liquorFill > 0);
  assert.ok(s.tiltDeg > SPLASH_THRESHOLD_DEG || sawSplash);
  assert.equal(sawSplash, true, 'Holding pour continuously should trigger over_tilt_splash');
  assert.ok(s.spillCount >= 1);

  const prevTilt = s.tiltDeg;
  for (let i = 0; i < 12; i++) {
    stepTeaPourSimulation(s, 0.04, false, () => 0.5);
  }
  assert.ok(s.tiltDeg < prevTilt, 'Releasing pour must spring vessel back upright');
});

test('Settling liquor inside target band swaps cleanly into pour_milk; overflow resets cup cleanly', () => {
  const order = TEA_ORDERS[0];
  const s = createInitialTeaState(order);
  s.liquorFill = (order.liquorMin + order.liquorMax) / 2;
  s.tiltDeg = 0;

  let sawLocked = false;
  for (let i = 0; i < 15; i++) {
    const evs = stepTeaPourSimulation(s, 0.04, false, () => 0.5);
    if (evs.some((e) => e.type === 'liquor_locked')) sawLocked = true;
  }
  assert.equal(sawLocked, true);
  assert.equal(s.stage, 'swap_vessel');

  // Advance past SWAP_VESSEL_MS
  for (let i = 0; i < Math.ceil(SWAP_VESSEL_MS / 40) + 2; i++) {
    stepTeaPourSimulation(s, 0.04, false, () => 0.5);
  }
  assert.equal(s.stage, 'pour_milk');

  // Now simulate total overflow -> resetting_cup -> fresh empty cup
  s.milkFill = 0.9;
  const ovEvs = stepTeaPourSimulation(s, 0.04, false, () => 0.5);
  assert.ok(ovEvs.some((e) => e.type === 'cup_overflowed'));
  assert.equal(s.stage, 'resetting_cup');

  for (let i = 0; i < Math.ceil(RESET_CUP_MS / 40) + 2; i++) {
    stepTeaPourSimulation(s, 0.04, false, () => 0.5);
  }
  assert.equal(s.stage, 'pour_liquor');
  assert.equal(s.liquorFill, 0);
  assert.equal(s.milkFill, 0);
});

test('Settling milk transitions to stir_malai and 4 alternating clinks blend to served', () => {
  const order = TEA_ORDERS[1];
  const s = createInitialTeaState(order);
  s.stage = 'pour_milk';
  s.liquorFill = order.liquorMin;
  s.milkFill = (order.totalMin + order.totalMax) / 2 - s.liquorFill;

  let sawMilkLocked = false;
  for (let i = 0; i < 15; i++) {
    const evs = stepTeaPourSimulation(s, 0.04, false, () => 0.5);
    if (evs.some((e) => e.type === 'milk_locked')) sawMilkLocked = true;
  }
  assert.equal(sawMilkLocked, true);
  assert.equal(s.stage, 'stir_malai');

  assert.equal(applySpoonStirInput(s, -0.9).clinked, true);
  assert.equal(applySpoonStirInput(s, -0.9).clinked, false, 'Same wall twice must not double-clink');
  assert.equal(applySpoonStirInput(s, 0.9).clinked, true);
  assert.equal(applySpoonStirInput(s, -0.9).clinked, true);
  const last = applySpoonStirInput(s, 0.9);
  assert.equal(last.completed, true);
  assert.equal(s.blendRatio, 1);
  assert.equal(s.stage, 'served');
});

test('pickRandomTeaOrder never immediately repeats lastId', () => {
  for (const ord of TEA_ORDERS) {
    for (let i = 0; i < 10; i++) {
      const next = pickRandomTeaOrder(ord.id, () => (i * 0.1) % 1);
      assert.notEqual(next.id, ord.id);
    }
  }
});
