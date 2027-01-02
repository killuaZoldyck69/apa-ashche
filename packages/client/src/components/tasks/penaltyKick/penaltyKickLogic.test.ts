import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GOAL_BOTTOM,
  GOAL_LEFT,
  GOAL_RIGHT,
  GOAL_TOP,
  SPOT_X,
  SPOT_Y,
  TARGET_GOALS,
  computeShotFromSwipe,
  createInitialPenaltyState,
  launchPenaltyShot,
  stepPenaltySimulation,
} from './penaltyKickLogic';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('computeShotFromSwipe rejects downward/short drags, computes signed curve, and bounds power', () => {
  // Too short
  const shortShot = computeShotFromSwipe([
    { x: SPOT_X, y: SPOT_Y, tMs: 0 },
    { x: SPOT_X, y: SPOT_Y - 12, tMs: 40 },
  ]);
  assert.equal(shortShot.valid, false);

  // Downward
  const downShot = computeShotFromSwipe([
    { x: SPOT_X, y: SPOT_Y, tMs: 0 },
    { x: SPOT_X, y: SPOT_Y + 45, tMs: 60 },
  ]);
  assert.equal(downShot.valid, false);

  // Curved rightward vs leftward midpoint
  const rightCurve = computeShotFromSwipe([
    { x: SPOT_X, y: SPOT_Y, tMs: 0 },
    { x: SPOT_X + 32, y: SPOT_Y - 75, tMs: 80 },
    { x: SPOT_X, y: SPOT_Y - 150, tMs: 160 },
  ]);
  const leftCurve = computeShotFromSwipe([
    { x: SPOT_X, y: SPOT_Y, tMs: 0 },
    { x: SPOT_X - 32, y: SPOT_Y - 75, tMs: 80 },
    { x: SPOT_X, y: SPOT_Y - 150, tMs: 160 },
  ]);

  assert.equal(rightCurve.valid, true);
  assert.equal(leftCurve.valid, true);
  assert.ok(rightCurve.power >= 0.35 && rightCurve.power <= 1.0);
  assert.equal(Math.sign(rightCurve.spinCurveX), -Math.sign(leftCurve.spinCurveX));
  assert.notEqual(rightCurve.spinCurveX, 0);
  assert.equal(rightCurve.previewPoints.length, 12);
});

test('upper-corner shots score goals, ripple net, and win at 2 goals', () => {
  const rng = makeSeededRng(101);
  const state = createInitialPenaltyState(rng);
  state.windX = 0;

  let sawMatchWon = false;
  for (let g = 0; g < TARGET_GOALS; g++) {
    const cornerX = g === 0 ? GOAL_LEFT + 34 : GOAL_RIGHT - 34;
    launchPenaltyShot(
      state,
      {
        valid: true,
        targetX: cornerX,
        targetY: GOAL_TOP + 26,
        power: 0.95,
        spinCurveX: 0,
        previewPoints: [],
      },
      rng,
    );

    let scored = false;
    for (let i = 0; i < 120 && !scored; i++) {
      const evs = stepPenaltySimulation(state, 0.025, rng);
      if (evs.some((e) => e.type === 'goal_scored')) {
        scored = true;
        assert.equal(state.netRipple.active, true);
      }
      if (evs.some((e) => e.type === 'match_won')) {
        sawMatchWon = true;
      }
    }
    assert.equal(scored, true, `Goal ${g + 1} should have scored`);

    // Allow auto-reset before second shot
    if (g < TARGET_GOALS - 1) {
      for (let i = 0; i < 50 && state.phase !== 'aiming'; i++) {
        stepPenaltySimulation(state, 0.025, rng);
      }
      assert.equal(state.phase, 'aiming');
    }
  }

  assert.equal(state.goalsScored, TARGET_GOALS);
  assert.equal(state.completed, true);
  assert.equal(sawMatchWon, true);
});

test('shots grazing posts/crossbar emit woodwork_hit', () => {
  const rng = makeSeededRng(202);
  const state = createInitialPenaltyState(rng);
  state.windX = 0;

  launchPenaltyShot(
    state,
    {
      valid: true,
      targetX: GOAL_LEFT,
      targetY: (GOAL_TOP + GOAL_BOTTOM) / 2,
      power: 0.9,
      spinCurveX: 0,
      previewPoints: [],
    },
    rng,
  );

  let hitWoodwork = false;
  for (let i = 0; i < 100 && !hitWoodwork; i++) {
    const evs = stepPenaltySimulation(state, 0.025, rng);
    if (evs.some((e) => e.type === 'woodwork_hit')) hitWoodwork = true;
  }
  assert.equal(hitWoodwork, true);
  assert.equal(state.phase, 'post_rebound');
});

test('shots hitting keeper bounds emit shot_saved and auto-reset cleanly', () => {
  const rng = makeSeededRng(303);
  const state = createInitialPenaltyState(rng);
  state.windX = 0;
  state.keeper.x = 270;
  state.keeper.y = 148;

  launchPenaltyShot(
    state,
    {
      valid: true,
      targetX: 270,
      targetY: 148,
      power: 0.65,
      spinCurveX: 0,
      previewPoints: [],
    },
    rng,
  );

  let saved = false;
  for (let i = 0; i < 100 && !saved; i++) {
    const evs = stepPenaltySimulation(state, 0.025, rng);
    if (evs.some((e) => e.type === 'shot_saved')) saved = true;
  }
  assert.equal(saved, true);
  assert.equal(state.phase, 'saved_reset');

  // Auto-reset back to aiming
  for (let i = 0; i < 60 && (state.phase as string) !== 'aiming'; i++) {
    stepPenaltySimulation(state, 0.025, rng);
  }
  assert.equal(state.phase, 'aiming');
  assert.equal(state.ball.x, SPOT_X);
  assert.equal(state.ball.y, SPOT_Y);
});
