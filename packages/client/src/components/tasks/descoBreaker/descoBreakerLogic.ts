export const PANEL_W = 540;
export const PANEL_H = 320;

export const LEFT_TERMINAL_X = 58;
export const LEFT_TERMINAL_YS = [66, 128, 190, 252] as const;

export const RIGHT_SOCKET_X = 398;
export const VIP_SOCKET_YS = [60, 102] as const;
export const WARD_SOCKET_YS = [160, 200, 240, 280] as const;

export const LEVER_CHANNEL = {
  x: 468,
  y: 56,
  w: 58,
  h: 210,
} as const;
export const LEVER_TOP_Y = 82;
export const LEVER_BOTTOM_Y = 238;
export const LEVER_ENGAGE_THRESHOLD = 0.88;

export const SNAP_RADIUS = 36;
export const DEFAULT_HIT_RADIUS = 26;

export type GridLineId = 'red' | 'blue' | 'amber' | 'emerald';
export type GridSymbol = 'triangle' | 'circle' | 'diamond' | 'square';

export interface GridLineMeta {
  id: GridLineId;
  color: string;
  symbol: GridSymbol;
  voltage: string;
}

export const GRID_LINES: Record<GridLineId, GridLineMeta> = {
  red: { id: 'red', color: '#E04F3E', symbol: 'triangle', voltage: '33kV' },
  blue: { id: 'blue', color: '#2F80ED', symbol: 'circle', voltage: '11kV' },
  amber: { id: 'amber', color: '#F2B705', symbol: 'diamond', voltage: '440V' },
  emerald: { id: 'emerald', color: '#27AE60', symbol: 'square', voltage: '220V' },
};

export const GRID_LINE_IDS: readonly GridLineId[] = [
  'red',
  'blue',
  'amber',
  'emerald',
];

const VIP_LABEL_POOL = [
  'ভিআইপি এসি (৪০ টন)',
  'গুলশান পার্টি লাইট',
  'এমডি বাংলো হিটার',
  'বেগমপাড়া ফোয়ারা',
] as const;

const WARD_LABEL_POOL = [
  'মিরপুর-১০',
  'খিলক্ষেত',
  'উত্তরা-৭',
  'বাড্ডা',
] as const;

export interface BreakerSocket {
  id: string;
  kind: 'vip' | 'ward';
  x: number;
  y: number;
  labelBn: string;
  lineId?: GridLineId;
  occupiedByCableId: string | null;
}

export type CableStatus = 'loose' | 'vip_plugged' | 'dragging' | 'ward_matched';

export interface BreakerCable {
  id: string;
  lineId: GridLineId;
  originX: number;
  originY: number;
  plugX: number;
  plugY: number;
  holsterX: number;
  holsterY: number;
  status: CableStatus;
  socketId: string | null;
}

export interface SparkParticle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
}

export interface DescoBreakerState {
  cables: BreakerCable[];
  sockets: BreakerSocket[];
  vipPluggedCount: number;
  matchedWardsCount: number;
  leverProgress: number;
  leverUnlocked: boolean;
}

export type DropOutcome =
  | { kind: 'matched_ward'; socketId: string; wardLabelBn: string }
  | { kind: 'wrong_voltage'; socketId: string }
  | { kind: 'vip_rejected'; socketId: string }
  | { kind: 'dropped_loose'; restX: number; restY: number };

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.min(Math.max(rng(), 0), 0.999999) * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

export function recomputeBreakerCounts(state: DescoBreakerState): void {
  let vipCount = 0;
  let matchedCount = 0;
  for (const c of state.cables) {
    if (c.status === 'vip_plugged') vipCount += 1;
    else if (c.status === 'ward_matched') matchedCount += 1;
  }
  state.vipPluggedCount = vipCount;
  state.matchedWardsCount = matchedCount;
  state.leverUnlocked = vipCount === 0 && matchedCount === 4;
}

export function createInitialBreakerState(
  rng: () => number = Math.random,
): DescoBreakerState {
  const leftOrder = shuffle(GRID_LINE_IDS, rng);
  let rightOrder = shuffle(GRID_LINE_IDS, rng);

  // Guarantee at least 2 cables cross paths for visual satisfaction
  const matchesAtSameIdx = () =>
    leftOrder.filter((id, i) => rightOrder[i] === id).length;
  if (matchesAtSameIdx() > 2) {
    rightOrder = [rightOrder[1], rightOrder[0], rightOrder[3], rightOrder[2]];
  }

  const vipLabels = shuffle(VIP_LABEL_POOL, rng).slice(0, 2);
  const wardLabels = shuffle(WARD_LABEL_POOL, rng);

  const sockets: BreakerSocket[] = [
    ...VIP_SOCKET_YS.map((y, idx) => ({
      id: `vip_${idx}`,
      kind: 'vip' as const,
      x: RIGHT_SOCKET_X,
      y,
      labelBn: vipLabels[idx],
      occupiedByCableId: null,
    })),
    ...WARD_SOCKET_YS.map((y, idx) => ({
      id: `ward_${idx}`,
      kind: 'ward' as const,
      x: RIGHT_SOCKET_X,
      y,
      labelBn: wardLabels[idx],
      lineId: rightOrder[idx],
      occupiedByCableId: null,
    })),
  ];

  // Pick 2 cables to start pre-wired into the 2 greedy VIP sockets
  const cableIndices = shuffle([0, 1, 2, 3], rng);
  const vipCableIdxA = cableIndices[0];
  const vipCableIdxB = cableIndices[1];

  const cables: BreakerCable[] = leftOrder.map((lineId, idx) => {
    const originY = LEFT_TERMINAL_YS[idx];
    const holsterX = 136 + (idx % 2) * 14;
    const holsterY = originY + 8;

    if (idx === vipCableIdxA || idx === vipCableIdxB) {
      const vipSlot = idx === vipCableIdxA ? 0 : 1;
      const sock = sockets[vipSlot];
      const cableId = `cable_${lineId}`;
      sock.occupiedByCableId = cableId;
      return {
        id: cableId,
        lineId,
        originX: LEFT_TERMINAL_X,
        originY,
        plugX: sock.x,
        plugY: sock.y,
        holsterX,
        holsterY,
        status: 'vip_plugged' as const,
        socketId: sock.id,
      };
    }

    return {
      id: `cable_${lineId}`,
      lineId,
      originX: LEFT_TERMINAL_X,
      originY,
      plugX: holsterX,
      plugY: holsterY,
      holsterX,
      holsterY,
      status: 'loose' as const,
      socketId: null,
    };
  });

  const state: DescoBreakerState = {
    cables,
    sockets,
    vipPluggedCount: 2,
    matchedWardsCount: 0,
    leverProgress: 0,
    leverUnlocked: false,
  };
  recomputeBreakerCounts(state);
  return state;
}

export function hitTestPlugHandle(
  state: DescoBreakerState,
  px: number,
  py: number,
  radius = DEFAULT_HIT_RADIUS,
): string | null {
  let bestId: string | null = null;
  let bestDist = radius;

  // Iterate reverse so visually topmost handles win ties
  for (let i = state.cables.length - 1; i >= 0; i--) {
    const c = state.cables[i];
    // Matched residential plugs stay locked; loose & VIP-plugged handles are grabbable
    if (c.status === 'ward_matched') continue;
    const dist = Math.hypot(px - c.plugX, py - c.plugY);
    if (dist <= bestDist) {
      bestDist = dist;
      bestId = c.id;
    }
  }

  return bestId;
}

export function pickupCable(
  state: DescoBreakerState,
  cableId: string,
): { wasVip: boolean; vipSocketId: string | null } {
  const cable = state.cables.find((c) => c.id === cableId);
  if (!cable || cable.status === 'ward_matched') {
    return { wasVip: false, vipSocketId: null };
  }

  const wasVip = cable.status === 'vip_plugged';
  const vipSocketId = wasVip ? cable.socketId : null;

  if (cable.socketId) {
    const sock = state.sockets.find((s) => s.id === cable.socketId);
    if (sock && sock.occupiedByCableId === cable.id) {
      sock.occupiedByCableId = null;
    }
  }

  cable.status = 'dragging';
  cable.socketId = null;
  recomputeBreakerCounts(state);
  return { wasVip, vipSocketId };
}

export function evaluatePlugDrop(
  state: DescoBreakerState,
  cableId: string,
  dropX: number,
  dropY: number,
): DropOutcome {
  const cable = state.cables.find((c) => c.id === cableId);
  if (!cable) {
    return { kind: 'dropped_loose', restX: 140, restY: 160 };
  }

  // Find closest socket within SNAP_RADIUS
  let nearest: BreakerSocket | null = null;
  let nearestDist = SNAP_RADIUS;
  for (const sock of state.sockets) {
    const dist = Math.hypot(dropX - sock.x, dropY - sock.y);
    if (dist <= nearestDist) {
      nearestDist = dist;
      nearest = sock;
    }
  }

  if (nearest) {
    if (nearest.kind === 'vip') {
      cable.status = 'loose';
      cable.socketId = null;
      cable.plugX = cable.holsterX;
      cable.plugY = cable.holsterY;
      recomputeBreakerCounts(state);
      return { kind: 'vip_rejected', socketId: nearest.id };
    }

    // Residential ward socket
    if (nearest.occupiedByCableId === null && nearest.lineId === cable.lineId) {
      nearest.occupiedByCableId = cable.id;
      cable.status = 'ward_matched';
      cable.socketId = nearest.id;
      cable.plugX = nearest.x;
      cable.plugY = nearest.y;
      recomputeBreakerCounts(state);
      return {
        kind: 'matched_ward',
        socketId: nearest.id,
        wardLabelBn: nearest.labelBn,
      };
    }

    cable.status = 'loose';
    cable.socketId = null;
    cable.plugX = cable.holsterX;
    cable.plugY = cable.holsterY;
    recomputeBreakerCounts(state);
    return { kind: 'wrong_voltage', socketId: nearest.id };
  }

  cable.status = 'loose';
  cable.socketId = null;
  cable.plugX = cable.holsterX;
  cable.plugY = cable.holsterY;
  recomputeBreakerCounts(state);
  return { kind: 'dropped_loose', restX: cable.holsterX, restY: cable.holsterY };
}

export function computeCableBezier(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  slackFactor = 1,
  swayOffset = 0,
): { cp1x: number; cp1y: number; cp2x: number; cp2y: number } {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const rawSag = 95 - dist * 0.14;
  const sag = Math.min(85, Math.max(14, rawSag)) * slackFactor;
  const spanX = Math.max(48, Math.abs(x1 - x0) * 0.36);

  return {
    cp1x: x0 + spanX,
    cp1y: y0 + sag + swayOffset,
    cp2x: x1 - spanX * 0.72,
    cp2y: y1 + sag * 0.85 - swayOffset * 0.5,
  };
}

export function spawnSparkBurst(
  x: number,
  y: number,
  count: number,
  intensity = 1,
  colorMode: 'amber' | 'crimson' | 'cyan_gold' = 'amber',
  rng: () => number = Math.random,
): SparkParticle[] {
  const palette =
    colorMode === 'crimson'
      ? ['#ff4d4d', '#ff9f1c', '#fff3b0']
      : colorMode === 'cyan_gold'
        ? ['#7dd3fc', '#fde047', '#ffffff']
        : ['#fde047', '#fb923c', '#ffffff'];

  const out: SparkParticle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const speed = (65 + rng() * 195) * intensity;
    const life = 0.18 + rng() * 0.28; // 180..460 ms
    out.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      age: 0,
      life,
      color: palette[Math.floor(rng() * palette.length)],
    });
  }
  return out;
}

export function stepSparks(
  sparks: readonly SparkParticle[],
  dtSec: number,
): SparkParticle[] {
  if (!Number.isFinite(dtSec) || dtSec <= 0) {
    return sparks.slice();
  }
  const dt = Math.min(dtSec, 0.05);
  const gravity = 520;
  const next: SparkParticle[] = [];

  for (let i = 0; i < sparks.length; i++) {
    const s = sparks[i];
    const age = s.age + dt;
    if (age >= s.life) continue;

    const vy = s.vy + gravity * dt;
    const vx = s.vx * Math.pow(0.45, dt);
    next.push({
      ...s,
      prevX: s.x,
      prevY: s.y,
      x: s.x + vx * dt,
      y: s.y + vy * dt,
      vx,
      vy,
      age,
    });
  }
  return next;
}
