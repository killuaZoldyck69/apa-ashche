import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DOCK_RECT,
  HOLD_STABLE_MS,
  LAUNCH_PRESETS,
  SAFE_TILT_DEG,
  SAFE_WEIGHT_KG,
  WATER_Y,
  computeHullEquilibrium,
  createInitialLaunchState,
  pickRandomLaunchPreset,
  releaseGrabbedCargo,
  stepLaunchSimulation,
} from './sadarLaunchLogic.js';

function makeRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('All 4 LAUNCH_PRESETS start strictly overloaded and noticeably tilted', () => {
  assert.equal(LAUNCH_PRESETS.length, 4);
  for (const preset of LAUNCH_PRESETS) {
    const eq = computeHullEquilibrium(preset.cargo);
    assert.ok(
      eq.totalWeightKg > SAFE_WEIGHT_KG,
      `Preset ${preset.id} weight=${eq.totalWeightKg} must exceed ${SAFE_WEIGHT_KG}`,
    );
    assert.ok(
      Math.abs(eq.staticTiltDeg) > SAFE_TILT_DEG,
      `Preset ${preset.id} tilt=${eq.staticTiltDeg.toFixed(1)} must exceed ${SAFE_TILT_DEG}`,
    );
  }
});

test('Offloading all sacks yields 0 kg, 0 deg, and safe equilibrium (zero soft-locks)', () => {
  const s = createInitialLaunchState(LAUNCH_PRESETS[0]);
  for (const item of s.cargo) item.status = 'on_dock';

  const eq = computeHullEquilibrium(s.cargo);
  assert.equal(eq.totalWeightKg, 0);
  assert.equal(eq.staticTiltDeg, 0);
  assert.equal(eq.isWeightSafe, true);
  assert.equal(eq.isTiltSafe, true);
});

test('Airborne cargo tossed onto DOCK_RECT lands as on_dock and emits landed_on_dock', () => {
  const s = createInitialLaunchState(LAUNCH_PRESETS[0]);
  const item = s.cargo[0];
  item.status = 'grabbed';
  item.x = DOCK_RECT.x + 60;
  item.y = DOCK_RECT.y - 20;
  releaseGrabbedCargo(s, item.id, 0, 200);

  let landed = false;
  for (let i = 0; i < 20; i++) {
    const evs = stepLaunchSimulation(s, 0.03, makeRng(i + 1));
    if (evs.some((e) => e.type === 'landed_on_dock')) landed = true;
  }
  assert.equal(landed, true);
  assert.equal(item.status, 'on_dock');
  assert.equal(s.dockedCount, 1);
});

test('Cargo falling into river emits river_splash, enters returning_wet, and returns to on_roof', () => {
  const s = createInitialLaunchState(LAUNCH_PRESETS[0]);
  const item = s.cargo[0];
  item.status = 'airborne';
  item.x = 200;
  item.y = WATER_Y + 2;
  item.vx = 0;
  item.vy = 200;

  let splashed = false;
  const evs = stepLaunchSimulation(s, 0.03, makeRng(4));
  if (evs.some((e) => e.type === 'river_splash')) splashed = true;
  assert.equal(splashed, true);
  assert.equal(item.status, 'returning_wet');
  assert.equal(s.riverSplashCount, 1);

  for (let i = 0; i < 25; i++) {
    stepLaunchSimulation(s, 0.03, makeRng(i + 10));
  }
  assert.equal(item.status, 'on_roof');
});

test('Holding safe weight and tilt for HOLD_STABLE_MS completes and emits launch_cleared', () => {
  const s = createInitialLaunchState(LAUNCH_PRESETS[0]);
  for (const item of s.cargo) item.status = 'on_dock';

  let cleared = false;
  for (let i = 0; i < Math.ceil(HOLD_STABLE_MS / 30) + 4; i++) {
    const evs = stepLaunchSimulation(s, 0.03, makeRng(i + 2));
    if (evs.some((e) => e.type === 'launch_cleared')) cleared = true;
  }
  assert.equal(cleared, true);
  assert.equal(s.completed, true);
});

test('pickRandomLaunchPreset never immediately repeats lastId', () => {
  for (const p of LAUNCH_PRESETS) {
    for (let i = 0; i < 10; i++) {
      const next = pickRandomLaunchPreset(p.id, () => (i * 0.1) % 1);
      assert.notEqual(next.id, p.id);
    }
  }
});
