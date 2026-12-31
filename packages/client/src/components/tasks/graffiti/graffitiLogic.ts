export const WALL_W = 520;
export const WALL_H = 300;
export const CELL_SIZE = 8;
export const GRID_COLS = Math.ceil(WALL_W / CELL_SIZE); // 65
export const GRID_ROWS = Math.ceil(WALL_H / CELL_SIZE); // 38

export const COVERAGE_CELL_THRESHOLD = 0.45;
export const OVERSATURATION_THRESHOLD = 1.35;
export const TARGET_RAW_COVERAGE = 0.8;
export const DEFAULT_BRUSH_RADIUS = 28;

export type GraffitiStencilId =
  | 'syndicate_bhango'
  | 'chada_noy_cha'
  | 'half_pass_chai'
  | 'apa_shabdhan'
  | 'rasta_amader';

export type GraffitiIconKind =
  | 'chain_onion'
  | 'teacup'
  | 'megaphone'
  | 'warning_eye'
  | 'fist_torch';

export interface GraffitiStencilPreset {
  id: GraffitiStencilId;
  textBn: string;
  subtitleEn: string;
  recommendedColor: string;
  iconKind: GraffitiIconKind;
}

export const GRAFFITI_STENCILS: readonly GraffitiStencilPreset[] = [
  {
    id: 'syndicate_bhango',
    textBn: 'সিন্ডিকেট ভাঙো!',
    subtitleEn: 'SHAHBAGH · 2026',
    recommendedColor: '#C84B3B',
    iconKind: 'chain_onion',
  },
  {
    id: 'chada_noy_cha',
    textBn: 'চাঁদা নয়, চা দিন!',
    subtitleEn: 'ADDA FIRST',
    recommendedColor: '#E5A93B',
    iconKind: 'teacup',
  },
  {
    id: 'half_pass_chai',
    textBn: 'হাফ পাস চাই!',
    subtitleEn: 'STUDENT POWER',
    recommendedColor: '#2F8F5B',
    iconKind: 'megaphone',
  },
  {
    id: 'apa_shabdhan',
    textBn: 'আপা আসছে... সাবধান!',
    subtitleEn: 'STAY ALERT',
    recommendedColor: '#C84B3B',
    iconKind: 'warning_eye',
  },
  {
    id: 'rasta_amader',
    textBn: 'রাস্তা আমাদের!',
    subtitleEn: 'DHAKA STREET',
    recommendedColor: '#2B6CB0',
    iconKind: 'fist_torch',
  },
];

export const GRAFFITI_COLORS: ReadonlyArray<{ hex: string; nameBn: string }> = [
  { hex: '#C84B3B', nameBn: 'লাল' },
  { hex: '#2F8F5B', nameBn: 'সবুজ' },
  { hex: '#E5A93B', nameBn: 'সোনালি' },
  { hex: '#2B6CB0', nameBn: 'নীল' },
  { hex: '#1B1E24', nameBn: 'কালো' },
];

export interface GraffitiCoverageState {
  stencilMask: Uint8Array;
  paintGrid: Float32Array;
  oversaturatedFlags: Uint8Array;
  totalStencilCells: number;
  coveredCount: number;
}

export interface SprayStampResult {
  newlyCoveredCount: number;
  rawCoverage: number;
  displayPct: number;
  oversaturatedPoint?: { x: number; y: number };
}

export interface PaintDrip {
  id: number;
  x: number;
  y: number;
  prevY: number;
  vy: number;
  radius: number;
  maxTravel: number;
  traveled: number;
  color: string;
  finished: boolean;
}

export function pickRandomStencil(
  lastId?: string,
  rng: () => number = Math.random,
): GraffitiStencilPreset {
  const pool = lastId
    ? GRAFFITI_STENCILS.filter((s) => s.id !== lastId)
    : GRAFFITI_STENCILS;
  const list = pool.length > 0 ? pool : GRAFFITI_STENCILS;
  const idx = Math.floor(Math.min(Math.max(rng(), 0), 0.999999) * list.length);
  return list[idx];
}

export function getDisplayProgressPct(rawRatio: number): number {
  if (!Number.isFinite(rawRatio) || rawRatio <= 0) return 0;
  const scaled = (rawRatio / TARGET_RAW_COVERAGE) * 100;
  return Math.min(100, Math.round(scaled));
}

export function buildStencilGridFromAlpha(
  alphaPixels: Uint8ClampedArray,
  width: number,
  height: number,
): { stencilMask: Uint8Array; totalStencilCells: number } {
  const stencilMask = new Uint8Array(GRID_COLS * GRID_ROWS);
  const isRgba = alphaPixels.length >= width * height * 4;
  let totalStencilCells = 0;

  for (let row = 0; row < GRID_ROWS; row++) {
    const sy = Math.min(height - 1, Math.floor(row * CELL_SIZE + CELL_SIZE / 2));
    for (let col = 0; col < GRID_COLS; col++) {
      const sx = Math.min(width - 1, Math.floor(col * CELL_SIZE + CELL_SIZE / 2));
      const pixelIndex = sy * width + sx;
      const alpha = isRgba ? alphaPixels[pixelIndex * 4 + 3] : alphaPixels[pixelIndex];
      if (alpha > 90) {
        stencilMask[row * GRID_COLS + col] = 1;
        totalStencilCells += 1;
      }
    }
  }

  return { stencilMask, totalStencilCells };
}

export function createGraffitiCoverageState(
  stencilMask: Uint8Array,
  totalStencilCells: number,
): GraffitiCoverageState {
  return {
    stencilMask,
    paintGrid: new Float32Array(GRID_COLS * GRID_ROWS),
    oversaturatedFlags: new Uint8Array(GRID_COLS * GRID_ROWS),
    totalStencilCells,
    coveredCount: 0,
  };
}

export function applySprayStamp(
  state: GraffitiCoverageState,
  x: number,
  y: number,
  brushRadiusPx = DEFAULT_BRUSH_RADIUS,
  saturationBoost = 1.0,
  _rng: () => number = Math.random,
): SprayStampResult {
  const radius = Math.max(4, brushRadiusPx);
  const minCol = Math.max(0, Math.floor((x - radius) / CELL_SIZE));
  const maxCol = Math.min(GRID_COLS - 1, Math.floor((x + radius) / CELL_SIZE));
  const minRow = Math.max(0, Math.floor((y - radius) / CELL_SIZE));
  const maxRow = Math.min(GRID_ROWS - 1, Math.floor((y + radius) / CELL_SIZE));

  let newlyCoveredCount = 0;
  let oversaturatedPoint: { x: number; y: number } | undefined;

  for (let row = minRow; row <= maxRow; row++) {
    const cy = row * CELL_SIZE + CELL_SIZE / 2;
    for (let col = minCol; col <= maxCol; col++) {
      const idx = row * GRID_COLS + col;
      if (state.stencilMask[idx] !== 1) continue;

      const cx = col * CELL_SIZE + CELL_SIZE / 2;
      const dist = Math.hypot(cx - x, cy - y);
      if (dist >= radius) continue;

      const falloff = 1 - dist / radius;
      const delta = falloff * 0.42 * saturationBoost;
      const prev = state.paintGrid[idx];
      const next = Math.min(2.4, prev + delta);
      state.paintGrid[idx] = next;

      if (prev < COVERAGE_CELL_THRESHOLD && next >= COVERAGE_CELL_THRESHOLD) {
        state.coveredCount += 1;
        newlyCoveredCount += 1;
      }

      if (
        !oversaturatedPoint &&
        state.oversaturatedFlags[idx] === 0 &&
        prev < OVERSATURATION_THRESHOLD &&
        next >= OVERSATURATION_THRESHOLD
      ) {
        state.oversaturatedFlags[idx] = 1;
        oversaturatedPoint = { x: cx, y: cy };
      }
    }
  }

  const rawCoverage =
    state.totalStencilCells > 0 ? state.coveredCount / state.totalStencilCells : 0;

  return {
    newlyCoveredCount,
    rawCoverage,
    displayPct: getDisplayProgressPct(rawCoverage),
    oversaturatedPoint,
  };
}

export function interpolateStrokePoints(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stepPx = 7,
): Array<{ x: number; y: number }> {
  const safeStep = Math.max(1, stepPx);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);

  if (dist < 1e-4) {
    return [{ x: x1, y: y1 }];
  }

  const steps = Math.max(1, Math.ceil(dist / safeStep));
  const points: Array<{ x: number; y: number }> = [];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    points.push({
      x: x0 + dx * t,
      y: y0 + dy * t,
    });
  }
  return points;
}

export function createPaintDrip(
  id: number,
  x: number,
  y: number,
  color: string,
  rng: () => number = Math.random,
): PaintDrip {
  const vy = 28 + rng() * 24; // 28..52 px/s
  const maxTravel = 22 + rng() * 46; // 22..68 px
  return {
    id,
    x,
    y,
    prevY: y,
    vy,
    radius: 3.2,
    maxTravel,
    traveled: 0,
    color,
    finished: false,
  };
}

export function stepPaintDrips(
  drips: readonly PaintDrip[],
  dtSec: number,
): PaintDrip[] {
  if (!Number.isFinite(dtSec) || dtSec <= 0) {
    return drips.filter((d) => !d.finished);
  }
  const dt = Math.min(dtSec, 0.05);
  const nextDrips: PaintDrip[] = [];

  for (let i = 0; i < drips.length; i++) {
    const d = drips[i];
    if (d.finished) continue;

    const dy = d.vy * dt;
    const nextY = d.y + dy;
    const nextTraveled = d.traveled + dy;
    const progress = Math.min(1, nextTraveled / Math.max(1, d.maxTravel));
    const nextVy = d.vy * Math.pow(0.45, dt);
    const nextRadius = 3.2 - (3.2 - 1.4) * progress;
    const finished =
      nextTraveled >= d.maxTravel || nextVy < 3 || nextY >= WALL_H - 2;

    if (!finished) {
      nextDrips.push({
        ...d,
        prevY: d.y,
        y: nextY,
        vy: nextVy,
        radius: Math.max(1.4, nextRadius),
        traveled: nextTraveled,
        finished: false,
      });
    }
  }

  return nextDrips;
}
