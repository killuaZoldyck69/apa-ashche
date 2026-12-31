import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AIM_STUB_LENGTH,
  BASELINE_MAX_X,
  BASELINE_MIN_X,
  BASELINE_Y,
  COIN_MASS,
  COIN_RADIUS,
  COIN_RESTITUTION,
  MAX_LAUNCH_SPEED,
  PLAY_MAX,
  PLAY_MIN,
  POCKETS,
  STRIKER_MASS,
  STRIKER_RADIUS,
  WALL_RESTITUTION,
  areAllPiecesSettled,
  computeAimPreview,
  createInitialCarromState,
  findClearBaselineX,
  findClearBoardSpot,
  getStriker,
  isBaselinePositionClear,
  stepCarromPhysics,
  type CarromState,
} from './carromPhysics.js';

function makeRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('Initial rack spawns 1 striker, 1 queen, 4 blocker coins with zero overlaps across seeds', () => {
  for (const seed of [1, 7, 42, 99, 2026]) {
    const state = createInitialCarromState(makeRng(seed));
    assert.equal(state.pieces.length, 6);
    assert.equal(state.pieces.filter((p) => p.type === 'striker').length, 1);
    assert.equal(state.pieces.filter((p) => p.type === 'queen').length, 1);
    assert.equal(state.pieces.filter((p) => p.type === 'white').length, 2);
    assert.equal(state.pieces.filter((p) => p.type === 'black').length, 2);

    for (let i = 0; i < state.pieces.length; i++) {
      const a = state.pieces[i];
      for (let j = i + 1; j < state.pieces.length; j++) {
        const b = state.pieces[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(
          dist >= a.r + b.r + 0.5,
          `Pieces ${a.id} and ${b.id} overlap (dist=${dist.toFixed(2)}) for seed=${seed}`,
        );
      }
    }
    assert.equal(areAllPiecesSettled(state), true);
  }
});

test('Elastic head-on collision transfers momentum accurately and separates overlapping discs', () => {
  const state: CarromState = {
    pieces: [
      {
        id: 'striker',
        type: 'striker',
        x: 200,
        y: 230,
        vx: 400,
        vy: 0,
        r: STRIKER_RADIUS,
        mass: STRIKER_MASS,
        pocketed: false,
        sinking: false,
        sinkProgress: 0,
        sinkPocketIndex: -1,
        sinkStartX: 0,
        sinkStartY: 0,
      },
      {
        id: 'queen',
        type: 'queen',
        x: 229,
        y: 230,
        vx: 0,
        vy: 0,
        r: COIN_RADIUS,
        mass: COIN_MASS,
        pocketed: false,
        sinking: false,
        sinkProgress: 0,
        sinkPocketIndex: -1,
        sinkStartX: 0,
        sinkStartY: 0,
      },
    ],
  };

  const events = stepCarromPhysics(state, 0.016);
  assert.ok(events.collisions.length >= 1, 'Expected a CollisionEvent');
  assert.equal(events.collisions[0].involvedStriker, true);

  const [striker, queen] = state.pieces;
  const dist = Math.hypot(queen.x - striker.x, queen.y - striker.y);
  assert.ok(
    dist >= striker.r + queen.r - 1e-6,
    `Pieces must be separated without sticking (dist=${dist.toFixed(3)})`,
  );

  // Queen should receive large forward velocity roughly matching elastic impulse formula
  const expectedImpulse =
    ((1 + COIN_RESTITUTION) * 400) / (1 / STRIKER_MASS + 1 / COIN_MASS);
  const idealQueenVx = expectedImpulse / COIN_MASS;
  assert.ok(
    queen.vx > idealQueenVx * 0.9 && queen.vx <= idealQueenVx * 1.02,
    `Queen vx=${queen.vx.toFixed(1)} should be close to ${idealQueenVx.toFixed(1)}`,
  );
  assert.ok(striker.vx < 400 && striker.vx > 0, 'Striker should slow down but keep moving forward');
});

test('High-speed striker at MAX_LAUNCH_SPEED reflects off walls without tunneling', () => {
  const state: CarromState = {
    pieces: [
      {
        id: 'striker',
        type: 'striker',
        x: 230,
        y: 230,
        vx: MAX_LAUNCH_SPEED,
        vy: 0,
        r: STRIKER_RADIUS,
        mass: STRIKER_MASS,
        pocketed: false,
        sinking: false,
        sinkProgress: 0,
        sinkPocketIndex: -1,
        sinkStartX: 0,
        sinkStartY: 0,
      },
    ],
  };

  let totalRailHits = 0;
  let sawReversedVx = false;
  for (let frame = 0; frame < 40; frame++) {
    const events = stepCarromPhysics(state, 0.033);
    totalRailHits += events.railHits.length;
    const s = getStriker(state);
    assert.ok(
      s.x >= PLAY_MIN + s.r - 1e-6 && s.x <= PLAY_MAX - s.r + 1e-6,
      `Striker tunneled outside X bounds: x=${s.x}`,
    );
    assert.ok(
      s.y >= PLAY_MIN + s.r - 1e-6 && s.y <= PLAY_MAX - s.r + 1e-6,
      `Striker tunneled outside Y bounds: y=${s.y}`,
    );
    if (s.vx < 0) sawReversedVx = true;
  }
  assert.ok(totalRailHits >= 1, 'Expected at least one RailHitEvent');
  assert.equal(sawReversedVx, true, `Expected velocity reversal with restitution=${WALL_RESTITUTION}`);
});

test('Coin entering corner pocket emits PocketEvent, sinks smoothly, and settles as pocketed', () => {
  const tl = POCKETS[0];
  const state: CarromState = {
    pieces: [
      {
        id: 'queen',
        type: 'queen',
        x: tl.x + 28,
        y: tl.y + 28,
        vx: -260,
        vy: -260,
        r: COIN_RADIUS,
        mass: COIN_MASS,
        pocketed: false,
        sinking: false,
        sinkProgress: 0,
        sinkPocketIndex: -1,
        sinkStartX: 0,
        sinkStartY: 0,
      },
    ],
  };

  let sawPocket = false;
  for (let i = 0; i < 40; i++) {
    const events = stepCarromPhysics(state, 0.016);
    if (events.pockets.some((p) => p.pieceType === 'queen' && p.pocketIndex === 0)) {
      sawPocket = true;
    }
  }

  assert.equal(sawPocket, true, 'Expected PocketEvent for queen in pocket 0');
  assert.equal(state.pieces[0].pocketed, true, 'Queen should finish sinking and become pocketed');
  assert.equal(state.pieces[0].sinking, false);
  assert.equal(areAllPiecesSettled(state), true);
});

test('isBaselinePositionClear and findClearBaselineX nudge striker away from blockers', () => {
  const state = createInitialCarromState(makeRng(11));
  const blocker = state.pieces.find((p) => p.id === 'white_2')!;
  blocker.x = 230;
  blocker.y = BASELINE_Y;

  assert.equal(isBaselinePositionClear(230, state.pieces), false);
  const nudged = findClearBaselineX(230, state.pieces);
  assert.ok(nudged >= BASELINE_MIN_X && nudged <= BASELINE_MAX_X);
  assert.equal(isBaselinePositionClear(nudged, state.pieces), true);
  assert.notEqual(nudged, 230);

  // Also ensure findClearBoardSpot returns a clear alternative when home is occupied
  const queenSpot = findClearBoardSpot(230, 178, COIN_RADIUS, state.pieces);
  assert.ok(Math.hypot(queenSpot.x - 230, queenSpot.y - 178) > 0);
});

test('computeAimPreview returns rail bounce stub and coin deflection stub', () => {
  const state = createInitialCarromState(makeRng(5));
  const striker = getStriker(state);

  // Straight up hits the diamond cluster (coin)
  const coinPreview = computeAimPreview(striker.x, striker.y, 0, -1, state.pieces);
  assert.equal(coinPreview.hitType, 'coin');
  assert.ok(coinPreview.stubEndX !== undefined && coinPreview.stubEndY !== undefined);
  const coinStubLen = Math.hypot(
    coinPreview.stubEndX - (coinPreview.stubStartX ?? 0),
    coinPreview.stubEndY - (coinPreview.stubStartY ?? 0),
  );
  assert.ok(Math.abs(coinStubLen - AIM_STUB_LENGTH) < 0.5);

  // Aiming left hits the left rail
  const railPreview = computeAimPreview(striker.x, striker.y, -1, -0.35, []);
  assert.equal(railPreview.hitType, 'rail');
  assert.ok(railPreview.stubEndX !== undefined && railPreview.stubEndY !== undefined);
  const railStubLen = Math.hypot(
    railPreview.stubEndX - (railPreview.stubStartX ?? 0),
    railPreview.stubEndY - (railPreview.stubStartY ?? 0),
  );
  assert.ok(Math.abs(railStubLen - AIM_STUB_LENGTH) < 0.5);
});
