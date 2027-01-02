import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COOL_HOLD_SEC,
  LADLE_DRIP_START_DEG,
  LIFT_DURATION_SEC,
  LOBE_COUNT,
  OVERFLOW_R,
  POUR_SETTLE_MS,
  RESET_SHEET_DURATION_MS,
  SEAL_CX,
  SEAL_CY,
  TARGET_MAX_R,
  TARGET_MIN_R,
  WRIT_CASES,
  createInitialWaxState,
  pickRandomWritCase,
  stepWaxSimulation,
} from './waxSealLogic';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('createInitialWaxState initializes cleanly in pour_wax with 0 puddleRadius and 12 lobe offsets', () => {
  const state = createInitialWaxState(WRIT_CASES[0], makeSeededRng(101));
  assert.equal(state.stage, 'pour_wax');
  assert.equal(state.puddleRadius, 0);
  assert.equal(state.lobeNoise.length, LOBE_COUNT);
  assert.equal(state.completed, false);
  for (const n of state.lobeNoise) {
    assert.ok(n >= 0.94 && n <= 1.06);
  }
});

test('pouring into sweet spot and releasing settles after POUR_SETTLE_MS into stamp_ready', () => {
  const rng = makeSeededRng(202);
  const state = createInitialWaxState(WRIT_CASES[0], rng);

  // Hold pour until puddle enters [TARGET_MIN_R, TARGET_MAX_R]
  for (let i = 0; i < 120 && state.puddleRadius < TARGET_MIN_R; i++) {
    stepWaxSimulation(
      state,
      0.025,
      { holding: true, pointerX: SEAL_CX, pointerY: SEAL_CY, pointerActive: true },
      rng,
    );
  }
  assert.ok(state.ladleTiltDeg > LADLE_DRIP_START_DEG);
  assert.ok(
    state.puddleRadius >= TARGET_MIN_R && state.puddleRadius <= TARGET_MAX_R,
    `Expected puddle in sweet spot, got ${state.puddleRadius}`,
  );

  // Release and settle
  let ready = false;
  const maxSettleSteps = Math.ceil((POUR_SETTLE_MS + 900) / 25);
  for (let i = 0; i < maxSettleSteps && !ready; i++) {
    const evs = stepWaxSimulation(
      state,
      0.025,
      { holding: false, pointerX: SEAL_CX, pointerY: SEAL_CY, pointerActive: false },
      rng,
    );
    if (evs.some((e) => e.type === 'wax_poured_ready')) ready = true;
  }

  assert.equal(ready, true);
  assert.equal(state.stage, 'stamp_ready');
});

test('over-pouring past OVERFLOW_R emits wax_overflowed and recovers cleanly to fresh pour_wax sheet', () => {
  const rng = makeSeededRng(303);
  const state = createInitialWaxState(WRIT_CASES[1], rng);

  let overflowed = false;
  for (let i = 0; i < 200 && !overflowed; i++) {
    const evs = stepWaxSimulation(
      state,
      0.025,
      { holding: true, pointerX: SEAL_CX, pointerY: SEAL_CY, pointerActive: true },
      rng,
    );
    if (evs.some((e) => e.type === 'wax_overflowed')) overflowed = true;
  }
  assert.equal(overflowed, true);
  assert.equal(state.stage, 'resetting_sheet');
  assert.equal(state.overflows, 1);
  assert.ok(state.puddleRadius > OVERFLOW_R);

  // Advance past sheet replacement
  const steps = Math.ceil(RESET_SHEET_DURATION_MS / 25) + 4;
  for (let i = 0; i < steps; i++) {
    stepWaxSimulation(
      state,
      0.025,
      { holding: false, pointerX: SEAL_CX, pointerY: SEAL_CY, pointerActive: false },
      rng,
    );
  }
  assert.equal(state.stage, 'pour_wax');
  assert.equal(state.puddleRadius, 0);
});

test('pressing stamp enters stamping_cool, early lift bounces back cleanly, and full hold seals writ', () => {
  const rng = makeSeededRng(404);
  const state = createInitialWaxState(WRIT_CASES[2], rng);
  state.stage = 'stamp_ready';
  state.puddleRadius = 38;
  state.sealX = SEAL_CX;
  state.sealY = SEAL_CY;

  // Press down
  const pressEvs = stepWaxSimulation(
    state,
    0.025,
    { holding: true, pointerX: SEAL_CX, pointerY: SEAL_CY, pointerActive: true },
    rng,
  );
  assert.ok(pressEvs.some((e) => e.type === 'stamp_pressed'));
  assert.equal(state.stage, 'stamping_cool');

  // Hold briefly then lift early
  for (let i = 0; i < 15; i++) {
    stepWaxSimulation(
      state,
      0.025,
      { holding: true, pointerX: SEAL_CX, pointerY: SEAL_CY, pointerActive: true },
      rng,
    );
  }
  const liftEvs = stepWaxSimulation(
    state,
    0.025,
    { holding: false, pointerX: SEAL_CX, pointerY: SEAL_CY, pointerActive: true },
    rng,
  );
  assert.ok(liftEvs.some((e) => e.type === 'stamp_lifted_early'));
  assert.equal(state.stage, 'stamp_ready');
  assert.equal(state.earlyLifts, 1);

  // Re-press and hold until cured + lifted
  let cured = false;
  let sealed = false;
  const totalSteps = Math.ceil((COOL_HOLD_SEC + LIFT_DURATION_SEC + 1.0) / 0.025);
  for (let i = 0; i < totalSteps && !sealed; i++) {
    const evs = stepWaxSimulation(
      state,
      0.025,
      { holding: true, pointerX: SEAL_CX, pointerY: SEAL_CY, pointerActive: true, autoCenter: true },
      rng,
    );
    if (evs.some((e) => e.type === 'seal_cured')) cured = true;
    if (evs.some((e) => e.type === 'writ_sealed')) sealed = true;
  }
  assert.equal(cured, true);
  assert.equal(sealed, true);
  assert.equal(state.stage, 'sealed');
  assert.equal(state.completed, true);
});

test('pickRandomWritCase never immediately repeats lastId', () => {
  const rng = makeSeededRng(505);
  let lastId = WRIT_CASES[0].id;
  for (let i = 0; i < 20; i++) {
    const next = pickRandomWritCase(lastId, rng);
    assert.notEqual(next.id, lastId);
    lastId = next.id;
  }
});
