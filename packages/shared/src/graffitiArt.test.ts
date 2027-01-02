import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GRAFFITI_PALETTE,
  MAX_GRAFFITI_STAMPS,
  MAX_GRAFFITI_STROKES,
  MAX_POINTS_PER_STROKE,
  MAX_SHAHBAGH_MURALS,
  computeArtworkEffortRatio,
  createFallbackGraffitiArtwork,
  pickNextMuralSlot,
  sanitizeGraffitiArtwork,
} from './graffitiArt.js';

test('sanitizeGraffitiArtwork validates, clamps, strips bad stamps, truncates, and rejects empty', () => {
  assert.equal(sanitizeGraffitiArtwork(null), null);
  assert.equal(sanitizeGraffitiArtwork({ strokes: [], stamps: [] }), null);
  assert.equal(sanitizeGraffitiArtwork('bad'), null);

  const hugeStrokes = Array.from({ length: MAX_GRAFFITI_STROKES + 10 }, () => ({
    colorIndex: 99,
    sizeIndex: -4,
    mode: 'spray',
    points: Array.from({ length: MAX_POINTS_PER_STROKE + 20 }, (_, idx) => (idx % 2 === 0 ? -50 : 999)),
  }));

  const messyStamps = [
    { stampId: 'not_a_real_stamp', colorIndex: 0, x: 100, y: 100, scale: 1, rotationDeg: 0 },
    ...Array.from({ length: MAX_GRAFFITI_STAMPS + 3 }, () => ({
      stampId: 'fist',
      colorIndex: 2,
      x: 500,
      y: -20,
      scale: 4.5,
      rotationDeg: -80,
    })),
  ];

  const clean = sanitizeGraffitiArtwork({
    version: 1,
    bgTintIndex: 7,
    strokes: hugeStrokes,
    stamps: messyStamps,
  });

  assert.ok(clean);
  assert.equal(clean.bgTintIndex, 2);
  assert.equal(clean.strokes.length, MAX_GRAFFITI_STROKES);
  assert.equal(clean.strokes[0].colorIndex, GRAFFITI_PALETTE.length - 1);
  assert.equal(clean.strokes[0].sizeIndex, 0);
  assert.equal(clean.strokes[0].points.length, MAX_POINTS_PER_STROKE);
  assert.equal(clean.strokes[0].points[0], 0);
  assert.equal(clean.strokes[0].points[1], 255);
  assert.equal(clean.stamps.length, MAX_GRAFFITI_STAMPS);
  assert.equal(clean.stamps[0].stampId, 'fist');
  assert.equal(clean.stamps[0].x, 255);
  assert.equal(clean.stamps[0].y, 0);
  assert.equal(clean.stamps[0].scale, 1.4);
  assert.equal(clean.stamps[0].rotationDeg, -25);
});

test('computeArtworkEffortRatio returns < 1 for tiny dot and >= 1 for real street art', () => {
  const tinyDot = sanitizeGraffitiArtwork({
    version: 1,
    bgTintIndex: 0,
    strokes: [{ colorIndex: 0, sizeIndex: 1, mode: 'spray', points: [100, 100] }],
    stamps: [],
  })!;
  assert.ok(computeArtworkEffortRatio(tinyDot) < 1.0);

  const stampOnly = sanitizeGraffitiArtwork({
    version: 1,
    bgTintIndex: 0,
    strokes: [],
    stamps: [
      { stampId: 'fist', colorIndex: 0, x: 100, y: 100, scale: 1, rotationDeg: 0 },
      { stampId: 'teacup', colorIndex: 1, x: 150, y: 100, scale: 1, rotationDeg: 0 },
      { stampId: 'megaphone', colorIndex: 2, x: 200, y: 100, scale: 1, rotationDeg: 0 },
    ],
  })!;
  assert.ok(computeArtworkEffortRatio(stampOnly) < 1.0, 'Stamps alone cap below 1.0');

  const realArt = sanitizeGraffitiArtwork({
    version: 1,
    bgTintIndex: 0,
    strokes: [
      { colorIndex: 0, sizeIndex: 2, mode: 'spray', points: [20, 60, 120, 80, 220, 70] },
      { colorIndex: 1, sizeIndex: 1, mode: 'spray', points: [30, 150, 110, 180, 210, 160] },
      { colorIndex: 2, sizeIndex: 1, mode: 'marker', points: [40, 210, 160, 200, 225, 220] },
    ],
    stamps: [{ stampId: 'slogan_rasta', colorIndex: 4, x: 128, y: 120, scale: 1, rotationDeg: -4 }],
  })!;
  assert.ok(computeArtworkEffortRatio(realArt) >= 1.0);

  const fallback = createFallbackGraffitiArtwork(0);
  assert.ok(sanitizeGraffitiArtwork(fallback));
});

test('pickNextMuralSlot fills 0..3 then rotates oldest slot FIFO', () => {
  assert.equal(pickNextMuralSlot([]), 0);
  assert.equal(pickNextMuralSlot([{ slotIndex: 0, createdAtMs: 100 }]), 1);
  assert.equal(
    pickNextMuralSlot([
      { slotIndex: 0, createdAtMs: 100 },
      { slotIndex: 2, createdAtMs: 200 },
    ]),
    1,
  );
  const full = Array.from({ length: MAX_SHAHBAGH_MURALS }, (_, i) => ({
    slotIndex: i,
    createdAtMs: i === 2 ? 50 : 100 + i * 10,
  }));
  assert.equal(pickNextMuralSlot(full), 2);
});
