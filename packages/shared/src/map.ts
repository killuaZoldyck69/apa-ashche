export type ZoneId =
  | 'ward_office'
  | 'secretariat'
  | 'shahbagh'
  | 'karwan_bazar'
  | 'bus_stand'
  | 'local_thana';

export const MAP_BOUNDS = {
  WIDTH: 2400,
  HEIGHT: 1500,
  PADDING: 32,
} as const;

export const SHAHBAGH_SPAWN = {
  x: 1200,
  y: 984,
} as const;

export const SHAHBAGH_SPAWN_POINTS: readonly { x: number; y: number }[] = [
  { x: 1200, y: 1020 },
  { x: 1288, y: 1064 },
  { x: 1310, y: 1120 },
  { x: 1288, y: 1176 },
  { x: 1200, y: 1220 },
  { x: 1112, y: 1176 },
  { x: 1090, y: 1120 },
  { x: 1112, y: 1064 },
  { x: 1200, y: 956 },
  { x: 1200, y: 1284 },
] as const;

export interface ZoneRect {
  id: ZoneId;
  label: string;
  banglaLabel: string;
  x: number;
  y: number;
  w: number;
  h: number;
  floorColor: string;
}

export interface WallRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ObstacleRect extends WallRect {
  id: string;
  zoneId: ZoneId;
}

export type InteractableKind = 'task' | 'bell' | 'vent' | 'chada' | 'cctv';

export interface InteractableDef {
  id: string;
  zoneId: ZoneId;
  label: string;
  kind: InteractableKind;
  x: number;
  y: number;
  radius: number;
}

/**
 * 3 columns x 2 rows of interconnected Dhaka Ward 10 rooms
 * inside 24px outer perimeter walls and 24px interior dividers.
 */
export const ZONE_RECTS: readonly ZoneRect[] = [
  {
    id: 'ward_office',
    label: 'Ward Office & TCB Hub',
    banglaLabel: 'ওয়ার্ড অফিস',
    x: 24,
    y: 24,
    w: 764,
    h: 714,
    floorColor: '#e2e8f0',
  },
  {
    id: 'secretariat',
    label: 'Secretariat & Boithok',
    banglaLabel: 'সচিবালয়',
    x: 812,
    y: 24,
    w: 776,
    h: 714,
    floorColor: '#fef3c7',
  },
  {
    id: 'karwan_bazar',
    label: 'Karwan Bazar & LPG',
    banglaLabel: 'কারওয়ান বাজার',
    x: 1612,
    y: 24,
    w: 764,
    h: 714,
    floorColor: '#ffedd5',
  },
  {
    id: 'local_thana',
    label: 'Local Thana & CCTV',
    banglaLabel: 'স্থানীয় থানা',
    x: 24,
    y: 762,
    w: 764,
    h: 714,
    floorColor: '#dbeafe',
  },
  {
    id: 'shahbagh',
    label: 'Shahbagh Roundabout',
    banglaLabel: 'শাহবাগ মোড়',
    x: 812,
    y: 762,
    w: 776,
    h: 714,
    floorColor: '#e7dfd1',
  },
  {
    id: 'bus_stand',
    label: 'Bus Stand & Pump',
    banglaLabel: 'বাস স্ট্যান্ড',
    x: 1612,
    y: 762,
    w: 764,
    h: 714,
    floorColor: '#dcfce7',
  },
] as const;

/**
 * Axis-aligned walls forming outer perimeter and interior room dividers
 * with generous 160px-180px open doorways connecting every adjacent zone.
 */
export const WALL_RECTS: readonly WallRect[] = [
  // Outer perimeter (24px thick)
  { x: 0, y: 0, w: 2400, h: 24 },
  { x: 0, y: 1476, w: 2400, h: 24 },
  { x: 0, y: 24, w: 24, h: 1452 },
  { x: 2376, y: 24, w: 24, h: 1452 },

  // Vertical divider 1 (x = 788, doorways y: 300..460 and y: 1040..1200)
  { x: 788, y: 24, w: 24, h: 276 },
  { x: 788, y: 460, w: 24, h: 278 },
  { x: 788, y: 762, w: 24, h: 278 },
  { x: 788, y: 1200, w: 24, h: 276 },

  // Vertical divider 2 (x = 1588, doorways y: 300..460 and y: 1040..1200)
  { x: 1588, y: 24, w: 24, h: 276 },
  { x: 1588, y: 460, w: 24, h: 278 },
  { x: 1588, y: 762, w: 24, h: 278 },
  { x: 1588, y: 1200, w: 24, h: 276 },

  // Horizontal divider (y = 738, doorways x: 326..486, 1110..1290, 1914..2074)
  { x: 24, y: 738, w: 302, h: 24 },
  { x: 486, y: 738, w: 326, h: 24 },
  { x: 812, y: 738, w: 298, h: 24 },
  { x: 1290, y: 738, w: 322, h: 24 },
  { x: 1612, y: 738, w: 302, h: 24 },
  { x: 2074, y: 738, w: 302, h: 24 },
] as const;

/**
 * Interior landmark building collision boxes so alive players and the
 * Army Patrol jeep cannot walk through illustrated buildings.
 */
export const OBSTACLE_RECTS: readonly ObstacleRect[] = [
  {
    id: 'shahbagh_bsmmu',
    zoneId: 'shahbagh',
    x: 812,
    y: 762,
    w: 240,
    h: 222,
  },
  {
    id: 'shahbagh_birdem',
    zoneId: 'shahbagh',
    x: 1348,
    y: 762,
    w: 240,
    h: 228,
  },
  {
    id: 'shahbagh_museum_flowers',
    zoneId: 'shahbagh',
    x: 812,
    y: 1232,
    w: 256,
    h: 244,
  },
  {
    id: 'shahbagh_suhrawardy',
    zoneId: 'shahbagh',
    x: 1348,
    y: 1226,
    w: 240,
    h: 250,
  },
  {
    id: 'shahbagh_planter_core',
    zoneId: 'shahbagh',
    x: 1154,
    y: 1076,
    w: 92,
    h: 86,
  },
  // Karwan Bazar (x: 1612..2376, y: 24..738)
  {
    id: 'bazar_tcb_bhaban',
    zoneId: 'karwan_bazar',
    x: 1612,
    y: 24,
    w: 260,
    h: 236,
  },
  {
    id: 'bazar_saarc_fountain',
    zoneId: 'karwan_bazar',
    x: 1650,
    y: 510,
    w: 192,
    h: 178,
  },
  {
    id: 'bazar_rail_corridor',
    zoneId: 'karwan_bazar',
    x: 2238,
    y: 24,
    w: 138,
    h: 714,
  },
  {
    id: 'bazar_lpg_cage',
    zoneId: 'karwan_bazar',
    x: 2124,
    y: 524,
    w: 106,
    h: 142,
  },
  {
    id: 'bazar_tea_stall',
    zoneId: 'karwan_bazar',
    x: 2132,
    y: 374,
    w: 92,
    h: 86,
  },
  {
    id: 'bazar_center_stalls',
    zoneId: 'karwan_bazar',
    x: 2032,
    y: 160,
    w: 100,
    h: 100,
  },
  // Secretariat / Jatiya Sangsad Bhaban (x: 812..1588, y: 24..738)
  {
    id: 'sec_parliament_north',
    zoneId: 'secretariat',
    x: 812,
    y: 24,
    w: 776,
    h: 200,
  },
  {
    id: 'sec_gol_table',
    zoneId: 'secretariat',
    x: 1146,
    y: 330,
    w: 108,
    h: 100,
  },
  {
    id: 'sec_flag_lawn',
    zoneId: 'secretariat',
    x: 812,
    y: 488,
    w: 240,
    h: 250,
  },
  {
    id: 'sec_vip_bay',
    zoneId: 'secretariat',
    x: 1348,
    y: 488,
    w: 240,
    h: 250,
  },
  // Local Thana / Khilkhet Thana (x: 24..788, y: 762..1476)
  {
    id: 'thana_main_building',
    zoneId: 'local_thana',
    x: 24,
    y: 762,
    w: 222,
    h: 192,
  },
  {
    id: 'thana_checkpost_bay',
    zoneId: 'local_thana',
    x: 552,
    y: 762,
    w: 236,
    h: 192,
  },
  {
    id: 'thana_cctv_console',
    zoneId: 'local_thana',
    x: 24,
    y: 1098,
    w: 198,
    h: 92,
  },
  {
    id: 'thana_lockup_cell',
    zoneId: 'local_thana',
    x: 24,
    y: 1276,
    w: 192,
    h: 200,
  },
  {
    id: 'thana_cutaway_lower_wall',
    zoneId: 'local_thana',
    x: 216,
    y: 1368,
    w: 106,
    h: 108,
  },
  {
    id: 'thana_police_pickup',
    zoneId: 'local_thana',
    x: 604,
    y: 1262,
    w: 184,
    h: 186,
  },
  {
    id: 'thana_flag_pedestal',
    zoneId: 'local_thana',
    x: 506,
    y: 1384,
    w: 68,
    h: 64,
  },
  // Bus Stand & Pump (x: 1612..2376, y: 762..1476)
  {
    id: 'bus_chada_kiosk',
    zoneId: 'bus_stand',
    x: 1612,
    y: 762,
    w: 236,
    h: 136,
  },
  {
    id: 'bus_parked_cng_top',
    zoneId: 'bus_stand',
    x: 1636,
    y: 898,
    w: 98,
    h: 92,
  },
  {
    id: 'bus_platform_north',
    zoneId: 'bus_stand',
    x: 2132,
    y: 762,
    w: 244,
    h: 172,
  },
  {
    id: 'bus_brtc_red',
    zoneId: 'bus_stand',
    x: 2056,
    y: 898,
    w: 176,
    h: 136,
  },
  {
    id: 'bus_local_blue',
    zoneId: 'bus_stand',
    x: 2146,
    y: 954,
    w: 176,
    h: 136,
  },
  {
    id: 'bus_pump_office',
    zoneId: 'bus_stand',
    x: 2254,
    y: 1112,
    w: 122,
    h: 150,
  },
  {
    id: 'bus_pump_island_top',
    zoneId: 'bus_stand',
    x: 2132,
    y: 1204,
    w: 128,
    h: 92,
  },
  {
    id: 'bus_pump_island_bottom',
    zoneId: 'bus_stand',
    x: 2070,
    y: 1304,
    w: 176,
    h: 92,
  },
  {
    id: 'bus_waiting_plaza_wall',
    zoneId: 'bus_stand',
    x: 1612,
    y: 1234,
    w: 282,
    h: 242,
  },
  // Ward Office & TCB Hub (x: 24..788, y: 24..738)
  {
    id: 'ward_office_north_wall',
    zoneId: 'ward_office',
    x: 24,
    y: 24,
    w: 336,
    h: 158,
  },
  {
    id: 'ward_office_west_wall',
    zoneId: 'ward_office',
    x: 24,
    y: 182,
    w: 68,
    h: 158,
  },
  {
    id: 'ward_tcb_truck',
    zoneId: 'ward_office',
    x: 528,
    y: 38,
    w: 244,
    h: 172,
  },
  {
    id: 'ward_courtyard_benches',
    zoneId: 'ward_office',
    x: 24,
    y: 510,
    w: 214,
    h: 228,
  },
  {
    id: 'ward_corner_planter',
    zoneId: 'ward_office',
    x: 574,
    y: 538,
    w: 214,
    h: 200,
  },
] as const;

export const COLLISION_RECTS: readonly WallRect[] = [
  ...WALL_RECTS,
  ...OBSTACLE_RECTS,
] as const;

export const INTERACTABLES: readonly InteractableDef[] = [
  {
    id: 'family_card_desk',
    zoneId: 'ward_office',
    label: 'Swipe Family Card',
    kind: 'task',
    x: 200,
    y: 196,
    radius: 90,
  },
  {
    id: 'boithok_bell',
    zoneId: 'secretariat',
    label: 'Ring Boithok Bell',
    kind: 'bell',
    x: 1200,
    y: 380,
    radius: 125,
  },
  {
    id: 'desco_meter',
    zoneId: 'karwan_bazar',
    label: 'Recharge DESCO Meter',
    kind: 'task',
    x: 2208,
    y: 502,
    radius: 90,
  },
  {
    id: 'lpg_cage',
    zoneId: 'karwan_bazar',
    label: 'Inspect LPG Cage',
    kind: 'task',
    x: 2108,
    y: 596,
    radius: 90,
  },
  {
    id: 'bus_chada_booth',
    zoneId: 'bus_stand',
    label: 'Collect Chada Toll',
    kind: 'chada',
    x: 1804,
    y: 926,
    radius: 90,
  },
  {
    id: 'bus_arson_spot',
    zoneId: 'bus_stand',
    label: 'Defuse BRTC Bus',
    kind: 'chada',
    x: 2032,
    y: 1004,
    radius: 95,
  },
  {
    id: 'thana_cctv',
    zoneId: 'local_thana',
    label: 'Check Thana CCTV',
    kind: 'cctv',
    x: 146,
    y: 1190,
    radius: 90,
  },
  {
    id: 'vent_karwan',
    zoneId: 'karwan_bazar',
    label: 'Storm Vent (Karwan)',
    kind: 'vent',
    x: 2192,
    y: 702,
    radius: 90,
  },
  {
    id: 'vent_bus',
    zoneId: 'bus_stand',
    label: 'Storm Vent (Bus Stand)',
    kind: 'vent',
    x: 2048,
    y: 1412,
    radius: 90,
  },
  {
    id: 'vent_thana',
    zoneId: 'local_thana',
    label: 'Storm Vent (Thana)',
    kind: 'vent',
    x: 464,
    y: 1408,
    radius: 90,
  },
] as const;

/**
 * Resolves circle-vs-AABB collisions against all walls so walking diagonally
 * into a wall slides smoothly instead of freezing.
 */
export function resolveCircleWallCollisions(
  x: number,
  y: number,
  radius: number,
  walls: readonly WallRect[],
): { x: number; y: number } {
  let rx = x;
  let ry = y;

  for (let pass = 0; pass < 2; pass += 1) {
    for (const wall of walls) {
      const closestX = Math.max(wall.x, Math.min(rx, wall.x + wall.w));
      const closestY = Math.max(wall.y, Math.min(ry, wall.y + wall.h));
      const dx = rx - closestX;
      const dy = ry - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq >= radius * radius) {
        continue;
      }

      if (distSq > 1e-8) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        rx += (dx / dist) * push;
        ry += (dy / dist) * push;
      } else {
        // Circle center is inside the wall rect: push out along shallowest axis.
        const leftPen = rx - wall.x;
        const rightPen = wall.x + wall.w - rx;
        const topPen = ry - wall.y;
        const bottomPen = wall.y + wall.h - ry;
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

        if (minPen === leftPen) {
          rx = wall.x - radius;
        } else if (minPen === rightPen) {
          rx = wall.x + wall.w + radius;
        } else if (minPen === topPen) {
          ry = wall.y - radius;
        } else {
          ry = wall.y + wall.h + radius;
        }
      }
    }
  }

  return { x: rx, y: ry };
}

export function getZoneAtPosition(x: number, y: number): ZoneId {
  for (const zone of ZONE_RECTS) {
    if (
      x >= zone.x &&
      x <= zone.x + zone.w &&
      y >= zone.y &&
      y <= zone.y + zone.h
    ) {
      return zone.id;
    }
  }
  return 'shahbagh';
}

export function getZoneMeta(zoneId: ZoneId): ZoneRect {
  return ZONE_RECTS.find((z) => z.id === zoneId) ?? ZONE_RECTS[4];
}
