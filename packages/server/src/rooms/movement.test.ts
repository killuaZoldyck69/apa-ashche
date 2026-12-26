import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BEAN_COLORS,
  MAP_BOUNDS,
  PLAYER_CONFIG,
  normalizeRoomCode,
} from '@apa-ashche/shared';
import {
  normalizeMoveInput,
  pickAvailableBeanColor,
  sanitizePlayerName,
  stepPlayerPosition,
} from './movement.js';

test('normalizeMoveInput clamps diagonal vector to unit length', () => {
  const diag = normalizeMoveInput({ dx: 1, dy: 1 });
  const mag = Math.hypot(diag.dx, diag.dy);
  assert.ok(Math.abs(mag - 1) < 1e-9);
  assert.ok(Math.abs(diag.dx - Math.SQRT1_2) < 1e-9);
  assert.ok(Math.abs(diag.dy - Math.SQRT1_2) < 1e-9);

  const extreme = normalizeMoveInput({ dx: 100, dy: -50 });
  assert.ok(Math.hypot(extreme.dx, extreme.dy) <= 1 + 1e-9);
});

test('normalizeMoveInput rejects non-finite and malformed payloads', () => {
  assert.deepEqual(normalizeMoveInput(null), { dx: 0, dy: 0 });
  assert.deepEqual(normalizeMoveInput('bad'), { dx: 0, dy: 0 });
  assert.deepEqual(normalizeMoveInput({ dx: Number.NaN, dy: 1 }), { dx: 0, dy: 0 });
  assert.deepEqual(normalizeMoveInput({ dx: 1, dy: Number.POSITIVE_INFINITY }), {
    dx: 0,
    dy: 0,
  });
});

test('stepPlayerPosition integrates speed and clamps to MAP_BOUNDS with PADDING', () => {
  const startX = MAP_BOUNDS.WIDTH / 2;
  const startY = MAP_BOUNDS.HEIGHT / 2;
  const moved = stepPlayerPosition(startX, startY, { dx: 1, dy: 0 }, 50);
  assert.equal(moved.x, startX + PLAYER_CONFIG.SPEED * 0.05);
  assert.equal(moved.y, startY);

  const topLeft = stepPlayerPosition(MAP_BOUNDS.PADDING + 2, MAP_BOUNDS.PADDING + 2, { dx: -1, dy: -1 }, 200);
  assert.equal(topLeft.x, MAP_BOUNDS.PADDING);
  assert.equal(topLeft.y, MAP_BOUNDS.PADDING);

  const bottomRight = stepPlayerPosition(
    MAP_BOUNDS.WIDTH - MAP_BOUNDS.PADDING - 2,
    MAP_BOUNDS.HEIGHT - MAP_BOUNDS.PADDING - 2,
    { dx: 1, dy: 1 },
    200,
  );
  assert.equal(bottomRight.x, MAP_BOUNDS.WIDTH - MAP_BOUNDS.PADDING);
  assert.equal(bottomRight.y, MAP_BOUNDS.HEIGHT - MAP_BOUNDS.PADDING);
});

test('normalizeRoomCode trims, uppercases, strips symbols, and caps at 6 chars', () => {
  assert.equal(normalizeRoomCode(' ward-10!! '), 'WARD10');
  assert.equal(normalizeRoomCode('abcdefgh'), 'ABCDEF');
});

test('sanitizePlayerName strips control chars, caps length, and falls back cleanly', () => {
  assert.equal(sanitizePlayerName('  Rahim\n  ', 'abcd1234'), 'Rahim');
  assert.equal(sanitizePlayerName('', 'abcd1234'), 'Player-ABCD');
  assert.equal(sanitizePlayerName('A'.repeat(40), 'abcd1234').length, PLAYER_CONFIG.MAX_NAME_LENGTH);
});

test('pickAvailableBeanColor picks first unused color', () => {
  assert.equal(pickAvailableBeanColor([]), BEAN_COLORS[0]);
  assert.equal(pickAvailableBeanColor([BEAN_COLORS[0], BEAN_COLORS[1]]), BEAN_COLORS[2]);
});
