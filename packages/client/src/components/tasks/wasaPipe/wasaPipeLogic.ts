export const PIPE_COLS = 5;
export const PIPE_ROWS = 4;

export type PipeDir = 'N' | 'E' | 'S' | 'W';
export type PipeKind = 'straight' | 'elbow' | 'tee' | 'filter' | 'blocker';
export type FluidKind = 'none' | 'sludge' | 'pure';

export interface PipeCell {
  row: number;
  col: number;
  kind: PipeKind;
  rotation: 0 | 1 | 2 | 3;
  solvedRotation: 0 | 1 | 2 | 3;
  locked: boolean;
}

export interface WasaPipePreset {
  id: string;
  nameBn: string;
  intakeRow: number;
  outletRow: number;
  cells: PipeCell[];
}

export interface CellFlowState {
  fluid: FluidKind;
  flowDepth: number;
  entryDir: PipeDir | null;
  exitDir: PipeDir | null;
  leakingPorts: PipeDir[];
}

export interface WaterFlowResult {
  cellStates: CellFlowState[];
  filterReached: boolean;
  outletFluid: FluidKind;
  isSolved: boolean;
  connectedRatio: number;
  pressurizedCount: number;
}

const DIRS_CW: readonly PipeDir[] = ['N', 'E', 'S', 'W'];

const DIR_DELTAS: Record<PipeDir, { dr: number; dc: number }> = {
  N: { dr: -1, dc: 0 },
  E: { dr: 0, dc: 1 },
  S: { dr: 1, dc: 0 },
  W: { dr: 0, dc: -1 },
};

const BASE_PORTS: Record<PipeKind, readonly PipeDir[]> = {
  straight: ['W', 'E'],
  elbow: ['N', 'E'],
  tee: ['W', 'N', 'E'],
  filter: ['W', 'E'],
  blocker: [],
};

export function getOppositeDir(dir: PipeDir): PipeDir {
  switch (dir) {
    case 'N':
      return 'S';
    case 'E':
      return 'W';
    case 'S':
      return 'N';
    case 'W':
      return 'E';
  }
}

export function getOpenPorts(kind: PipeKind, rotation: 0 | 1 | 2 | 3): PipeDir[] {
  const base = BASE_PORTS[kind];
  if (base.length === 0) return [];
  return base.map((dir) => {
    const idx = DIRS_CW.indexOf(dir);
    return DIRS_CW[(idx + rotation) % 4];
  });
}

export function clonePipeCells(cells: readonly PipeCell[]): PipeCell[] {
  return cells.map((c) => ({ ...c }));
}

export function rotateCell(
  cells: readonly PipeCell[],
  row: number,
  col: number,
  delta: 1 | -1 = 1,
): PipeCell[] {
  return cells.map((c) => {
    if (c.row !== row || c.col !== col || c.locked) return c;
    const next = (((c.rotation + delta) % 4) + 4) % 4;
    return { ...c, rotation: next as 0 | 1 | 2 | 3 };
  });
}

function cellIndex(row: number, col: number): number {
  return row * PIPE_COLS + col;
}

export function computeWaterFlow(
  preset: WasaPipePreset,
  cells: readonly PipeCell[],
): WaterFlowResult {
  const cellStates: CellFlowState[] = Array.from(
    { length: PIPE_COLS * PIPE_ROWS },
    () => ({
      fluid: 'none',
      flowDepth: -1,
      entryDir: null,
      exitDir: null,
      leakingPorts: [],
    }),
  );

  const inBounds = (r: number, c: number) =>
    r >= 0 && r < PIPE_ROWS && c >= 0 && c < PIPE_COLS;

  const intakeIdx = cellIndex(preset.intakeRow, 0);
  const intakeCell = cells[intakeIdx];
  const intakeOpen = intakeCell && getOpenPorts(intakeCell.kind, intakeCell.rotation).includes('W');

  let filterReached = false;
  let filterIdx = -1;
  let filterEntryDir: PipeDir | null = null;
  let filterDepth = 0;

  // Stage 1: Murky brown sludge BFS from intake (stops at filter chamber)
  if (intakeOpen) {
    const queue: number[] = [intakeIdx];
    cellStates[intakeIdx].fluid = 'sludge';
    cellStates[intakeIdx].flowDepth = 0;
    cellStates[intakeIdx].entryDir = 'W';

    let head = 0;
    while (head < queue.length) {
      const idx = queue[head++];
      const cur = cells[idx];
      const st = cellStates[idx];
      const open = getOpenPorts(cur.kind, cur.rotation);

      if (cur.kind === 'filter') {
        filterReached = true;
        filterIdx = idx;
        filterEntryDir = st.entryDir;
        filterDepth = st.flowDepth;
        // Do NOT propagate raw sludge past the filter chamber
        continue;
      }

      for (const dir of open) {
        const { dr, dc } = DIR_DELTAS[dir];
        const nr = cur.row + dr;
        const nc = cur.col + dc;
        if (!inBounds(nr, nc)) continue;

        const nIdx = cellIndex(nr, nc);
        const neighbor = cells[nIdx];
        const nOpen = getOpenPorts(neighbor.kind, neighbor.rotation);
        const opp = getOppositeDir(dir);
        if (!nOpen.includes(opp)) continue;

        if (cellStates[nIdx].fluid === 'none') {
          cellStates[nIdx].fluid = 'sludge';
          cellStates[nIdx].flowDepth = st.flowDepth + 1;
          cellStates[nIdx].entryDir = opp;
          if (!st.exitDir) st.exitDir = dir;
          queue.push(nIdx);
        }
      }
    }
  }

  // Stage 2: Sparkling pure blue water BFS from filter exit side
  if (filterReached && filterIdx >= 0 && filterEntryDir) {
    const filterCell = cells[filterIdx];
    const fOpen = getOpenPorts(filterCell.kind, filterCell.rotation);
    const outDirs = fOpen.filter((d) => d !== filterEntryDir);
    const queue: number[] = [];

    for (const dir of outDirs) {
      cellStates[filterIdx].exitDir = dir;
      const { dr, dc } = DIR_DELTAS[dir];
      const nr = filterCell.row + dr;
      const nc = filterCell.col + dc;
      if (!inBounds(nr, nc)) continue;

      const nIdx = cellIndex(nr, nc);
      const neighbor = cells[nIdx];
      const opp = getOppositeDir(dir);
      if (!getOpenPorts(neighbor.kind, neighbor.rotation).includes(opp)) continue;
      if (cellStates[nIdx].fluid !== 'none') continue;

      cellStates[nIdx].fluid = 'pure';
      cellStates[nIdx].flowDepth = filterDepth + 1;
      cellStates[nIdx].entryDir = opp;
      queue.push(nIdx);
    }

    let head = 0;
    while (head < queue.length) {
      const idx = queue[head++];
      const cur = cells[idx];
      const st = cellStates[idx];
      const open = getOpenPorts(cur.kind, cur.rotation);

      for (const dir of open) {
        const { dr, dc } = DIR_DELTAS[dir];
        const nr = cur.row + dr;
        const nc = cur.col + dc;
        if (!inBounds(nr, nc)) continue;

        const nIdx = cellIndex(nr, nc);
        const neighbor = cells[nIdx];
        const opp = getOppositeDir(dir);
        if (!getOpenPorts(neighbor.kind, neighbor.rotation).includes(opp)) continue;

        if (cellStates[nIdx].fluid === 'none') {
          cellStates[nIdx].fluid = 'pure';
          cellStates[nIdx].flowDepth = st.flowDepth + 1;
          cellStates[nIdx].entryDir = opp;
          if (!st.exitDir) st.exitDir = dir;
          queue.push(nIdx);
        }
      }
    }
  }

  // Compute leakingPorts on all pressurized cells
  let pressurizedCount = 0;
  for (let i = 0; i < cells.length; i++) {
    const cur = cells[i];
    const st = cellStates[i];
    if (st.fluid === 'none') continue;
    pressurizedCount += 1;

    const open = getOpenPorts(cur.kind, cur.rotation);
    for (const dir of open) {
      // Intake entry is fed by the raw main pipe
      if (cur.row === preset.intakeRow && cur.col === 0 && dir === 'W') continue;
      // Solved outlet feeds cleanly into MD's brass faucet
      if (cur.row === preset.outletRow && cur.col === PIPE_COLS - 1 && dir === 'E') continue;

      const { dr, dc } = DIR_DELTAS[dir];
      const nr = cur.row + dr;
      const nc = cur.col + dc;
      if (!inBounds(nr, nc)) {
        st.leakingPorts.push(dir);
        continue;
      }
      const neighbor = cells[cellIndex(nr, nc)];
      const opp = getOppositeDir(dir);
      if (!getOpenPorts(neighbor.kind, neighbor.rotation).includes(opp)) {
        st.leakingPorts.push(dir);
      }
    }
  }

  const outletIdx = cellIndex(preset.outletRow, PIPE_COLS - 1);
  const outletCell = cells[outletIdx];
  const outletOpen = outletCell && getOpenPorts(outletCell.kind, outletCell.rotation).includes('E');
  const outletFluid: FluidKind = outletOpen ? cellStates[outletIdx].fluid : 'none';
  const isSolved = outletFluid === 'pure';

  const nonBlockerCount = cells.filter((c) => c.kind !== 'blocker').length || 1;
  const connectedRatio = Math.min(1, pressurizedCount / nonBlockerCount);

  return {
    cellStates,
    filterReached,
    outletFluid,
    isSolved,
    connectedRatio,
    pressurizedCount,
  };
}

export function computeMinClockwiseClicks(preset: WasaPipePreset): number {
  let clicks = 0;
  for (const c of preset.cells) {
    if (c.locked) continue;
    if (c.kind === 'straight') {
      if (c.rotation % 2 !== c.solvedRotation % 2) clicks += 1;
    } else {
      clicks += (((c.solvedRotation - c.rotation) % 4) + 4) % 4;
    }
  }
  return clicks;
}

type CellSpec = [PipeKind, 0 | 1 | 2 | 3, 0 | 1 | 2 | 3, boolean?];

function buildPresetCells(specs: readonly CellSpec[]): PipeCell[] {
  return specs.map(([kind, rotation, solvedRotation, locked], idx) => ({
    row: Math.floor(idx / PIPE_COLS),
    col: idx % PIPE_COLS,
    kind,
    rotation,
    solvedRotation,
    locked: Boolean(locked || kind === 'filter' || kind === 'blocker'),
  }));
}

// Helper rotation reference:
// straight: 0/2 = W-E, 1/3 = N-S
// elbow:    0 = N-E, 1 = E-S, 2 = S-W, 3 = W-N
// tee:      0 = W-N-E, 1 = N-E-S, 2 = E-S-W, 3 = S-W-N
// filter:   0 = W-E, 1 = N-S (locked)
// blocker:  [] (locked)

export const WASA_PIPE_PRESETS: readonly WasaPipePreset[] = [
  // 1. বুড়িগঙ্গা ইনটেক (horizontal filter at [1,2])
  // Path: (1,0)W-E -> (1,1)W-E -> (1,2)F[W-E] -> (1,3)W-S -> (2,3)N-E -> (2,4)W-E
  {
    id: 'buriganga_intake',
    nameBn: 'বুড়িগঙ্গা ইনটেক',
    intakeRow: 1,
    outletRow: 2,
    cells: buildPresetCells([
      ['elbow', 1, 1], ['straight', 0, 0], ['blocker', 0, 0, true], ['elbow', 2, 2], ['straight', 1, 1],
      ['straight', 1, 0], ['straight', 1, 0], ['filter', 0, 0, true], ['elbow', 0, 2], ['blocker', 0, 0, true],
      ['blocker', 0, 0, true], ['elbow', 0, 0], ['straight', 1, 1], ['elbow', 3, 0], ['straight', 1, 0],
      ['straight', 0, 0], ['elbow', 3, 3], ['straight', 0, 0], ['elbow', 2, 2], ['straight', 0, 0],
    ]),
  },
  // 2. শীতলক্ষ্যা লাইন (vertical filter at [1,2])
  // Path: (0,0)W-E -> (0,1)W-E -> (0,2)W-S -> (1,2)F[N-S] -> (2,2)N-E -> (2,3)W-E -> (2,4)W-E
  {
    id: 'shitalakshya_line',
    nameBn: 'শীতলক্ষ্যা লাইন',
    intakeRow: 0,
    outletRow: 2,
    cells: buildPresetCells([
      ['straight', 1, 0], ['straight', 0, 0], ['elbow', 1, 2], ['blocker', 0, 0, true], ['elbow', 2, 2],
      ['elbow', 1, 1], ['blocker', 0, 0, true], ['filter', 1, 1, true], ['elbow', 1, 1], ['straight', 1, 1],
      ['elbow', 0, 0], ['blocker', 0, 0, true], ['elbow', 3, 0], ['straight', 1, 0], ['straight', 1, 0],
      ['straight', 0, 0], ['straight', 0, 0], ['elbow', 3, 3], ['elbow', 2, 2], ['straight', 0, 0],
    ]),
  },
  // 3. খিলক্ষেত পাম্প (horizontal filter at [2,2])
  // Path: (3,0)W-E -> (3,1)W-N -> (2,1)S-E -> (2,2)F[W-E] -> (2,3)W-N -> (1,3)S-E -> (1,4)W-E
  {
    id: 'khilkhet_pump',
    nameBn: 'খিলক্ষেত পাম্প',
    intakeRow: 3,
    outletRow: 1,
    cells: buildPresetCells([
      ['elbow', 1, 1], ['blocker', 0, 0, true], ['straight', 0, 0], ['elbow', 2, 2], ['blocker', 0, 0, true],
      ['straight', 1, 1], ['elbow', 1, 1], ['blocker', 0, 0, true], ['elbow', 0, 1], ['straight', 1, 0],
      ['elbow', 0, 0], ['elbow', 0, 1], ['filter', 0, 0, true], ['elbow', 1, 3], ['elbow', 2, 2],
      ['straight', 1, 0], ['elbow', 2, 3], ['straight', 0, 0], ['straight', 0, 0], ['straight', 0, 0],
    ]),
  },
  // 4. সায়দাবাদ প্ল্যান্ট (vertical filter at [2,2])
  // Path: (3,0)W-E -> (3,1)W-E -> (3,2)W-N -> (2,2)F[N-S] -> (1,2)S-E -> (1,3)W-N -> (0,3)S-E -> (0,4)W-E
  {
    id: 'saidabad_plant',
    nameBn: 'সায়দাবাদ প্ল্যান্ট',
    intakeRow: 3,
    outletRow: 0,
    cells: buildPresetCells([
      ['elbow', 1, 1], ['straight', 0, 0], ['blocker', 0, 0, true], ['elbow', 0, 1], ['straight', 1, 0],
      ['straight', 1, 1], ['blocker', 0, 0, true], ['elbow', 0, 1], ['elbow', 1, 3], ['blocker', 0, 0, true],
      ['elbow', 0, 0], ['straight', 1, 1], ['filter', 1, 1, true], ['elbow', 2, 2], ['straight', 1, 1],
      ['straight', 1, 0], ['straight', 0, 0], ['elbow', 2, 3], ['straight', 0, 0], ['elbow', 3, 3],
    ]),
  },
  // 5. হাতিরঝিল স্লুইস (horizontal filter at [1,2])
  // Path: (0,0)W-E -> (0,1)W-S -> (1,1)N-E -> (1,2)F[W-E] -> (1,3)W-E -> (1,4)W-E
  {
    id: 'hatirjheel_sluice',
    nameBn: 'হাতিরঝিল স্লুইস',
    intakeRow: 0,
    outletRow: 1,
    cells: buildPresetCells([
      ['straight', 1, 0], ['elbow', 0, 2], ['blocker', 0, 0, true], ['elbow', 1, 1], ['straight', 0, 0],
      ['blocker', 0, 0, true], ['elbow', 2, 0], ['filter', 0, 0, true], ['straight', 1, 0], ['straight', 1, 0],
      ['elbow', 1, 1], ['straight', 1, 1], ['blocker', 0, 0, true], ['elbow', 0, 0], ['elbow', 2, 2],
      ['elbow', 0, 0], ['straight', 0, 0], ['straight', 0, 0], ['elbow', 3, 3], ['straight', 0, 0],
    ]),
  },
  // 6. মিরপুর ওভারহেড (vertical filter at [1,2])
  // Path: (2,0)W-E -> (2,1)W-E -> (2,2)W-N -> (1,2)F[N-S] -> (0,2)S-E -> (0,3)W-E -> (0,4)W-E
  {
    id: 'mirpur_overhead',
    nameBn: 'মিরপুর ওভারহেড',
    intakeRow: 2,
    outletRow: 0,
    cells: buildPresetCells([
      ['elbow', 1, 1], ['blocker', 0, 0, true], ['elbow', 0, 1], ['straight', 1, 0], ['straight', 1, 0],
      ['straight', 1, 1], ['elbow', 1, 1], ['filter', 1, 1, true], ['blocker', 0, 0, true], ['elbow', 2, 2],
      ['straight', 1, 0], ['straight', 1, 0], ['elbow', 1, 3], ['blocker', 0, 0, true], ['straight', 1, 1],
      ['elbow', 0, 0], ['straight', 0, 0], ['straight', 0, 0], ['elbow', 3, 3], ['elbow', 2, 2],
    ]),
  },
];

export function pickRandomWasaPreset(
  lastPresetId?: string,
  rng: () => number = Math.random,
): WasaPipePreset {
  const pool = lastPresetId
    ? WASA_PIPE_PRESETS.filter((p) => p.id !== lastPresetId)
    : WASA_PIPE_PRESETS;
  const list = pool.length > 0 ? pool : WASA_PIPE_PRESETS;
  const idx = Math.floor(Math.min(Math.max(rng(), 0), 0.999999) * list.length);
  const chosen = list[idx];
  return {
    ...chosen,
    cells: clonePipeCells(chosen.cells),
  };
}
