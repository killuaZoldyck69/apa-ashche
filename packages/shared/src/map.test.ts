import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLLISION_RECTS,
  INTERACTABLES,
  OBSTACLE_RECTS,
  SHAHBAGH_SPAWN,
  SHAHBAGH_SPAWN_POINTS,
  WALL_RECTS,
  getZoneAtPosition,
  getZoneMeta,
  resolveCircleWallCollisions,
} from './map.js';

const PLAYER_RADIUS = 22;

test('OBSTACLE_RECTS defines all 6 zones (36 landmark boxes) and COLLISION_RECTS combines walls + obstacles', () => {
  const ids = new Set(OBSTACLE_RECTS.map((o) => o.id));
  assert.deepEqual(ids, new Set([
    'shahbagh_bsmmu',
    'shahbagh_birdem',
    'shahbagh_museum_flowers',
    'shahbagh_suhrawardy',
    'shahbagh_planter_core',
    'bazar_tcb_bhaban',
    'bazar_saarc_fountain',
    'bazar_rail_corridor',
    'bazar_lpg_cage',
    'bazar_tea_stall',
    'bazar_center_stalls',
    'sec_parliament_north',
    'sec_gol_table',
    'sec_flag_lawn',
    'sec_vip_bay',
    'thana_main_building',
    'thana_checkpost_bay',
    'thana_cctv_console',
    'thana_lockup_cell',
    'thana_cutaway_lower_wall',
    'thana_police_pickup',
    'thana_flag_pedestal',
    'bus_chada_kiosk',
    'bus_parked_cng_top',
    'bus_platform_north',
    'bus_brtc_red',
    'bus_local_blue',
    'bus_pump_office',
    'bus_pump_island_top',
    'bus_pump_island_bottom',
    'bus_waiting_plaza_wall',
    'ward_office_north_wall',
    'ward_office_west_wall',
    'ward_tcb_truck',
    'ward_courtyard_benches',
    'ward_corner_planter',
  ]));
  assert.equal(COLLISION_RECTS.length, WALL_RECTS.length + OBSTACLE_RECTS.length);
  for (const obs of OBSTACLE_RECTS) {
    assert.ok(obs.w > 0 && obs.h > 0);
    const z = getZoneMeta(obs.zoneId);
    assert.ok(
      obs.x >= z.x &&
        obs.y >= z.y &&
        obs.x + obs.w <= z.x + z.w &&
        obs.y + obs.h <= z.y + z.h,
      `Obstacle ${obs.id} extends outside zone ${obs.zoneId}`,
    );
  }
});

test('SHAHBAGH_SPAWN_POINTS and SHAHBAGH_SPAWN jitter never overlap COLLISION_RECTS', () => {
  for (let i = 0; i < SHAHBAGH_SPAWN_POINTS.length; i += 1) {
    const pt = SHAHBAGH_SPAWN_POINTS[i];
    const resolved = resolveCircleWallCollisions(
      pt.x,
      pt.y,
      PLAYER_RADIUS,
      COLLISION_RECTS,
    );
    assert.equal(
      resolved.x,
      pt.x,
      `Spawn point ${i} (${pt.x},${pt.y}) collided on X`,
    );
    assert.equal(
      resolved.y,
      pt.y,
      `Spawn point ${i} (${pt.x},${pt.y}) collided on Y`,
    );
    assert.equal(getZoneAtPosition(pt.x, pt.y), 'shahbagh');
  }

  const jitterOffsets = [
    { dx: 0, dy: 0 },
    { dx: -70, dy: -50 },
    { dx: 70, dy: -50 },
    { dx: -70, dy: 50 },
    { dx: 70, dy: 50 },
  ];
  for (const o of jitterOffsets) {
    const sx = SHAHBAGH_SPAWN.x + o.dx;
    const sy = SHAHBAGH_SPAWN.y + o.dy;
    const resolved = resolveCircleWallCollisions(
      sx,
      sy,
      PLAYER_RADIUS,
      COLLISION_RECTS,
    );
    assert.equal(resolved.x, sx);
    assert.equal(resolved.y, sy);
    assert.equal(getZoneAtPosition(sx, sy), 'shahbagh');
  }
});

test('All 3 Shahbagh doorways and road arms stay >= 170px wide and unobstructed', () => {
  const bsmmu = OBSTACLE_RECTS.find((o) => o.id === 'shahbagh_bsmmu')!;
  const birdem = OBSTACLE_RECTS.find((o) => o.id === 'shahbagh_birdem')!;
  const museum = OBSTACLE_RECTS.find((o) => o.id === 'shahbagh_museum_flowers')!;
  const suhrawardy = OBSTACLE_RECTS.find((o) => o.id === 'shahbagh_suhrawardy')!;

  // Road arm widths >= 170px
  assert.ok(birdem.x - (bsmmu.x + bsmmu.w) >= 170, 'North road arm must be >= 170px');
  assert.ok(suhrawardy.x - (museum.x + museum.w) >= 170, 'South road arm must be >= 170px');
  assert.ok(museum.y - (bsmmu.y + bsmmu.h) >= 170, 'West road arm must be >= 170px');
  assert.ok(suhrawardy.y - (birdem.y + birdem.h) >= 170, 'East road arm must be >= 170px');

  const corridors = [
    { name: 'North (Secretariat <-> Shahbagh)', a: { x: 1200, y: 750 }, b: { x: 1200, y: 1020 } },
    { name: 'West (Local Thana <-> Shahbagh)', a: { x: 800, y: 1120 }, b: { x: 1090, y: 1120 } },
    { name: 'East (Bus Stand <-> Shahbagh)', a: { x: 1600, y: 1120 }, b: { x: 1310, y: 1120 } },
  ];

  for (const c of corridors) {
    const dist = Math.hypot(c.b.x - c.a.x, c.b.y - c.a.y);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = c.a.x + (c.b.x - c.a.x) * t;
      const py = c.a.y + (c.b.y - c.a.y) * t;
      const resolved = resolveCircleWallCollisions(
        px,
        py,
        PLAYER_RADIUS,
        COLLISION_RECTS,
      );
      assert.ok(
        Math.hypot(resolved.x - px, resolved.y - py) < 1e-6,
        `Corridor blocked: ${c.name} near (${px.toFixed(1)},${py.toFixed(1)})`,
      );
    }
  }
});

test('Karwan Bazar doorways stay unobstructed and all interactables are reachable outside COLLISION_RECTS', () => {
  const corridors = [
    { name: 'West (Secretariat <-> Karwan Bazar)', a: { x: 1600, y: 380 }, b: { x: 1994, y: 380 } },
    { name: 'South (Karwan Bazar <-> Bus Stand)', a: { x: 1994, y: 750 }, b: { x: 1994, y: 380 } },
  ];

  for (const c of corridors) {
    const dist = Math.hypot(c.b.x - c.a.x, c.b.y - c.a.y);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = c.a.x + (c.b.x - c.a.x) * t;
      const py = c.a.y + (c.b.y - c.a.y) * t;
      const resolved = resolveCircleWallCollisions(
        px,
        py,
        PLAYER_RADIUS,
        COLLISION_RECTS,
      );
      assert.ok(
        Math.hypot(resolved.x - px, resolved.y - py) < 1e-6,
        `Corridor blocked: ${c.name} near (${px.toFixed(1)},${py.toFixed(1)})`,
      );
    }
  }

  const bazarInteractables = INTERACTABLES.filter(
    (i) => i.zoneId === 'karwan_bazar',
  );
  assert.equal(bazarInteractables.length, 3);
  for (const item of bazarInteractables) {
    const stand = resolveCircleWallCollisions(
      item.x,
      item.y,
      PLAYER_RADIUS,
      COLLISION_RECTS,
    );
    const distToInteractable = Math.hypot(stand.x - item.x, stand.y - item.y);
    assert.ok(
      distToInteractable < item.radius - 20,
      `Interactable ${item.id} is unreachable (closest stand ${distToInteractable.toFixed(1)}px vs radius ${item.radius}px)`,
    );
  }
});

test('Secretariat doorways stay open, South Plaza steps are walkable, and boithok_bell is reachable from every side', () => {
  const corridors = [
    { name: 'West (Ward Office <-> Secretariat)', a: { x: 800, y: 380 }, b: { x: 1076, y: 380 } },
    { name: 'East (Karwan Bazar <-> Secretariat)', a: { x: 1600, y: 380 }, b: { x: 1324, y: 380 } },
    { name: 'South (Shahbagh <-> Secretariat)', a: { x: 1200, y: 750 }, b: { x: 1200, y: 480 } },
  ];

  for (const c of corridors) {
    const dist = Math.hypot(c.b.x - c.a.x, c.b.y - c.a.y);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = c.a.x + (c.b.x - c.a.x) * t;
      const py = c.a.y + (c.b.y - c.a.y) * t;
      const resolved = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
      assert.ok(
        Math.hypot(resolved.x - px, resolved.y - py) < 1e-6,
        `Corridor blocked: ${c.name} near (${px.toFixed(1)},${py.toFixed(1)})`,
      );
    }
  }

  // South Plaza steps clear of sec_parliament_north
  const stepsResolved = resolveCircleWallCollisions(1200, 250, PLAYER_RADIUS, COLLISION_RECTS);
  assert.equal(stepsResolved.x, 1200);
  assert.equal(stepsResolved.y, 250);

  // boithok_bell reachable from all 4 sides & 4 corners around sec_gol_table
  const bell = INTERACTABLES.find((i) => i.id === 'boithok_bell')!;
  const table = OBSTACLE_RECTS.find((o) => o.id === 'sec_gol_table')!;
  const ringPts = [
    { x: 1200, y: table.y - PLAYER_RADIUS - 2 },
    { x: 1200, y: table.y + table.h + PLAYER_RADIUS + 2 },
    { x: table.x - PLAYER_RADIUS - 2, y: 380 },
    { x: table.x + table.w + PLAYER_RADIUS + 2, y: 380 },
    { x: table.x - PLAYER_RADIUS, y: table.y - PLAYER_RADIUS },
    { x: table.x + table.w + PLAYER_RADIUS, y: table.y - PLAYER_RADIUS },
    { x: table.x - PLAYER_RADIUS, y: table.y + table.h + PLAYER_RADIUS },
    { x: table.x + table.w + PLAYER_RADIUS, y: table.y + table.h + PLAYER_RADIUS },
  ];
  for (const pt of ringPts) {
    const resolved = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(resolved.x - pt.x, resolved.y - pt.y) < 1e-6, `Ring pt blocked (${pt.x},${pt.y})`);
    assert.ok(
      Math.hypot(pt.x - bell.x, pt.y - bell.y) <= bell.radius,
      `boithok_bell out of range from (${pt.x},${pt.y}): dist=${Math.hypot(pt.x - bell.x, pt.y - bell.y).toFixed(1)}`,
    );
  }
});

test('Local Thana doorways, CCTV room entrance, and Storm Vent are clear and reachable', () => {
  const corridors = [
    { name: 'North (Ward Office <-> Local Thana)', a: { x: 406, y: 750 }, b: { x: 428, y: 1070 } },
    { name: 'East (Shahbagh <-> Local Thana)', a: { x: 800, y: 1120 }, b: { x: 428, y: 1070 } },
    { name: 'CCTV cutaway room entrance', a: { x: 340, y: 1226 }, b: { x: 146, y: 1226 } },
  ];

  for (const c of corridors) {
    const dist = Math.hypot(c.b.x - c.a.x, c.b.y - c.a.y);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = c.a.x + (c.b.x - c.a.x) * t;
      const py = c.a.y + (c.b.y - c.a.y) * t;
      const resolved = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
      assert.ok(
        Math.hypot(resolved.x - px, resolved.y - py) < 1e-6,
        `Corridor blocked: ${c.name} near (${px.toFixed(1)},${py.toFixed(1)})`,
      );
    }
  }

  const cctv = INTERACTABLES.find((i) => i.id === 'thana_cctv')!;
  assert.ok(Math.hypot(146 - cctv.x, 1226 - cctv.y) <= cctv.radius);

  const vent = INTERACTABLES.find((i) => i.id === 'vent_thana')!;
  const ventStand = resolveCircleWallCollisions(vent.x, vent.y, PLAYER_RADIUS, COLLISION_RECTS);
  assert.ok(Math.hypot(ventStand.x - vent.x, ventStand.y - vent.y) < 1e-6);
});

test('Bus Stand doorways stay open and all interactables are clear and reachable outside COLLISION_RECTS', () => {
  const corridors = [
    { name: 'North (Karwan Bazar <-> Bus Stand)', a: { x: 1994, y: 750 }, b: { x: 1964, y: 1090 } },
    { name: 'West (Shahbagh <-> Bus Stand)', a: { x: 1600, y: 1120 }, b: { x: 1964, y: 1090 } },
  ];

  for (const c of corridors) {
    const dist = Math.hypot(c.b.x - c.a.x, c.b.y - c.a.y);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = c.a.x + (c.b.x - c.a.x) * t;
      const py = c.a.y + (c.b.y - c.a.y) * t;
      const resolved = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
      assert.ok(
        Math.hypot(resolved.x - px, resolved.y - py) < 1e-6,
        `Corridor blocked: ${c.name} near (${px.toFixed(1)},${py.toFixed(1)})`,
      );
    }
  }

  for (const id of ['bus_chada_booth', 'bus_arson_spot', 'vent_bus']) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    const resolved = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(resolved.x - item.x, resolved.y - item.y) < 1e-6,
      `${id} overlaps COLLISION_RECTS at (${item.x},${item.y}) -> (${resolved.x.toFixed(1)},${resolved.y.toFixed(1)})`,
    );
  }
});

test('Ward Office doorways, cutaway office floor, and family_card_desk are unobstructed and reachable', () => {
  const corridors = [
    { name: 'East (Secretariat <-> Ward Office)', a: { x: 800, y: 380 }, b: { x: 436, y: 410 } },
    { name: 'South (Ward Office <-> Local Thana)', a: { x: 406, y: 750 }, b: { x: 436, y: 410 } },
    { name: 'Cutaway office entry', a: { x: 380, y: 320 }, b: { x: 200, y: 238 } },
  ];

  for (const c of corridors) {
    const dist = Math.hypot(c.b.x - c.a.x, c.b.y - c.a.y);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = c.a.x + (c.b.x - c.a.x) * t;
      const py = c.a.y + (c.b.y - c.a.y) * t;
      const resolved = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
      assert.ok(
        Math.hypot(resolved.x - px, resolved.y - py) < 1e-6,
        `Corridor blocked: ${c.name} near (${px.toFixed(1)},${py.toFixed(1)})`,
      );
    }
  }

  const standX = 200;
  const standY = 238;
  const resolved = resolveCircleWallCollisions(standX, standY, PLAYER_RADIUS, COLLISION_RECTS);
  assert.ok(
    Math.hypot(resolved.x - standX, resolved.y - standY) < 1e-6,
    `Cutaway stand point (${standX},${standY}) hit COLLISION_RECTS -> (${resolved.x.toFixed(1)},${resolved.y.toFixed(1)})`,
  );

  const desk = INTERACTABLES.find((i) => i.id === 'family_card_desk')!;
  assert.ok(
    Math.hypot(standX - desk.x, standY - desk.y) <= desk.radius,
    `family_card_desk out of reach from (${standX},${standY}): dist=${Math.hypot(standX - desk.x, standY - desk.y).toFixed(1)}`,
  );
});
