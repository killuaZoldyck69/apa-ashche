export type ZoneId =
  | 'ward_office'
  | 'secretariat'
  | 'shahbagh'
  | 'karwan_bazar'
  | 'bus_stand'
  | 'local_thana'
  | 'hsia_airport'
  | 'smuct_campus'
  | 'rooppur_atomic'
  | 'army_cantonment'
  | 'khilkhet_lake_city'
  | 'gulshan_circle'
  | 'hatirjheel'
  | 'wasa_hq'
  | 'high_court'
  | 'desco_hq'
  | 'national_stadium'
  | 'sadarghat'
  | 'tongi_mazar_bosti';

/**
 * Rigid block offset applied to the 6 original illustrated core zones so every
 * relative (rx, ry) anchor, obstacle, signboard, and animation remains pixel-perfect.
 * CORE_OFFSET_Y = 2340 leaves clean space for hsia_airport (840px) + Z-expressway +
 * army_cantonment (1100px) stacked north of the core block with zero overlap.
 */
export const CORE_OFFSET_X = 1360;
export const CORE_OFFSET_Y = 2340;
export const WALL_THICKNESS = 24;

function shiftCore(x: number, y: number): { x: number; y: number } {
  return { x: x + CORE_OFFSET_X, y: y + CORE_OFFSET_Y };
}

export const MAP_BOUNDS = {
  WIDTH: 6200,
  HEIGHT: 5980,
  PADDING: 36,
} as const;

export const SHAHBAGH_SPAWN = shiftCore(1200, 984);

export const SHAHBAGH_SPAWN_POINTS: readonly { x: number; y: number }[] = [
  shiftCore(1200, 1020),
  shiftCore(1288, 1064),
  shiftCore(1310, 1120),
  shiftCore(1288, 1176),
  shiftCore(1200, 1220),
  shiftCore(1112, 1176),
  shiftCore(1090, 1120),
  shiftCore(1112, 1064),
  shiftCore(1200, 956),
  shiftCore(1200, 1284),
  shiftCore(1140, 990),
  shiftCore(1260, 1250),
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

export type ConnectorStyle =
  | 'road'
  | 'alley'
  | 'bridge'
  | 'gate'
  | 'turnstile'
  | 'pier';

export interface ConnectorSegment {
  x: number;
  y: number;
  w: number;
  h: number;
  orientation: 'horizontal' | 'vertical';
}

export interface MapConnector {
  id: string;
  fromZone: ZoneId;
  toZone: ZoneId;
  x: number;
  y: number;
  w: number;
  h: number;
  orientation: 'horizontal' | 'vertical';
  style: ConnectorStyle;
  segments?: readonly ConnectorSegment[];
}

export type TransitNetwork = 'mrt6' | 'water_taxi' | 'shuttle';

export interface TransitStationDef {
  id: string;
  network: TransitNetwork;
  zoneId: ZoneId;
  label: string;
  bnLabel: string;
  x: number;
  y: number;
  disabledDuringBlackout: boolean;
}

export interface PublicToiletDef {
  id: string;
  zoneId: ZoneId;
  label: string;
  bnLabel: string;
  x: number;
  y: number;
}

export const TRANSIT_CONFIG = {
  BOARD_CAST_MS: 1_400,
  COOLDOWN_MS: 8_000,
  MAX_MOVE_CANCEL_PX: 28,
  INTERACT_RADIUS: 95,
} as const;

export const TOILET_CONFIG = {
  MAX_HIDE_MS: 5_000,
  COOLDOWN_MS: 20_000,
  INTERACT_RADIUS: 85,
} as const;

export const TRANSIT_NETWORK_META: Record<
  TransitNetwork,
  {
    label: string;
    bnLabel: string;
    color: string;
    bgHex: string;
    disabledDuringBlackout: boolean;
  }
> = {
  mrt6: {
    label: 'MRT-6 Metro',
    bnLabel: 'মেট্রো রেল (MRT-6)',
    color: '#10b981',
    bgHex: '#065f46',
    disabledDuringBlackout: true,
  },
  water_taxi: {
    label: 'Water Taxi',
    bnLabel: 'ওয়াটার ট্যাক্সি',
    color: '#06b6d4',
    bgHex: '#155e75',
    disabledDuringBlackout: false,
  },
  shuttle: {
    label: 'Grid Shuttle',
    bnLabel: 'গ্রিড শাটল',
    color: '#f59e0b',
    bgHex: '#92400e',
    disabledDuringBlackout: false,
  },
};

export type InteractableKind =
  | 'task'
  | 'bell'
  | 'vent'
  | 'chada'
  | 'sabotage'
  | 'cctv'
  | 'radar'
  | 'transit'
  | 'public_toilet';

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
 * 18 non-overlapping Dhaka zones forming a freeform Mega-Map:
 * - 6 illustrated Central Core zones (exact original dimensions, shifted by CORE_OFFSET_X/Y)
 * - 12 varied-aspect outer zones connected via typed CONNECTORS
 */
export const ZONE_RECTS: readonly ZoneRect[] = [
  // Central Core (6 existing illustrated zones)
  {
    id: 'ward_office',
    label: 'Ward Office & TCB Hub',
    banglaLabel: 'ওয়ার্ড অফিস',
    x: 24 + CORE_OFFSET_X,
    y: 24 + CORE_OFFSET_Y,
    w: 764,
    h: 714,
    floorColor: '#e2e8f0',
  },
  {
    id: 'secretariat',
    label: 'Secretariat & Boithok',
    banglaLabel: 'সচিবালয়',
    x: 812 + CORE_OFFSET_X,
    y: 24 + CORE_OFFSET_Y,
    w: 776,
    h: 714,
    floorColor: '#fef3c7',
  },
  {
    id: 'karwan_bazar',
    label: 'Karwan Bazar & LPG',
    banglaLabel: 'কারওয়ান বাজার',
    x: 1612 + CORE_OFFSET_X,
    y: 24 + CORE_OFFSET_Y,
    w: 764,
    h: 714,
    floorColor: '#ffedd5',
  },
  {
    id: 'local_thana',
    label: 'Local Thana & CCTV',
    banglaLabel: 'স্থানীয় থানা',
    x: 24 + CORE_OFFSET_X,
    y: 762 + CORE_OFFSET_Y,
    w: 764,
    h: 714,
    floorColor: '#dbeafe',
  },
  {
    id: 'shahbagh',
    label: 'Shahbagh Roundabout',
    banglaLabel: 'শাহবাগ মোড়',
    x: 812 + CORE_OFFSET_X,
    y: 762 + CORE_OFFSET_Y,
    w: 776,
    h: 714,
    floorColor: '#e7dfd1',
  },
  {
    id: 'bus_stand',
    label: 'Bus Stand & Pump',
    banglaLabel: 'বাস স্ট্যান্ড',
    x: 1612 + CORE_OFFSET_X,
    y: 762 + CORE_OFFSET_Y,
    w: 764,
    h: 714,
    floorColor: '#dcfce7',
  },

  // 13 New Non-Uniform Zones
  {
    id: 'tongi_mazar_bosti',
    label: 'Tongi Shona Banu Mazar Bosti',
    banglaLabel: 'টঙ্গী সোনা বানু মাজার বস্তি',
    x: 100,
    y: 60,
    w: 960,
    h: 720,
    floorColor: '#cbd5e1',
  },
  {
    id: 'hsia_airport',
    label: 'HSIA Airport Terminal',
    banglaLabel: 'শাহজালাল বিমানবন্দর',
    x: 1268,
    y: 60,
    w: 1500,
    h: 840,
    floorColor: '#cbd5e1',
  },
  {
    id: 'rooppur_atomic',
    label: 'Rooppur Atomic Plant',
    banglaLabel: 'রূপপুর পারমাণবিক কেন্দ্র',
    x: 60,
    y: 1033,
    w: 900,
    h: 680,
    floorColor: '#d4d4d8',
  },
  {
    id: 'smuct_campus',
    label: 'SMUCT Campus',
    banglaLabel: 'শান্ত-মারিয়াম ক্যাম্পাস',
    x: 1080,
    y: 1020,
    w: 960,
    h: 720,
    floorColor: '#fef9c3',
  },
  {
    id: 'army_cantonment',
    label: 'Dhaka Cantonment',
    banglaLabel: 'ঢাকা সেনানিবাস',
    x: 3005,
    y: 1144,
    w: 640,
    h: 1100,
    floorColor: '#d9f99d',
  },
  {
    id: 'khilkhet_lake_city',
    label: 'Milon Football Ground',
    banglaLabel: 'মিলন ফুটবল মাঠ',
    x: 4080,
    y: 4260,
    w: 960,
    h: 720,
    floorColor: '#bbf7d0',
  },
  {
    id: 'gulshan_circle',
    label: 'Gulshan-2 Circle',
    banglaLabel: 'গুলশান-২ সার্কেল',
    x: 4080,
    y: 2284,
    w: 1000,
    h: 750,
    floorColor: '#e9d5ff',
  },
  {
    id: 'hatirjheel',
    label: 'Hatirjheel Lakefront',
    banglaLabel: 'হাতিরঝিল লেক',
    x: 3860,
    y: 3440,
    w: 1440,
    h: 640,
    floorColor: '#bae6fd',
  },
  {
    id: 'wasa_hq',
    label: 'Dhaka WASA HQ',
    banglaLabel: 'ঢাকা ওয়াসা ভবন',
    x: 1275,
    y: 3992,
    w: 660,
    h: 660,
    floorColor: '#cffafe',
  },
  {
    id: 'high_court',
    label: 'High Court & Supreme',
    banglaLabel: 'হাইকোর্ট প্রাঙ্গণ',
    x: 2035,
    y: 3940,
    w: 1050,
    h: 700,
    floorColor: '#fde68a',
  },
  {
    id: 'desco_hq',
    label: 'DESCO Grid HQ',
    banglaLabel: 'ডেসকো সদর দপ্তর',
    x: 3150,
    y: 3995,
    w: 660,
    h: 660,
    floorColor: '#fef08a',
  },
  {
    id: 'national_stadium',
    label: "Sanoar Chacha's Tong",
    banglaLabel: 'সানোয়ার চাচার চায়ের টং',
    x: 5112,
    y: 4260,
    w: 960,
    h: 720,
    floorColor: '#f5f0e1',
  },
  {
    id: 'sadarghat',
    label: 'Sadarghat Launch Terminal',
    banglaLabel: 'সদরঘাট লঞ্চ টার্মিনাল',
    x: 2740,
    y: 5210,
    w: 1600,
    h: 680,
    floorColor: '#fed7aa',
  },
] as const;

/**
 * 26 typed connectors (7 core doorway seams + 19 outer bridges/gates/alleys/roads/turnstiles/piers)
 * connecting all 18 zones into a single graph. `rooppur_atomic` is a degree-1 spur linked only to `smuct_campus`.
 */
export const CONNECTORS: readonly MapConnector[] = [
  // Core 7 doorway seams (shifted rigidly with the 6 core zones)
  {
    id: 'conn_ward_sec',
    fromZone: 'ward_office',
    toZone: 'secretariat',
    x: 788 + CORE_OFFSET_X,
    y: 300 + CORE_OFFSET_Y,
    w: 24,
    h: 160,
    orientation: 'horizontal',
    style: 'road',
  },
  {
    id: 'conn_sec_karwan',
    fromZone: 'secretariat',
    toZone: 'karwan_bazar',
    x: 1588 + CORE_OFFSET_X,
    y: 300 + CORE_OFFSET_Y,
    w: 24,
    h: 160,
    orientation: 'horizontal',
    style: 'road',
  },
  {
    id: 'conn_thana_shahbagh',
    fromZone: 'local_thana',
    toZone: 'shahbagh',
    x: 788 + CORE_OFFSET_X,
    y: 1040 + CORE_OFFSET_Y,
    w: 24,
    h: 160,
    orientation: 'horizontal',
    style: 'road',
  },
  {
    id: 'conn_shahbagh_bus',
    fromZone: 'shahbagh',
    toZone: 'bus_stand',
    x: 1588 + CORE_OFFSET_X,
    y: 1040 + CORE_OFFSET_Y,
    w: 24,
    h: 160,
    orientation: 'horizontal',
    style: 'road',
  },
  {
    id: 'conn_ward_thana',
    fromZone: 'ward_office',
    toZone: 'local_thana',
    x: 326 + CORE_OFFSET_X,
    y: 738 + CORE_OFFSET_Y,
    w: 160,
    h: 24,
    orientation: 'vertical',
    style: 'road',
  },
  {
    id: 'conn_sec_shahbagh',
    fromZone: 'secretariat',
    toZone: 'shahbagh',
    x: 1110 + CORE_OFFSET_X,
    y: 738 + CORE_OFFSET_Y,
    w: 180,
    h: 24,
    orientation: 'vertical',
    style: 'road',
  },
  {
    id: 'conn_karwan_bus',
    fromZone: 'karwan_bazar',
    toZone: 'bus_stand',
    x: 1914 + CORE_OFFSET_X,
    y: 738 + CORE_OFFSET_Y,
    w: 160,
    h: 24,
    orientation: 'vertical',
    style: 'road',
  },

  // 18 Outer Inter-Zone Connectors
  {
    id: 'conn_rooppur_smuct',
    fromZone: 'rooppur_atomic',
    toZone: 'smuct_campus',
    x: 960,
    y: 1318,
    w: 120,
    h: 110,
    orientation: 'horizontal',
    style: 'bridge',
  },
  {
    id: 'conn_tongi_airport',
    fromZone: 'tongi_mazar_bosti',
    toZone: 'hsia_airport',
    x: 1060,
    y: 412,
    w: 54,
    h: 80,
    orientation: 'horizontal',
    style: 'road',
    segments: [
      { x: 1060, y: 412, w: 54, h: 80, orientation: 'horizontal' },
      { x: 1114, y: 412, w: 100, h: 326, orientation: 'vertical' },
      { x: 1214, y: 658, w: 54, h: 80, orientation: 'horizontal' },
    ],
  },
  {
    id: 'conn_airport_smuct',
    fromZone: 'hsia_airport',
    toZone: 'smuct_campus',
    x: 1615,
    y: 900,
    w: 130,
    h: 24,
    orientation: 'vertical',
    style: 'gate',
    segments: [
      { x: 1615, y: 900, w: 130, h: 24, orientation: 'vertical' },
      { x: 544, y: 924, w: 1201, h: 72, orientation: 'horizontal' },
      { x: 544, y: 780, w: 100, h: 144, orientation: 'vertical' },
      { x: 1615, y: 996, w: 130, h: 24, orientation: 'vertical' },
    ],
  },
  {
    id: 'conn_airport_cantonment',
    fromZone: 'hsia_airport',
    toZone: 'army_cantonment',
    x: 2298,
    y: 900,
    w: 130,
    h: 72,
    orientation: 'vertical',
    style: 'gate',
    segments: [
      { x: 2298, y: 900, w: 130, h: 72, orientation: 'vertical' },
      { x: 2298, y: 972, w: 1092, h: 100, orientation: 'horizontal' },
      { x: 3260, y: 1072, w: 130, h: 72, orientation: 'vertical' },
    ],
  },
  {
    id: 'conn_smuct_ward',
    fromZone: 'smuct_campus',
    toZone: 'ward_office',
    x: 1748,
    y: 1740,
    w: 116,
    h: 624,
    orientation: 'vertical',
    style: 'road',
  },
  {
    id: 'conn_cantonment_karwan',
    fromZone: 'army_cantonment',
    toZone: 'karwan_bazar',
    x: 3260,
    y: 2244,
    w: 130,
    h: 120,
    orientation: 'vertical',
    style: 'gate',
  },
  {
    id: 'conn_cantonment_gulshan',
    fromZone: 'army_cantonment',
    toZone: 'gulshan_circle',
    x: 3645,
    y: 1777,
    w: 995,
    h: 76,
    orientation: 'horizontal',
    style: 'road',
    segments: [
      { x: 3645, y: 1777, w: 995, h: 76, orientation: 'horizontal' },
      { x: 4520, y: 1853, w: 120, h: 431, orientation: 'vertical' },
    ],
  },
  {
    id: 'conn_karwan_gulshan',
    fromZone: 'karwan_bazar',
    toZone: 'gulshan_circle',
    x: 3736,
    y: 2604,
    w: 344,
    h: 108,
    orientation: 'horizontal',
    style: 'bridge',
  },
  {
    id: 'conn_gulshan_hatirjheel',
    fromZone: 'gulshan_circle',
    toZone: 'hatirjheel',
    x: 4525,
    y: 3034,
    w: 110,
    h: 406,
    orientation: 'vertical',
    style: 'bridge',
  },
  {
    id: 'conn_bus_hatirjheel',
    fromZone: 'bus_stand',
    toZone: 'hatirjheel',
    x: 3736,
    y: 3608,
    w: 124,
    h: 100,
    orientation: 'horizontal',
    style: 'road',
  },
  {
    id: 'conn_hatirjheel_stadium',
    fromZone: 'hatirjheel',
    toZone: 'national_stadium',
    x: 4520,
    y: 4080,
    w: 120,
    h: 48,
    orientation: 'vertical',
    style: 'road',
    segments: [
      { x: 4520, y: 4080, w: 120, h: 48, orientation: 'vertical' },
      { x: 4520, y: 4128, w: 1132, h: 84, orientation: 'horizontal' },
      { x: 5532, y: 4212, w: 120, h: 48, orientation: 'vertical' },
    ],
  },
  {
    id: 'conn_thana_wasa',
    fromZone: 'local_thana',
    toZone: 'wasa_hq',
    x: 1734,
    y: 3816,
    w: 80,
    h: 48,
    orientation: 'vertical',
    style: 'alley',
    segments: [
      { x: 1734, y: 3816, w: 80, h: 48, orientation: 'vertical' },
      { x: 1565, y: 3864, w: 249, h: 80, orientation: 'horizontal' },
      { x: 1565, y: 3944, w: 80, h: 48, orientation: 'vertical' },
    ],
  },
  {
    id: 'conn_wasa_highcourt',
    fromZone: 'wasa_hq',
    toZone: 'high_court',
    x: 1935,
    y: 4284,
    w: 100,
    h: 76,
    orientation: 'horizontal',
    style: 'alley',
  },
  {
    id: 'conn_shahbagh_highcourt',
    fromZone: 'shahbagh',
    toZone: 'high_court',
    x: 2480,
    y: 3816,
    w: 160,
    h: 124,
    orientation: 'vertical',
    style: 'road',
  },
  {
    id: 'conn_bus_desco',
    fromZone: 'bus_stand',
    toZone: 'desco_hq',
    x: 3440,
    y: 3816,
    w: 80,
    h: 179,
    orientation: 'vertical',
    style: 'road',
  },
  {
    id: 'conn_highcourt_desco',
    fromZone: 'high_court',
    toZone: 'desco_hq',
    x: 3085,
    y: 4285,
    w: 65,
    h: 80,
    orientation: 'horizontal',
    style: 'road',
  },
  {
    id: 'conn_desco_milon',
    fromZone: 'desco_hq',
    toZone: 'khilkhet_lake_city',
    x: 3810,
    y: 4285,
    w: 85,
    h: 80,
    orientation: 'horizontal',
    style: 'road',
    segments: [
      { x: 3810, y: 4285, w: 85, h: 80, orientation: 'horizontal' },
      { x: 3895, y: 4285, w: 100, h: 387, orientation: 'vertical' },
      { x: 3995, y: 4592, w: 85, h: 80, orientation: 'horizontal' },
    ],
  },
  {
    id: 'conn_milon_tong',
    fromZone: 'khilkhet_lake_city',
    toZone: 'national_stadium',
    x: 5040,
    y: 4570,
    w: 72,
    h: 80,
    orientation: 'horizontal',
    style: 'road',
  },
  {
    id: 'conn_highcourt_sadarghat',
    fromZone: 'high_court',
    toZone: 'sadarghat',
    x: 2495,
    y: 4640,
    w: 130,
    h: 300,
    orientation: 'vertical',
    style: 'pier',
    segments: [
      { x: 2495, y: 4640, w: 130, h: 300, orientation: 'vertical' },
      { x: 2495, y: 4940, w: 737, h: 100, orientation: 'horizontal' },
      { x: 3112, y: 5040, w: 120, h: 170, orientation: 'vertical' },
    ],
  },
  {
    id: 'conn_stadium_sadarghat',
    fromZone: 'national_stadium',
    toZone: 'sadarghat',
    x: 5532,
    y: 4980,
    w: 120,
    h: 65,
    orientation: 'vertical',
    style: 'pier',
    segments: [
      { x: 5532, y: 4980, w: 120, h: 65, orientation: 'vertical' },
      { x: 3848, y: 5045, w: 1804, h: 100, orientation: 'horizontal' },
      { x: 4500, y: 4980, w: 120, h: 65, orientation: 'vertical' },
      { x: 3848, y: 5145, w: 120, h: 65, orientation: 'vertical' },
    ],
  },
] as const;

type Interval = [number, number];

function subtractIntervals(
  start: number,
  end: number,
  cuts: readonly Interval[],
): Interval[] {
  if (cuts.length === 0) {
    return end > start ? [[start, end]] : [];
  }
  const sorted = cuts
    .map(([a, b]): Interval => [Math.max(start, a), Math.min(end, b)])
    .filter(([a, b]) => b > a)
    .sort((a, b) => a[0] - b[0]);

  const merged: Interval[] = [];
  for (const iv of sorted) {
    const last = merged[merged.length - 1];
    if (last && iv[0] <= last[1]) {
      last[1] = Math.max(last[1], iv[1]);
    } else {
      merged.push([iv[0], iv[1]]);
    }
  }

  const out: Interval[] = [];
  let cursor = start;
  for (const [a, b] of merged) {
    if (a > cursor) {
      out.push([cursor, a]);
    }
    cursor = Math.max(cursor, b);
  }
  if (end > cursor) {
    out.push([cursor, end]);
  }
  return out;
}

/**
 * Pure generator producing outer perimeter walls around every zone and side
 * flanks along every inter-zone connector, automatically punching exact
 * doorway openings wherever a connector meets a zone edge.
 */
export function buildPerimeterWalls(
  zones: readonly Pick<ZoneRect, 'x' | 'y' | 'w' | 'h'>[],
  connectors: readonly MapConnector[],
  wallThickness: number = WALL_THICKNESS,
): WallRect[] {
  const T = wallThickness;
  const seen = new Set<string>();
  const walls: WallRect[] = [];

  const pushWall = (x: number, y: number, w: number, h: number) => {
    if (w <= 0 || h <= 0) {
      return;
    }
    const key = `${x},${y},${w},${h}`;
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    walls.push({ x, y, w, h });
  };

  for (const z of zones) {
    const topCuts: Interval[] = [];
    const bottomCuts: Interval[] = [];
    const leftCuts: Interval[] = [];
    const rightCuts: Interval[] = [];

    for (const c of connectors) {
      const segs = c.segments ?? [c];
      for (const s of segs) {
        if (s.orientation === 'vertical') {
          if (s.x >= z.x && s.x + s.w <= z.x + z.w) {
            if (Math.abs(s.y + s.h - z.y) <= 1) {
              topCuts.push([s.x, s.x + s.w]);
            }
            if (Math.abs(s.y - (z.y + z.h)) <= 1) {
              bottomCuts.push([s.x, s.x + s.w]);
            }
          }
        } else {
          if (s.y >= z.y && s.y + s.h <= z.y + z.h) {
            if (Math.abs(s.x + s.w - z.x) <= 1) {
              leftCuts.push([s.y, s.y + s.h]);
            }
            if (Math.abs(s.x - (z.x + z.w)) <= 1) {
              rightCuts.push([s.y, s.y + s.h]);
            }
          }
        }
      }
    }

    for (const [a, b] of subtractIntervals(z.x - T, z.x + z.w + T, topCuts)) {
      pushWall(a, z.y - T, b - a, T);
    }
    for (const [a, b] of subtractIntervals(z.x - T, z.x + z.w + T, bottomCuts)) {
      pushWall(a, z.y + z.h, b - a, T);
    }
    for (const [a, b] of subtractIntervals(z.y, z.y + z.h, leftCuts)) {
      pushWall(z.x - T, a, T, b - a);
    }
    for (const [a, b] of subtractIntervals(z.y, z.y + z.h, rightCuts)) {
      pushWall(z.x + z.w, a, T, b - a);
    }
  }

  // Side flank walls along inter-zone connectors (and elbow sealing for multi-segment connectors)
  for (const c of connectors) {
    if (c.segments && c.segments.length >= 2) {
      const segs = c.segments;
      for (const s of segs) {
        const topCuts: Interval[] = [];
        const bottomCuts: Interval[] = [];
        const leftCuts: Interval[] = [];
        const rightCuts: Interval[] = [];

        for (const z of zones) {
          if (Math.abs(z.y + z.h - s.y) <= 1 && z.x < s.x + s.w && z.x + z.w > s.x) {
            topCuts.push([z.x, z.x + z.w]);
          }
          if (Math.abs(z.y - (s.y + s.h)) <= 1 && z.x < s.x + s.w && z.x + z.w > s.x) {
            bottomCuts.push([z.x, z.x + z.w]);
          }
          if (Math.abs(z.x + z.w - s.x) <= 1 && z.y < s.y + s.h && z.y + z.h > s.y) {
            leftCuts.push([z.y, z.y + z.h]);
          }
          if (Math.abs(z.x - (s.x + s.w)) <= 1 && z.y < s.y + s.h && z.y + z.h > s.y) {
            rightCuts.push([z.y, z.y + z.h]);
          }
        }
        for (const o of segs) {
          if (o === s) continue;
          if (Math.abs(o.y + o.h - s.y) <= 1 && o.x < s.x + s.w && o.x + o.w > s.x) {
            topCuts.push([o.x, o.x + o.w]);
          }
          if (Math.abs(o.y - (s.y + s.h)) <= 1 && o.x < s.x + s.w && o.x + o.w > s.x) {
            bottomCuts.push([o.x, o.x + o.w]);
          }
          if (Math.abs(o.x + o.w - s.x) <= 1 && o.y < s.y + s.h && o.y + o.h > s.y) {
            leftCuts.push([o.y, o.y + o.h]);
          }
          if (Math.abs(o.x - (s.x + s.w)) <= 1 && o.y < s.y + s.h && o.y + o.h > s.y) {
            rightCuts.push([o.y, o.y + o.h]);
          }
        }

        for (const [a, b] of subtractIntervals(s.x - T, s.x + s.w + T, topCuts)) {
          pushWall(a, s.y - T, b - a, T);
        }
        for (const [a, b] of subtractIntervals(s.x - T, s.x + s.w + T, bottomCuts)) {
          pushWall(a, s.y + s.h, b - a, T);
        }
        for (const [a, b] of subtractIntervals(s.y, s.y + s.h, leftCuts)) {
          pushWall(s.x - T, a, T, b - a);
        }
        for (const [a, b] of subtractIntervals(s.y, s.y + s.h, rightCuts)) {
          pushWall(s.x + s.w, a, T, b - a);
        }
      }
    } else if (c.orientation === 'horizontal' && c.w > T) {
      pushWall(c.x, c.y - T, c.w, T);
      pushWall(c.x, c.y + c.h, c.w, T);
    } else if (c.orientation === 'vertical' && c.h > T) {
      pushWall(c.x - T, c.y, T, c.h);
      pushWall(c.x + c.w, c.y, T, c.h);
    }
  }

  return walls;
}

export const WALL_RECTS: readonly WallRect[] = buildPerimeterWalls(
  ZONE_RECTS,
  CONNECTORS,
  WALL_THICKNESS,
);

function coreObs(
  id: string,
  zoneId: ZoneId,
  x: number,
  y: number,
  w: number,
  h: number,
): ObstacleRect {
  return {
    id,
    zoneId,
    x: x + CORE_OFFSET_X,
    y: y + CORE_OFFSET_Y,
    w,
    h,
  };
}

/**
 * Interior landmark building collision boxes:
 * - 36 preserved core obstacles (shifted rigidly by CORE_OFFSET_X / CORE_OFFSET_Y)
 * - 15 starter landmark obstacles across the 12 new outer zones
 */
export const OBSTACLE_RECTS: readonly ObstacleRect[] = [
  // Shahbagh (core)
  coreObs('shahbagh_bsmmu', 'shahbagh', 812, 762, 240, 222),
  coreObs('shahbagh_birdem', 'shahbagh', 1348, 762, 240, 228),
  coreObs('shahbagh_museum_flowers', 'shahbagh', 812, 1232, 256, 244),
  coreObs('shahbagh_suhrawardy', 'shahbagh', 1348, 1226, 240, 250),
  coreObs('shahbagh_planter_core', 'shahbagh', 1154, 1076, 92, 86),

  // Karwan Bazar (core)
  coreObs('bazar_tcb_bhaban', 'karwan_bazar', 1612, 24, 260, 236),
  coreObs('bazar_saarc_fountain', 'karwan_bazar', 1650, 510, 192, 178),
  coreObs('bazar_rail_corridor', 'karwan_bazar', 2238, 24, 138, 240),
  coreObs('bazar_rail_corridor_south', 'karwan_bazar', 2238, 372, 138, 366),
  coreObs('bazar_lpg_cage', 'karwan_bazar', 2124, 524, 106, 142),
  coreObs('bazar_tea_stall', 'karwan_bazar', 2132, 374, 92, 86),
  coreObs('bazar_center_stalls', 'karwan_bazar', 2032, 160, 100, 100),

  // Secretariat / Jatiya Sangsad Bhaban (core)
  coreObs('sec_parliament_north', 'secretariat', 812, 24, 776, 200),
  coreObs('sec_gol_table', 'secretariat', 1146, 330, 108, 100),
  coreObs('sec_flag_lawn', 'secretariat', 812, 488, 240, 250),
  coreObs('sec_vip_bay', 'secretariat', 1348, 488, 240, 250),

  // Local Thana / Khilkhet Thana (core)
  coreObs('thana_main_building', 'local_thana', 24, 762, 222, 192),
  coreObs('thana_checkpost_bay', 'local_thana', 552, 762, 236, 192),
  coreObs('thana_cctv_console', 'local_thana', 24, 1098, 198, 92),
  coreObs('thana_lockup_cell', 'local_thana', 24, 1276, 192, 200),
  coreObs('thana_cutaway_lower_wall', 'local_thana', 216, 1368, 106, 108),
  coreObs('thana_police_pickup', 'local_thana', 604, 1262, 184, 186),
  coreObs('thana_flag_pedestal', 'local_thana', 506, 1384, 68, 64),

  // Bus Stand & Pump (core)
  coreObs('bus_chada_kiosk', 'bus_stand', 1612, 762, 236, 136),
  coreObs('bus_parked_cng_top', 'bus_stand', 1636, 898, 98, 92),
  coreObs('bus_platform_north', 'bus_stand', 2132, 762, 244, 172),
  coreObs('bus_brtc_red', 'bus_stand', 2056, 898, 176, 136),
  coreObs('bus_local_blue', 'bus_stand', 2146, 954, 176, 136),
  coreObs('bus_pump_office', 'bus_stand', 2254, 1112, 122, 150),
  coreObs('bus_pump_island_top', 'bus_stand', 2132, 1204, 128, 92),
  coreObs('bus_pump_island_bottom', 'bus_stand', 2070, 1304, 176, 92),
  coreObs('bus_waiting_plaza_wall', 'bus_stand', 1612, 1234, 282, 242),

  // Ward Office & TCB Hub (core)
  coreObs('ward_office_north_wall', 'ward_office', 24, 24, 336, 158),
  coreObs('ward_office_west_wall', 'ward_office', 24, 182, 68, 158),
  coreObs('ward_tcb_truck', 'ward_office', 528, 38, 244, 172),
  coreObs('ward_courtyard_benches', 'ward_office', 24, 510, 214, 228),
  coreObs('ward_corner_planter', 'ward_office', 574, 538, 214, 200),

  // Tongi Shona Banu Mazar Bosti (19th zone, art-aligned to tongi_mazar_bosti_bg.webp & _overhead.webp)
  { id: 'tongi_turag_river', zoneId: 'tongi_mazar_bosti', x: 100, y: 60, w: 120, h: 720 },
  { id: 'tongi_shanty_nw_west', zoneId: 'tongi_mazar_bosti', x: 201, y: 60, w: 139, h: 259 },
  { id: 'tongi_shanty_nw_east', zoneId: 'tongi_mazar_bosti', x: 392, y: 60, w: 154, h: 227 },
  { id: 'tongi_shanty_ne', zoneId: 'tongi_mazar_bosti', x: 695, y: 60, w: 125, h: 162 },
  { id: 'tongi_mazar_dome_building', zoneId: 'tongi_mazar_bosti', x: 345, y: 362, w: 163, h: 152 },
  { id: 'tongi_mazar_wall_west', zoneId: 'tongi_mazar_bosti', x: 319, y: 362, w: 23, h: 229 },
  { id: 'tongi_mazar_wall_north', zoneId: 'tongi_mazar_bosti', x: 319, y: 362, w: 253, h: 18 },
  { id: 'tongi_mazar_wall_east_top', zoneId: 'tongi_mazar_bosti', x: 553, y: 362, w: 22, h: 112 },
  { id: 'tongi_mazar_wall_south_left', zoneId: 'tongi_mazar_bosti', x: 319, y: 570, w: 103, h: 23 },
  { id: 'tongi_mazar_wall_south_right', zoneId: 'tongi_mazar_bosti', x: 489, y: 570, w: 86, h: 23 },
  { id: 'tongi_banyan_platform', zoneId: 'tongi_mazar_bosti', x: 636, y: 344, w: 115, h: 76 },
  { id: 'tongi_stash_north_wall', zoneId: 'tongi_mazar_bosti', x: 755, y: 96, w: 291, h: 119 },
  { id: 'tongi_stash_east_wall', zoneId: 'tongi_mazar_bosti', x: 978, y: 215, w: 68, h: 119 },
  { id: 'tongi_stash_south_wall', zoneId: 'tongi_mazar_bosti', x: 815, y: 305, w: 207, h: 47 },
  { id: 'tongi_stash_table', zoneId: 'tongi_mazar_bosti', x: 878, y: 222, w: 78, h: 50 },
  { id: 'tongi_east_shanty_mid', zoneId: 'tongi_mazar_bosti', x: 966, y: 287, w: 94, h: 108 },
  { id: 'tongi_pan_stall', zoneId: 'tongi_mazar_bosti', x: 710, y: 452, w: 83, h: 87 },
  { id: 'tongi_east_shanties_lower', zoneId: 'tongi_mazar_bosti', x: 828, y: 478, w: 232, h: 75 },
  { id: 'tongi_parlor_north_wall', zoneId: 'tongi_mazar_bosti', x: 700, y: 550, w: 307, h: 18 },
  { id: 'tongi_parlor_ne_room', zoneId: 'tongi_mazar_bosti', x: 854, y: 568, w: 153, h: 48 },
  { id: 'tongi_parlor_east_wall', zoneId: 'tongi_mazar_bosti', x: 1002, y: 568, w: 44, h: 208 },
  { id: 'tongi_parlor_south_wall', zoneId: 'tongi_mazar_bosti', x: 705, y: 748, w: 341, h: 28 },
  { id: 'tongi_parlor_div_1', zoneId: 'tongi_mazar_bosti', x: 801, y: 622, w: 24, h: 126 },
  { id: 'tongi_parlor_div_2', zoneId: 'tongi_mazar_bosti', x: 908, y: 622, w: 25, h: 126 },
  { id: 'tongi_parlor_bed_1', zoneId: 'tongi_mazar_bosti', x: 752, y: 682, w: 49, h: 66 },
  { id: 'tongi_parlor_bed_2', zoneId: 'tongi_mazar_bosti', x: 858, y: 682, w: 50, h: 66 },
  { id: 'tongi_parlor_bed_3', zoneId: 'tongi_mazar_bosti', x: 954, y: 682, w: 48, h: 66 },
  { id: 'tongi_public_toilet', zoneId: 'tongi_mazar_bosti', x: 302, y: 614, w: 86, h: 98 },
  { id: 'tongi_sw_bench', zoneId: 'tongi_mazar_bosti', x: 407, y: 665, w: 65, h: 32 },
  { id: 'tongi_parked_motorbike', zoneId: 'tongi_mazar_bosti', x: 522, y: 679, w: 37, h: 69 },
  { id: 'tongi_parked_rickshaw', zoneId: 'tongi_mazar_bosti', x: 623, y: 668, w: 39, h: 101 },
  // HSIA Airport Terminal 3 (art-aligned to hsia_airport_bg.webp)
  { id: 'hsia_runway_tarmac', zoneId: 'hsia_airport', x: 1268, y: 60, w: 1500, h: 319 },
  { id: 'hsia_west_lawn', zoneId: 'hsia_airport', x: 1268, y: 379, w: 120, h: 244 },
  { id: 'hsia_terminal3_building', zoneId: 'hsia_airport', x: 2011, y: 354, w: 757, h: 231 },
  { id: 'hsia_customs_north_wall', zoneId: 'hsia_airport', x: 1388, y: 379, w: 623, h: 84 },
  { id: 'hsia_customs_carousel', zoneId: 'hsia_airport', x: 1478, y: 446, w: 218, h: 80 },
  { id: 'hsia_customs_xray', zoneId: 'hsia_airport', x: 1726, y: 438, w: 75, h: 88 },
  { id: 'hsia_customs_south_wall_left', zoneId: 'hsia_airport', x: 1388, y: 585, w: 263, h: 38 },
  { id: 'hsia_customs_south_wall_right', zoneId: 'hsia_airport', x: 1756, y: 585, w: 255, h: 38 },
  { id: 'hsia_forecourt_microbus', zoneId: 'hsia_airport', x: 1883, y: 640, w: 105, h: 50 },
  { id: 'hsia_forecourt_cng', zoneId: 'hsia_airport', x: 2093, y: 640, w: 75, h: 50 },
  { id: 'hsia_mrt_kiosk', zoneId: 'hsia_airport', x: 1921, y: 745, w: 255, h: 121 },
  { id: 'hsia_security_booth', zoneId: 'hsia_airport', x: 2438, y: 724, w: 83, h: 84 },
  { id: 'hsia_sw_lawn', zoneId: 'hsia_airport', x: 1268, y: 774, w: 285, h: 126 },
  { id: 'hsia_se_lawn', zoneId: 'hsia_airport', x: 2521, y: 774, w: 247, h: 126 },
  // SMUCT Campus (art-aligned to smuct_campus_bg.webp)
  { id: 'smuct_main_building', zoneId: 'smuct_campus', x: 1118, y: 1020, w: 442, h: 245 },
  { id: 'smuct_mrt_kiosk', zoneId: 'smuct_campus', x: 1781, y: 1070, w: 201, h: 152 },
  { id: 'smuct_sculpture_core', zoneId: 'smuct_campus', x: 1589, y: 1373, w: 77, h: 79 },
  { id: 'smuct_studio_north_wall', zoneId: 'smuct_campus', x: 1157, y: 1409, w: 134, h: 79 },
  { id: 'smuct_canteen_stall', zoneId: 'smuct_campus', x: 1426, y: 1538, w: 67, h: 72 },
  { id: 'smuct_south_gate_pillar_left', zoneId: 'smuct_campus', x: 1675, y: 1610, w: 58, h: 101 },
  { id: 'smuct_south_gate_pillar_right', zoneId: 'smuct_campus', x: 1886, y: 1610, w: 58, h: 101 },
  // Rooppur Atomic Energy Center (art-aligned to rooppur_atomic_bg.webp & _overhead.webp)
  { id: 'rooppur_padma_river', zoneId: 'rooppur_atomic', x: 60, y: 1033, w: 122, h: 680 },
  { id: 'rooppur_north_wall', zoneId: 'rooppur_atomic', x: 182, y: 1033, w: 742, h: 65 },
  { id: 'rooppur_south_wall', zoneId: 'rooppur_atomic', x: 182, y: 1645, w: 742, h: 68 },
  { id: 'rooppur_cooling_towers', zoneId: 'rooppur_atomic', x: 182, y: 1098, w: 225, h: 268 },
  { id: 'rooppur_reactor_dome', zoneId: 'rooppur_atomic', x: 407, y: 1128, w: 148, h: 184 },
  { id: 'rooppur_switchyard', zoneId: 'rooppur_atomic', x: 659, y: 1115, w: 234, h: 173 },
  { id: 'rooppur_shuttle_shelter', zoneId: 'rooppur_atomic', x: 731, y: 1271, w: 94, h: 51 },
  { id: 'rooppur_guardhouse', zoneId: 'rooppur_atomic', x: 641, y: 1417, w: 90, h: 123 },
  { id: 'rooppur_turbine_hall', zoneId: 'rooppur_atomic', x: 812, y: 1410, w: 112, h: 187 },
  { id: 'rooppur_control_north_wall', zoneId: 'rooppur_atomic', x: 222, y: 1383, w: 302, h: 82 },
  { id: 'rooppur_control_west_wall', zoneId: 'rooppur_atomic', x: 218, y: 1465, w: 40, h: 132 },
  { id: 'rooppur_control_south_wall', zoneId: 'rooppur_atomic', x: 222, y: 1594, w: 302, h: 37 },
  { id: 'rooppur_control_se_console', zoneId: 'rooppur_atomic', x: 425, y: 1546, w: 81, h: 48 },
  { id: 'rooppur_control_east_wall_top', zoneId: 'rooppur_atomic', x: 501, y: 1427, w: 32, h: 41 },
  { id: 'rooppur_control_east_wall_bottom', zoneId: 'rooppur_atomic', x: 501, y: 1553, w: 32, h: 41 },
  // Dhaka Army Cantonment (art-aligned to army_cantonment_bg.webp & _overhead.webp)
  { id: 'cant_motor_pool_jeeps', zoneId: 'army_cantonment', x: 3024, y: 1265, w: 138, h: 231 },
  { id: 'cant_north_watchtower', zoneId: 'army_cantonment', x: 3421, y: 1144, w: 224, h: 226 },
  { id: 'cant_bunker_north_wall', zoneId: 'army_cantonment', x: 3027, y: 1524, w: 192, h: 121 },
  { id: 'cant_bunker_west_wall', zoneId: 'army_cantonment', x: 3027, y: 1645, w: 51, h: 148 },
  { id: 'cant_bunker_south_wall', zoneId: 'army_cantonment', x: 3027, y: 1738, w: 189, h: 55 },
  { id: 'cant_barracks_building', zoneId: 'army_cantonment', x: 3421, y: 1447, w: 224, h: 236 },
  { id: 'cant_logistics_truck', zoneId: 'army_cantonment', x: 3434, y: 1639, w: 115, h: 105 },
  { id: 'cant_parade_hedges_north', zoneId: 'army_cantonment', x: 3005, y: 1826, w: 221, h: 55 },
  { id: 'cant_parade_flag_pedestal', zoneId: 'army_cantonment', x: 3040, y: 1914, w: 45, h: 55 },
  { id: 'cant_parade_hedges_south', zoneId: 'army_cantonment', x: 3005, y: 2002, w: 221, h: 61 },
  { id: 'cant_south_sentry_wall', zoneId: 'army_cantonment', x: 3440, y: 1854, w: 205, h: 77 },
  { id: 'cant_arch_pier_left', zoneId: 'army_cantonment', x: 3184, y: 2079, w: 67, h: 138 },
  { id: 'cant_arch_pier_right', zoneId: 'army_cantonment', x: 3399, y: 2079, w: 67, h: 138 },
  // Milon Football Ground (khilkhet_lake_city, art-aligned to milon_football_ground_bg.webp & _overhead.webp)
  { id: 'milon_west_trees_upper', zoneId: 'khilkhet_lake_city', x: 4080, y: 4260, w: 72, h: 295 },
  { id: 'milon_west_tree_lower', zoneId: 'khilkhet_lake_city', x: 4080, y: 4692, w: 58, h: 86 },
  { id: 'milon_east_tree_mid', zoneId: 'khilkhet_lake_city', x: 4968, y: 4454, w: 72, h: 94 },
  { id: 'milon_east_tree_bottom', zoneId: 'khilkhet_lake_city', x: 4968, y: 4836, w: 72, h: 94 },
  { id: 'milon_clubhouse_north_lockers', zoneId: 'khilkhet_lake_city', x: 4152, y: 4285, w: 254, h: 94 },
  { id: 'milon_clubhouse_west_wall', zoneId: 'khilkhet_lake_city', x: 4152, y: 4379, w: 46, h: 90 },
  { id: 'milon_clubhouse_east_wall', zoneId: 'khilkhet_lake_city', x: 4390, y: 4379, w: 16, h: 72 },
  { id: 'milon_clubhouse_south_left', zoneId: 'khilkhet_lake_city', x: 4152, y: 4444, w: 120, h: 25 },
  { id: 'milon_clubhouse_south_right', zoneId: 'khilkhet_lake_city', x: 4342, y: 4444, w: 64, h: 25 },
  { id: 'milon_bleachers', zoneId: 'khilkhet_lake_city', x: 4406, y: 4260, w: 274, h: 184 },
  { id: 'milon_lake_water_north', zoneId: 'khilkhet_lake_city', x: 4752, y: 4260, w: 288, h: 86 },
  { id: 'milon_lake_water_east', zoneId: 'khilkhet_lake_city', x: 4934, y: 4346, w: 106, h: 108 },
  { id: 'milon_lake_ticket_kiosk', zoneId: 'khilkhet_lake_city', x: 4786, y: 4346, w: 43, h: 68 },
  { id: 'milon_goal_west', zoneId: 'khilkhet_lake_city', x: 4224, y: 4595, w: 46, h: 86 },
  { id: 'milon_goal_east', zoneId: 'khilkhet_lake_city', x: 4850, y: 4595, w: 46, h: 86 },
  { id: 'milon_chalk_cart_cones', zoneId: 'khilkhet_lake_city', x: 4258, y: 4876, w: 220, h: 72 },
  { id: 'milon_shorbot_stall', zoneId: 'khilkhet_lake_city', x: 4123, y: 4861, w: 96, h: 97 },
  { id: 'milon_dugout_benches', zoneId: 'khilkhet_lake_city', x: 4637, y: 4910, w: 264, h: 46 },
  // Gulshan-2 Circle & VIP Night Club (art-aligned to twilight gulshan_circle_bg.webp)
  { id: 'gulshan_fountain_core', zoneId: 'gulshan_circle', x: 4470, y: 2577, w: 220, h: 150 },
  { id: 'gulshan_office_tower', zoneId: 'gulshan_circle', x: 4110, y: 2284, w: 360, h: 225 },
  { id: 'gulshan_diplomatic_fence', zoneId: 'gulshan_circle', x: 4680, y: 2284, w: 360, h: 75 },
  { id: 'gulshan_shuttle_shelter', zoneId: 'gulshan_circle', x: 4865, y: 2352, w: 150, h: 112 },
  { id: 'gulshan_black_sedan', zoneId: 'gulshan_circle', x: 4850, y: 2539, w: 110, h: 75 },
  { id: 'gulshan_shopping_plaza', zoneId: 'gulshan_circle', x: 4080, y: 2719, w: 240, h: 225 },
  { id: 'gulshan_atm_kiosk', zoneId: 'gulshan_circle', x: 4375, y: 2805, w: 87, h: 101 },
  { id: 'gulshan_club_back_wall', zoneId: 'gulshan_circle', x: 4930, y: 2622, w: 150, h: 240 },
  { id: 'gulshan_club_dj_booth', zoneId: 'gulshan_circle', x: 4930, y: 2869, w: 120, h: 98 },
  { id: 'gulshan_club_bouncer', zoneId: 'gulshan_circle', x: 4685, y: 2907, w: 35, h: 52 },
  // Hatirjheel Lakefront (art-aligned to hatirjheel_bg.webp)
  { id: 'hj_lake_west_upper', zoneId: 'hatirjheel', x: 3860, y: 3722, w: 612, h: 128 },
  { id: 'hj_lake_west_lower', zoneId: 'hatirjheel', x: 4206, y: 3850, w: 266, h: 96 },
  { id: 'hj_lake_east_main', zoneId: 'hatirjheel', x: 4688, y: 3722, w: 612, h: 179 },
  { id: 'hj_lake_east_upper_left', zoneId: 'hatirjheel', x: 4688, y: 3626, w: 166, h: 96 },
  { id: 'hj_lake_east_upper_right', zoneId: 'hatirjheel', x: 5055, y: 3670, w: 245, h: 52 },
  { id: 'hj_public_toilet_booth', zoneId: 'hatirjheel', x: 3920, y: 3894, w: 55, h: 64 },
  { id: 'hj_tea_stall', zoneId: 'hatirjheel', x: 4126, y: 4003, w: 80, h: 51 },
  // Dhaka WASA Main Office (art-aligned to wasa_hq_bg.webp & _overhead.webp)
  { id: 'wasa_bhaban_building', zoneId: 'wasa_hq', x: 1295, y: 4012, w: 236, h: 221 },
  { id: 'wasa_water_tanker', zoneId: 'wasa_hq', x: 1344, y: 4236, w: 126, h: 99 },
  { id: 'wasa_gantry_pier_left', zoneId: 'wasa_hq', x: 1496, y: 4203, w: 35, h: 37 },
  { id: 'wasa_gantry_pier_right', zoneId: 'wasa_hq', x: 1679, y: 4203, w: 35, h: 37 },
  { id: 'wasa_guard_booth', zoneId: 'wasa_hq', x: 1674, y: 4045, w: 50, h: 79 },
  { id: 'wasa_ne_perimeter_wall', zoneId: 'wasa_hq', x: 1674, y: 4012, w: 240, h: 63 },
  { id: 'wasa_clarifier_tank', zoneId: 'wasa_hq', x: 1721, y: 4081, w: 191, h: 172 },
  { id: 'wasa_west_wall_lower', zoneId: 'wasa_hq', x: 1292, y: 4339, w: 20, h: 292 },
  { id: 'wasa_south_wall_west', zoneId: 'wasa_hq', x: 1292, y: 4596, w: 338, h: 35 },
  { id: 'wasa_sw_hedge', zoneId: 'wasa_hq', x: 1311, y: 4352, w: 112, h: 33 },
  { id: 'wasa_pump_nw_pipes', zoneId: 'wasa_hq', x: 1311, y: 4385, w: 112, h: 72 },
  { id: 'wasa_pump_west_wall', zoneId: 'wasa_hq', x: 1311, y: 4457, w: 60, h: 99 },
  { id: 'wasa_pump_south_pipes', zoneId: 'wasa_hq', x: 1371, y: 4543, w: 125, h: 53 },
  { id: 'wasa_pump_se_motor', zoneId: 'wasa_hq', x: 1503, y: 4477, w: 76, h: 79 },
  { id: 'wasa_storage_tanks_yard', zoneId: 'wasa_hq', x: 1628, y: 4384, w: 286, h: 247 },
  // Bangladesh High Court (art-aligned to high_court_bg.webp & _overhead.webp)
  { id: 'hc_main_building', zoneId: 'high_court', x: 2077, y: 3968, w: 383, h: 263 },
  { id: 'hc_annex_building', zoneId: 'high_court', x: 2781, y: 3954, w: 263, h: 224 },
  { id: 'hc_parked_sedan', zoneId: 'high_court', x: 2886, y: 4178, w: 89, h: 56 },
  { id: 'hc_mrt_kiosk', zoneId: 'high_court', x: 2655, y: 4059, w: 141, h: 119 },
  { id: 'hc_kadam_foara', zoneId: 'high_court', x: 2434, y: 4241, w: 252, h: 161 },
  { id: 'hc_chamber_west_desk', zoneId: 'high_court', x: 2093, y: 4360, w: 168, h: 137 },
  { id: 'hc_chamber_west_wall', zoneId: 'high_court', x: 2093, y: 4497, w: 142, h: 91 },
  { id: 'hc_chamber_north_corner', zoneId: 'high_court', x: 2261, y: 4360, w: 63, h: 63 },
  { id: 'hc_park_sentry_booth', zoneId: 'high_court', x: 2670, y: 4476, w: 53, h: 70 },
  { id: 'hc_south_arch_pier_left', zoneId: 'high_court', x: 2408, y: 4528, w: 68, h: 112 },
  { id: 'hc_south_arch_pier_right', zoneId: 'high_court', x: 2644, y: 4528, w: 68, h: 112 },
  // DESCO Main Office (art-aligned to desco_hq_bg.webp & _overhead.webp)
  { id: 'desco_hq_building', zoneId: 'desco_hq', x: 3150, y: 3995, w: 251, h: 257 },
  { id: 'desco_maintenance_truck', zoneId: 'desco_hq', x: 3318, y: 4200, w: 79, h: 66 },
  { id: 'desco_north_gantry_left', zoneId: 'desco_hq', x: 3404, y: 4180, w: 23, h: 23 },
  { id: 'desco_north_gantry_right', zoneId: 'desco_hq', x: 3533, y: 4180, w: 23, h: 23 },
  { id: 'desco_guard_booth', zoneId: 'desco_hq', x: 3553, y: 4058, w: 30, h: 56 },
  { id: 'desco_north_east_wall', zoneId: 'desco_hq', x: 3553, y: 3995, w: 257, h: 53 },
  { id: 'desco_far_east_wall', zoneId: 'desco_hq', x: 3767, y: 4048, w: 43, h: 211 },
  { id: 'desco_shuttle_shelter', zoneId: 'desco_hq', x: 3615, y: 4180, w: 109, h: 63 },
  { id: 'desco_control_north_left', zoneId: 'desco_hq', x: 3182, y: 4388, w: 112, h: 55 },
  { id: 'desco_control_north_right', zoneId: 'desco_hq', x: 3358, y: 4388, w: 48, h: 55 },
  { id: 'desco_control_west_wall', zoneId: 'desco_hq', x: 3182, y: 4443, w: 22, h: 182 },
  { id: 'desco_control_east_wall', zoneId: 'desco_hq', x: 3384, y: 4443, w: 22, h: 182 },
  { id: 'desco_control_south_wall', zoneId: 'desco_hq', x: 3182, y: 4588, w: 224, h: 37 },
  { id: 'desco_master_console', zoneId: 'desco_hq', x: 3254, y: 4490, w: 80, h: 48 },
  { id: 'desco_substation_north_left', zoneId: 'desco_hq', x: 3473, y: 4384, w: 55, h: 38 },
  { id: 'desco_substation_north_right', zoneId: 'desco_hq', x: 3579, y: 4384, w: 215, h: 38 },
  { id: 'desco_substation_west_fence', zoneId: 'desco_hq', x: 3473, y: 4422, w: 17, h: 213 },
  { id: 'desco_substation_east_fence', zoneId: 'desco_hq', x: 3777, y: 4422, w: 17, h: 213 },
  { id: 'desco_substation_south_fence', zoneId: 'desco_hq', x: 3473, y: 4615, w: 321, h: 20 },
  { id: 'desco_transformer_ne', zoneId: 'desco_hq', x: 3658, y: 4427, w: 86, h: 76 },
  { id: 'desco_transformer_sw', zoneId: 'desco_hq', x: 3520, y: 4513, w: 85, h: 79 },
  { id: 'desco_transformer_se', zoneId: 'desco_hq', x: 3658, y: 4513, w: 86, h: 79 },
  // Sanoar Chacha's Tong direct main-map interior (960x720 side-by-side east of Milon Ground)
  { id: 'tong_wall_north_left', zoneId: 'national_stadium', x: 5112, y: 4260, w: 394, h: 101 },
  { id: 'tong_wall_north_right', zoneId: 'national_stadium', x: 5678, y: 4260, w: 394, h: 158 },
  { id: 'tong_wall_west_top', zoneId: 'national_stadium', x: 5112, y: 4260, w: 62, h: 274 },
  { id: 'tong_wall_west_bottom', zoneId: 'national_stadium', x: 5112, y: 4692, w: 62, h: 288 },
  { id: 'tong_wall_south_left', zoneId: 'national_stadium', x: 5112, y: 4865, w: 389, h: 115 },
  { id: 'tong_wall_south_right', zoneId: 'national_stadium', x: 5683, y: 4865, w: 389, h: 115 },
  { id: 'tong_wall_east', zoneId: 'national_stadium', x: 6010, y: 4260, w: 62, h: 720 },
  { id: 'tong_tea_counter', zoneId: 'national_stadium', x: 5174, y: 4361, w: 326, h: 221 },
  { id: 'tong_east_cooler_storage', zoneId: 'national_stadium', x: 5904, y: 4462, w: 115, h: 388 },
  { id: 'tong_sw_sink_paan', zoneId: 'national_stadium', x: 5174, y: 4710, w: 154, h: 151 },
  { id: 'tong_sw_bench', zoneId: 'national_stadium', x: 5338, y: 4804, w: 139, h: 57 },
  { id: 'tong_left_tea_table', zoneId: 'national_stadium', x: 5299, y: 4634, w: 185, h: 98 },
  { id: 'tong_carrom_table', zoneId: 'national_stadium', x: 5707, y: 4501, w: 144, h: 108 },
  { id: 'tong_se_tea_cluster', zoneId: 'national_stadium', x: 5693, y: 4692, w: 204, h: 126 },
  // Sadarghat Launch Terminal (art-aligned to sadarghat_bg.webp & _overhead.webp)
  { id: 'sadar_market_left_stalls', zoneId: 'sadarghat', x: 2740, y: 5278, w: 141, h: 231 },
  { id: 'sadar_market_south_wall_left', zoneId: 'sadarghat', x: 2740, y: 5509, w: 131, h: 55 },
  { id: 'sadar_market_south_wall_right', zoneId: 'sadarghat', x: 2948, y: 5482, w: 120, h: 82 },
  { id: 'sadar_market_east_wall', zoneId: 'sadarghat', x: 3044, y: 5278, w: 40, h: 286 },
  { id: 'sadar_public_toilet_booth', zoneId: 'sadarghat', x: 2956, y: 5278, w: 88, h: 102 },
  { id: 'sadar_biwta_building', zoneId: 'sadarghat', x: 3236, y: 5244, w: 312, h: 252 },
  { id: 'sadar_cargo_north_wall', zoneId: 'sadarghat', x: 3548, y: 5278, w: 280, h: 102 },
  { id: 'sadar_cargo_east_crates', zoneId: 'sadarghat', x: 3740, y: 5380, w: 88, h: 88 },
  { id: 'sadar_cargo_south_wall_left', zoneId: 'sadarghat', x: 3548, y: 5441, w: 96, h: 48 },
  { id: 'sadar_cargo_south_wall_right', zoneId: 'sadarghat', x: 3729, y: 5441, w: 99, h: 48 },
  { id: 'sadar_harbor_yard', zoneId: 'sadarghat', x: 3996, y: 5278, w: 344, h: 252 },
  { id: 'sadar_river_far_left', zoneId: 'sadarghat', x: 2740, y: 5652, w: 128, h: 238 },
  { id: 'sadar_water_taxi_kiosk', zoneId: 'sadarghat', x: 2868, y: 5672, w: 88, h: 89 },
  { id: 'sadar_river_water_taxi_south', zoneId: 'sadarghat', x: 2868, y: 5761, w: 280, h: 129 },
  { id: 'sadar_river_center', zoneId: 'sadarghat', x: 3148, y: 5652, w: 408, h: 238 },
  { id: 'sadar_river_launches_south', zoneId: 'sadarghat', x: 3556, y: 5740, w: 720, h: 150 },
  { id: 'sadar_river_far_right', zoneId: 'sadarghat', x: 4268, y: 5652, w: 72, h: 238 },
] as const;

export const COLLISION_RECTS: readonly WallRect[] = [
  ...WALL_RECTS,
  ...OBSTACLE_RECTS,
] as const;

/**
 * 3-network Fast Transit stations connecting Mega-Dhaka:
 * - MRT-6 (disabled during DESCO Blackout)
 * - Water Taxi (runs during blackout)
 * - Grid Shuttle (runs during blackout)
 */
export const TRANSIT_STATIONS: readonly TransitStationDef[] = [
  // MRT-6 Metro (5 stations)
  {
    id: 'transit_mrt_smuct',
    network: 'mrt6',
    zoneId: 'smuct_campus',
    label: 'MRT-6 SMUCT Gate',
    bnLabel: 'মেট্রো — শান্ত-মারিয়াম',
    x: 1819,
    y: 1248,
    disabledDuringBlackout: true,
  },
  {
    id: 'transit_mrt_airport',
    network: 'mrt6',
    zoneId: 'hsia_airport',
    label: 'MRT-6 Airport',
    bnLabel: 'মেট্রো — বিমানবন্দর',
    x: 1876,
    y: 816,
    disabledDuringBlackout: true,
  },
  {
    id: 'transit_mrt_karwan',
    network: 'mrt6',
    zoneId: 'karwan_bazar',
    label: 'MRT-6 Karwan Bazar',
    bnLabel: 'মেট্রো — কারওয়ান বাজার',
    x: 2176 + CORE_OFFSET_X,
    y: 100 + CORE_OFFSET_Y,
    disabledDuringBlackout: true,
  },
  {
    id: 'transit_mrt_shahbagh',
    network: 'mrt6',
    zoneId: 'shahbagh',
    label: 'MRT-6 Shahbagh',
    bnLabel: 'মেট্রো — শাহবাগ',
    x: 1440 + CORE_OFFSET_X,
    y: 1040 + CORE_OFFSET_Y,
    disabledDuringBlackout: true,
  },
  {
    id: 'transit_mrt_highcourt',
    network: 'mrt6',
    zoneId: 'high_court',
    label: 'MRT-6 High Court',
    bnLabel: 'মেট্রো — হাইকোর্ট',
    x: 2817,
    y: 4203,
    disabledDuringBlackout: true,
  },

  // Water Taxi (3 stations)
  {
    id: 'transit_water_khilkhet',
    network: 'water_taxi',
    zoneId: 'khilkhet_lake_city',
    label: 'Milon Ground Ghat',
    bnLabel: 'মিলন মাঠ ঘাট',
    x: 4882,
    y: 4390,
    disabledDuringBlackout: false,
  },
  {
    id: 'transit_water_hatirjheel',
    network: 'water_taxi',
    zoneId: 'hatirjheel',
    label: 'Hatirjheel Water Taxi',
    bnLabel: 'হাতিরঝিল ওয়াটার ট্যাক্সি',
    x: 4148,
    y: 3875,
    disabledDuringBlackout: false,
  },
  {
    id: 'transit_water_sadarghat',
    network: 'water_taxi',
    zoneId: 'sadarghat',
    label: 'Sadarghat Pontoon',
    bnLabel: 'সদরঘাট পন্টুন',
    x: 3004,
    y: 5727,
    disabledDuringBlackout: false,
  },

  // Grid Shuttle (3 stations)
  {
    id: 'transit_shuttle_gulshan',
    network: 'shuttle',
    zoneId: 'gulshan_circle',
    label: 'Gulshan-2 Shuttle',
    bnLabel: 'গুলশান-২ শাটল',
    x: 4890,
    y: 2487,
    disabledDuringBlackout: false,
  },
  {
    id: 'transit_shuttle_desco',
    network: 'shuttle',
    zoneId: 'desco_hq',
    label: 'DESCO HQ Shuttle',
    bnLabel: 'ডেসকো শাটল',
    x: 3671,
    y: 4267,
    disabledDuringBlackout: false,
  },
  {
    id: 'transit_shuttle_rooppur',
    network: 'shuttle',
    zoneId: 'rooppur_atomic',
    label: 'Rooppur Grid Shuttle',
    bnLabel: 'রূপপুর শাটল',
    x: 776,
    y: 1347,
    disabledDuringBlackout: false,
  },
] as const;

/**
 * Reusable cyan-and-white `সুলভ শৌচাগার` hiding booths across 5 zones.
 */
export const PUBLIC_TOILETS: readonly PublicToiletDef[] = [
  {
    id: 'toilet_bus_stand',
    zoneId: 'bus_stand',
    label: 'Sulabh Toilet (Bus Stand)',
    bnLabel: 'সুলভ শৌচাগার',
    x: 1960 + CORE_OFFSET_X,
    y: 1380 + CORE_OFFSET_Y,
  },
  {
    id: 'toilet_sadarghat',
    zoneId: 'sadarghat',
    label: 'Sulabh Toilet (Sadarghat)',
    bnLabel: 'সুলভ শৌচাগার',
    x: 3004,
    y: 5405,
  },
  {
    id: 'toilet_stadium',
    zoneId: 'national_stadium',
    label: 'Sulabh Toilet (Sanoar Tong)',
    bnLabel: 'সুলভ শৌচাগার',
    x: 5712,
    y: 4458,
  },
  {
    id: 'toilet_khilkhet',
    zoneId: 'khilkhet_lake_city',
    label: 'Sulabh Toilet (Milon Ground)',
    bnLabel: 'সুলভ শৌচাগার',
    x: 4541,
    y: 4469,
  },
  {
    id: 'toilet_hatirjheel',
    zoneId: 'hatirjheel',
    label: 'Sulabh Toilet (Hatirjheel)',
    bnLabel: 'সুলভ শৌচাগার',
    x: 4000,
    y: 3933,
  },
  {
    id: 'toilet_tongi',
    zoneId: 'tongi_mazar_bosti',
    label: 'Sulabh Toilet (Tongi Bosti)',
    bnLabel: 'সুলভ শৌচাগার',
    x: 364,
    y: 738,
  },
] as const;

export const INTERACTABLES: readonly InteractableDef[] = [
  // Core 10 preserved interactables (shifted rigidly by CORE_OFFSET_X / CORE_OFFSET_Y)
  {
    id: 'family_card_desk',
    zoneId: 'ward_office',
    label: 'Swipe Family Card',
    kind: 'task',
    x: 200 + CORE_OFFSET_X,
    y: 196 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'boithok_bell',
    zoneId: 'secretariat',
    label: 'Ring Boithok Bell',
    kind: 'bell',
    x: 1200 + CORE_OFFSET_X,
    y: 380 + CORE_OFFSET_Y,
    radius: 125,
  },
  {
    id: 'desco_meter',
    zoneId: 'karwan_bazar',
    label: 'Recharge DESCO Meter',
    kind: 'task',
    x: 2208 + CORE_OFFSET_X,
    y: 502 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'lpg_cage',
    zoneId: 'karwan_bazar',
    label: 'Inspect LPG Cage',
    kind: 'task',
    x: 2108 + CORE_OFFSET_X,
    y: 596 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'karwan_scale_magnet',
    zoneId: 'karwan_bazar',
    label: 'Remove Scale Magnet / ডিজিটাল পাল্লার চুম্বক খোলা',
    kind: 'task',
    x: 1960 + CORE_OFFSET_X,
    y: 240 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'bus_chada_booth',
    zoneId: 'bus_stand',
    label: 'Collect Chada Toll',
    kind: 'chada',
    x: 1804 + CORE_OFFSET_X,
    y: 926 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'bus_arson_spot',
    zoneId: 'bus_stand',
    label: 'Defuse BRTC Bus',
    kind: 'sabotage',
    x: 2032 + CORE_OFFSET_X,
    y: 1004 + CORE_OFFSET_Y,
    radius: 95,
  },
  {
    id: 'thana_cctv',
    zoneId: 'local_thana',
    label: 'Check Thana CCTV',
    kind: 'cctv',
    x: 146 + CORE_OFFSET_X,
    y: 1190 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'vent_karwan',
    zoneId: 'karwan_bazar',
    label: 'Storm Vent (Karwan)',
    kind: 'vent',
    x: 2192 + CORE_OFFSET_X,
    y: 702 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'vent_bus',
    zoneId: 'bus_stand',
    label: 'Storm Vent (Bus Stand)',
    kind: 'vent',
    x: 2048 + CORE_OFFSET_X,
    y: 1412 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'vent_thana',
    zoneId: 'local_thana',
    label: 'Storm Vent (Thana)',
    kind: 'vent',
    x: 464 + CORE_OFFSET_X,
    y: 1408 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'smuct_cse_lab',
    zoneId: 'smuct_campus',
    label: 'SMUCT CSE & Design Lab',
    kind: 'task',
    x: 1296,
    y: 1517,
    radius: 90,
  },
  {
    id: 'gulshan_atm_bkash',
    zoneId: 'gulshan_circle',
    label: 'Gulshan bKash ATM',
    kind: 'task',
    x: 4486,
    y: 2869,
    radius: 90,
  },
  {
    id: 'hsia_customs_scan',
    zoneId: 'hsia_airport',
    label: 'Customs Baggage Scan',
    kind: 'task',
    x: 1763,
    y: 551,
    radius: 90,
  },
  {
    id: 'cant_radar_console',
    zoneId: 'army_cantonment',
    label: 'Military Radar Check',
    kind: 'task',
    x: 3107,
    y: 1670,
    radius: 90,
  },
  {
    id: 'rooppur_console_left',
    zoneId: 'rooppur_atomic',
    label: 'Reactor Console (West)',
    kind: 'task',
    x: 290,
    y: 1490,
    radius: 90,
  },
  {
    id: 'rooppur_console_right',
    zoneId: 'rooppur_atomic',
    label: 'Reactor Console (East)',
    kind: 'task',
    x: 452,
    y: 1490,
    radius: 90,
  },
  {
    id: 'sadar_cargo_manifest',
    zoneId: 'sadarghat',
    label: 'Cargo Manifest Desk',
    kind: 'task',
    x: 3612,
    y: 5408,
    radius: 90,
  },
  {
    id: 'hc_case_file_desk',
    zoneId: 'high_court',
    label: 'Bail Petition & Case Stamp',
    kind: 'task',
    x: 2285,
    y: 4497,
    radius: 90,
  },
  {
    id: 'desco_master_breaker',
    zoneId: 'desco_hq',
    label: 'Master Grid Breaker',
    kind: 'task',
    x: 3295,
    y: 4563,
    radius: 90,
  },
  {
    id: 'wasa_pressure_valve',
    zoneId: 'wasa_hq',
    label: 'Drainage Pressure Valve',
    kind: 'task',
    x: 1417,
    y: 4484,
    radius: 90,
  },
  {
    id: 'tong_brew_tea',
    zoneId: 'national_stadium',
    label: 'Brew Milk Tea (দুধ চা বানানো)',
    kind: 'task',
    x: 5530,
    y: 4541,
    radius: 90,
  },
  {
    id: 'tong_carrom_board',
    zoneId: 'national_stadium',
    label: 'Carrom Adda (ক্যারম বোর্ড)',
    kind: 'task',
    x: 5669,
    y: 4555,
    radius: 90,
  },
  {
    id: 'milon_penalty_kick',
    zoneId: 'khilkhet_lake_city',
    label: 'Penalty Shootout (পেনাল্টি কিক)',
    kind: 'task',
    x: 4328,
    y: 4652,
    radius: 95,
  },
  {
    id: 'milon_pump_football',
    zoneId: 'khilkhet_lake_city',
    label: 'Inflate Match Footballs (বল পাম্প করা)',
    kind: 'task',
    x: 4286,
    y: 4412,
    radius: 90,
  },
  {
    id: 'milon_cone_drill',
    zoneId: 'khilkhet_lake_city',
    label: 'Cone & Chalk Line Prep (কোণ ড্রিল ও চুন মার্কিং)',
    kind: 'task',
    x: 4354,
    y: 4847,
    radius: 95,
  },
  {
    id: 'vent_tongi',
    zoneId: 'tongi_mazar_bosti',
    label: 'Storm Vent (Tongi Bosti)',
    kind: 'vent',
    x: 621,
    y: 170,
    radius: 90,
  },
  {
    id: 'tongi_raid_evidence',
    zoneId: 'tongi_mazar_bosti',
    label: 'Collect Stash Evidence (গোপন প্রমাণ সংগ্রহ)',
    kind: 'task',
    x: 844,
    y: 265,
    radius: 90,
  },
  {
    id: 'tongi_informant_tip',
    zoneId: 'tongi_mazar_bosti',
    label: 'Gather Street Intel (বস্তির গোপন তথ্য)',
    kind: 'task',
    x: 753,
    y: 595,
    radius: 90,
  },
  {
    id: 'tongi_mazar_candle',
    zoneId: 'tongi_mazar_bosti',
    label: 'Light Mazar Lamps (মাজারে মোমবাতি জ্বালানো)',
    kind: 'task',
    x: 498,
    y: 542,
    radius: 90,
  },
  {
    id: 'tongi_bosti_nesha',
    zoneId: 'tongi_mazar_bosti',
    label: 'Bosti Addakhana / বস্তির নেশার আড্ডা',
    kind: 'task',
    x: 270,
    y: 420,
    radius: 90,
  },
  {
    id: 'tongi_bosti_room',
    zoneId: 'tongi_mazar_bosti',
    label: 'Shona Banu Red-Light Room / সোনা বানুর লাল বাতির ঘর',
    kind: 'task',
    x: 890,
    y: 442,
    radius: 90,
  },
  // 10 New Satire Tasks across the 5 previously taskless zones
  {
    id: 'sec_mosquito_bill',
    zoneId: 'secretariat',
    label: 'Reject ৳500 Cr Mosquito File (উন্নয়নের ভুয়া বিল আটকানো)',
    kind: 'task',
    x: 930 + CORE_OFFSET_X,
    y: 340 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'sec_shredder_rescue',
    zoneId: 'secretariat',
    label: 'Rescue Files From Shredder (গোপন ফাইল শ্রেডার থামানো)',
    kind: 'task',
    x: 1470 + CORE_OFFSET_X,
    y: 340 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'shahbagh_graffiti',
    zoneId: 'shahbagh',
    label: 'Spray Protest Wall Graffiti (শাহবাগের দেয়াল লিখন)',
    kind: 'task',
    x: 930 + CORE_OFFSET_X,
    y: 1180 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'shahbagh_rally_mic',
    zoneId: 'shahbagh',
    label: 'Fix Screaming Rally Mic (মাইক চেক: হ্যালো ১-২-৩)',
    kind: 'task',
    x: 1200 + CORE_OFFSET_X,
    y: 890 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'thana_gd_desk',
    zoneId: 'local_thana',
    label: 'Survive "Server Down" GD Desk (হারানো ফোনের জিডি এন্ট্রি)',
    kind: 'task',
    x: 400 + CORE_OFFSET_X,
    y: 900 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'thana_exhibit_sort',
    zoneId: 'local_thana',
    label: 'Sort Confiscated Exhibits (আলামত লকার মিলানো)',
    kind: 'task',
    x: 620 + CORE_OFFSET_X,
    y: 1100 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'bus_half_pass',
    zoneId: 'bus_stand',
    label: 'Win "Student Half Pass" Argument (হাফ পাস নিয়ে কন্ডাক্টরের সাথে তর্ক)',
    kind: 'task',
    x: 1790 + CORE_OFFSET_X,
    y: 1140 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'bus_bumper_jam',
    zoneId: 'bus_stand',
    label: 'Unblock 3-Bus "Bumper Lock" (চাপিয়ে দেওয়া বাসের জ্যাম ছাড়ানো)',
    kind: 'task',
    x: 1980 + CORE_OFFSET_X,
    y: 1190 + CORE_OFFSET_Y,
    radius: 90,
  },
  {
    id: 'hatir_tiktok_bridge',
    zoneId: 'hatirjheel',
    label: 'Clear Bridge "TikToker" Traffic (ব্রিজের টিকটকার সরানো)',
    kind: 'task',
    x: 4580,
    y: 3790,
    radius: 90,
  },
  {
    id: 'hatir_lake_skim',
    zoneId: 'hatirjheel',
    label: 'Skim Lake Plastic & Odor Check (হাতিরঝিলের পানি ও গন্ধ টেস্ট)',
    kind: 'task',
    x: 4960,
    y: 3560,
    radius: 90,
  },
  // Cantonment Admin Zone Radar & Outer River Storm Vents
  {
    id: 'cant_admin_radar',
    zoneId: 'army_cantonment',
    label: 'Cantonment Zone Radar',
    kind: 'radar',
    x: 3198,
    y: 1694,
    radius: 90,
  },
  {
    id: 'vent_sadarghat',
    zoneId: 'sadarghat',
    label: 'Storm Vent (Sadarghat)',
    kind: 'vent',
    x: 3540,
    y: 5624,
    radius: 90,
  },
  {
    id: 'vent_wasa',
    zoneId: 'wasa_hq',
    label: 'Storm Vent (WASA HQ)',
    kind: 'vent',
    x: 1557,
    y: 4378,
    radius: 90,
  },
  // Fast Transit stations
  ...TRANSIT_STATIONS.map(
    (s): InteractableDef => ({
      id: s.id,
      zoneId: s.zoneId,
      label: s.label,
      kind: 'transit',
      x: s.x,
      y: s.y,
      radius: TRANSIT_CONFIG.INTERACT_RADIUS,
    }),
  ),
  // Public Toilet booths
  ...PUBLIC_TOILETS.map(
    (t): InteractableDef => ({
      id: t.id,
      zoneId: t.zoneId,
      label: t.label,
      kind: 'public_toilet',
      x: t.x,
      y: t.y,
      radius: TOILET_CONFIG.INTERACT_RADIUS,
    }),
  ),
] as const;

export function getTransitStationById(
  id: string,
): TransitStationDef | undefined {
  return TRANSIT_STATIONS.find((s) => s.id === id);
}

export function getTransitStationsByNetwork(
  network: TransitNetwork,
): TransitStationDef[] {
  return TRANSIT_STATIONS.filter((s) => s.network === network);
}

export function getPublicToiletById(id: string): PublicToiletDef | undefined {
  return PUBLIC_TOILETS.find((t) => t.id === id);
}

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
  for (const conn of CONNECTORS) {
    if (conn.segments && conn.segments.length > 0) {
      for (let i = 0; i < conn.segments.length; i += 1) {
        const s = conn.segments[i];
        if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) {
          return i < conn.segments.length / 2 ? conn.fromZone : conn.toZone;
        }
      }
      continue;
    }
    if (
      x >= conn.x &&
      x <= conn.x + conn.w &&
      y >= conn.y &&
      y <= conn.y + conn.h
    ) {
      if (conn.orientation === 'horizontal') {
        return x < conn.x + conn.w / 2 ? conn.fromZone : conn.toZone;
      }
      return y < conn.y + conn.h / 2 ? conn.fromZone : conn.toZone;
    }
  }
  return 'shahbagh';
}

export function getZoneMeta(zoneId: ZoneId): ZoneRect {
  return (
    ZONE_RECTS.find((z) => z.id === zoneId) ??
    ZONE_RECTS.find((z) => z.id === 'shahbagh') ??
    ZONE_RECTS[0]
  );
}
