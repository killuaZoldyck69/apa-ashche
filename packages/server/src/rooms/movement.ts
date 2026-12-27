import {
  BEAN_COLORS,
  MAP_BOUNDS,
  PLAYER_CONFIG,
  WALL_RECTS,
  resolveCircleWallCollisions,
  type MoveInputPayload,
  type WallRect,
} from '@apa-ashche/shared';

export function sanitizePlayerName(raw: unknown, sessionId: string): string {
  const fallback = `Player-${sessionId.slice(0, 4).toUpperCase() || 'ANON'}`;
  if (typeof raw !== 'string') {
    return fallback;
  }
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, PLAYER_CONFIG.MAX_NAME_LENGTH);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function normalizeMoveInput(payload: unknown): MoveInputPayload {
  if (typeof payload !== 'object' || payload === null) {
    return { dx: 0, dy: 0 };
  }
  const candidate = payload as { dx?: unknown; dy?: unknown };
  const dx = candidate.dx;
  const dy = candidate.dy;
  if (
    typeof dx !== 'number' ||
    typeof dy !== 'number' ||
    !Number.isFinite(dx) ||
    !Number.isFinite(dy)
  ) {
    return { dx: 0, dy: 0 };
  }

  const mag = Math.hypot(dx, dy);
  if (mag > 1) {
    return { dx: dx / mag, dy: dy / mag };
  }
  return { dx, dy };
}

export function clampToMapBounds(x: number, y: number): { x: number; y: number } {
  const minX = MAP_BOUNDS.PADDING;
  const maxX = MAP_BOUNDS.WIDTH - MAP_BOUNDS.PADDING;
  const minY = MAP_BOUNDS.PADDING;
  const maxY = MAP_BOUNDS.HEIGHT - MAP_BOUNDS.PADDING;

  return {
    x: Math.min(maxX, Math.max(minX, x)),
    y: Math.min(maxY, Math.max(minY, y)),
  };
}

export function stepPlayerPosition(
  x: number,
  y: number,
  input: MoveInputPayload,
  deltaMs: number,
  walls: readonly WallRect[] = WALL_RECTS,
  speed: number = PLAYER_CONFIG.SPEED,
): { x: number; y: number } {
  const safeDeltaMs = Number.isFinite(deltaMs) ? Math.min(250, Math.max(0, deltaMs)) : 0;
  const dtSec = safeDeltaMs / 1000;
  const safeInput = normalizeMoveInput(input);
  const safeSpeed = Number.isFinite(speed) && speed >= 0 ? speed : PLAYER_CONFIG.SPEED;

  const rawX = x + safeInput.dx * safeSpeed * dtSec;
  const rawY = y + safeInput.dy * safeSpeed * dtSec;
  const resolved = resolveCircleWallCollisions(rawX, rawY, PLAYER_CONFIG.RADIUS, walls);
  return clampToMapBounds(resolved.x, resolved.y);
}

export function pickAvailableBeanColor(usedColors: Iterable<string>): string {
  const used = new Set(usedColors);
  for (const color of BEAN_COLORS) {
    if (!used.has(color)) {
      return color;
    }
  }
  return BEAN_COLORS[0];
}
