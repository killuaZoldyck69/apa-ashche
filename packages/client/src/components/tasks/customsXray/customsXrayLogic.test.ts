import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BELT_Y,
  ESCAPE_X,
  SEIZE_CHUTE_RECT,
  TUNNEL_MIN_X,
  canGrabBag,
  createInitialXrayState,
  evaluateBagRelease,
  startTossToChute,
  stepConveyorSimulation,
} from './customsXrayLogic.js';

function makeRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('createInitialXrayState guarantees >= 3 contraband bags in first 6 and max 2 innocent in a row', () => {
  for (const seed of [1, 7, 42, 99, 2026]) {
    const state = createInitialXrayState(makeRng(seed));
    const firstSix = [
      state.bags[0],
      ...state.spawnQueue.slice(0, 5),
    ];
    assert.equal(firstSix.length, 6);

    const contrabandCount = firstSix.filter((b) => b.isContraband).length;
    assert.ok(contrabandCount >= 3, `Expected >=3 contraband in first 6, got ${contrabandCount}`);

    let innocentStreak = 0;
    for (const b of firstSix) {
      if (!b.isContraband) {
        innocentStreak += 1;
        assert.ok(innocentStreak <= 2, 'Should never have >2 innocent bags back-to-back');
      } else {
        innocentStreak = 0;
      }
    }
  }
});

test('stepConveyorSimulation emits contraband_escaped and enqueues replacement contraband', () => {
  const state = createInitialXrayState(makeRng(12));
  const bag = state.bags[0];
  bag.isContraband = true;
  bag.x = ESCAPE_X - 2;
  const beforeContrabandInQueue = state.spawnQueue.filter((a) => a.isContraband).length;

  const events = stepConveyorSimulation(state, 0.05, false, makeRng(13));
  assert.ok(events.some((e) => e.type === 'contraband_escaped'));
  assert.equal(state.missedCount, 1);

  const afterContrabandInQueue = state.spawnQueue.filter((a) => a.isContraband).length;
  assert.ok(
    afterContrabandInQueue >= beforeContrabandInQueue,
    'Replacement contraband bag must be enqueued to prevent soft-lock',
  );
});

test('canGrabBag allows grabbing in/after tunnel and blocks far-left un-scanned bags', () => {
  const state = createInitialXrayState(makeRng(3));
  const bag = state.bags[0];

  bag.x = 40;
  assert.equal(canGrabBag(bag), false);

  bag.x = TUNNEL_MIN_X;
  assert.equal(canGrabBag(bag), true);

  bag.status = 'dragging';
  assert.equal(canGrabBag(bag), false);
});

test('evaluateBagRelease routes chute drops/flings to tossing_to_chute and away drops to returning_to_belt', () => {
  const state = createInitialXrayState(makeRng(5));
  const bag = state.bags[0];

  // Directly inside chute
  bag.x = SEIZE_CHUTE_RECT.x + 50;
  bag.y = SEIZE_CHUTE_RECT.y + 30;
  assert.equal(evaluateBagRelease(bag, 0, 0), 'tossing_to_chute');

  // Just above chute, flung downward with momentum
  bag.x = SEIZE_CHUTE_RECT.x + 60;
  bag.y = SEIZE_CHUTE_RECT.y - 24;
  assert.equal(evaluateBagRelease(bag, 0, 320), 'tossing_to_chute');

  // Far left on belt, no downward fling
  bag.x = 40;
  bag.y = BELT_Y;
  assert.equal(evaluateBagRelease(bag, 0, 0), 'returning_to_belt');
});

test('Tossing contraband increments seizedCount; tossing innocent emits wrong_seizure and returns safely', () => {
  const state = createInitialXrayState(makeRng(19));
  const bag = state.bags[0];

  // Case 1: innocent bag
  bag.isContraband = false;
  bag.x = 285;
  bag.y = 250;
  startTossToChute(bag, 0, 0);
  let sawWrong = false;
  for (let i = 0; i < 15; i++) {
    const evs = stepConveyorSimulation(state, 0.03, false);
    if (evs.some((e) => e.type === 'wrong_seizure')) sawWrong = true;
  }
  assert.equal(sawWrong, true);
  assert.equal(state.seizedCount, 0);
  assert.equal(state.wrongCount, 1);

  // Case 2: contraband bag
  bag.isContraband = true;
  bag.x = 285;
  bag.y = 250;
  startTossToChute(bag, 0, 0);
  let sawSeized = false;
  for (let i = 0; i < 15; i++) {
    const evs = stepConveyorSimulation(state, 0.03, false);
    if (evs.some((e) => e.type === 'seized_contraband')) sawSeized = true;
  }
  assert.equal(sawSeized, true);
  assert.equal(state.seizedCount, 1);
});
