import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INTERACT_GRACE_PX,
  calculateCivicStability,
  getNextVentId,
  isWithinInteractRange,
} from '@apa-ashche/shared';

test('calculateCivicStability computes clamped integer percentages', () => {
  assert.equal(calculateCivicStability(0, 0), 0);
  assert.equal(calculateCivicStability(0, 3), 0);
  assert.equal(calculateCivicStability(1, 3), 33);
  assert.equal(calculateCivicStability(2, 3), 67);
  assert.equal(calculateCivicStability(3, 3), 100);
  assert.equal(calculateCivicStability(10, 3), 100);
  assert.equal(calculateCivicStability(-2, 3), 0);
});

test('getNextVentId cycles through all 3 Storm Vents and rejects unknown IDs', () => {
  assert.equal(getNextVentId('vent_karwan'), 'vent_bus');
  assert.equal(getNextVentId('vent_bus'), 'vent_thana');
  assert.equal(getNextVentId('vent_thana'), 'vent_karwan');
  assert.equal(getNextVentId('unknown_vent'), null);
});

test('isWithinInteractRange applies +24px network latency grace buffer', () => {
  assert.equal(isWithinInteractRange(100, 100, 100, 100, 90), true);
  assert.equal(isWithinInteractRange(100 + 90, 100, 100, 100, 90), true);
  assert.equal(
    isWithinInteractRange(100 + 90 + INTERACT_GRACE_PX, 100, 100, 100, 90),
    true,
  );
  assert.equal(
    isWithinInteractRange(100 + 90 + INTERACT_GRACE_PX + 1, 100, 100, 100, 90),
    false,
  );
  assert.equal(isWithinInteractRange(Number.NaN, 100, 100, 100, 90), false);
});
