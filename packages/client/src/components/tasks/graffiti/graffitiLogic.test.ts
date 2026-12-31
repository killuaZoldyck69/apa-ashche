import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CELL_SIZE,
  GRAFFITI_STENCILS,
  GRID_COLS,
  GRID_ROWS,
  TARGET_RAW_COVERAGE,
  WALL_H,
  WALL_W,
  applySprayStamp,
  buildStencilGridFromAlpha,
  createGraffitiCoverageState,
  createPaintDrip,
  getDisplayProgressPct,
  interpolateStrokePoints,
  pickRandomStencil,
  stepPaintDrips,
} from './graffitiLogic.js';

test('buildStencilGridFromAlpha counts active stencil cells accurately and ignores transparent pixels', () => {
  const rgba = new Uint8ClampedArray(WALL_W * WALL_H * 4);
  // Fill a 40x24 solid alpha block aligned to grid cells (5x3 cells = 15 active cells)
  const startX = 40;
  const startY = 40;
  for (let y = startY; y < startY + 24; y++) {
    for (let x = startX; x < startX + 40; x++) {
      const idx = (y * WALL_W + x) * 4;
      rgba[idx + 3] = 255;
    }
  }

  const { stencilMask, totalStencilCells } = buildStencilGridFromAlpha(rgba, WALL_W, WALL_H);
  assert.equal(stencilMask.length, GRID_COLS * GRID_ROWS);
  assert.equal(totalStencilCells, 15);
  assert.equal(stencilMask[0], 0);
});

test('applySprayStamp increases coverage monotonically, caps display at 100% at 80% raw, and emits oversaturatedPoint', () => {
  const mask = new Uint8Array(GRID_COLS * GRID_ROWS);
  // Activate a 5x2 block = 10 cells around x=80..120, y=80..96
  for (let r = 10; r < 12; r++) {
    for (let c = 10; c < 15; c++) {
      mask[r * GRID_COLS + c] = 1;
    }
  }
  const state = createGraffitiCoverageState(mask, 10);

  let prevRaw = 0;
  let sawOversaturated = false;
  for (let i = 0; i < 8; i++) {
    const res = applySprayStamp(state, 10 * CELL_SIZE + 4, 10 * CELL_SIZE + 4, 42, 1.0);
    assert.ok(res.rawCoverage >= prevRaw, 'Coverage must increase monotonically');
    prevRaw = res.rawCoverage;
    if (res.oversaturatedPoint) {
      sawOversaturated = true;
    }
  }

  assert.equal(sawOversaturated, true, 'Repeated spraying in one spot should emit oversaturatedPoint');
  assert.equal(getDisplayProgressPct(0), 0);
  assert.equal(getDisplayProgressPct(TARGET_RAW_COVERAGE * 0.5), 50);
  assert.equal(getDisplayProgressPct(TARGET_RAW_COVERAGE), 100);
  assert.equal(getDisplayProgressPct(0.99), 100);
});

test('interpolateStrokePoints generates continuous points with spacing <= stepPx', () => {
  const pts = interpolateStrokePoints(10, 20, 150, 80, 7);
  assert.ok(pts.length >= 20);
  let prev = { x: 10, y: 20 };
  for (const pt of pts) {
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    assert.ok(dist <= 7.001, `Gap too large: ${dist}`);
    prev = pt;
  }
  assert.ok(Math.hypot(prev.x - 150, prev.y - 80) < 1e-6);
});

test('stepPaintDrips advances drips downward and terminates cleanly without NaN', () => {
  let drips = [createPaintDrip(1, 120, 80, '#C84B3B', () => 0.5)];
  const startY = drips[0].y;
  drips = stepPaintDrips(drips, 0.03);
  assert.equal(drips.length, 1);
  assert.ok(drips[0].y > startY, 'Drip should slide downward');
  assert.ok(Number.isFinite(drips[0].y) && Number.isFinite(drips[0].radius));

  for (let i = 0; i < 120; i++) {
    drips = stepPaintDrips(drips, 0.05);
  }
  assert.equal(drips.length, 0, 'Drips must retire cleanly without infinite growth');
});

test('pickRandomStencil never immediately repeats lastId', () => {
  assert.equal(GRAFFITI_STENCILS.length, 5);
  for (const preset of GRAFFITI_STENCILS) {
    for (let i = 0; i < 10; i++) {
      const next = pickRandomStencil(preset.id, () => (i * 0.1) % 1);
      assert.notEqual(next.id, preset.id);
    }
  }
});
