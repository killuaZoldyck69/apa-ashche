import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PIPE_COLS,
  PIPE_ROWS,
  WASA_PIPE_PRESETS,
  computeMinClockwiseClicks,
  computeWaterFlow,
  getOpenPorts,
  pickRandomWasaPreset,
  rotateCell,
} from './wasaPipeLogic.js';

test('All 6 WASA_PIPE_PRESETS have 20 valid cells, 1 locked filter, unsolved start, pure solved state, zero bypasses, and 5..10 minClicks', () => {
  assert.equal(WASA_PIPE_PRESETS.length, 6);

  for (const preset of WASA_PIPE_PRESETS) {
    assert.equal(preset.cells.length, PIPE_COLS * PIPE_ROWS);
    const filters = preset.cells.filter((c) => c.kind === 'filter');
    assert.equal(filters.length, 1, `Preset ${preset.id} must have exactly 1 filter`);
    assert.equal(filters[0].locked, true);
    assert.equal(filters[0].col, 2);

    const clicks = computeMinClockwiseClicks(preset);
    assert.ok(
      clicks >= 5 && clicks <= 10,
      `Preset ${preset.id} minClicks=${clicks} outside required [5, 10] range`,
    );

    const initialFlow = computeWaterFlow(preset, preset.cells);
    assert.equal(initialFlow.isSolved, false, `Preset ${preset.id} must start unsolved`);

    const solvedCells = preset.cells.map((c) => ({ ...c, rotation: c.solvedRotation }));
    const solvedFlow = computeWaterFlow(preset, solvedCells);
    assert.equal(solvedFlow.filterReached, true, `Preset ${preset.id} solved state must reach filter`);
    assert.equal(solvedFlow.outletFluid, 'pure', `Preset ${preset.id} solved state must output pure water`);
    assert.equal(solvedFlow.isSolved, true, `Preset ${preset.id} solved state must be solved`);

    // Ensure no bypass path reaches outlet without passing through filter
    const noFilterCells = solvedCells.map((c) =>
      c.kind === 'filter' ? { ...c, kind: 'blocker' as const } : c,
    );
    const bypassFlow = computeWaterFlow(preset, noFilterCells);
    assert.equal(bypassFlow.outletFluid, 'none', `Preset ${preset.id} has a bypass around the filter!`);
  }
});

test('computeWaterFlow outputs sludge before filter, pure after filter, and leakingPorts on open pressurized ends', () => {
  const preset = WASA_PIPE_PRESETS[0]; // buriganga_intake
  const solvedCells = preset.cells.map((c) => ({ ...c, rotation: c.solvedRotation }));
  const flow = computeWaterFlow(preset, solvedCells);

  assert.equal(flow.cellStates[preset.intakeRow * PIPE_COLS + 0].fluid, 'sludge');
  assert.equal(flow.cellStates[preset.outletRow * PIPE_COLS + 4].fluid, 'pure');

  // Disconnect the cell right after filter (rotate elbow S-W -> E-S) -> filter leaks out its E port
  const broken = rotateCell(solvedCells, 1, 3, -1);
  const brokenFlow = computeWaterFlow(preset, broken);
  assert.equal(brokenFlow.filterReached, true);
  assert.equal(brokenFlow.isSolved, false);
  assert.ok(brokenFlow.cellStates[1 * PIPE_COLS + 2].leakingPorts.includes('E'));
});

test('rotateCell ignores locked tiles and wraps 0..3 cleanly in +1 and -1 directions', () => {
  const preset = WASA_PIPE_PRESETS[0];
  const filter = preset.cells.find((c) => c.kind === 'filter')!;
  const afterLocked = rotateCell(preset.cells, filter.row, filter.col, 1);
  assert.equal(afterLocked[filter.row * PIPE_COLS + filter.col].rotation, filter.rotation);

  const blocker = preset.cells.find((c) => c.kind === 'blocker')!;
  const afterBlocker = rotateCell(preset.cells, blocker.row, blocker.col, -1);
  assert.equal(afterBlocker[blocker.row * PIPE_COLS + blocker.col].rotation, blocker.rotation);

  const rotatable = preset.cells.find((c) => !c.locked)!;
  const ccw = rotateCell(
    [{ ...rotatable, rotation: 0 }],
    rotatable.row,
    rotatable.col,
    -1,
  );
  assert.equal(ccw[0].rotation, 3);
  const cw = rotateCell(ccw, rotatable.row, rotatable.col, 1);
  assert.equal(cw[0].rotation, 0);
  assert.ok(getOpenPorts('elbow', 0).includes('N') && getOpenPorts('elbow', 0).includes('E'));
});

test('pickRandomWasaPreset never immediately repeats lastPresetId', () => {
  for (const preset of WASA_PIPE_PRESETS) {
    for (let i = 0; i < 12; i++) {
      const next = pickRandomWasaPreset(preset.id, () => (i * 0.08) % 1);
      assert.notEqual(next.id, preset.id);
    }
  }
});
