import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BUS_JAM_PRESETS,
  EXIT_ROW,
  WIN_TARGET_COL,
  applyVehicleMove,
  cloneVehicles,
  getBlockingVehicleAt,
  getSlideBounds,
  isJamCleared,
  pickRandomBusJamPreset,
  solveBusJamBfs,
  validateBoard,
} from './busJamLogic.js';

test('All 7 BUS_JAM_PRESETS pass validateBoard and solveBusJamBfs with 4 <= minMoves <= 7', () => {
  assert.equal(BUS_JAM_PRESETS.length, 7, 'Expected 7 curated Dhaka presets');

  for (const preset of BUS_JAM_PRESETS) {
    const valid = validateBoard(preset.vehicles);
    assert.equal(
      valid.valid,
      true,
      `Preset ${preset.id} invalid: ${valid.reason ?? 'unknown'}`,
    );

    const solved = solveBusJamBfs(preset.vehicles);
    assert.equal(solved.solvable, true, `Preset ${preset.id} is NOT solvable!`);
    assert.ok(
      solved.minMoves >= 4 && solved.minMoves <= 7,
      `Preset ${preset.id} minMoves=${solved.minMoves} outside required [4, 7] range`,
    );
    assert.ok(solved.firstHintMove, `Preset ${preset.id} missing firstHintMove`);

    const hintVehicle = preset.vehicles.find((v) => v.id === solved.firstHintMove!.vehicleId);
    assert.ok(hintVehicle, `Hint references missing vehicle ${solved.firstHintMove.vehicleId}`);
    const bounds = getSlideBounds(preset.vehicles, hintVehicle.id);
    assert.ok(
      solved.firstHintMove.targetPos >= bounds.minPos &&
        solved.firstHintMove.targetPos <= bounds.maxPos,
      `Hint move for ${preset.id} out of bounds`,
    );
  }
});

test('getSlideBounds and getBlockingVehicleAt stop accurately at grid edges and neighbors', () => {
  const vehicles = [
    {
      id: 'brtc',
      brand: 'brtc' as const,
      labelBn: 'বিআরটিসি',
      orientation: 'h' as const,
      length: 2 as const,
      row: EXIT_ROW,
      col: 1,
      isTarget: true,
    },
    {
      id: 'raida_block',
      brand: 'raida' as const,
      labelBn: 'রাইদা',
      orientation: 'v' as const,
      length: 2 as const,
      row: 2,
      col: 4,
    },
  ];

  const brtcBounds = getSlideBounds(vehicles, 'brtc');
  assert.deepEqual(brtcBounds, { minPos: 0, maxPos: 2 });
  assert.equal(getBlockingVehicleAt(vehicles, 'brtc', -1), null);
  assert.equal(getBlockingVehicleAt(vehicles, 'brtc', 1)?.id, 'raida_block');

  const moved = applyVehicleMove(vehicles, 'brtc', 5);
  assert.equal(moved.find((v) => v.id === 'brtc')?.col, 2, 'Should clamp to blocking vehicle');
  assert.equal(isJamCleared(moved), false);

  const clearedPool = applyVehicleMove(
    applyVehicleMove(vehicles, 'raida_block', 4),
    'brtc',
    WIN_TARGET_COL,
  );
  assert.equal(isJamCleared(clearedPool), true);
});

test('pickRandomBusJamPreset never immediately repeats lastPresetId', () => {
  for (const preset of BUS_JAM_PRESETS) {
    for (let i = 0; i < 15; i++) {
      const picked = pickRandomBusJamPreset(preset.id, () => (i * 0.067) % 1);
      assert.notEqual(picked.id, preset.id);
      assert.notEqual(picked.vehicles, preset.vehicles, 'Should return cloned vehicles array');
    }
  }
  const cloned = cloneVehicles(BUS_JAM_PRESETS[0].vehicles);
  cloned[0].col = 99;
  assert.notEqual(BUS_JAM_PRESETS[0].vehicles[0].col, 99);
});
