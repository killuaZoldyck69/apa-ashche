export const BOARD_SIZE = 460;
export const FRAME_WIDTH = 34;
export const PLAY_MIN = 34;
export const PLAY_MAX = 426;

export const POCKET_RADIUS = 23;
export const POCKETS: ReadonlyArray<{ readonly x: number; readonly y: number }> = [
  { x: 52, y: 52 },
  { x: 408, y: 52 },
  { x: 52, y: 408 },
  { x: 408, y: 408 },
];

export const BASELINE_Y = 356;
export const BASELINE_MIN_X = 104;
export const BASELINE_MAX_X = 356;

export const QUEEN_HOME_X = 230;
export const QUEEN_HOME_Y = 178;

export const STRIKER_RADIUS = 15.5;
export const STRIKER_MASS = 2.6;
export const COIN_RADIUS = 12;
export const COIN_MASS = 1.0;

export const WALL_RESTITUTION = 0.8;
export const COIN_RESTITUTION = 0.88;
export const FRICTION_BASE = 0.26;
export const COULOMB_DRAG = 28;
export const STOP_SPEED = 7;

export const PULL_MAX = 115;
export const PULL_CANCEL_DEADZONE = 14;
export const MAX_LAUNCH_SPEED = 1180;

export const SINK_DURATION_SEC = 0.18;
export const SUB_STEPS = 4;
export const AIM_MAX_DISTANCE = 240;
export const AIM_STUB_LENGTH = 55;
export const BASELINE_CLEARANCE_PAD = 2;

export type CarromPieceType = 'striker' | 'queen' | 'white' | 'black';

export interface CarromPiece {
  id: string;
  type: CarromPieceType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  mass: number;
  pocketed: boolean;
  sinking: boolean;
  sinkProgress: number;
  sinkPocketIndex: number;
  sinkStartX: number;
  sinkStartY: number;
}

export interface CarromState {
  pieces: CarromPiece[];
}

export interface RailHitEvent {
  x: number;
  y: number;
  speed: number;
}

export interface CollisionEvent {
  x: number;
  y: number;
  impactSpeed: number;
  involvedStriker: boolean;
}

export interface PocketEvent {
  pieceId: string;
  pieceType: CarromPieceType;
  pocketIndex: number;
}

export interface StepEvents {
  railHits: RailHitEvent[];
  collisions: CollisionEvent[];
  pockets: PocketEvent[];
}

export interface AimPreview {
  endX: number;
  endY: number;
  hitType: 'none' | 'rail' | 'coin';
  stubStartX?: number;
  stubStartY?: number;
  stubEndX?: number;
  stubEndY?: number;
}

function makePiece(
  id: string,
  type: CarromPieceType,
  x: number,
  y: number,
  r: number,
  mass: number,
): CarromPiece {
  return {
    id,
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    r,
    mass,
    pocketed: false,
    sinking: false,
    sinkProgress: 0,
    sinkPocketIndex: -1,
    sinkStartX: x,
    sinkStartY: y,
  };
}

function jitter(rng: () => number, amount: number): number {
  return (rng() * 2 - 1) * amount;
}

export function createInitialCarromState(rng: () => number = Math.random): CarromState {
  const offset = 27.5;
  const maxJit = 2.5;
  const pieces: CarromPiece[] = [
    makePiece('striker', 'striker', QUEEN_HOME_X, BASELINE_Y, STRIKER_RADIUS, STRIKER_MASS),
    makePiece('queen', 'queen', QUEEN_HOME_X, QUEEN_HOME_Y, COIN_RADIUS, COIN_MASS),
    makePiece(
      'white_1',
      'white',
      QUEEN_HOME_X + jitter(rng, maxJit),
      QUEEN_HOME_Y - offset + jitter(rng, maxJit),
      COIN_RADIUS,
      COIN_MASS,
    ),
    makePiece(
      'black_1',
      'black',
      QUEEN_HOME_X + offset + jitter(rng, maxJit),
      QUEEN_HOME_Y + jitter(rng, maxJit),
      COIN_RADIUS,
      COIN_MASS,
    ),
    makePiece(
      'white_2',
      'white',
      QUEEN_HOME_X + jitter(rng, maxJit),
      QUEEN_HOME_Y + offset + jitter(rng, maxJit),
      COIN_RADIUS,
      COIN_MASS,
    ),
    makePiece(
      'black_2',
      'black',
      QUEEN_HOME_X - offset + jitter(rng, maxJit),
      QUEEN_HOME_Y + jitter(rng, maxJit),
      COIN_RADIUS,
      COIN_MASS,
    ),
  ];
  return { pieces };
}

export function getStriker(state: CarromState): CarromPiece {
  const striker = state.pieces.find((p) => p.type === 'striker');
  if (!striker) {
    throw new Error('CarromState is missing striker piece');
  }
  return striker;
}

export function stepCarromPhysics(state: CarromState, dtSec: number): StepEvents {
  const events: StepEvents = {
    railHits: [],
    collisions: [],
    pockets: [],
  };

  if (!Number.isFinite(dtSec) || dtSec <= 0) {
    return events;
  }

  const clampedDt = Math.min(dtSec, 0.033);
  const subDt = clampedDt / SUB_STEPS;
  const pieces = state.pieces;

  for (let step = 0; step < SUB_STEPS; step++) {
    // 1. Integrate motion & apply boric-powder friction for active pieces
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      if (p.pocketed || p.sinking) continue;

      p.x += p.vx * subDt;
      p.y += p.vy * subDt;

      const speed = Math.hypot(p.vx, p.vy);
      if (speed > 0) {
        const nextSpeed = speed * Math.pow(FRICTION_BASE, subDt) - COULOMB_DRAG * subDt;
        if (nextSpeed < STOP_SPEED) {
          p.vx = 0;
          p.vy = 0;
        } else {
          const ratio = nextSpeed / speed;
          p.vx *= ratio;
          p.vy *= ratio;
        }
      }
    }

    // 2. Check pocket capture before wall clamping so corner shots enter smoothly
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      if (p.pocketed || p.sinking) continue;

      const captureDist = POCKET_RADIUS - p.r * 0.12;
      for (let k = 0; k < POCKETS.length; k++) {
        const pocket = POCKETS[k];
        const dx = p.x - pocket.x;
        const dy = p.y - pocket.y;
        if (dx * dx + dy * dy <= captureDist * captureDist) {
          p.sinking = true;
          p.sinkProgress = 0;
          p.sinkPocketIndex = k;
          p.sinkStartX = p.x;
          p.sinkStartY = p.y;
          p.vx = 0;
          p.vy = 0;
          events.pockets.push({
            pieceId: p.id,
            pieceType: p.type,
            pocketIndex: k,
          });
          break;
        }
      }
    }

    // 3. Wall reflections off hardwood rails
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      if (p.pocketed || p.sinking) continue;

      const minX = PLAY_MIN + p.r;
      const maxX = PLAY_MAX - p.r;
      const minY = PLAY_MIN + p.r;
      const maxY = PLAY_MAX - p.r;

      if (p.x < minX) {
        const impact = Math.abs(p.vx);
        p.x = minX;
        p.vx = Math.abs(p.vx) * WALL_RESTITUTION;
        if (impact > 20) {
          events.railHits.push({ x: PLAY_MIN, y: p.y, speed: impact });
        }
      } else if (p.x > maxX) {
        const impact = Math.abs(p.vx);
        p.x = maxX;
        p.vx = -Math.abs(p.vx) * WALL_RESTITUTION;
        if (impact > 20) {
          events.railHits.push({ x: PLAY_MAX, y: p.y, speed: impact });
        }
      }

      if (p.y < minY) {
        const impact = Math.abs(p.vy);
        p.y = minY;
        p.vy = Math.abs(p.vy) * WALL_RESTITUTION;
        if (impact > 20) {
          events.railHits.push({ x: p.x, y: PLAY_MIN, speed: impact });
        }
      } else if (p.y > maxY) {
        const impact = Math.abs(p.vy);
        p.y = maxY;
        p.vy = -Math.abs(p.vy) * WALL_RESTITUTION;
        if (impact > 20) {
          events.railHits.push({ x: p.x, y: PLAY_MAX, speed: impact });
        }
      }
    }

    // 4. Elastic circle-circle collisions
    for (let i = 0; i < pieces.length; i++) {
      const a = pieces[i];
      if (a.pocketed || a.sinking) continue;

      for (let j = i + 1; j < pieces.length; j++) {
        const b = pieces[j];
        if (b.pocketed || b.sinking) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.r + b.r;
        const distSq = dx * dx + dy * dy;

        if (distSq >= minDist * minDist) continue;

        const dist = Math.sqrt(distSq);
        const nx = dist > 1e-6 ? dx / dist : 1;
        const ny = dist > 1e-6 ? dy / dist : 0;

        const invMassA = 1 / a.mass;
        const invMassB = 1 / b.mass;
        const invMassSum = invMassA + invMassB;

        // Positional separation proportional to inverse mass
        const overlap = minDist - dist;
        if (overlap > 0) {
          const sepA = overlap * (invMassA / invMassSum);
          const sepB = overlap * (invMassB / invMassSum);
          a.x -= nx * sepA;
          a.y -= ny * sepA;
          b.x += nx * sepB;
          b.y += ny * sepB;

          // Keep separated pieces within rails
          a.x = Math.min(Math.max(a.x, PLAY_MIN + a.r), PLAY_MAX - a.r);
          a.y = Math.min(Math.max(a.y, PLAY_MIN + a.r), PLAY_MAX - a.r);
          b.x = Math.min(Math.max(b.x, PLAY_MIN + b.r), PLAY_MAX - b.r);
          b.y = Math.min(Math.max(b.y, PLAY_MIN + b.r), PLAY_MAX - b.r);
        }

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const vn = rvx * nx + rvy * ny;

        if (vn < 0) {
          const impulse = (-(1 + COIN_RESTITUTION) * vn) / invMassSum;
          a.vx -= impulse * invMassA * nx;
          a.vy -= impulse * invMassA * ny;
          b.vx += impulse * invMassB * nx;
          b.vy += impulse * invMassB * ny;

          const contactX = a.x + nx * a.r;
          const contactY = a.y + ny * a.r;
          events.collisions.push({
            x: contactX,
            y: contactY,
            impactSpeed: -vn,
            involvedStriker: a.type === 'striker' || b.type === 'striker',
          });
        }
      }
    }

    // 5. Advance sinking animation spiral
    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      if (!p.sinking) continue;

      p.sinkProgress += subDt / SINK_DURATION_SEC;
      const pocket = POCKETS[p.sinkPocketIndex] ?? POCKETS[0];
      if (p.sinkProgress >= 1) {
        p.sinkProgress = 1;
        p.sinking = false;
        p.pocketed = true;
        p.x = pocket.x;
        p.y = pocket.y;
      } else {
        const t = p.sinkProgress;
        const ease = 1 - Math.pow(1 - t, 2);
        const startDx = p.sinkStartX - pocket.x;
        const startDy = p.sinkStartY - pocket.y;
        const angle = t * Math.PI * 1.4;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const rx = startDx * cosA - startDy * sinA;
        const ry = startDx * sinA + startDy * cosA;
        p.x = pocket.x + rx * (1 - ease);
        p.y = pocket.y + ry * (1 - ease);
      }
    }
  }

  return events;
}

export function areAllPiecesSettled(state: CarromState): boolean {
  for (let i = 0; i < state.pieces.length; i++) {
    const p = state.pieces[i];
    if (p.pocketed) continue;
    if (p.sinking) return false;
    if (p.vx !== 0 || p.vy !== 0) return false;
  }
  return true;
}

export function clampBaselineX(x: number): number {
  return Math.min(Math.max(x, BASELINE_MIN_X), BASELINE_MAX_X);
}

export function isBaselinePositionClear(
  x: number,
  pieces: readonly CarromPiece[],
): boolean {
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (p.type === 'striker' || p.pocketed || p.sinking) continue;
    const minDist = STRIKER_RADIUS + p.r + BASELINE_CLEARANCE_PAD;
    const dx = x - p.x;
    const dy = BASELINE_Y - p.y;
    if (dx * dx + dy * dy < minDist * minDist) {
      return false;
    }
  }
  return true;
}

export function findClearBaselineX(
  targetX: number,
  pieces: readonly CarromPiece[],
): number {
  const clamped = clampBaselineX(targetX);
  if (isBaselinePositionClear(clamped, pieces)) {
    return clamped;
  }
  for (let delta = 2; delta <= BASELINE_MAX_X - BASELINE_MIN_X; delta += 2) {
    const left = clamped - delta;
    if (left >= BASELINE_MIN_X && isBaselinePositionClear(left, pieces)) {
      return left;
    }
    const right = clamped + delta;
    if (right <= BASELINE_MAX_X && isBaselinePositionClear(right, pieces)) {
      return right;
    }
  }
  return clamped;
}

function isSpotClear(
  x: number,
  y: number,
  radius: number,
  pieces: readonly CarromPiece[],
  ignoreId?: string,
): boolean {
  if (
    x < PLAY_MIN + radius + 4 ||
    x > PLAY_MAX - radius - 4 ||
    y < PLAY_MIN + radius + 4 ||
    y > PLAY_MAX - radius - 4
  ) {
    return false;
  }
  for (let i = 0; i < POCKETS.length; i++) {
    const pocket = POCKETS[i];
    if (Math.hypot(x - pocket.x, y - pocket.y) < POCKET_RADIUS + radius + 6) {
      return false;
    }
  }
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (p.id === ignoreId || p.pocketed || p.sinking) continue;
    if (Math.hypot(x - p.x, y - p.y) < radius + p.r + 2) {
      return false;
    }
  }
  return true;
}

export function findClearBoardSpot(
  homeX: number,
  homeY: number,
  radius: number,
  pieces: readonly CarromPiece[],
  ignoreId?: string,
): { x: number; y: number } {
  if (isSpotClear(homeX, homeY, radius, pieces, ignoreId)) {
    return { x: homeX, y: homeY };
  }
  for (let ring = 6; ring <= 140; ring += 6) {
    const samples = Math.max(12, Math.round((2 * Math.PI * ring) / 10));
    for (let s = 0; s < samples; s++) {
      const theta = (s / samples) * Math.PI * 2;
      const candX = homeX + Math.cos(theta) * ring;
      const candY = homeY + Math.sin(theta) * ring;
      if (isSpotClear(candX, candY, radius, pieces, ignoreId)) {
        return { x: candX, y: candY };
      }
    }
  }
  return { x: homeX, y: homeY };
}

export function computeAimPreview(
  strikerX: number,
  strikerY: number,
  dirX: number,
  dirY: number,
  pieces: readonly CarromPiece[],
): AimPreview {
  const len = Math.hypot(dirX, dirY);
  if (len < 1e-6) {
    return { endX: strikerX, endY: strikerY, hitType: 'none' };
  }
  const ux = dirX / len;
  const uy = dirY / len;

  let bestT = AIM_MAX_DISTANCE;
  let hitType: 'none' | 'rail' | 'coin' = 'none';
  let railNormalX = 0;
  let railNormalY = 0;
  let hitCoin: CarromPiece | null = null;

  // Check inner walls (swept circle of radius STRIKER_RADIUS)
  const minX = PLAY_MIN + STRIKER_RADIUS;
  const maxX = PLAY_MAX - STRIKER_RADIUS;
  const minY = PLAY_MIN + STRIKER_RADIUS;
  const maxY = PLAY_MAX - STRIKER_RADIUS;

  if (ux < -1e-6) {
    const t = (minX - strikerX) / ux;
    if (t >= 0 && t < bestT) {
      bestT = t;
      hitType = 'rail';
      railNormalX = 1;
      railNormalY = 0;
    }
  } else if (ux > 1e-6) {
    const t = (maxX - strikerX) / ux;
    if (t >= 0 && t < bestT) {
      bestT = t;
      hitType = 'rail';
      railNormalX = -1;
      railNormalY = 0;
    }
  }

  if (uy < -1e-6) {
    const t = (minY - strikerY) / uy;
    if (t >= 0 && t < bestT) {
      bestT = t;
      hitType = 'rail';
      railNormalX = 0;
      railNormalY = 1;
    }
  } else if (uy > 1e-6) {
    const t = (maxY - strikerY) / uy;
    if (t >= 0 && t < bestT) {
      bestT = t;
      hitType = 'rail';
      railNormalX = 0;
      railNormalY = -1;
    }
  }

  // Check active non-striker coins (ray vs expanded circle)
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    if (p.type === 'striker' || p.pocketed || p.sinking) continue;

    const rSum = STRIKER_RADIUS + p.r;
    const fx = strikerX - p.x;
    const fy = strikerY - p.y;
    const b = 2 * (fx * ux + fy * uy);
    const c = fx * fx + fy * fy - rSum * rSum;
    const disc = b * b - 4 * c;
    if (disc < 0) continue;

    const t = (-b - Math.sqrt(disc)) / 2;
    if (t >= 0 && t < bestT) {
      bestT = t;
      hitType = 'coin';
      hitCoin = p;
    }
  }

  const endX = strikerX + ux * bestT;
  const endY = strikerY + uy * bestT;

  if (hitType === 'rail') {
    const dot = ux * railNormalX + uy * railNormalY;
    const rx = ux - 2 * dot * railNormalX;
    const ry = uy - 2 * dot * railNormalY;
    return {
      endX,
      endY,
      hitType: 'rail',
      stubStartX: endX,
      stubStartY: endY,
      stubEndX: endX + rx * AIM_STUB_LENGTH,
      stubEndY: endY + ry * AIM_STUB_LENGTH,
    };
  }

  if (hitType === 'coin' && hitCoin) {
    const nx = hitCoin.x - endX;
    const ny = hitCoin.y - endY;
    const nLen = Math.hypot(nx, ny) || 1;
    const cux = nx / nLen;
    const cuy = ny / nLen;
    return {
      endX,
      endY,
      hitType: 'coin',
      stubStartX: hitCoin.x,
      stubStartY: hitCoin.y,
      stubEndX: hitCoin.x + cux * AIM_STUB_LENGTH,
      stubEndY: hitCoin.y + cuy * AIM_STUB_LENGTH,
    };
  }

  return { endX, endY, hitType: 'none' };
}
