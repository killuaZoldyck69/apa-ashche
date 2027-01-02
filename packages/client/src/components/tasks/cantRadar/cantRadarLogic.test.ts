import assert from 'node:assert/strict';
import test from 'node:test';
import {
  LOCK_DECAY_PER_SEC,
  LOCK_DWELL_SEC,
  RADAR_CX,
  RADAR_CY,
  RADAR_RADIUS,
  RETICLE_RADIUS_PX,
  TARGET_LOCKS,
  createInitialRadarState,
  spawnEdgeContact,
  stepRadarSimulation,
} from './cantRadarLogic';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('createInitialRadarState spawns at least 1 active chopper inside scope with 0 locks', () => {
  const rng = makeSeededRng(101);
  const state = createInitialRadarState(rng);

  assert.equal(state.lockedCount, 0);
  assert.equal(state.completed, false);
  const choppers = state.contacts.filter((c) => c.kind === 'chopper' && !c.locked);
  assert.ok(choppers.length >= 1, 'Expected at least 1 active chopper on frame 1');

  for (const ch of choppers) {
    const dist = Math.hypot(ch.x - RADAR_CX, ch.y - RADAR_CY);
    assert.ok(dist < RADAR_RADIUS, `Chopper should start inside scope (dist=${dist})`);
  }
});

test('spawnEdgeContact aims velocity inward through the radar interior', () => {
  const rng = makeSeededRng(202);
  for (let i = 0; i < 12; i++) {
    const c = spawnEdgeContact('chopper', [], rng, i);
    const startDist = Math.hypot(c.x - RADAR_CX, c.y - RADAR_CY);
    const futureDist = Math.hypot(
      c.x + c.vx * 1.5 - RADAR_CX,
      c.y + c.vy * 1.5 - RADAR_CY,
    );
    assert.ok(
      futureDist < startDist,
      `Contact ${i} should fly inward (start=${startDist.toFixed(1)}, future=${futureDist.toFixed(1)})`,
    );
    assert.ok(
      futureDist < RADAR_RADIUS,
      `Contact ${i} should enter inside radar disc after 1.5s`,
    );
  }
});

test('holding reticle locks choppers faster with holding=true (1.35x) and completes at 3 locks', () => {
  const rng = makeSeededRng(303);

  // Measure progress rate without clamp vs with Active Clamp
  const sIdle = createInitialRadarState(rng);
  const sClamp = createInitialRadarState(makeSeededRng(303));
  const chIdle = sIdle.contacts.find((c) => c.kind === 'chopper')!;
  const chClamp = sClamp.contacts.find((c) => c.kind === 'chopper')!;

  const dt = 0.02;
  for (let i = 0; i < 12; i++) {
    stepRadarSimulation(sIdle, dt, { inside: true, holding: false, x: chIdle.x, y: chIdle.y }, rng);
    stepRadarSimulation(sClamp, dt, { inside: true, holding: true, x: chClamp.x, y: chClamp.y }, rng);
  }

  assert.ok(
    chClamp.lockProgress > chIdle.lockProgress * 1.25,
    `Expected holding clamp to lock ~1.35x faster (idle=${chIdle.lockProgress}, clamp=${chClamp.lockProgress})`,
  );

  // Complete all 3 chopper locks
  const state = createInitialRadarState(makeSeededRng(404));
  const seenEvents: string[] = [];
  for (let step = 0; step < 300 && !state.completed; step++) {
    const target = state.contacts.find((c) => c.kind === 'chopper' && !c.locked);
    assert.ok(target, 'Active chopper must always exist before completion');
    const evs = stepRadarSimulation(
      state,
      0.025,
      { inside: true, holding: true, x: target.x, y: target.y },
      rng,
    );
    for (const ev of evs) seenEvents.push(ev.type);
  }

  assert.equal(state.lockedCount, TARGET_LOCKS);
  assert.equal(state.completed, true);
  assert.equal(
    seenEvents.filter((e) => e === 'chopper_locked').length,
    TARGET_LOCKS,
  );
  assert.ok(seenEvents.includes('all_choppers_locked'));
});

test('moving reticle off a partially locked chopper decays lockProgress without going negative', () => {
  const rng = makeSeededRng(505);
  const state = createInitialRadarState(rng);
  const ch = state.contacts.find((c) => c.kind === 'chopper')!;

  // Build partial lock
  for (let i = 0; i < 15; i++) {
    stepRadarSimulation(state, 0.02, { inside: true, holding: false, x: ch.x, y: ch.y }, rng);
  }
  const peak = ch.lockProgress;
  assert.ok(peak > 0.25 && peak < 1, `Expected partial lock, got ${peak}`);

  // Move reticle far away from chopper
  const awayX = ch.x > RADAR_CX ? RADAR_CX - 110 : RADAR_CX + 110;
  const awayY = ch.y > RADAR_CY ? RADAR_CY - 110 : RADAR_CY + 110;
  stepRadarSimulation(state, 0.03, { inside: true, holding: false, x: awayX, y: awayY }, rng);
  assert.ok(ch.lockProgress < peak, 'Lock progress should decay when reticle moves away');
  assert.ok(
    ch.lockProgress >= peak - LOCK_DECAY_PER_SEC * 0.04,
    'Decay should match LOCK_DECAY_PER_SEC',
  );

  // Decay to zero and verify floor
  for (let i = 0; i < 100; i++) {
    stepRadarSimulation(state, 0.03, { inside: false, holding: false, x: awayX, y: awayY }, rng);
  }
  assert.equal(ch.lockProgress, 0);
});

test('hovering over a civilian contact emits civilian_hovered and never builds lock', () => {
  const rng = makeSeededRng(606);
  const state = createInitialRadarState(rng);
  const civ = state.contacts.find((c) => c.kind === 'civilian')!;
  const ch = state.contacts.find((c) => c.kind === 'chopper')!;
  // Ensure chopper is well outside RETICLE_RADIUS_PX from civilian
  ch.x = civ.x > RADAR_CX ? RADAR_CX - 100 : RADAR_CX + 100;
  ch.y = civ.y > RADAR_CY ? RADAR_CY - 100 : RADAR_CY + 100;
  assert.ok(Math.hypot(civ.x - ch.x, civ.y - ch.y) > RETICLE_RADIUS_PX * 2);

  let civHoverCount = 0;
  for (let i = 0; i < 40; i++) {
    const evs = stepRadarSimulation(
      state,
      0.025,
      { inside: true, holding: true, x: civ.x, y: civ.y },
      rng,
    );
    civHoverCount += evs.filter((e) => e.type === 'civilian_hovered').length;
  }

  assert.ok(civHoverCount >= 1, 'Expected civilian_hovered event');
  assert.equal(civ.lockProgress, 0);
  assert.equal(state.lockedCount, 0);
  assert.equal(state.activeLockProgress, 0);
  assert.ok(LOCK_DWELL_SEC > 0);
});

test('letting an unlocked chopper exit emits chopper_escaped and spawns replacement', () => {
  const rng = makeSeededRng(707);
  const state = createInitialRadarState(rng);
  const ch = state.contacts.find((c) => c.kind === 'chopper')!;

  // Place chopper just beyond the scope edge heading outward
  ch.x = RADAR_CX + RADAR_RADIUS + 19;
  ch.y = RADAR_CY;
  ch.vx = 60;
  ch.vy = 0;

  const evs = stepRadarSimulation(
    state,
    0.03,
    { inside: false, holding: false, x: RADAR_CX, y: RADAR_CY },
    rng,
  );

  assert.ok(evs.some((e) => e.type === 'chopper_escaped'));
  assert.equal(state.escapedCount, 1);
  const replacements = state.contacts.filter((c) => c.kind === 'chopper' && !c.locked);
  assert.ok(replacements.length >= 1, 'Replacement chopper must spawn after escape');
});
