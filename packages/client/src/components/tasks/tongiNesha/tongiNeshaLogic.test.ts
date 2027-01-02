import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLLISION_RECTS,
  INTERACTABLES,
  OBSTACLE_RECTS,
  TASK_DEFINITIONS,
  getZoneMeta,
  resolveCircleWallCollisions,
} from '@apa-ashche/shared';
import {
  CAP_TARGET_DEG,
  DANDY_TARGET_PUFFS,
  NESHA_MODES,
  TARGET_CRUSH_PX,
  TARGET_ROLL_PX,
  createInitialNeshaState,
  pickRandomNeshaMode,
  stepNeshaSimulation,
} from './tongiNeshaLogic.js';

const fixedRng = () => 0.42;

test('tongi_bosti_nesha is registered, inside zone, collision-free, and >= 95px from Tongi siblings', () => {
  const inter = INTERACTABLES.find((i) => i.id === 'tongi_bosti_nesha');
  assert.ok(inter, 'tongi_bosti_nesha missing from INTERACTABLES');
  assert.equal(inter.kind, 'task');
  assert.equal(inter.zoneId, 'tongi_mazar_bosti');
  assert.equal(inter.radius, 90);

  const def = TASK_DEFINITIONS.tongi_bosti_nesha;
  assert.ok(def, 'tongi_bosti_nesha missing from TASK_DEFINITIONS');
  assert.equal(def.zoneId, 'tongi_mazar_bosti');
  assert.equal(def.interactableId, 'tongi_bosti_nesha');
  assert.equal(def.tier, 'core');
  assert.equal(def.minDurationMs, 1_500);
  assert.equal(def.rewardTk, 200);
  assert.equal(def.inflationDelta, -0.05);

  const zone = getZoneMeta('tongi_mazar_bosti');
  assert.ok(
    inter.x >= zone.x + 22 &&
      inter.x <= zone.x + zone.w - 22 &&
      inter.y >= zone.y + 22 &&
      inter.y <= zone.y + zone.h - 22,
    'tongi_bosti_nesha outside tongi_mazar_bosti bounds',
  );

  const resolvedWall = resolveCircleWallCollisions(
    inter.x,
    inter.y,
    22,
    COLLISION_RECTS,
  );
  assert.ok(Math.hypot(resolvedWall.x - inter.x, resolvedWall.y - inter.y) < 1e-6);

  const resolvedObs = resolveCircleWallCollisions(
    inter.x,
    inter.y,
    22,
    OBSTACLE_RECTS,
  );
  assert.ok(Math.hypot(resolvedObs.x - inter.x, resolvedObs.y - inter.y) < 1e-6);

  for (const other of INTERACTABLES) {
    if (other.id === inter.id || other.zoneId !== 'tongi_mazar_bosti') continue;
    const dist = Math.hypot(other.x - inter.x, other.y - inter.y);
    assert.ok(
      dist >= 95,
      `tongi_bosti_nesha too close (${dist.toFixed(1)}px) to ${other.id}`,
    );
  }
});

test('pickRandomNeshaMode never immediately repeats lastMode', () => {
  for (const mode of NESHA_MODES) {
    for (let i = 0; i < 20; i++) {
      const r = i / 20;
      const picked = pickRandomNeshaMode(mode, () => r);
      assert.notEqual(picked, mode);
      assert.ok(NESHA_MODES.includes(picked));
    }
  }
});

test('dandy: sweet-spot release completes at 3 puffs; over-inhale cough preserves prior puffs', () => {
  let state = createInitialNeshaState('dandy', fixedRng);

  // Puff 1 (hold ~0.88s -> gauge ~0.77, inside [0.62, 0.96])
  for (let i = 0; i < 22; i++) {
    state = stepNeshaSimulation(state, 0.04, { holding: true }, fixedRng).state;
  }
  assert.ok(
    state.dandy.inhaleGauge >= 0.62 && state.dandy.inhaleGauge <= 0.96,
    `Expected sweet-spot gauge, got ${state.dandy.inhaleGauge}`,
  );
  let res = stepNeshaSimulation(state, 0.02, { holding: false }, fixedRng);
  state = res.state;
  assert.equal(state.dandy.puffsDone, 1);
  assert.ok(res.events.some((e) => e.type === 'dandy_puff'));

  // Wait out 380ms refill
  for (let i = 0; i < 12; i++) {
    state = stepNeshaSimulation(state, 0.04, { holding: false }, fixedRng).state;
  }

  // Trigger over-inhale cough (> 1.05) and ensure puffsDone === 1 is preserved
  let sawCough = false;
  for (let i = 0; i < 40; i++) {
    res = stepNeshaSimulation(state, 0.04, { holding: true }, fixedRng);
    state = res.state;
    if (res.events.some((e) => e.type === 'dandy_cough')) {
      sawCough = true;
      break;
    }
  }
  assert.ok(sawCough, 'Expected dandy_cough event on over-inhale');
  assert.equal(state.dandy.puffsDone, 1);

  // Release and wait out 700ms cough shake
  state = stepNeshaSimulation(state, 0.02, { holding: false }, fixedRng).state;
  for (let i = 0; i < 22; i++) {
    state = stepNeshaSimulation(state, 0.04, { holding: false }, fixedRng).state;
  }

  // Complete puffs 2 & 3
  for (let puff = 2; puff <= DANDY_TARGET_PUFFS; puff++) {
    for (let i = 0; i < 22; i++) {
      state = stepNeshaSimulation(state, 0.04, { holding: true }, fixedRng).state;
    }
    res = stepNeshaSimulation(state, 0.02, { holding: false }, fixedRng);
    state = res.state;
    assert.equal(state.dandy.puffsDone, puff);
    if (puff < DANDY_TARGET_PUFFS) {
      for (let i = 0; i < 12; i++) {
        state = stepNeshaSimulation(state, 0.04, { holding: false }, fixedRng).state;
      }
    }
  }
  assert.equal(state.completed, true);
  assert.ok(res.events.some((e) => e.type === 'completed'));
});

test('ganja: deterministically progresses crush -> roll -> light -> completed', () => {
  let state = createInitialNeshaState('ganja', fixedRng);
  assert.equal(state.ganja.stage, 'crush');

  // Crush
  let res = stepNeshaSimulation(
    state,
    0.04,
    { holding: true, pointerX: 250, pointerY: 175, dragDistPx: TARGET_CRUSH_PX },
    fixedRng,
  );
  state = res.state;
  assert.equal(state.ganja.stage, 'roll');
  assert.ok(res.events.some((e) => e.type === 'ganja_stage' && e.stage === 'roll'));

  // Roll
  res = stepNeshaSimulation(
    state,
    0.04,
    { holding: true, pointerX: 250, pointerY: 180, dragDx: TARGET_ROLL_PX, dragDy: 0 },
    fixedRng,
  );
  state = res.state;
  assert.equal(state.ganja.stage, 'light');
  assert.ok(res.events.some((e) => e.type === 'ganja_stage' && e.stage === 'light'));

  // Release edge before lighting so press triggers lighter_flick
  state = stepNeshaSimulation(state, 0.02, { holding: false }, fixedRng).state;
  let sawFlick = false;
  for (let i = 0; i < 45 && !state.completed; i++) {
    res = stepNeshaSimulation(state, 0.04, { holding: true }, fixedRng);
    state = res.state;
    if (res.events.some((e) => e.type === 'lighter_flick')) sawFlick = true;
  }
  assert.ok(sawFlick, 'Expected lighter_flick event');
  assert.equal(state.completed, true);
});

test('yaba: aligned lighter completes cleanly; off-track stalls/decays without soft-locking', () => {
  let state = createInitialNeshaState('yaba', fixedRng);

  // Track pill for ~1.5s to build partial progress
  for (let i = 0; i < 40; i++) {
    state = stepNeshaSimulation(
      state,
      0.04,
      { pointerActive: true, pointerX: state.yaba.pillX },
      fixedRng,
    ).state;
  }
  const midProgress = state.yaba.vaporProgress;
  assert.ok(midProgress > 0.3 && midProgress < 0.7, `Unexpected progress ${midProgress}`);

  // Move far off-track (> 48px) and confirm gentle stall/decay without crash
  const offX = state.yaba.pillX > 260 ? 95 : 425;
  for (let i = 0; i < 15; i++) {
    state = stepNeshaSimulation(
      state,
      0.04,
      { pointerActive: true, pointerX: offX },
      fixedRng,
    ).state;
  }
  assert.ok(state.yaba.vaporProgress < midProgress);
  assert.ok(state.yaba.vaporProgress >= 0);

  // Re-align and finish cleanly
  for (let i = 0; i < 120 && !state.completed; i++) {
    state = stepNeshaSimulation(
      state,
      0.04,
      { pointerActive: true, pointerX: state.yaba.pillX },
      fixedRng,
    ).state;
  }
  assert.equal(state.completed, true);
});

test('phensedyl: twist_cap -> chug, sweet-spot completes, over-tilt gags preserving progress', () => {
  let state = createInitialNeshaState('phensedyl', fixedRng);
  assert.equal(state.phensedyl.stage, 'twist_cap');

  // Circular twist cap >= 380 deg
  let sawPop = false;
  for (let i = 0; i < 10; i++) {
    const res = stepNeshaSimulation(
      state,
      0.03,
      { holding: true, capDeltaDeg: 45 },
      fixedRng,
    );
    state = res.state;
    if (res.events.some((e) => e.type === 'cap_pop')) sawPop = true;
  }
  assert.ok(sawPop, 'Expected cap_pop event');
  assert.equal(state.phensedyl.stage, 'chug');

  // Hold to over-tilt > 58 deg and trigger gag
  let sawGag = false;
  for (let i = 0; i < 60; i++) {
    const res = stepNeshaSimulation(state, 0.04, { holding: true }, fixedRng);
    state = res.state;
    if (res.events.some((e) => e.type === 'phensedyl_gag')) {
      sawGag = true;
      break;
    }
  }
  assert.ok(sawGag, 'Expected phensedyl_gag event on over-tilt');
  const savedProgress = state.phensedyl.gulpProgress;
  assert.ok(savedProgress > 0, 'Expected partial gulpProgress before over-tilt');

  // Wait out gag pause
  for (let i = 0; i < 16; i++) {
    state = stepNeshaSimulation(state, 0.04, { holding: false }, fixedRng).state;
  }
  assert.equal(state.phensedyl.gulpProgress, savedProgress);

  // Feather tilt inside sweet spot [30, 54] until completed
  for (let i = 0; i < 240 && !state.completed; i++) {
    const shouldHold = state.phensedyl.tiltDeg < 42;
    state = stepNeshaSimulation(state, 0.04, { holding: shouldHold }, fixedRng).state;
  }
  assert.equal(state.completed, true);
  assert.equal(CAP_TARGET_DEG, 380);
});
