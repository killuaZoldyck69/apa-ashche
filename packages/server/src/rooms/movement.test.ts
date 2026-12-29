import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BEAN_COLORS,
  CORE_OFFSET_X,
  CORE_OFFSET_Y,
  MAP_BOUNDS,
  PLAYER_CONFIG,
  SHAHBAGH_SPAWN,
  WALL_RECTS,
  ZONE_RECTS,
  getZoneAtPosition,
  normalizeRoomCode,
  resolveCircleWallCollisions,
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
  const startX = SHAHBAGH_SPAWN.x;
  const startY = SHAHBAGH_SPAWN.y;
  const moved = stepPlayerPosition(startX, startY, { dx: 1, dy: 0 }, 50, []);
  assert.equal(moved.x, startX + PLAYER_CONFIG.SPEED * 0.05);
  assert.equal(moved.y, startY);

  const topLeft = stepPlayerPosition(
    MAP_BOUNDS.PADDING + 2,
    MAP_BOUNDS.PADDING + 2,
    { dx: -1, dy: -1 },
    200,
    [],
  );
  assert.equal(topLeft.x, MAP_BOUNDS.PADDING);
  assert.equal(topLeft.y, MAP_BOUNDS.PADDING);

  const bottomRight = stepPlayerPosition(
    MAP_BOUNDS.WIDTH - MAP_BOUNDS.PADDING - 2,
    MAP_BOUNDS.HEIGHT - MAP_BOUNDS.PADDING - 2,
    { dx: 1, dy: 1 },
    200,
    [],
  );
  assert.equal(bottomRight.x, MAP_BOUNDS.WIDTH - MAP_BOUNDS.PADDING);
  assert.equal(bottomRight.y, MAP_BOUNDS.HEIGHT - MAP_BOUNDS.PADDING);
});

test('resolveCircleWallCollisions blocks wall entry and slides diagonally', () => {
  const wall = { x: 500, y: 100, w: 24, h: 400 };
  const radius = PLAYER_CONFIG.RADIUS;

  // Push straight right into the wall
  const blocked = resolveCircleWallCollisions(490, 250, radius, [wall]);
  assert.equal(blocked.x, 500 - radius);
  assert.equal(blocked.y, 250);

  // Move diagonally right+down against the wall: X stays blocked, Y advances smoothly
  const slide = stepPlayerPosition(500 - radius, 250, { dx: Math.SQRT1_2, dy: Math.SQRT1_2 }, 100, [
    wall,
  ]);
  assert.equal(slide.x, 500 - radius);
  assert.ok(slide.y > 250);
});

test('doorways allow unobstructed passage between adjacent Ward 10 zones', () => {
  const radius = PLAYER_CONFIG.RADIUS;
  const doorwayChecks = [
    { name: 'ward_office <-> secretariat', x: 800 + CORE_OFFSET_X, y: 380 + CORE_OFFSET_Y },
    { name: 'secretariat <-> karwan_bazar', x: 1600 + CORE_OFFSET_X, y: 380 + CORE_OFFSET_Y },
    { name: 'local_thana <-> shahbagh', x: 800 + CORE_OFFSET_X, y: 1120 + CORE_OFFSET_Y },
    { name: 'shahbagh <-> bus_stand', x: 1600 + CORE_OFFSET_X, y: 1120 + CORE_OFFSET_Y },
    { name: 'ward_office <-> local_thana', x: 406 + CORE_OFFSET_X, y: 750 + CORE_OFFSET_Y },
    { name: 'secretariat <-> shahbagh', x: 1200 + CORE_OFFSET_X, y: 750 + CORE_OFFSET_Y },
    { name: 'karwan_bazar <-> bus_stand', x: 1994 + CORE_OFFSET_X, y: 750 + CORE_OFFSET_Y },
  ];

  for (const d of doorwayChecks) {
    const resolved = resolveCircleWallCollisions(d.x, d.y, radius, WALL_RECTS);
    assert.equal(resolved.x, d.x, `Doorway blocked on X: ${d.name}`);
    assert.equal(resolved.y, d.y, `Doorway blocked on Y: ${d.name}`);
  }
});

test('SHAHBAGH_SPAWN and worst-case jitter never overlap any wall', () => {
  const radius = PLAYER_CONFIG.RADIUS;
  const offsets = [
    { dx: 0, dy: 0 },
    { dx: -70, dy: -50 },
    { dx: 70, dy: -50 },
    { dx: -70, dy: 50 },
    { dx: 70, dy: 50 },
  ];
  for (const o of offsets) {
    const sx = SHAHBAGH_SPAWN.x + o.dx;
    const sy = SHAHBAGH_SPAWN.y + o.dy;
    const resolved = resolveCircleWallCollisions(sx, sy, radius, WALL_RECTS);
    assert.equal(resolved.x, sx);
    assert.equal(resolved.y, sy);
    assert.equal(getZoneAtPosition(sx, sy), 'shahbagh');
  }
});

test('getZoneAtPosition returns all 19 zones accurately and resolves connector seams', () => {
  for (const zone of ZONE_RECTS) {
    assert.equal(getZoneAtPosition(zone.x + zone.w / 2, zone.y + zone.h / 2), zone.id);
  }
  // Inside horizontal doorway seam between secretariat and shahbagh
  assert.equal(
    getZoneAtPosition(1200 + CORE_OFFSET_X, 750 + CORE_OFFSET_Y),
    'shahbagh',
  );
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
