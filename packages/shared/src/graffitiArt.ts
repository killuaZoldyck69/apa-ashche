export const GRAFFITI_PALETTE = [
  '#C84B3B', // Protest Crimson
  '#E5A93B', // Rickshaw Mustard
  '#2F8F5B', // Emerald Green
  '#2B6CB0', // Street Cobalt
  '#F5EFE2', // Chalk White
  '#181A20', // Carbon Black
] as const;

export const GRAFFITI_STAMP_IDS = [
  'fist',
  'megaphone',
  'teacup',
  'rickshaw_flower',
  'slogan_syndicate',
  'slogan_rasta',
  'slogan_chada',
  'slogan_apa',
] as const;

export type GraffitiStampId = (typeof GRAFFITI_STAMP_IDS)[number];

export const MAX_GRAFFITI_STROKES = 48;
export const MAX_POINTS_PER_STROKE = 90; // 45 (x, y) pairs
export const MAX_GRAFFITI_STAMPS = 6;
export const MAX_ARTWORK_JSON_BYTES = 8_192;
export const MAX_SHAHBAGH_MURALS = 4;

export interface GraffitiStroke {
  colorIndex: number; // 0..5
  sizeIndex: 0 | 1 | 2; // 0 = fine (6px), 1 = medium (13px), 2 = wide (22px)
  mode: 'spray' | 'marker';
  /** Flat interleaved quantized integer coords [x0, y0, x1, y1, ...] in 0..255 */
  points: number[];
}

export interface GraffitiStampPlacement {
  stampId: GraffitiStampId;
  colorIndex: number; // 0..5
  x: number; // integer 0..255
  y: number; // integer 0..255
  scale: number; // 0.7..1.4
  rotationDeg: number; // -25..25
}

export interface GraffitiArtworkPayload {
  version: 1;
  bgTintIndex: 0 | 1 | 2; // 0 = red brick, 1 = lime wall, 2 = cement
  strokes: GraffitiStroke[];
  stamps: GraffitiStampPlacement[];
}

export interface PublishedShahbaghMural {
  id: string;
  slotIndex: number; // 0..3
  artistSessionId: string;
  artistName: string;
  artistColor: string;
  createdAtMs: number;
  artworkJson: string;
}

export interface ShahbaghMuralPostedPayload {
  slotIndex: number;
  artistName: string;
}

const VALID_STAMP_SET = new Set<string>(GRAFFITI_STAMP_IDS);

function clampInt(raw: unknown, min: number, max: number): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  return Math.min(max, Math.max(min, Math.round(raw)));
}

function clampFloat(raw: unknown, min: number, max: number, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.min(max, Math.max(min, Number(raw.toFixed(2))));
}

export function sanitizeGraffitiArtwork(
  raw: unknown,
): GraffitiArtworkPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const bgRaw = clampInt(obj.bgTintIndex, 0, 2);
  const bgTintIndex = (bgRaw ?? 0) as 0 | 1 | 2;

  const strokes: GraffitiStroke[] = [];
  if (Array.isArray(obj.strokes)) {
    for (const sRaw of obj.strokes) {
      if (strokes.length >= MAX_GRAFFITI_STROKES) break;
      if (!sRaw || typeof sRaw !== 'object') continue;
      const sObj = sRaw as Record<string, unknown>;

      const colorIndex = clampInt(sObj.colorIndex, 0, GRAFFITI_PALETTE.length - 1);
      const sizeRaw = clampInt(sObj.sizeIndex, 0, 2);
      const mode =
        sObj.mode === 'marker'
          ? 'marker'
          : sObj.mode === 'spray'
            ? 'spray'
            : null;
      if (colorIndex === null || sizeRaw === null || !mode) continue;
      if (!Array.isArray(sObj.points)) continue;

      const pts: number[] = [];
      const limit = Math.min(sObj.points.length, MAX_POINTS_PER_STROKE);
      const evenLimit = limit - (limit % 2);
      for (let i = 0; i < evenLimit; i += 2) {
        const px = clampInt(sObj.points[i], 0, 255);
        const py = clampInt(sObj.points[i + 1], 0, 255);
        if (px === null || py === null) break;
        pts.push(px, py);
      }
      if (pts.length >= 2) {
        strokes.push({
          colorIndex,
          sizeIndex: sizeRaw as 0 | 1 | 2,
          mode,
          points: pts,
        });
      }
    }
  }

  const stamps: GraffitiStampPlacement[] = [];
  if (Array.isArray(obj.stamps)) {
    for (const stRaw of obj.stamps) {
      if (stamps.length >= MAX_GRAFFITI_STAMPS) break;
      if (!stRaw || typeof stRaw !== 'object') continue;
      const stObj = stRaw as Record<string, unknown>;

      if (typeof stObj.stampId !== 'string' || !VALID_STAMP_SET.has(stObj.stampId)) {
        continue;
      }
      const colorIndex = clampInt(stObj.colorIndex, 0, GRAFFITI_PALETTE.length - 1);
      const x = clampInt(stObj.x, 0, 255);
      const y = clampInt(stObj.y, 0, 255);
      if (colorIndex === null || x === null || y === null) continue;

      stamps.push({
        stampId: stObj.stampId as GraffitiStampId,
        colorIndex,
        x,
        y,
        scale: clampFloat(stObj.scale, 0.7, 1.4, 1.0),
        rotationDeg: clampFloat(stObj.rotationDeg, -25, 25, 0),
      });
    }
  }

  if (strokes.length === 0 && stamps.length === 0) {
    return null;
  }

  return {
    version: 1,
    bgTintIndex,
    strokes,
    stamps,
  };
}

/**
 * Deterministic effort ratio (0..1+) across a coarse 16x10 grid + stroke path length + stamps.
 * Returns >= 1.0 once a quick 5-second piece of street art is painted.
 */
export function computeArtworkEffortRatio(
  artwork: GraffitiArtworkPayload,
): number {
  const cols = 16;
  const rows = 10;
  const touched = new Uint8Array(cols * rows);
  let touchedCount = 0;
  let totalPathLen = 0;

  const markCell = (lx: number, ly: number) => {
    const cx = Math.min(cols - 1, Math.max(0, Math.floor((lx / 256) * cols)));
    const cy = Math.min(rows - 1, Math.max(0, Math.floor((ly / 256) * rows)));
    const idx = cy * cols + cx;
    if (touched[idx] === 0) {
      touched[idx] = 1;
      touchedCount += 1;
    }
  };

  for (const stroke of artwork.strokes) {
    const pts = stroke.points;
    if (pts.length < 2) continue;
    markCell(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) {
      const x0 = pts[i - 2];
      const y0 = pts[i - 1];
      const x1 = pts[i];
      const y1 = pts[i + 1];
      const segLen = Math.hypot(x1 - x0, y1 - y0);
      totalPathLen += segLen;
      const steps = Math.max(1, Math.ceil(segLen / 10));
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        markCell(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
      }
    }
  }

  const tileScore = touchedCount / 14; // ~14 tiles of 160 = solid quick painting
  const pathScore = totalPathLen / 420; // ~420 units in 0..255 space
  const strokeContribution = tileScore * 0.55 + pathScore * 0.45;
  // Cap stamp-only contribution at 0.55 so players still add at least a couple spray strokes
  const stampContribution = Math.min(0.55, artwork.stamps.length * 0.22);

  return Math.max(0, strokeContribution + stampContribution);
}

export function createFallbackGraffitiArtwork(
  colorIndex = 0,
): GraffitiArtworkPayload {
  const safeColor = Math.min(GRAFFITI_PALETTE.length - 1, Math.max(0, Math.round(colorIndex)));
  return {
    version: 1,
    bgTintIndex: 0,
    strokes: [
      {
        colorIndex: safeColor,
        sizeIndex: 2,
        mode: 'spray',
        points: [48, 178, 96, 174, 152, 176, 206, 172],
      },
    ],
    stamps: [
      {
        stampId: 'slogan_rasta',
        colorIndex: safeColor,
        x: 128,
        y: 122,
        scale: 1.0,
        rotationDeg: -4,
      },
    ],
  };
}

/**
 * Picks lowest unused mural slot (0..3); if full, replaces the oldest createdAtMs slot FIFO.
 */
export function pickNextMuralSlot(
  existing: ReadonlyArray<{ slotIndex: number; createdAtMs: number }>,
): number {
  const used = new Set<number>();
  for (const m of existing) {
    if (m.slotIndex >= 0 && m.slotIndex < MAX_SHAHBAGH_MURALS) {
      used.add(m.slotIndex);
    }
  }
  for (let i = 0; i < MAX_SHAHBAGH_MURALS; i++) {
    if (!used.has(i)) return i;
  }

  let oldestSlot = 0;
  let oldestTs = Infinity;
  for (const m of existing) {
    if (m.slotIndex >= 0 && m.slotIndex < MAX_SHAHBAGH_MURALS && m.createdAtMs < oldestTs) {
      oldestTs = m.createdAtMs;
      oldestSlot = m.slotIndex;
    }
  }
  return oldestSlot;
}
