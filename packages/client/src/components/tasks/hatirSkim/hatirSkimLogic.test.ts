import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BASKET_X,
  INITIAL_TRASH_COUNT,
  MIN_SPAWN_SPACING_PX,
  NET_CAPACITY,
  TARGET_COLLECT,
  WATER_RECT,
  createInitialSkimState,
  getBasketY,
  stepSkimSimulation,
} from './hatirSkimLogic';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('createInitialSkimState spawns 8 non-overlapping trash items, 1 duck, 0 collected, 0 purity', () => {
  const state = createInitialSkimState(makeSeededRng(101));
  assert.equal(state.items.length, INITIAL_TRASH_COUNT);
  assert.ok(state.items.every((i) => i.status === 'floating'));
  assert.equal(state.collectedCount, 0);
  assert.equal(state.waterPurity, 0);
  assert.ok(state.duck);

  for (const item of state.items) {
    assert.ok(item.x >= WATER_RECT.x && item.x <= WATER_RECT.x + WATER_RECT.w);
    assert.ok(item.y >= WATER_RECT.y && item.y <= WATER_RECT.y + WATER_RECT.h);
  }

  for (let i = 0; i < state.items.length; i++) {
    for (let j = i + 1; j < state.items.length; j++) {
      const dist = Math.hypot(
        state.items[i].x - state.items[j].x,
        state.items[i].y - state.items[j].y,
      );
      assert.ok(
        dist >= MIN_SPAWN_SPACING_PX - 1e-3,
        `Items ${i} and ${j} too close: ${dist.toFixed(1)}`,
      );
    }
  }
});

test('sweeping net scoops up to NET_CAPACITY (3), emits trash_scooped & net_full, refuses 4th item', () => {
  const rng = makeSeededRng(202);
  const state = createInitialSkimState(rng);

  let scoopedCount = 0;
  let sawNetFull = false;

  // Sweep net over first 4 items one by one
  for (let i = 0; i < 4; i++) {
    const target = state.items[i];
    state.netX = target.x;
    state.netY = target.y;
    const evs = stepSkimSimulation(
      state,
      0.02,
      { active: true, x: target.x, y: target.y },
      rng,
    );
    scoopedCount += evs.filter((e) => e.type === 'trash_scooped').length;
    if (evs.some((e) => e.type === 'net_full')) sawNetFull = true;
  }

  assert.equal(scoopedCount, NET_CAPACITY);
  assert.equal(sawNetFull, true);
  assert.equal(state.items.filter((i) => i.status === 'in_net').length, NET_CAPACITY);
  assert.equal(state.items[3].status, 'floating', '4th item must remain floating when net is full');
});

test('moving loaded net to basket dumps, increments collectedCount, raises waterPurity, and completes at 7', () => {
  const rng = makeSeededRng(303);
  const state = createInitialSkimState(rng);

  let sawCleaned = false;
  for (let iter = 0; iter < 500 && !state.completed; iter++) {
    const inNet = state.items.filter((i) => i.status === 'in_net').length;
    const tumbling = state.items.some((i) => i.status === 'tumbling_to_basket');
    const basketY = getBasketY(state.elapsedSec);

    let tx = BASKET_X;
    let ty = basketY;

    if (inNet < NET_CAPACITY && !tumbling && state.collectedCount + inNet < TARGET_COLLECT) {
      const nextFloat = state.items.find((i) => i.status === 'floating');
      if (nextFloat) {
        tx = nextFloat.x;
        ty = nextFloat.y;
      }
    }

    const evs = stepSkimSimulation(state, 0.03, { active: true, x: tx, y: ty }, rng);
    if (evs.some((e) => e.type === 'lake_cleaned')) {
      sawCleaned = true;
    }
  }

  assert.equal(state.collectedCount >= TARGET_COLLECT, true);
  assert.equal(sawCleaned, true);
  assert.equal(state.completed, true);
  assert.ok(state.waterPurity > 0.5);
});

test('bumping the duck emits duck_bumped with zero penalty', () => {
  const rng = makeSeededRng(404);
  const state = createInitialSkimState(rng);
  state.collectedCount = 2;
  state.netX = state.duck.x;
  state.netY = state.duck.y;

  const evs = stepSkimSimulation(
    state,
    0.02,
    { active: true, x: state.duck.x, y: state.duck.y },
    rng,
  );

  assert.ok(evs.some((e) => e.type === 'duck_bumped'));
  assert.equal(state.duckBumps, 1);
  assert.equal(state.collectedCount, 2);
});

test('drifting items wrap safely so available trash never drops below TARGET_COLLECT - collectedCount', () => {
  const rng = makeSeededRng(505);
  const state = createInitialSkimState(rng);
  state.items.forEach((i) => {
    i.x = 407; // push past right edge
  });

  stepSkimSimulation(state, 0.03, { active: false, x: 200, y: 150 }, rng);
  const available = state.items.filter((i) => i.status !== 'collected').length;
  assert.ok(available >= TARGET_COLLECT - state.collectedCount);
  assert.ok(state.items.every((i) => i.x >= 18 && i.x <= 408));
});
