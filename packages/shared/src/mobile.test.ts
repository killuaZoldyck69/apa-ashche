import assert from 'node:assert/strict';
import test from 'node:test';
import {
  JOYSTICK_CONFIG,
  RECONNECT_CONFIG,
  computeJoystickVector,
} from './mobile.js';

test('mobile config constants match spec defaults', () => {
  assert.equal(RECONNECT_CONFIG.GRACE_SECONDS, 45);
  assert.equal(RECONNECT_CONFIG.STORAGE_KEY, 'apa_ashche_reconnect_v1');
  assert.equal(JOYSTICK_CONFIG.MAX_RADIUS, 48);
  assert.equal(JOYSTICK_CONFIG.DEADZONE, 0.15);
  assert.equal(JOYSTICK_CONFIG.SEND_EPSILON, 0.05);
});

test('computeJoystickVector applies deadzone cutoff and rescales smoothly', () => {
  const { MAX_RADIUS, DEADZONE } = JOYSTICK_CONFIG;

  // Below deadzone -> exact zero
  assert.deepEqual(computeJoystickVector(MAX_RADIUS * 0.1, 0), { dx: 0, dy: 0 });
  assert.deepEqual(computeJoystickVector(0, -MAX_RADIUS * 0.14), { dx: 0, dy: 0 });

  // Exactly at deadzone -> zero (no sudden jump)
  const atDeadzone = computeJoystickVector(MAX_RADIUS * DEADZONE, 0);
  assert.equal(atDeadzone.dx, 0);
  assert.equal(atDeadzone.dy, 0);

  // Midpoint between deadzone and 1 -> scaled magnitude 0.5
  const midNorm = DEADZONE + (1 - DEADZONE) * 0.5;
  const mid = computeJoystickVector(MAX_RADIUS * midNorm, 0);
  assert.ok(Math.abs(mid.dx - 0.5) < 1e-9);
  assert.ok(Math.abs(mid.dy) < 1e-9);
});

test('computeJoystickVector handles all four cardinal directions at full throw', () => {
  const r = JOYSTICK_CONFIG.MAX_RADIUS;

  const right = computeJoystickVector(r, 0);
  assert.ok(Math.abs(right.dx - 1) < 1e-9);
  assert.ok(Math.abs(right.dy) < 1e-9);

  const left = computeJoystickVector(-r, 0);
  assert.ok(Math.abs(left.dx + 1) < 1e-9);
  assert.ok(Math.abs(left.dy) < 1e-9);

  const down = computeJoystickVector(0, r);
  assert.ok(Math.abs(down.dx) < 1e-9);
  assert.ok(Math.abs(down.dy - 1) < 1e-9);

  const up = computeJoystickVector(0, -r);
  assert.ok(Math.abs(up.dx) < 1e-9);
  assert.ok(Math.abs(up.dy + 1) < 1e-9);
});

test('computeJoystickVector clamps diagonal vectors to unit magnitude', () => {
  const diag = computeJoystickVector(100, 100);
  const mag = Math.hypot(diag.dx, diag.dy);
  assert.ok(mag <= 1 + 1e-9);
  assert.ok(Math.abs(mag - 1) < 1e-9);
  assert.ok(Math.abs(diag.dx - Math.SQRT1_2) < 1e-9);
  assert.ok(Math.abs(diag.dy - Math.SQRT1_2) < 1e-9);

  const asym = computeJoystickVector(-200, 150);
  const asymMag = Math.hypot(asym.dx, asym.dy);
  assert.ok(asymMag <= 1 + 1e-9);
  assert.ok(Math.abs(asym.dx - -0.8) < 1e-9);
  assert.ok(Math.abs(asym.dy - 0.6) < 1e-9);
});

test('computeJoystickVector guards against zero, NaN, Infinity, and invalid config', () => {
  assert.deepEqual(computeJoystickVector(0, 0), { dx: 0, dy: 0 });
  assert.deepEqual(computeJoystickVector(Number.NaN, 10), { dx: 0, dy: 0 });
  assert.deepEqual(computeJoystickVector(10, Number.POSITIVE_INFINITY), {
    dx: 0,
    dy: 0,
  });
  assert.deepEqual(computeJoystickVector(Number.NEGATIVE_INFINITY, 0), {
    dx: 0,
    dy: 0,
  });
  assert.deepEqual(computeJoystickVector(20, 20, 0, 0.15), { dx: 0, dy: 0 });
  assert.deepEqual(computeJoystickVector(20, 20, -10, 0.15), { dx: 0, dy: 0 });
  assert.deepEqual(computeJoystickVector(20, 20, 48, 1), { dx: 0, dy: 0 });
  assert.deepEqual(computeJoystickVector(20, 20, 48, -0.1), { dx: 0, dy: 0 });
  assert.deepEqual(computeJoystickVector(20, 20, Number.NaN, 0.15), {
    dx: 0,
    dy: 0,
  });
});
