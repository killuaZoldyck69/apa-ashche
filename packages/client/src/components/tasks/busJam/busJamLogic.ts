export const GRID_SIZE = 6;
export const EXIT_ROW = 2;
export const WIN_TARGET_COL = 4;

export type BusOrientation = 'h' | 'v';
export type BusBrand = 'brtc' | 'anabil' | 'raida' | 'turag' | 'victor' | 'cng';

export interface BusVehicle {
  id: string;
  brand: BusBrand;
  labelBn: string;
  orientation: BusOrientation;
  length: 2 | 3;
  row: number;
  col: number;
  isTarget?: boolean;
}

export interface BusJamBoardPreset {
  id: string;
  nameBn: string;
  vehicles: BusVehicle[];
}

export interface BusJamHintMove {
  vehicleId: string;
  targetPos: number;
}

export function cloneVehicles(vehicles: readonly BusVehicle[]): BusVehicle[] {
  return vehicles.map((v) => ({ ...v }));
}

function buildOccupancyGrid(
  vehicles: readonly BusVehicle[],
  ignoreId?: string,
): Array<Array<BusVehicle | null>> {
  const grid: Array<Array<BusVehicle | null>> = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null),
  );
  for (const v of vehicles) {
    if (v.id === ignoreId) continue;
    for (let i = 0; i < v.length; i++) {
      const r = v.orientation === 'v' ? v.row + i : v.row;
      const c = v.orientation === 'h' ? v.col + i : v.col;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) {
        grid[r][c] = v;
      }
    }
  }
  return grid;
}

export function validateBoard(vehicles: readonly BusVehicle[]): {
  valid: boolean;
  reason?: string;
} {
  const ids = new Set<string>();
  const grid: Array<Array<string | null>> = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => null),
  );
  let targetCount = 0;

  for (const v of vehicles) {
    if (!v.id) {
      return { valid: false, reason: 'Vehicle missing id' };
    }
    if (ids.has(v.id)) {
      return { valid: false, reason: `Duplicate vehicle id: ${v.id}` };
    }
    ids.add(v.id);

    if (v.length !== 2 && v.length !== 3) {
      return { valid: false, reason: `Invalid length for ${v.id}: ${v.length}` };
    }
    if (!Number.isInteger(v.row) || !Number.isInteger(v.col)) {
      return { valid: false, reason: `Non-integer position for ${v.id}` };
    }

    for (let i = 0; i < v.length; i++) {
      const r = v.orientation === 'v' ? v.row + i : v.row;
      const c = v.orientation === 'h' ? v.col + i : v.col;
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) {
        return { valid: false, reason: `Vehicle ${v.id} out of bounds at (${r},${c})` };
      }
      if (grid[r][c] !== null) {
        return {
          valid: false,
          reason: `Overlap at (${r},${c}) between ${grid[r][c]} and ${v.id}`,
        };
      }
      grid[r][c] = v.id;
    }

    if (v.isTarget) {
      targetCount += 1;
      if (
        v.brand !== 'brtc' ||
        v.orientation !== 'h' ||
        v.length !== 2 ||
        v.row !== EXIT_ROW ||
        v.col >= WIN_TARGET_COL
      ) {
        return {
          valid: false,
          reason: `Target vehicle ${v.id} must be horizontal length-2 brtc on row ${EXIT_ROW} with col < ${WIN_TARGET_COL}`,
        };
      }
    }
  }

  if (targetCount !== 1) {
    return { valid: false, reason: `Expected exactly 1 target vehicle, found ${targetCount}` };
  }

  return { valid: true };
}

export function getSlideBounds(
  vehicles: readonly BusVehicle[],
  vehicleId: string,
): { minPos: number; maxPos: number } {
  const vehicle = vehicles.find((v) => v.id === vehicleId);
  if (!vehicle) {
    return { minPos: 0, maxPos: 0 };
  }
  const grid = buildOccupancyGrid(vehicles, vehicleId);
  const startPos = vehicle.orientation === 'h' ? vehicle.col : vehicle.row;
  const maxGridStart = GRID_SIZE - vehicle.length;

  let minPos = startPos;
  while (minPos > 0) {
    const checkPos = minPos - 1;
    const r = vehicle.orientation === 'v' ? checkPos : vehicle.row;
    const c = vehicle.orientation === 'h' ? checkPos : vehicle.col;
    if (grid[r][c] !== null) break;
    minPos = checkPos;
  }

  let maxPos = startPos;
  while (maxPos < maxGridStart) {
    const checkTail = maxPos + vehicle.length;
    const r = vehicle.orientation === 'v' ? checkTail : vehicle.row;
    const c = vehicle.orientation === 'h' ? checkTail : vehicle.col;
    if (grid[r][c] !== null) break;
    maxPos += 1;
  }

  return { minPos, maxPos };
}

export function getBlockingVehicleAt(
  vehicles: readonly BusVehicle[],
  vehicleId: string,
  dir: -1 | 1,
): BusVehicle | null {
  const vehicle = vehicles.find((v) => v.id === vehicleId);
  if (!vehicle) return null;

  const { minPos, maxPos } = getSlideBounds(vehicles, vehicleId);
  const grid = buildOccupancyGrid(vehicles, vehicleId);

  if (dir === -1) {
    if (minPos <= 0) return null;
    const check = minPos - 1;
    const r = vehicle.orientation === 'v' ? check : vehicle.row;
    const c = vehicle.orientation === 'h' ? check : vehicle.col;
    return grid[r][c];
  }

  if (maxPos >= GRID_SIZE - vehicle.length) return null;
  const check = maxPos + vehicle.length;
  const r = vehicle.orientation === 'v' ? check : vehicle.row;
  const c = vehicle.orientation === 'h' ? check : vehicle.col;
  return grid[r][c];
}

export function applyVehicleMove(
  vehicles: readonly BusVehicle[],
  vehicleId: string,
  newPos: number,
): BusVehicle[] {
  const vehicle = vehicles.find((v) => v.id === vehicleId);
  if (!vehicle) return cloneVehicles(vehicles);

  const { minPos, maxPos } = getSlideBounds(vehicles, vehicleId);
  const clamped = Math.min(Math.max(Math.round(newPos), minPos), maxPos);

  return vehicles.map((v) => {
    if (v.id !== vehicleId) return v;
    return v.orientation === 'h' ? { ...v, col: clamped } : { ...v, row: clamped };
  });
}

export function isJamCleared(vehicles: readonly BusVehicle[]): boolean {
  const target = vehicles.find((v) => v.isTarget);
  return Boolean(target && target.row === EXIT_ROW && target.col === WIN_TARGET_COL);
}

function encodePositions(positions: readonly number[]): string {
  return positions.join(',');
}

export function solveBusJamBfs(initialVehicles: readonly BusVehicle[]): {
  solvable: boolean;
  minMoves: number;
  firstHintMove?: BusJamHintMove;
} {
  const targetIndex = initialVehicles.findIndex((v) => v.isTarget);
  if (targetIndex < 0) {
    return { solvable: false, minMoves: -1 };
  }

  const count = initialVehicles.length;
  const startPositions = initialVehicles.map((v) =>
    v.orientation === 'h' ? v.col : v.row,
  );
  if (startPositions[targetIndex] === WIN_TARGET_COL) {
    return { solvable: true, minMoves: 0 };
  }

  const fixedAxes = initialVehicles.map((v) => ({
    id: v.id,
    orientation: v.orientation,
    length: v.length,
    fixed: v.orientation === 'h' ? v.row : v.col,
  }));

  const visited = new Set<string>();
  const startKey = encodePositions(startPositions);
  visited.add(startKey);

  interface QueueNode {
    positions: number[];
    depth: number;
    firstMove?: BusJamHintMove;
  }

  const queue: QueueNode[] = [{ positions: startPositions, depth: 0 }];
  const MAX_VISITED = 120_000;
  let head = 0;

  while (head < queue.length && visited.size <= MAX_VISITED) {
    const node = queue[head++];
    const occ = new Uint8Array(GRID_SIZE * GRID_SIZE);

    for (let i = 0; i < count; i++) {
      const meta = fixedAxes[i];
      const pos = node.positions[i];
      for (let k = 0; k < meta.length; k++) {
        const r = meta.orientation === 'v' ? pos + k : meta.fixed;
        const c = meta.orientation === 'h' ? pos + k : meta.fixed;
        occ[r * GRID_SIZE + c] = i + 1;
      }
    }

    for (let i = 0; i < count; i++) {
      const meta = fixedAxes[i];
      const pos = node.positions[i];
      const maxStart = GRID_SIZE - meta.length;

      let minPos = pos;
      while (minPos > 0) {
        const check = minPos - 1;
        const r = meta.orientation === 'v' ? check : meta.fixed;
        const c = meta.orientation === 'h' ? check : meta.fixed;
        if (occ[r * GRID_SIZE + c] !== 0) break;
        minPos = check;
      }

      let maxPos = pos;
      while (maxPos < maxStart) {
        const check = maxPos + meta.length;
        const r = meta.orientation === 'v' ? check : meta.fixed;
        const c = meta.orientation === 'h' ? check : meta.fixed;
        if (occ[r * GRID_SIZE + c] !== 0) break;
        maxPos += 1;
      }

      for (let nextPos = minPos; nextPos <= maxPos; nextPos++) {
        if (nextPos === pos) continue;

        const nextPositions = node.positions.slice();
        nextPositions[i] = nextPos;
        const firstMove: BusJamHintMove = node.firstMove ?? {
          vehicleId: meta.id,
          targetPos: nextPos,
        };

        if (i === targetIndex && nextPos === WIN_TARGET_COL) {
          return {
            solvable: true,
            minMoves: node.depth + 1,
            firstHintMove: firstMove,
          };
        }

        const key = encodePositions(nextPositions);
        if (visited.has(key)) continue;
        visited.add(key);

        queue.push({
          positions: nextPositions,
          depth: node.depth + 1,
          firstMove,
        });
      }
    }
  }

  return { solvable: false, minMoves: -1 };
}

export const BUS_JAM_PRESETS: readonly BusJamBoardPreset[] = [
  {
    id: 'mohakhali_jam',
    nameBn: 'মহাখালী জ্যাম',
    vehicles: [
      { id: 'brtc', brand: 'brtc', labelBn: 'বিআরটিসি', orientation: 'h', length: 2, row: 2, col: 0, isTarget: true },
      { id: 'anabil_1', brand: 'anabil', labelBn: 'অনাবিল', orientation: 'v', length: 3, row: 0, col: 2 },
      { id: 'turag_1', brand: 'turag', labelBn: 'তুরাগ', orientation: 'h', length: 2, row: 3, col: 1 },
      { id: 'raida_1', brand: 'raida', labelBn: 'রাইদা', orientation: 'v', length: 3, row: 1, col: 4 },
      { id: 'victor_1', brand: 'victor', labelBn: 'ভিক্টর', orientation: 'h', length: 2, row: 4, col: 3 },
      { id: 'cng_1', brand: 'cng', labelBn: 'সিএনজি', orientation: 'h', length: 2, row: 0, col: 4 },
      { id: 'cng_2', brand: 'cng', labelBn: 'সিএনজি', orientation: 'h', length: 2, row: 5, col: 0 },
    ],
  },
  {
    id: 'sayedabad_crossing',
    nameBn: 'সায়দাবাদ ক্রসিং',
    vehicles: [
      { id: 'brtc', brand: 'brtc', labelBn: 'বিআরটিসি', orientation: 'h', length: 2, row: 2, col: 0, isTarget: true },
      { id: 'raida_1', brand: 'raida', labelBn: 'রাইদা', orientation: 'v', length: 3, row: 0, col: 2 },
      { id: 'victor_1', brand: 'victor', labelBn: 'ভিক্টর', orientation: 'v', length: 2, row: 1, col: 4 },
      { id: 'turag_1', brand: 'turag', labelBn: 'তুরাগ', orientation: 'h', length: 3, row: 3, col: 1 },
      { id: 'anabil_1', brand: 'anabil', labelBn: 'অনাবিল', orientation: 'h', length: 2, row: 4, col: 3 },
      { id: 'cng_1', brand: 'cng', labelBn: 'সিএনজি', orientation: 'h', length: 2, row: 0, col: 4 },
      { id: 'cng_2', brand: 'cng', labelBn: 'সিএনজি', orientation: 'v', length: 2, row: 3, col: 5 },
    ],
  },
  {
    id: 'khilkhet_flyover',
    nameBn: 'খিলক্ষেত ফ্লাইওভার',
    vehicles: [
      { id: 'brtc', brand: 'brtc', labelBn: 'বিআরটিসি', orientation: 'h', length: 2, row: 2, col: 0, isTarget: true },
      { id: 'raida_1', brand: 'raida', labelBn: 'রাইদা', orientation: 'v', length: 2, row: 2, col: 2 },
      { id: 'anabil_1', brand: 'anabil', labelBn: 'অনাবিল', orientation: 'v', length: 3, row: 1, col: 5 },
      { id: 'turag_1', brand: 'turag', labelBn: 'তুরাগ', orientation: 'h', length: 2, row: 4, col: 1 },
      { id: 'victor_1', brand: 'victor', labelBn: 'ভিক্টর', orientation: 'h', length: 2, row: 0, col: 2 },
      { id: 'cng_1', brand: 'cng', labelBn: 'সিএনজি', orientation: 'h', length: 2, row: 4, col: 4 },
      { id: 'cng_2', brand: 'cng', labelBn: 'সিএনজি', orientation: 'v', length: 2, row: 0, col: 0 },
    ],
  },
  {
    id: 'farmgate_signal',
    nameBn: 'ফার্মগেট সিগন্যাল',
    vehicles: [
      { id: 'brtc', brand: 'brtc', labelBn: 'বিআরটিসি', orientation: 'h', length: 2, row: 2, col: 0, isTarget: true },
      { id: 'turag_1', brand: 'turag', labelBn: 'তুরাগ', orientation: 'v', length: 2, row: 1, col: 2 },
      { id: 'anabil_1', brand: 'anabil', labelBn: 'অনাবিল', orientation: 'v', length: 3, row: 1, col: 3 },
      { id: 'raida_1', brand: 'raida', labelBn: 'রাইদা', orientation: 'h', length: 2, row: 4, col: 2 },
      { id: 'victor_1', brand: 'victor', labelBn: 'ভিক্টর', orientation: 'v', length: 2, row: 2, col: 5 },
      { id: 'cng_1', brand: 'cng', labelBn: 'সিএনজি', orientation: 'h', length: 2, row: 0, col: 1 },
      { id: 'cng_2', brand: 'cng', labelBn: 'সিএনজি', orientation: 'h', length: 2, row: 5, col: 0 },
    ],
  },
  {
    id: 'gabtoli_terminal',
    nameBn: 'গাবতলী টার্মিনাল',
    vehicles: [
      { id: 'brtc', brand: 'brtc', labelBn: 'বিআরটিসি', orientation: 'h', length: 2, row: 2, col: 0, isTarget: true },
      { id: 'anabil_1', brand: 'anabil', labelBn: 'অনাবিল', orientation: 'v', length: 3, row: 0, col: 3 },
      { id: 'raida_1', brand: 'raida', labelBn: 'রাইদা', orientation: 'h', length: 2, row: 3, col: 2 },
      { id: 'turag_1', brand: 'turag', labelBn: 'তুরাগ', orientation: 'v', length: 2, row: 1, col: 4 },
      { id: 'victor_1', brand: 'victor', labelBn: 'ভিক্টর', orientation: 'h', length: 2, row: 4, col: 3 },
      { id: 'cng_1', brand: 'cng', labelBn: 'সিএনজি', orientation: 'v', length: 2, row: 3, col: 0 },
      { id: 'cng_2', brand: 'cng', labelBn: 'সিএনজি', orientation: 'h', length: 2, row: 0, col: 0 },
    ],
  },
  {
    id: 'gulistan_circle',
    nameBn: 'গুলিস্তান গোলচত্বর',
    vehicles: [
      { id: 'brtc', brand: 'brtc', labelBn: 'বিআরটিসি', orientation: 'h', length: 2, row: 2, col: 0, isTarget: true },
      { id: 'cng_1', brand: 'cng', labelBn: 'সিএনজি', orientation: 'v', length: 2, row: 1, col: 3 },
      { id: 'anabil_1', brand: 'anabil', labelBn: 'অনাবিল', orientation: 'v', length: 3, row: 0, col: 4 },
      { id: 'turag_1', brand: 'turag', labelBn: 'তুরাগ', orientation: 'h', length: 3, row: 3, col: 3 },
      { id: 'raida_1', brand: 'raida', labelBn: 'রাইদা', orientation: 'h', length: 2, row: 4, col: 1 },
      { id: 'victor_1', brand: 'victor', labelBn: 'ভিক্টর', orientation: 'v', length: 2, row: 0, col: 0 },
      { id: 'cng_2', brand: 'cng', labelBn: 'সিএনজি', orientation: 'h', length: 2, row: 0, col: 1 },
    ],
  },
  {
    id: 'mirpur10_roundabout',
    nameBn: 'মিরপুর ১০ মোড়',
    vehicles: [
      { id: 'brtc', brand: 'brtc', labelBn: 'বিআরটিসি', orientation: 'h', length: 2, row: 2, col: 0, isTarget: true },
      { id: 'victor_1', brand: 'victor', labelBn: 'ভিক্টর', orientation: 'v', length: 2, row: 1, col: 2 },
      { id: 'raida_1', brand: 'raida', labelBn: 'রাইদা', orientation: 'v', length: 3, row: 1, col: 4 },
      { id: 'anabil_1', brand: 'anabil', labelBn: 'অনাবিল', orientation: 'h', length: 3, row: 3, col: 0 },
      { id: 'turag_1', brand: 'turag', labelBn: 'তুরাগ', orientation: 'h', length: 2, row: 4, col: 3 },
      { id: 'cng_1', brand: 'cng', labelBn: 'সিএনজি', orientation: 'h', length: 2, row: 0, col: 2 },
      { id: 'cng_2', brand: 'cng', labelBn: 'সিএনজি', orientation: 'v', length: 2, row: 2, col: 5 },
    ],
  },
];

export function pickRandomBusJamPreset(
  lastPresetId?: string,
  rng: () => number = Math.random,
): BusJamBoardPreset {
  const pool = lastPresetId
    ? BUS_JAM_PRESETS.filter((p) => p.id !== lastPresetId)
    : BUS_JAM_PRESETS;
  const list = pool.length > 0 ? pool : BUS_JAM_PRESETS;
  const idx = Math.floor(Math.min(Math.max(rng(), 0), 0.999999) * list.length);
  const chosen = list[idx];
  return {
    id: chosen.id,
    nameBn: chosen.nameBn,
    vehicles: cloneVehicles(chosen.vehicles),
  };
}
