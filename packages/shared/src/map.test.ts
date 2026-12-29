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

test('ZONE_RECTS defines all 19 zones with zero overlaps inside MAP_BOUNDS', () => {
  assert.equal(ZONE_RECTS.length, 19);
  const ids = new Set(ZONE_RECTS.map((z) => z.id));
  assert.equal(ids.size, 19);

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

test('BFS over CONNECTORS reaches all 19 zones from shahbagh and rooppur_atomic is a degree-1 spur', () => {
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
  assert.equal(visited.size, 19, `BFS only reached ${visited.size}/19 zones`);

  const rooppurNeighbors = Array.from(adj.get('rooppur_atomic') ?? []);
  assert.deepEqual(rooppurNeighbors, ['smuct_campus']);
});

test('Every CONNECTOR bridges its two zones cleanly with unobstructed centerline', () => {
  const walkLine = (
    connId: string,
    ax: number,
    ay: number,
    bx: number,
    by: number,
  ) => {
    const dist = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(1, Math.ceil(dist / 8));
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t;
      const resolved = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
      assert.ok(
        Math.hypot(resolved.x - px, resolved.y - py) < 1e-6,
        `Connector ${connId} blocked near (${px.toFixed(1)},${py.toFixed(1)}) -> (${resolved.x.toFixed(1)},${resolved.y.toFixed(1)})`,
      );
    }
  };

  for (const c of CONNECTORS) {
    const from = getZoneMeta(c.fromZone);
    const to = getZoneMeta(c.toZone);

    if (c.segments && c.segments.length >= 2) {
      for (const s of c.segments) {
        assert.ok(
          s.x >= 0 &&
            s.y >= 0 &&
            s.x + s.w <= MAP_BOUNDS.WIDTH &&
            s.y + s.h <= MAP_BOUNDS.HEIGHT,
          `Connector ${c.id} segment exceeds MAP_BOUNDS`,
        );
      }
      const first = c.segments[0];
      const last = c.segments[c.segments.length - 1];
      let pts: Array<{ x: number; y: number }>;
      if (c.segments.length === 2 && first.orientation === 'horizontal' && last.orientation === 'vertical') {
        assert.equal(first.x, from.x + from.w, `${c.id} first segment left mismatch`);
        assert.equal(last.y + last.h, to.y, `${c.id} last segment bottom mismatch`);
        const firstCy = first.y + first.h / 2;
        const lastCx = last.x + last.w / 2;
        pts = [
          { x: first.x - 30, y: firstCy },
          { x: lastCx, y: firstCy },
          { x: lastCx, y: last.y + last.h + 30 },
        ];
      } else if (c.orientation === 'horizontal') {
        assert.equal(first.x, from.x + from.w, `${c.id} first segment left mismatch`);
        assert.equal(last.x + last.w, to.x, `${c.id} last segment right mismatch`);
        const firstCy = first.y + first.h / 2;
        const lastCy = last.y + last.h / 2;
        const midCx = c.segments[1].x + c.segments[1].w / 2;
        pts = [
          { x: first.x - 30, y: firstCy },
          { x: midCx, y: firstCy },
          { x: midCx, y: lastCy },
          { x: last.x + last.w + 30, y: lastCy },
        ];
      } else {
        assert.equal(first.y, from.y + from.h, `${c.id} first segment top mismatch`);
        assert.equal(last.y + last.h, to.y, `${c.id} last segment bottom mismatch`);
        pts = [
          { x: first.x + first.w / 2, y: first.y - 30 },
          { x: first.x + first.w / 2, y: c.segments[1].y + c.segments[1].h / 2 },
          { x: last.x + last.w / 2, y: c.segments[1].y + c.segments[1].h / 2 },
          { x: last.x + last.w / 2, y: last.y + last.h + 30 },
        ];
      }
      for (let i = 0; i < pts.length - 1; i += 1) {
        walkLine(c.id, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y);
      }
      continue;
    }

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

    walkLine(c.id, ax, ay, bx, by);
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
  assert.equal(OBSTACLE_RECTS.length, 231);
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
  assert.equal(PUBLIC_TOILETS.length, 6);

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

test('smuct_campus exits, 7 art-aligned obstacles, studio floor, and MRT-6 stairs are unobstructed', () => {
  const z = getZoneMeta('smuct_campus');
  const smuctIds = [
    'smuct_main_building',
    'smuct_mrt_kiosk',
    'smuct_sculpture_core',
    'smuct_studio_north_wall',
    'smuct_canteen_stall',
    'smuct_south_gate_pillar_left',
    'smuct_south_gate_pillar_right',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of smuctIds) {
    assert.ok(allObsIds.has(id), `Missing SMUCT obstacle ${id}`);
  }

  // Asymmetric exit alignment checks
  const northConn = CONNECTORS.find((c) => c.id === 'conn_airport_smuct')!;
  const westConn = CONNECTORS.find((c) => c.id === 'conn_rooppur_smuct')!;
  const southConn = CONNECTORS.find((c) => c.id === 'conn_smuct_ward')!;
  const northRx = (northConn.x + northConn.w / 2 - z.x) / z.w;
  const westRy = (westConn.y + westConn.h / 2 - z.y) / z.h;
  const southRx = (southConn.x + southConn.w / 2 - z.x) / z.w;
  assert.ok(Math.abs(northRx - 0.625) < 0.02, `North rx=${northRx.toFixed(3)}`);
  assert.ok(Math.abs(westRy - 0.49) < 0.02, `West ry=${westRy.toFixed(3)}`);
  assert.ok(Math.abs(southRx - 0.76) < 0.02, `South rx=${southRx.toFixed(3)}`);

  // MRT-6 stairs & CSE/Design Lab interactables strictly clear of COLLISION_RECTS
  for (const id of ['transit_mrt_smuct', 'smuct_cse_lab']) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    assert.ok(item, `Missing interactable ${id}`);
    assert.equal(getZoneAtPosition(item.x, item.y), 'smuct_campus');
    const res = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(res.x, item.x, `${id} collided on X`);
    assert.equal(res.y, item.y, `${id} collided on Y`);
  }

  // Walkable curving road, amphitheater ring, and studio cutaway floor
  const walkPts = [
    { name: 'north road entry', x: z.x + z.w * 0.625, y: z.y + z.h * 0.08 },
    { name: 'west road entry', x: z.x + z.w * 0.1, y: z.y + z.h * 0.49 },
    { name: 'road junction', x: z.x + z.w * 0.625, y: z.y + z.h * 0.3 },
    { name: 'east road curve', x: z.x + z.w * 0.8, y: z.y + z.h * 0.55 },
    { name: 'south gate center', x: z.x + z.w * 0.76, y: z.y + z.h * 0.9 },
    { name: 'amphitheater north', x: z.x + z.w * 0.57, y: z.y + z.h * 0.43 },
    { name: 'studio floor', x: z.x + z.w * 0.225, y: z.y + z.h * 0.69 },
    { name: 'studio door', x: z.x + z.w * 0.31, y: z.y + z.h * 0.66 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `SMUCT point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('hatirjheel exits, lake water barriers, bridge, pier, promenade, and interactables align', () => {
  const z = getZoneMeta('hatirjheel');
  const hjIds = [
    'hj_lake_west_upper',
    'hj_lake_west_lower',
    'hj_lake_east_main',
    'hj_lake_east_upper_left',
    'hj_lake_east_upper_right',
    'hj_public_toilet_booth',
    'hj_tea_stall',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of hjIds) {
    assert.ok(allObsIds.has(id), `Missing Hatirjheel obstacle ${id}`);
  }

  // Exit alignments
  const northConn = CONNECTORS.find((c) => c.id === 'conn_gulshan_hatirjheel')!;
  const southConn = CONNECTORS.find((c) => c.id === 'conn_hatirjheel_stadium')!;
  const westConn = CONNECTORS.find((c) => c.id === 'conn_bus_hatirjheel')!;
  const northRx = (northConn.x + northConn.w / 2 - z.x) / z.w;
  const southRx = (southConn.x + southConn.w / 2 - z.x) / z.w;
  const westRy = (westConn.y + westConn.h / 2 - z.y) / z.h;
  assert.ok(Math.abs(northRx - 0.5) < 0.01, `North rx=${northRx.toFixed(3)}`);
  assert.ok(Math.abs(southRx - 0.5) < 0.01, `South rx=${southRx.toFixed(3)}`);
  assert.ok(Math.abs(westRy - 0.34) < 0.01, `West ry=${westRy.toFixed(3)}`);

  // Blue lake water blocks walking
  for (const [rx, ry, name] of [
    [0.3, 0.55, 'west upper lake'],
    [0.35, 0.72, 'west lower lake'],
    [0.75, 0.58, 'east main lake'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `Lake water did not block at ${name}`);
  }

  // Walkable surfaces remain completely clear
  const walkPts = [
    { name: 'bridge center', x: z.x + z.w * 0.5, y: z.y + z.h * 0.48 },
    { name: 'NW lakeside road', x: z.x + z.w * 0.14, y: z.y + z.h * 0.34 },
    { name: 'amphitheater stage', x: z.x + z.w * 0.76, y: z.y + z.h * 0.36 },
    { name: 'water taxi pier', x: z.x + z.w * 0.2, y: z.y + z.h * 0.68 },
    { name: 'SW promenade corridor', x: z.x + z.w * 0.24, y: z.y + z.h * 0.835 },
    { name: 'toilet booth door', x: z.x + z.w * 0.097, y: z.y + z.h * 0.77 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `Hatirjheel point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('gulshan_circle exits, 10 art-aligned obstacles, cafe terrace, VIP club, and interactables align', () => {
  const z = getZoneMeta('gulshan_circle');
  const gulshanIds = [
    'gulshan_fountain_core',
    'gulshan_office_tower',
    'gulshan_diplomatic_fence',
    'gulshan_shuttle_shelter',
    'gulshan_black_sedan',
    'gulshan_shopping_plaza',
    'gulshan_atm_kiosk',
    'gulshan_club_back_wall',
    'gulshan_club_dj_booth',
    'gulshan_club_bouncer',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of gulshanIds) {
    assert.ok(allObsIds.has(id), `Missing Gulshan obstacle ${id}`);
  }

  // Connector exit alignments (North rx ≈ 0.50, West ry ≈ 0.50, South rx ≈ 0.50)
  const northConn = CONNECTORS.find((c) => c.id === 'conn_cantonment_gulshan')!;
  const northSeg = northConn.segments?.[northConn.segments.length - 1] ?? northConn;
  const westConn = CONNECTORS.find((c) => c.id === 'conn_karwan_gulshan')!;
  const southConn = CONNECTORS.find((c) => c.id === 'conn_gulshan_hatirjheel')!;
  const northRx = (northSeg.x + northSeg.w / 2 - z.x) / z.w;
  const westRy = (westConn.y + westConn.h / 2 - z.y) / z.h;
  const southRx = (southConn.x + southConn.w / 2 - z.x) / z.w;
  assert.ok(Math.abs(northRx - 0.5) < 0.015, `North rx=${northRx.toFixed(3)}`);
  assert.ok(Math.abs(westRy - 0.5) < 0.015, `West ry=${westRy.toFixed(3)}`);
  assert.ok(Math.abs(southRx - 0.5) < 0.015, `South rx=${southRx.toFixed(3)}`);

  // Solid props block walking
  for (const [rx, ry, name] of [
    [0.5, 0.49, 'fountain core'],
    [0.2, 0.15, 'office tower'],
    [0.12, 0.72, 'shopping plaza'],
    [0.9, 0.84, 'DJ booth'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `Solid prop did not block at ${name}`);
  }

  // Interactables strictly clear of COLLISION_RECTS
  for (const id of ['transit_shuttle_gulshan', 'gulshan_atm_bkash']) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    assert.ok(item, `Missing interactable ${id}`);
    assert.equal(getZoneAtPosition(item.x, item.y), 'gulshan_circle');
    const res = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(res.x, item.x, `${id} collided on X`);
    assert.equal(res.y, item.y, `${id} collided on Y`);
  }

  // Walkable aprons, cafe umbrella terrace, VIP club doorway, dancefloor & roundabout ring
  const walkPts = [
    { name: 'shuttle boarding apron', x: z.x + z.w * 0.81, y: z.y + z.h * 0.28 },
    { name: 'ATM front', x: z.x + z.w * 0.406, y: z.y + z.h * 0.78 },
    { name: 'cafe umbrella terrace east', x: z.x + z.w * 0.27, y: z.y + z.h * 0.8 },
    { name: 'cafe umbrella terrace south', x: z.x + z.w * 0.18, y: z.y + z.h * 0.915 },
    { name: 'VIP club velvet-rope doorway', x: z.x + z.w * 0.685, y: z.y + z.h * 0.89 },
    { name: 'LED dancefloor', x: z.x + z.w * 0.79, y: z.y + z.h * 0.78 },
    { name: 'cocktail bar front', x: z.x + z.w * 0.82, y: z.y + z.h * 0.73 },
    { name: 'roundabout asphalt ring', x: z.x + z.w * 0.5, y: z.y + z.h * 0.3 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `Gulshan point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('hsia_airport exits, 14 art-aligned obstacles, customs hall, T3 walkway, and MRT-6 align', () => {
  const z = getZoneMeta('hsia_airport');
  const hsiaIds = [
    'hsia_runway_tarmac',
    'hsia_west_lawn',
    'hsia_terminal3_building',
    'hsia_customs_north_wall',
    'hsia_customs_carousel',
    'hsia_customs_xray',
    'hsia_customs_south_wall_left',
    'hsia_customs_south_wall_right',
    'hsia_forecourt_microbus',
    'hsia_forecourt_cng',
    'hsia_mrt_kiosk',
    'hsia_security_booth',
    'hsia_sw_lawn',
    'hsia_se_lawn',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of hsiaIds) {
    assert.ok(allObsIds.has(id), `Missing HSIA obstacle ${id}`);
  }

  // Both southbound exits align (SW -> smuct_campus rx ≈ 0.275, SE -> army_cantonment rx ≈ 0.73)
  const swConn = CONNECTORS.find((c) => c.id === 'conn_airport_smuct')!;
  const seConn = CONNECTORS.find((c) => c.id === 'conn_airport_cantonment')!;
  const seFirst = seConn.segments?.[0] ?? seConn;
  const swRx = (swConn.x + swConn.w / 2 - z.x) / z.w;
  const seRx = (seFirst.x + seFirst.w / 2 - z.x) / z.w;
  assert.ok(Math.abs(swRx - 0.275) < 0.015, `SW rx=${swRx.toFixed(3)}`);
  assert.ok(Math.abs(seRx - 0.73) < 0.015, `SE rx=${seRx.toFixed(3)}`);

  // Solid structures block walking
  for (const [rx, ry, name] of [
    [0.5, 0.2, 'runway tarmac'],
    [0.72, 0.5, 'Terminal 3 building'],
    [0.21, 0.51, 'baggage carousel'],
    [0.33, 0.5, 'X-ray scanner'],
    [0.52, 0.88, 'MRT-6 glass kiosk'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `HSIA solid did not block at ${name}`);
  }

  // Interactables strictly clear of COLLISION_RECTS
  for (const id of ['transit_mrt_airport', 'hsia_customs_scan']) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    assert.ok(item, `Missing interactable ${id}`);
    assert.equal(getZoneAtPosition(item.x, item.y), 'hsia_airport');
    const res = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(res.x, item.x, `${id} collided on X`);
    assert.equal(res.y, item.y, `${id} collided on Y`);
  }

  // Walkable customs floor, double doors, T3 arrival walkway, forecourt road, MRT stairs & exits
  const walkPts = [
    { name: 'south double doors', x: z.x + z.w * 0.29, y: z.y + z.h * 0.65 },
    { name: 'customs floor south of carousel', x: z.x + z.w * 0.21, y: z.y + z.h * 0.59 },
    { name: 'X-ray scan spot', x: z.x + z.w * 0.33, y: z.y + z.h * 0.585 },
    { name: 'T3 arrival walkway', x: z.x + z.w * 0.72, y: z.y + z.h * 0.657 },
    { name: 'forecourt road', x: z.x + z.w * 0.52, y: z.y + z.h * 0.782 },
    { name: 'MRT-6 escalator entry', x: z.x + z.w * 0.405, y: z.y + z.h * 0.9 },
    { name: 'SW road exit', x: z.x + z.w * 0.275, y: z.y + z.h * 0.94 },
    { name: 'SE road exit', x: z.x + z.w * 0.73, y: z.y + z.h * 0.94 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `HSIA point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('army_cantonment exits, 13 art-aligned obstacles, radar bunker, parade square, and archway align', () => {
  const z = getZoneMeta('army_cantonment');
  const cantIds = [
    'cant_motor_pool_jeeps',
    'cant_north_watchtower',
    'cant_bunker_north_wall',
    'cant_bunker_west_wall',
    'cant_bunker_south_wall',
    'cant_barracks_building',
    'cant_logistics_truck',
    'cant_parade_hedges_north',
    'cant_parade_flag_pedestal',
    'cant_parade_hedges_south',
    'cant_south_sentry_wall',
    'cant_arch_pier_left',
    'cant_arch_pier_right',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of cantIds) {
    assert.ok(allObsIds.has(id), `Missing Cantonment obstacle ${id}`);
  }

  // Exit alignments (North rx ≈ 0.50, East ry ≈ 0.61, South rx ≈ 0.50)
  const northConn = CONNECTORS.find((c) => c.id === 'conn_airport_cantonment')!;
  const northSeg = northConn.segments?.[northConn.segments.length - 1] ?? northConn;
  const eastConn = CONNECTORS.find((c) => c.id === 'conn_cantonment_gulshan')!;
  const eastSeg = eastConn.segments?.[0] ?? eastConn;
  const southConn = CONNECTORS.find((c) => c.id === 'conn_cantonment_karwan')!;
  const northRx = (northSeg.x + northSeg.w / 2 - z.x) / z.w;
  const eastRy = (eastSeg.y + eastSeg.h / 2 - z.y) / z.h;
  const southRx = (southConn.x + southConn.w / 2 - z.x) / z.w;
  assert.ok(Math.abs(northRx - 0.5) < 0.015, `North rx=${northRx.toFixed(3)}`);
  assert.ok(Math.abs(eastRy - 0.61) < 0.015, `East ry=${eastRy.toFixed(3)}`);
  assert.ok(Math.abs(southRx - 0.5) < 0.015, `South rx=${southRx.toFixed(3)}`);

  // Radar console interactable strictly clear of COLLISION_RECTS
  const radar = INTERACTABLES.find((i) => i.id === 'cant_radar_console')!;
  assert.ok(radar, 'Missing cant_radar_console');
  assert.equal(getZoneAtPosition(radar.x, radar.y), 'army_cantonment');
  const radarRes = resolveCircleWallCollisions(radar.x, radar.y, PLAYER_RADIUS, COLLISION_RECTS);
  assert.equal(radarRes.x, radar.x, 'cant_radar_console collided on X');
  assert.equal(radarRes.y, radar.y, 'cant_radar_console collided on Y');

  // Solid props block walking
  for (const [rx, ry, name] of [
    [0.14, 0.22, 'motor pool jeeps'],
    [0.82, 0.38, 'barracks building'],
    [0.33, 0.91, 'left arch pier'],
    [0.67, 0.91, 'right arch pier'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `Cantonment solid did not block at ${name}`);
  }

  // Walkable corridors remain unobstructed
  const walkPts = [
    { name: 'north boulevard', x: z.x + z.w * 0.5, y: z.y + z.h * 0.1 },
    { name: 'motor pool entry apron', x: z.x + z.w * 0.32, y: z.y + z.h * 0.22 },
    { name: 'bunker doorway', x: z.x + z.w * 0.34, y: z.y + z.h * 0.5 },
    { name: 'bunker checkered floor', x: z.x + z.w * 0.21, y: z.y + z.h * 0.5 },
    { name: 'radar console', x: z.x + z.w * 0.16, y: z.y + z.h * 0.478 },
    { name: 'east alley entry', x: z.x + z.w * 0.85, y: z.y + z.h * 0.61 },
    { name: 'parade square center', x: z.x + z.w * 0.2, y: z.y + z.h * 0.73 },
    { name: 'south archway underpass', x: z.x + z.w * 0.5, y: z.y + z.h * 0.91 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `Cantonment point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('rooppur_atomic dead-end exit, 15 art-aligned obstacles, shuttle, and dual consoles align', () => {
  const z = getZoneMeta('rooppur_atomic');
  const rooppurIds = [
    'rooppur_padma_river',
    'rooppur_north_wall',
    'rooppur_south_wall',
    'rooppur_cooling_towers',
    'rooppur_reactor_dome',
    'rooppur_switchyard',
    'rooppur_shuttle_shelter',
    'rooppur_guardhouse',
    'rooppur_turbine_hall',
    'rooppur_control_north_wall',
    'rooppur_control_west_wall',
    'rooppur_control_south_wall',
    'rooppur_control_se_console',
    'rooppur_control_east_wall_top',
    'rooppur_control_east_wall_bottom',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of rooppurIds) {
    assert.ok(allObsIds.has(id), `Missing Rooppur obstacle ${id}`);
  }

  // Sole dead-end East connector aligned at ry ≈ 0.50
  const attached = CONNECTORS.filter(
    (c) => c.fromZone === 'rooppur_atomic' || c.toZone === 'rooppur_atomic',
  );
  assert.equal(attached.length, 1);
  assert.equal(attached[0].id, 'conn_rooppur_smuct');
  const eastRy = (attached[0].y + attached[0].h / 2 - z.y) / z.h;
  assert.ok(Math.abs(eastRy - 0.5) < 0.015, `East ry=${eastRy.toFixed(3)}`);

  // Shuttle & dual reactor consoles strictly clear of COLLISION_RECTS
  for (const id of ['transit_shuttle_rooppur', 'rooppur_console_left', 'rooppur_console_right']) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    assert.ok(item, `Missing interactable ${id}`);
    assert.equal(getZoneAtPosition(item.x, item.y), 'rooppur_atomic');
    const res = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(res.x, item.x, `${id} collided on X`);
    assert.equal(res.y, item.y, `${id} collided on Y`);
  }

  // Solid structures block walking
  for (const [rx, ry, name] of [
    [0.06, 0.5, 'Padma River'],
    [0.26, 0.25, 'cooling towers'],
    [0.47, 0.28, 'reactor dome'],
    [0.8, 0.24, 'switchyard'],
    [0.69, 0.65, 'guardhouse'],
    [0.9, 0.7, 'turbine hall'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `Rooppur solid did not block at ${name}`);
  }

  // Walkable service roads, shuttle sidewalk, doorway & octagonal control room
  const walkPts = [
    { name: 'east gate road', x: z.x + z.w * 0.89, y: z.y + z.h * 0.5 },
    { name: 'upper steam-pipe gantry road', x: z.x + z.w * 0.6, y: z.y + z.h * 0.29 },
    { name: 'Grid Shuttle sidewalk', x: z.x + z.w * 0.796, y: z.y + z.h * 0.462 },
    { name: 'lower service loop', x: z.x + z.w * 0.69, y: z.y + z.h * 0.82 },
    { name: 'cutaway eastern double doors', x: z.x + z.w * 0.51, y: z.y + z.h * 0.7 },
    { name: 'Cherenkov window floor', x: z.x + z.w * 0.35, y: z.y + z.h * 0.715 },
    { name: 'left reactor console', x: z.x + z.w * 0.256, y: z.y + z.h * 0.672 },
    { name: 'right reactor console', x: z.x + z.w * 0.436, y: z.y + z.h * 0.672 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `Rooppur point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('sadarghat northern pier exits, 17 art-aligned obstacles, pontoons, toilet, and cargo hall align', () => {
  const z = getZoneMeta('sadarghat');
  const sadarIds = [
    'sadar_market_left_stalls',
    'sadar_market_south_wall_left',
    'sadar_market_south_wall_right',
    'sadar_market_east_wall',
    'sadar_public_toilet_booth',
    'sadar_biwta_building',
    'sadar_cargo_north_wall',
    'sadar_cargo_east_crates',
    'sadar_cargo_south_wall_left',
    'sadar_cargo_south_wall_right',
    'sadar_harbor_yard',
    'sadar_river_far_left',
    'sadar_water_taxi_kiosk',
    'sadar_river_water_taxi_south',
    'sadar_river_center',
    'sadar_river_launches_south',
    'sadar_river_far_right',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of sadarIds) {
    assert.ok(allObsIds.has(id), `Missing Sadarghat obstacle ${id}`);
  }

  // Only 2 northern exits attached (NW rx ≈ 0.27, NE rx ≈ 0.73)
  const attached = CONNECTORS.filter(
    (c) => c.fromZone === 'sadarghat' || c.toZone === 'sadarghat',
  );
  assert.equal(attached.length, 2);
  const nwConn = attached.find((c) => c.id === 'conn_highcourt_sadarghat')!;
  const neConn = attached.find((c) => c.id === 'conn_stadium_sadarghat')!;
  const nwSeg = nwConn.segments?.[nwConn.segments.length - 1] ?? nwConn;
  const neSeg = neConn.segments?.[neConn.segments.length - 1] ?? neConn;
  const nwRx = (nwSeg.x + nwSeg.w / 2 - z.x) / z.w;
  const neRx = (neSeg.x + neSeg.w / 2 - z.x) / z.w;
  assert.ok(Math.abs(nwRx - 0.27) < 0.015, `NW rx=${nwRx.toFixed(3)}`);
  assert.ok(Math.abs(neRx - 0.73) < 0.015, `NE rx=${neRx.toFixed(3)}`);

  // Transit, toilet, and cargo manifest interactables strictly clear of COLLISION_RECTS
  for (const id of ['transit_water_sadarghat', 'toilet_sadarghat', 'sadar_cargo_manifest']) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    assert.ok(item, `Missing interactable ${id}`);
    assert.equal(getZoneAtPosition(item.x, item.y), 'sadarghat');
    const res = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(res.x, item.x, `${id} collided on X`);
    assert.equal(res.y, item.y, `${id} collided on Y`);
  }

  // River water & buildings block walking
  for (const [rx, ry, name] of [
    [0.38, 0.82, 'river center'],
    [0.7, 0.9, 'river south of launches'],
    [0.41, 0.24, 'BIWTA building'],
    [0.88, 0.28, 'Harbor Master yard'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `Sadarghat solid did not block at ${name}`);
  }

  // Walkable yard archway, toilet door, cargo doorway/desk, storm vent, and pontoons
  const walkPts = [
    { name: 'Badamtoli yard archway', x: z.x + z.w * 0.106, y: z.y + z.h * 0.48 },
    { name: 'courtyard up to toilet', x: z.x + z.w * 0.165, y: z.y + z.h * 0.287 },
    { name: 'Cargo Manifest doorway', x: z.x + z.w * 0.59, y: z.y + z.h * 0.38 },
    { name: 'Cargo Manifest desk', x: z.x + z.w * 0.545, y: z.y + z.h * 0.291 },
    { name: 'central Storm Vent grate', x: z.x + z.w * 0.5, y: z.y + z.h * 0.61 },
    { name: 'Water Taxi pontoon deck', x: z.x + z.w * 0.165, y: z.y + z.h * 0.76 },
    { name: 'Launch Pontoon 1', x: z.x + z.w * 0.62, y: z.y + z.h * 0.73 },
    { name: 'Launch Pontoon 2', x: z.x + z.w * 0.84, y: z.y + z.h * 0.73 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `Sadarghat point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('high_court 4 exits, 11 art-aligned obstacles, Kadam Foara, MRT-6, and chamber align', () => {
  const z = getZoneMeta('high_court');
  const hcIds = [
    'hc_main_building',
    'hc_annex_building',
    'hc_parked_sedan',
    'hc_mrt_kiosk',
    'hc_kadam_foara',
    'hc_chamber_west_desk',
    'hc_chamber_west_wall',
    'hc_chamber_north_corner',
    'hc_park_sentry_booth',
    'hc_south_arch_pier_left',
    'hc_south_arch_pier_right',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of hcIds) {
    assert.ok(allObsIds.has(id), `Missing High Court obstacle ${id}`);
  }

  // Exit alignments
  const nConn = CONNECTORS.find((c) => c.id === 'conn_shahbagh_highcourt')!;
  const sConn = CONNECTORS.find((c) => c.id === 'conn_highcourt_sadarghat')!;
  const sSeg = sConn.segments?.[0] ?? sConn;
  const wConn = CONNECTORS.find((c) => c.id === 'conn_wasa_highcourt')!;
  const eConn = CONNECTORS.find((c) => c.id === 'conn_highcourt_desco')!;
  assert.ok(Math.abs((nConn.x + nConn.w / 2 - z.x) / z.w - 0.5) < 0.015);
  assert.ok(Math.abs((sSeg.x + sSeg.w / 2 - z.x) / z.w - 0.5) < 0.015);
  assert.ok(Math.abs((wConn.y + wConn.h / 2 - z.y) / z.h - 0.546) < 0.015);
  assert.ok(Math.abs((eConn.y + eConn.h / 2 - z.y) / z.h - 0.55) < 0.015);

  // MRT-6 & case file desk strictly clear of COLLISION_RECTS
  for (const id of ['transit_mrt_highcourt', 'hc_case_file_desk']) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    assert.ok(item, `Missing interactable ${id}`);
    assert.equal(getZoneAtPosition(item.x, item.y), 'high_court');
    const res = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(res.x, item.x, `${id} collided on X`);
    assert.equal(res.y, item.y, `${id} collided on Y`);
  }

  // Solid structures block walking
  for (const [rx, ry, name] of [
    [0.22, 0.22, 'main domed building'],
    [0.5, 0.53, 'Kadam Foara fountain'],
    [0.65, 0.25, 'MRT-6 shell'],
    [0.39, 0.92, 'left arch pier'],
    [0.61, 0.92, 'right arch pier'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `High Court solid did not block at ${name}`);
  }

  // Walkable corridors remain unobstructed
  const walkPts = [
    { name: 'north road', x: z.x + z.w * 0.5, y: z.y + z.h * 0.15 },
    { name: 'roundabout north', x: z.x + z.w * 0.5, y: z.y + z.h * 0.37 },
    { name: 'roundabout south', x: z.x + z.w * 0.5, y: z.y + z.h * 0.73 },
    { name: 'west lawyers footpath', x: z.x + z.w * 0.15, y: z.y + z.h * 0.545 },
    { name: 'east road', x: z.x + z.w * 0.85, y: z.y + z.h * 0.55 },
    { name: 'MRT-6 SE escalator entry', x: z.x + z.w * 0.745, y: z.y + z.h * 0.375 },
    { name: 'cutaway chamber doorway', x: z.x + z.w * 0.29, y: z.y + z.h * 0.78 },
    { name: 'case file desk', x: z.x + z.w * 0.238, y: z.y + z.h * 0.795 },
    { name: 'south archway road', x: z.x + z.w * 0.5, y: z.y + z.h * 0.92 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `High Court point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('desco_hq 3 T-shaped exits, 22 art-aligned obstacles, control room, substation gate, and interactables align', () => {
  const z = getZoneMeta('desco_hq');
  const descoIds = [
    'desco_hq_building',
    'desco_maintenance_truck',
    'desco_north_gantry_left',
    'desco_north_gantry_right',
    'desco_guard_booth',
    'desco_north_east_wall',
    'desco_far_east_wall',
    'desco_shuttle_shelter',
    'desco_control_north_left',
    'desco_control_north_right',
    'desco_control_west_wall',
    'desco_control_east_wall',
    'desco_control_south_wall',
    'desco_master_console',
    'desco_substation_north_left',
    'desco_substation_north_right',
    'desco_substation_west_fence',
    'desco_substation_east_fence',
    'desco_substation_south_fence',
    'desco_transformer_ne',
    'desco_transformer_sw',
    'desco_transformer_se',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of descoIds) {
    assert.ok(allObsIds.has(id), `Missing DESCO obstacle ${id}`);
  }

  // Exit alignments (North rx ≈ 0.50, West ry ≈ 0.50, East ry ≈ 0.50)
  const nConn = CONNECTORS.find((c) => c.id === 'conn_bus_desco')!;
  const wConn = CONNECTORS.find((c) => c.id === 'conn_highcourt_desco')!;
  const eConn = CONNECTORS.find((c) => c.id === 'conn_desco_milon')!;
  assert.ok(Math.abs((nConn.x + nConn.w / 2 - z.x) / z.w - 0.5) < 0.015);
  assert.ok(Math.abs((wConn.y + wConn.h / 2 - z.y) / z.h - 0.5) < 0.015);
  assert.ok(Math.abs((eConn.y + eConn.h / 2 - z.y) / z.h - 0.5) < 0.015);

  // Grid Shuttle & Master Breaker strictly clear of COLLISION_RECTS
  for (const id of ['transit_shuttle_desco', 'desco_master_breaker']) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    assert.ok(item, `Missing interactable ${id}`);
    assert.equal(getZoneAtPosition(item.x, item.y), 'desco_hq');
    const res = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(res.x, item.x, `${id} collided on X`);
    assert.equal(res.y, item.y, `${id} collided on Y`);
  }

  // Solid props block walking
  for (const [rx, ry, name] of [
    [0.19, 0.2, 'DESCO HQ building'],
    [0.22, 0.785, 'Master SCADA console'],
    [0.835, 0.71, 'NE transformer'],
    [0.625, 0.845, 'SW transformer'],
    [0.835, 0.845, 'SE transformer'],
    [0.79, 0.325, 'Grid Shuttle shelter'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `DESCO solid did not block at ${name}`);
  }

  // Walkable roads, pull-in apron, cutaway room corridors & substation swing gate
  const walkPts = [
    { name: 'north entrance under gantry', x: z.x + z.w * 0.5, y: z.y + z.h * 0.22 },
    { name: 'T-intersection center', x: z.x + z.w * 0.5, y: z.y + z.h * 0.5 },
    { name: 'west road', x: z.x + z.w * 0.15, y: z.y + z.h * 0.5 },
    { name: 'east road', x: z.x + z.w * 0.85, y: z.y + z.h * 0.5 },
    { name: 'Grid Shuttle pull-in apron', x: z.x + z.w * 0.79, y: z.y + z.h * 0.412 },
    { name: 'cutaway north double doorway', x: z.x + z.w * 0.265, y: z.y + z.h * 0.64 },
    { name: 'cutaway north foyer', x: z.x + z.w * 0.265, y: z.y + z.h * 0.71 },
    { name: 'cutaway left aisle', x: z.x + z.w * 0.12, y: z.y + z.h * 0.785 },
    { name: 'cutaway right aisle', x: z.x + z.w * 0.317, y: z.y + z.h * 0.785 },
    { name: 'Master Breaker stand spot', x: z.x + z.w * 0.22, y: z.y + z.h * 0.861 },
    { name: 'substation swing gate', x: z.x + z.w * 0.611, y: z.y + z.h * 0.62 },
    { name: 'open substation courtyard', x: z.x + z.w * 0.611, y: z.y + z.h * 0.71 },
    { name: 'between bottom transformers', x: z.x + z.w * 0.73, y: z.y + z.h * 0.845 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `DESCO point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('wasa_hq 2 L-shaped exits, 15 art-aligned obstacles, gantry, storm grate, and pump room align', () => {
  const z = getZoneMeta('wasa_hq');
  const wasaIds = [
    'wasa_bhaban_building',
    'wasa_water_tanker',
    'wasa_gantry_pier_left',
    'wasa_gantry_pier_right',
    'wasa_guard_booth',
    'wasa_ne_perimeter_wall',
    'wasa_clarifier_tank',
    'wasa_west_wall_lower',
    'wasa_south_wall_west',
    'wasa_sw_hedge',
    'wasa_pump_nw_pipes',
    'wasa_pump_west_wall',
    'wasa_pump_south_pipes',
    'wasa_pump_se_motor',
    'wasa_storage_tanks_yard',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of wasaIds) {
    assert.ok(allObsIds.has(id), `Missing WASA obstacle ${id}`);
  }

  // Only 2 connectors attach (North rx ≈ 0.50, East ry ≈ 0.50)
  const attached = CONNECTORS.filter(
    (c) => c.fromZone === 'wasa_hq' || c.toZone === 'wasa_hq',
  );
  assert.equal(attached.length, 2);
  const nConn = attached.find((c) => c.id === 'conn_thana_wasa')!;
  const eConn = attached.find((c) => c.id === 'conn_wasa_highcourt')!;
  const nSeg = nConn.segments?.[nConn.segments.length - 1] ?? nConn;
  assert.ok(Math.abs((nSeg.x + nSeg.w / 2 - z.x) / z.w - 0.5) < 0.015);
  assert.ok(Math.abs((eConn.y + eConn.h / 2 - z.y) / z.h - 0.5) < 0.015);

  // Pressure valve interactable strictly clear of COLLISION_RECTS
  const valve = INTERACTABLES.find((i) => i.id === 'wasa_pressure_valve')!;
  assert.ok(valve, 'Missing wasa_pressure_valve');
  assert.equal(getZoneAtPosition(valve.x, valve.y), 'wasa_hq');
  const valveRes = resolveCircleWallCollisions(valve.x, valve.y, PLAYER_RADIUS, COLLISION_RECTS);
  assert.equal(valveRes.x, valve.x, 'wasa_pressure_valve collided on X');
  assert.equal(valveRes.y, valve.y, 'wasa_pressure_valve collided on Y');

  // Solid props block walking
  for (const [rx, ry, name] of [
    [0.2, 0.19, 'WASA Bhaban building'],
    [0.2, 0.44, 'water tanker'],
    [0.36, 0.35, 'left gantry pier'],
    [0.64, 0.35, 'right gantry pier'],
    [0.82, 0.25, 'clarifier tank'],
    [0.75, 0.78, 'storage tanks yard'],
    [0.4, 0.8, 'pump SE motor'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `WASA solid did not block at ${name}`);
  }

  // Walkable roads, gantry span, storm drain grate, and cutaway Pump Room
  const walkPts = [
    { name: 'north road under portal gantry', x: z.x + z.w * 0.5, y: z.y + z.h * 0.28 },
    { name: 'L-road curve', x: z.x + z.w * 0.5, y: z.y + z.h * 0.45 },
    { name: 'east exit road', x: z.x + z.w * 0.85, y: z.y + z.h * 0.5 },
    { name: 'courtyard storm drain grate', x: z.x + z.w * 0.428, y: z.y + z.h * 0.585 },
    { name: 'Pump Room NE doorway', x: z.x + z.w * 0.335, y: z.y + z.h * 0.675 },
    { name: 'Pump Room checkered floor', x: z.x + z.w * 0.265, y: z.y + z.h * 0.755 },
    { name: 'Pressure Valve stand spot', x: z.x + z.w * 0.215, y: z.y + z.h * 0.745 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `WASA point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('national_stadium (Sanoar Tong) 3 doorways, 14 interior obstacles, cross-aisles, and interactables align', () => {
  const z = getZoneMeta('national_stadium');
  assert.equal(z.banglaLabel, 'সানোয়ার চাচার চায়ের টং');

  const tongIds = [
    'tong_wall_north_left',
    'tong_wall_north_right',
    'tong_wall_west_top',
    'tong_wall_west_bottom',
    'tong_wall_south_left',
    'tong_wall_south_right',
    'tong_wall_east',
    'tong_tea_counter',
    'tong_east_cooler_storage',
    'tong_sw_sink_paan',
    'tong_sw_bench',
    'tong_left_tea_table',
    'tong_carrom_table',
    'tong_se_tea_cluster',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of tongIds) {
    assert.ok(allObsIds.has(id), `Missing Sanoar Tong obstacle ${id}`);
  }

  // Exactly 3 connectors attached (North rx ≈ 0.50, West ry ≈ 0.486, South rx ≈ 0.50); East wall closed
  const attached = CONNECTORS.filter(
    (c) => c.fromZone === 'national_stadium' || c.toZone === 'national_stadium',
  );
  assert.equal(attached.length, 3);
  const nConn = attached.find((c) => c.id === 'conn_hatirjheel_stadium')!;
  const nLast = nConn.segments?.[nConn.segments.length - 1] ?? nConn;
  const wConn = attached.find((c) => c.id === 'conn_milon_tong')!;
  const sConn = attached.find((c) => c.id === 'conn_stadium_sadarghat')!;
  const sFirst = sConn.segments?.[0] ?? sConn;
  assert.ok(Math.abs((nLast.x + nLast.w / 2 - z.x) / z.w - 0.5) < 0.015);
  assert.ok(Math.abs((wConn.y + wConn.h / 2 - z.y) / z.h - 0.486) < 0.02);
  assert.ok(Math.abs((sFirst.x + sFirst.w / 2 - z.x) / z.w - 0.5) < 0.015);

  // Interactables & toilet strictly clear of COLLISION_RECTS
  for (const id of ['tong_brew_tea', 'tong_carrom_board', 'toilet_stadium']) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    assert.ok(item, `Missing interactable ${id}`);
    assert.equal(getZoneAtPosition(item.x, item.y), 'national_stadium');
    const res = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(res.x, item.x, `${id} collided on X`);
    assert.equal(res.y, item.y, `${id} collided on Y`);
  }

  // Solid interior furniture & East wall block walking
  for (const [rx, ry, name] of [
    [0.24, 0.3, 'tea counter'],
    [0.29, 0.59, 'left tea table'],
    [0.7, 0.41, 'carrom table'],
    [0.71, 0.69, 'SE tea cluster'],
    [0.89, 0.55, 'east cooler storage'],
    [0.97, 0.5, 'solid East wall'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `Sanoar Tong solid did not block at ${name}`);
  }

  // Walkable doorways, cross-aisles & interactable stand spots
  const walkPts = [
    { name: 'North doorway', x: z.x + z.w * 0.5, y: z.y + z.h * 0.08 },
    { name: 'South doorway', x: z.x + z.w * 0.5, y: z.y + z.h * 0.92 },
    { name: 'West doorway', x: z.x + z.w * 0.08, y: z.y + z.h * 0.485 },
    { name: 'west-to-center lane', x: z.x + z.w * 0.3, y: z.y + z.h * 0.485 },
    { name: 'central cross-aisle', x: z.x + z.w * 0.5, y: z.y + z.h * 0.5 },
    { name: 'Brew Tea stand spot', x: z.x + z.w * 0.435, y: z.y + z.h * 0.39 },
    { name: 'Carrom Adda stand spot', x: z.x + z.w * 0.58, y: z.y + z.h * 0.41 },
    { name: 'east aisle between carrom and cooler', x: z.x + z.w * 0.8, y: z.y + z.h * 0.415 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `Sanoar Tong point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('khilkhet_lake_city (Milon Football Ground) sits side-by-side with Sanoar Tong with 18 obstacles, pier, dugout, and 3 tasks', () => {
  const milon = getZoneMeta('khilkhet_lake_city');
  const tong = getZoneMeta('national_stadium');
  assert.equal(milon.banglaLabel, 'মিলন ফুটবল মাঠ');
  assert.equal(milon.w, 960);
  assert.equal(milon.h, 720);
  assert.equal(tong.w, 960);
  assert.equal(tong.h, 720);
  assert.equal(milon.y, tong.y);
  assert.equal(tong.x, milon.x + milon.w + 72);

  const milonIds = [
    'milon_west_trees_upper',
    'milon_west_tree_lower',
    'milon_east_tree_mid',
    'milon_east_tree_bottom',
    'milon_clubhouse_north_lockers',
    'milon_clubhouse_west_wall',
    'milon_clubhouse_east_wall',
    'milon_clubhouse_south_left',
    'milon_clubhouse_south_right',
    'milon_bleachers',
    'milon_lake_water_north',
    'milon_lake_water_east',
    'milon_lake_ticket_kiosk',
    'milon_goal_west',
    'milon_goal_east',
    'milon_chalk_cart_cones',
    'milon_shorbot_stall',
    'milon_dugout_benches',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of milonIds) {
    assert.ok(allObsIds.has(id), `Missing Milon obstacle ${id}`);
  }

  // Direct side-by-side bridge unobstructed
  const bridge = CONNECTORS.find((c) => c.id === 'conn_milon_tong')!;
  assert.ok(bridge);
  assert.equal(bridge.x, milon.x + milon.w);
  assert.equal(bridge.x + bridge.w, tong.x);

  // All 3 football tasks, Water Taxi Ghat & Public Toilet reachable inside Milon Ground
  for (const id of [
    'milon_penalty_kick',
    'milon_pump_football',
    'milon_cone_drill',
    'transit_water_khilkhet',
    'toilet_khilkhet',
  ]) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    assert.ok(item, `Missing interactable ${id}`);
    assert.equal(getZoneAtPosition(item.x, item.y), 'khilkhet_lake_city');
    const res = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(res.x, item.x, `${id} collided on X`);
    assert.equal(res.y, item.y, `${id} collided on Y`);
  }

  // Solid props block walking
  for (const [rx, ry, name] of [
    [0.17, 0.52, 'west goal'],
    [0.825, 0.52, 'east goal'],
    [0.54, 0.12, 'bleachers'],
    [0.86, 0.06, 'lake north water'],
    [0.74, 0.935, 'dugout rear benches'],
    [0.09, 0.9, 'shorbot stall'],
  ] as const) {
    const px = milon.x + milon.w * rx;
    const py = milon.y + milon.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `Milon solid did not block at ${name}`);
  }

  // Walkable pitch, clubhouse doorway/floor, pier, dugout apron & south avenue drop
  const walkPts = [
    { name: 'center kickoff spot', x: milon.x + milon.w * 0.5, y: milon.y + milon.h * 0.545 },
    { name: 'clubhouse doorway', x: milon.x + milon.w * 0.236, y: milon.y + milon.h * 0.27 },
    { name: 'clubhouse interior', x: milon.x + milon.w * 0.215, y: milon.y + milon.h * 0.211 },
    { name: 'Water Taxi pier deck', x: milon.x + milon.w * 0.835, y: milon.y + milon.h * 0.18 },
    { name: 'dugout front walkway', x: milon.x + milon.w * 0.74, y: milon.y + milon.h * 0.86 },
    { name: 'west road entry', x: milon.x + milon.w * 0.05, y: milon.y + milon.h * 0.517 },
    { name: 'east road exit to Tong', x: milon.x + milon.w * 0.95, y: milon.y + milon.h * 0.486 },
    { name: 'south exit to shared avenue', x: milon.x + milon.w * 0.5, y: milon.y + milon.h * 0.96 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `Milon point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});

test('tongi_mazar_bosti 19th zone exits, 31 obstacles, alleys, stash den, parlor, shrine, toilet, vent, and 3 tasks align', () => {
  const z = getZoneMeta('tongi_mazar_bosti');
  assert.equal(z.banglaLabel, 'টঙ্গী সোনা বানু মাজার বস্তি');
  assert.equal(z.w, 960);
  assert.equal(z.h, 720);

  const tongiIds = [
    'tongi_turag_river',
    'tongi_shanty_nw_west',
    'tongi_shanty_nw_east',
    'tongi_shanty_ne',
    'tongi_mazar_dome_building',
    'tongi_mazar_wall_west',
    'tongi_mazar_wall_north',
    'tongi_mazar_wall_east_top',
    'tongi_mazar_wall_south_left',
    'tongi_mazar_wall_south_right',
    'tongi_banyan_platform',
    'tongi_stash_north_wall',
    'tongi_stash_east_wall',
    'tongi_stash_south_wall',
    'tongi_stash_table',
    'tongi_east_shanty_mid',
    'tongi_pan_stall',
    'tongi_east_shanties_lower',
    'tongi_parlor_north_wall',
    'tongi_parlor_ne_room',
    'tongi_parlor_east_wall',
    'tongi_parlor_south_wall',
    'tongi_parlor_div_1',
    'tongi_parlor_div_2',
    'tongi_parlor_bed_1',
    'tongi_parlor_bed_2',
    'tongi_parlor_bed_3',
    'tongi_public_toilet',
    'tongi_sw_bench',
    'tongi_parked_motorbike',
    'tongi_parked_rickshaw',
  ];
  const allObsIds = new Set(OBSTACLE_RECTS.map((o) => o.id));
  for (const id of tongiIds) {
    assert.ok(allObsIds.has(id), `Missing Tongi obstacle ${id}`);
  }

  // East escape connector to HSIA Airport exists
  const eastConn = CONNECTORS.find((c) => c.id === 'conn_tongi_airport')!;
  assert.ok(eastConn);

  // Toilet, Storm Vent, and all 3 task interactables strictly clear of COLLISION_RECTS
  for (const id of [
    'toilet_tongi',
    'vent_tongi',
    'tongi_raid_evidence',
    'tongi_informant_tip',
    'tongi_mazar_candle',
  ]) {
    const item = INTERACTABLES.find((i) => i.id === id)!;
    assert.ok(item, `Missing interactable ${id}`);
    assert.equal(getZoneAtPosition(item.x, item.y), 'tongi_mazar_bosti');
    const res = resolveCircleWallCollisions(item.x, item.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.equal(res.x, item.x, `${id} collided on X`);
    assert.equal(res.y, item.y, `${id} collided on Y`);
  }

  // Solid props block walking
  for (const [rx, ry, name] of [
    [0.06, 0.5, 'Turag River'],
    [0.34, 0.52, 'Mazar dome'],
    [0.84, 0.25, 'drug stash table'],
    [0.68, 0.6, 'pan stall'],
    [0.25, 0.85, 'public toilet shell'],
    [0.82, 0.91, 'parlor bed 2'],
  ] as const) {
    const px = z.x + z.w * rx;
    const py = z.y + z.h * ry;
    const res = resolveCircleWallCollisions(px, py, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(Math.hypot(res.x - px, res.y - py) > 1, `Tongi solid did not block at ${name}`);
  }

  // Walkable alleys, shrine gates/courtyard, stash doorway, parlor corridor, south road
  const walkPts = [
    { name: 'upper-left tirpal alley', x: z.x + z.w * 0.277, y: z.y + z.h * 0.2 },
    { name: 'top-center vent road', x: z.x + z.w * 0.543, y: z.y + z.h * 0.153 },
    { name: 'shrine south gate', x: z.x + z.w * 0.372, y: z.y + z.h * 0.72 },
    { name: 'shrine courtyard candle spot', x: z.x + z.w * 0.415, y: z.y + z.h * 0.669 },
    { name: 'stash den west entrance', x: z.x + z.w * 0.72, y: z.y + z.h * 0.285 },
    { name: 'stash den evidence spot', x: z.x + z.w * 0.775, y: z.y + z.h * 0.285 },
    { name: 'parlor west corridor', x: z.x + z.w * 0.68, y: z.y + z.h * 0.743 },
    { name: 'east road exit to HSIA', x: z.x + z.w * 0.95, y: z.y + z.h * 0.544 },
    { name: 'south exit between motorbike and rickshaw', x: z.x + z.w * 0.515, y: z.y + z.h * 0.92 },
    { name: 'toilet booth door', x: z.x + z.w * 0.275, y: z.y + z.h * 0.942 },
  ];
  for (const pt of walkPts) {
    const res = resolveCircleWallCollisions(pt.x, pt.y, PLAYER_RADIUS, COLLISION_RECTS);
    assert.ok(
      Math.hypot(res.x - pt.x, res.y - pt.y) < 1e-6,
      `Tongi point blocked: ${pt.name} at (${pt.x.toFixed(1)},${pt.y.toFixed(1)}) -> (${res.x.toFixed(1)},${res.y.toFixed(1)})`,
    );
  }
});
