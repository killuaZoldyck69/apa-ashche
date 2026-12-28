import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLLISION_RECTS,
  CONNECTORS,
  CORE_OFFSET_X,
  CORE_OFFSET_Y,
  INTERACTABLES,
  MAP_BOUNDS,
  OBSTACLE_RECTS,
  PUBLIC_TOILETS,
  SHAHBAGH_SPAWN,
  SHAHBAGH_SPAWN_POINTS,
  TRANSIT_STATIONS,
  WALL_RECTS,
  ZONE_RECTS,
  buildPerimeterWalls,
  getZoneAtPosition,
  getZoneMeta,
  resolveCircleWallCollisions,
  type ZoneId,
} from './map.js';

const PLAYER_RADIUS = 22;

function sx(x: number): number {
  return x + CORE_OFFSET_X;
}
function sy(y: number): number {
  return y + CORE_OFFSET_Y;
}

test('ZONE_RECTS defines all 18 zones with zero overlaps inside MAP_BOUNDS', () => {
  assert.equal(ZONE_RECTS.length, 18);
  const ids = new Set(ZONE_RECTS.map((z) => z.id));
  assert.equal(ids.size, 18);

  for (const z of ZONE_RECTS) {
    assert.ok(z.w > 0 && z.h > 0);
    assert.ok(
      z.x >= 24 &&
        z.y >= 24 &&
        z.x + z.w <= MAP_BOUNDS.WIDTH - 24 &&
        z.y + z.h <= MAP_BOUNDS.HEIGHT - 24,
      `Zone ${z.id} exceeds MAP_BOUNDS`,
    );
  }

  for (let i = 0; i < ZONE_RECTS.length; i += 1) {
    for (let j = i + 1; j < ZONE_RECTS.length; j += 1) {
      const a = ZONE_RECTS[i];
      const b = ZONE_RECTS[j];
      const overlaps =
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y;
      assert.equal(overlaps, false, `Zones ${a.id} and ${b.id} overlap`);
    }
  }
});

test('BFS over CONNECTORS reaches all 18 zones from shahbagh and rooppur_atomic is a degree-1 spur', () => {
  const adj = new Map<ZoneId, Set<ZoneId>>();
  for (const z of ZONE_RECTS) {
    adj.set(z.id, new Set());
  }
  for (const c of CONNECTORS) {
    adj.get(c.fromZone)?.add(c.toZone);
    adj.get(c.toZone)?.add(c.fromZone);
  }

  const visited = new Set<ZoneId>(['shahbagh']);
  const queue: ZoneId[] = ['shahbagh'];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of adj.get(cur) ?? []) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  assert.equal(visited.size, 18, `BFS only reached ${visited.size}/18 zones`);

  const rooppurNeighbors = Array.from(adj.get('rooppur_atomic') ?? []);
  assert.deepEqual(rooppurNeighbors, ['smuct_campus']);
});

test('Every CONNECTOR bridges its two zones cleanly with unobstructed centerline', () => {
  for (const c of CONNECTORS) {
    const from = getZoneMeta(c.fromZone);
    const to = getZoneMeta(c.toZone);

    assert.ok(
      c.x >= 0 &&
        c.y >= 0 &&
        c.x + c.w <= MAP_BOUNDS.WIDTH &&
        c.y + c.h <= MAP_BOUNDS.HEIGHT,
      `Connector ${c.id} exceeds MAP_BOUNDS`,
    );

    let ax = 0;
    let ay = 0;
    let bx = 0;
    let by = 0;

    if (c.orientation === 'horizontal') {
      assert.ok(c.h >= PLAYER_RADIUS * 2 + 16, `Connector ${c.id} too narrow`);
      assert.equal(c.x, from.x + from.w, `Connector ${c.id} left edge mismatch`);
      assert.equal(c.x + c.w, to.x, `Connector ${c.id} right edge mismatch`);
      assert.ok(c.y >= from.y && c.y + c.h <= from.y + from.h, `${c.id} outside ${from.id} Y`);
      assert.ok(c.y >= to.y && c.y + c.h <= to.y + to.h, `${c.id} outside ${to.id} Y`);
      ax = c.x - 30;
      bx = c.x + c.w + 30;
      ay = c.y + c.h / 2;
      by = ay;
    } else {
      assert.ok(c.w >= PLAYER_RADIUS * 2 + 16, `Connector ${c.id} too narrow`);
      assert.equal(c.y, from.y + from.h, `Connector ${c.id} top edge mismatch`);
      assert.equal(c.y + c.h, to.y, `Connector ${c.id} bottom edge mismatch`);
      assert.ok(c.x >= from.x && c.x + c.w <= from.x + from.w, `${c.id} outside ${from.id} X`);
      assert.ok(c.x >= to.x && c.x + c.w <= to.x + to.w, `${c.id} outside ${to.id} X`);
      ax = c.x + c.w / 2;
      bx = ax;
      ay = c.y - 30;
      by = c.y + c.h + 30;
    }

    const dist = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t;
      const resolved = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
      assert.ok(
        Math.hypot(resolved.x - px, resolved.y - py) < 1e-6,
        `Connector ${c.id} blocked near (${px.toFixed(1)},${py.toFixed(1)}) -> (${resolved.x.toFixed(1)},${resolved.y.toFixed(1)})`,
      );
    }
  }
});

test('buildPerimeterWalls punches exact connector openings and generates side flanks', () => {
  const walls = buildPerimeterWalls(
    [
      { x: 100, y: 100, w: 200, h: 200 },
      { x: 400, y: 100, w: 200, h: 200 },
    ],
    [
      {
        id: 'test_bridge',
        fromZone: 'ward_office',
        toZone: 'secretariat',
        x: 300,
        y: 160,
        w: 100,
        h: 80,
        orientation: 'horizontal',
        style: 'bridge',
      },
    ],
    20,
  );
  // Bridge centerline must be clear; top/bottom flanks must block escaping into void.
  const clear = resolveCircleWallCollisions(350, 200, 18, walls);
  assert.deepEqual(clear, { x: 350, y: 200 });
  const blockedTop = resolveCircleWallCollisions(350, 165, 18, walls);
  assert.ok(blockedTop.y > 165, 'Top connector flank should block upward escape');
  const blockedBottom = resolveCircleWallCollisions(350, 235, 18, walls);
  assert.ok(blockedBottom.y < 235, 'Bottom connector flank should block downward escape');
});

test('OBSTACLE_RECTS preserves all 36 core boxes + 15 outer zone boxes and stays inside zones', () => {
  const ids = new Set(OBSTACLE_RECTS.map((o) => o.id));
  const coreIds = [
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
  ];
  for (const id of coreIds) {
    assert.ok(ids.has(id), `Missing core obstacle ${id}`);
  }
  assert.equal(OBSTACLE_RECTS.length, 51);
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

test('All TRANSIT_STATIONS, PUBLIC_TOILETS, and INTERACTABLES lie inside their zone and are reachable', () => {
  assert.equal(TRANSIT_STATIONS.length, 11);
  assert.equal(PUBLIC_TOILETS.length, 5);

  for (const s of TRANSIT_STATIONS) {
    const z = getZoneMeta(s.zoneId);
    assert.ok(
      s.x >= z.x + PLAYER_RADIUS &&
        s.x <= z.x + z.w - PLAYER_RADIUS &&
        s.y >= z.y + PLAYER_RADIUS &&
        s.y <= z.y + z.h - PLAYER_RADIUS,
      `Transit station ${s.id} outside ${s.zoneId}`,
    );
    const res = resolveCircleWallCollisions(s.x, s.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - s.x, res.y - s.y) < 1e-6,
      `Transit station ${s.id} overlaps COLLISION_RECTS -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }

  for (const t of PUBLIC_TOILETS) {
    const z = getZoneMeta(t.zoneId);
    assert.ok(
      t.x >= z.x + PLAYER_RADIUS &&
        t.x <= z.x + z.w - PLAYER_RADIUS &&
        t.y >= z.y + PLAYER_RADIUS &&
        t.y <= z.y + z.h - PLAYER_RADIUS,
      `Public toilet ${t.id} outside ${t.zoneId}`,
    );
    const res = resolveCircleWallCollisions(t.x, t.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - t.x, res.y - t.y) < 1e-6,
      `Public toilet ${t.id} overlaps COLLISION_RECTS -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }

  for (const item of INTERACTABLES) {
    const z = getZoneMeta(item.zoneId);
    assert.ok(
      item.x >= z.x && item.x <= z.x + z.w && item.y >= z.y && item.y <= z.y + z.h,
      `Interactable ${item.id} outside ${item.zoneId}`,
    );
    const stand = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    const dist = Math.hypot(stand.x - item.x, stand.y - item.y);
    assert.ok(
      dist < item.radius - 20,
      `Interactable ${item.id} unreachable (dist=${dist.toFixed(1)} vs radius=${item.radius})`,
    );
  }
});

test('SHAHBAGH_SPAWN_POINTS and SHAHBAGH_SPAWN jitter never overlap COLLISION_RECTS', () => {
  for (let i = 0; i < SHAHBAGH_SPAWN_POINTS.length; i += 1) {
    const pt = SHAHBAGH_SPAWN_POINTS[i];
    const resolved = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(resolved.x, pt.x, `Spawn point ${i} collided on X`);
    assert.equal(resolved.y, pt.y, `Spawn point ${i} collided on Y`);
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
    const px = SHAHBAGH_SPAWN.x + o.dx;
    const py = SHAHBAGH_SPAWN.y + o.dy;
    const resolved = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(resolved.x, px);
    assert.equal(resolved.y, py);
    assert.equal(getZoneAtPosition(px, py), 'shahbagh');
  }
});

test('All 6 core zone corridors and landmarks remain intact after shifting', () => {
  const bsmmu = OBSTACLE_RECTS.find((o) => o.id === 'shahbagh_bsmmu')!;
  const birdem = OBSTACLE_RECTS.find((o) => o.id === 'shahbagh_birdem')!;
  const museum = OBSTACLE_RECTS.find((o) => o.id === 'shahbagh_museum_flowers')!;
  const suhrawardy = OBSTACLE_RECTS.find((o) => o.id === 'shahbagh_suhrawardy')!;
  assert.ok(birdem.x - (bsmmu.x + bsmmu.w) >= 170);
  assert.ok(suhrawardy.x - (museum.x + museum.w) >= 170);
  assert.ok(museum.y - (bsmmu.y + bsmmu.h) >= 170);
  assert.ok(suhrawardy.y - (birdem.y + birdem.h) >= 170);

  const corridors = [
    { name: 'Secretariat <-> Shahbagh', a: { x: sx(1200), y: sy(750) }, b: { x: sx(1200), y: sy(1020) } },
    { name: 'Local Thana <-> Shahbagh', a: { x: sx(800), y: sy(1120) }, b: { x: sx(1090), y: sy(1120) } },
    { name: 'Bus Stand <-> Shahbagh', a: { x: sx(1600), y: sy(1120) }, b: { x: sx(1310), y: sy(1120) } },
    { name: 'Ward Office <-> Secretariat', a: { x: sx(800), y: sy(380) }, b: { x: sx(1076), y: sy(380) } },
    { name: 'Secretariat <-> Karwan Bazar', a: { x: sx(1600), y: sy(380) }, b: { x: sx(1994), y: sy(380) } },
    { name: 'Karwan Bazar <-> Bus Stand', a: { x: sx(1994), y: sy(750) }, b: { x: sx(1964), y: sy(1090) } },
    { name: 'Ward Office <-> Local Thana', a: { x: sx(406), y: sy(750) }, b: { x: sx(428), y: sy(1070) } },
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
        `Core corridor blocked: ${c.name} near (${px.toFixed(1)},${py.toFixed(1)})`,
      );
    }
  }
});
