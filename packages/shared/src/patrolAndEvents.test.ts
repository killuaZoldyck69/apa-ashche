import assert from 'node:assert/strict';
import test from 'node:test';
import { COLLISION_RECTS, resolveCircleWallCollisions } from './map.js';
import {
  BAZAAR_CONFIG,
  PATROL_CONFIG,
  PATROL_WAYPOINTS,
  getEffectivePlayerSpeed,
  getInflationPanicDriftPerSec,
  shouldTriggerCurfewHold,
  stepPatrolAlongWaypoints,
} from './patrolAndEvents.js';

test('PATROL_WAYPOINTS segments never intersect any rect in COLLISION_RECTS (with 24px clearance)', () => {
  const clearance = 24;
  for (let i = 0; i < PATROL_WAYPOINTS.length; i += 1) {
    const a = PATROL_WAYPOINTS[i];
    const b = PATROL_WAYPOINTS[(i + 1) % PATROL_WAYPOINTS.length];
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = a.x + (b.x - a.x) * t;
      const py = a.y + (b.y - a.y) * t;
      const resolved = resolveCircleWallCollisions(px, py, clearance, COLLISION_RECTS);
      assert.ok(
        Math.hypot(resolved.x - px, resolved.y - py) < 1e-6,
        `Segment ${i} (${a.x},${a.y})->(${b.x},${b.y}) hit collision rect near (${px.toFixed(1)},${py.toFixed(1)})`,
      );
    }
  }
});

test('stepPatrolAlongWaypoints advances, turns corners, wraps loop, and sets facingLeft', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
  ];

  // Partial move right
  const s1 = stepPatrolAlongWaypoints(0, 0, 1, square, 40, 1);
  assert.equal(s1.x, 40);
  assert.equal(s1.y, 0);
  assert.equal(s1.targetIdx, 1);
  assert.equal(s1.facingLeft, false);

  // Overshoot corner -> turns down cleanly
  const s2 = stepPatrolAlongWaypoints(80, 0, 1, square, 50, 1);
  assert.equal(s2.x, 100);
  assert.equal(s2.y, 30);
  assert.equal(s2.targetIdx, 2);

  // Wrap around from last waypoint back to index 0 (facingLeft = true moving left)
  const s3 = stepPatrolAlongWaypoints(100, 90, 2, square, 30, 1);
  assert.equal(s3.targetIdx, 0);
  assert.equal(s3.facingLeft, true);
  assert.ok(s3.x < 100 && s3.y < 100);

  // Non-finite / zero safety
  const s0 = stepPatrolAlongWaypoints(10, 20, 1, square, 0, 1, true);
  assert.deepEqual(s0, { x: 10, y: 20, targetIdx: 1, facingLeft: true });
});

test('shouldTriggerCurfewHold enforces all heat, range, and status guards', () => {
  const base = {
    dist: 100,
    sweepRadius: PATROL_CONFIG.SWEEP_RADIUS,
    hasHeat: true,
    isDetained: false,
    isFrozen: false,
    hasImmunity: false,
  };
  assert.equal(shouldTriggerCurfewHold(base), true);
  assert.equal(shouldTriggerCurfewHold({ ...base, dist: PATROL_CONFIG.SWEEP_RADIUS }), true);
  assert.equal(shouldTriggerCurfewHold({ ...base, dist: PATROL_CONFIG.SWEEP_RADIUS + 1 }), false);
  assert.equal(shouldTriggerCurfewHold({ ...base, hasHeat: false }), false);
  assert.equal(shouldTriggerCurfewHold({ ...base, isDetained: true }), false);
  assert.equal(shouldTriggerCurfewHold({ ...base, isFrozen: true }), false);
  assert.equal(shouldTriggerCurfewHold({ ...base, hasImmunity: true }), false);
  assert.equal(shouldTriggerCurfewHold({ ...base, dist: Number.NaN }), false);
});

test('getInflationPanicDriftPerSec triggers passive drift only at >= 1.75x', () => {
  assert.equal(getInflationPanicDriftPerSec(1.25), 0);
  assert.equal(getInflationPanicDriftPerSec(1.74), 0);
  assert.equal(
    getInflationPanicDriftPerSec(1.75),
    BAZAAR_CONFIG.HIGH_INFLATION_PANIC_PER_SEC,
  );
  assert.equal(
    getInflationPanicDriftPerSec(2.3),
    BAZAAR_CONFIG.HIGH_INFLATION_PANIC_PER_SEC,
  );
  assert.equal(getInflationPanicDriftPerSec(Number.NaN), 0);
});

test('getEffectivePlayerSpeed applies fuel_hike slowdown cleanly', () => {
  assert.equal(getEffectivePlayerSpeed(240, ''), 240);
  assert.equal(getEffectivePlayerSpeed(240, 'lpg_shortage'), 240);
  assert.equal(getEffectivePlayerSpeed(240, 'tcb_subsidy_drop'), 240);
  assert.ok(Math.abs(getEffectivePlayerSpeed(240, 'fuel_hike') - 240 * 0.88) < 1e-9);
  assert.equal(getEffectivePlayerSpeed(-10, 'fuel_hike'), 0);
});
