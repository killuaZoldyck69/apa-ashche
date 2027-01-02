export const SCENE_W = 540;
export const SCENE_H = 340;

export const GOAL_LEFT = 116;
export const GOAL_RIGHT = 424;
export const GOAL_TOP = 74;
export const GOAL_BOTTOM = 186;
export const POST_RADIUS = 7;

export const SPOT_X = 270;
export const SPOT_Y = 286;
export const BALL_BASE_R = 17;

export const TARGET_GOALS = 2;
export const GRAVITY_Y = 175;
export const MAX_SPIN_CURVE_X = 260;
export const RESET_DELAY_MS = 850;
export const SWIPE_START_RADIUS_PX = 52;
export const SWIPE_MIN_UP_PX = 26;
export const KEEPER_MAX_REACH_X = 108;
export const KEEPER_CENTER_X = 270;
export const KEEPER_BASE_Y = 160;

export type ShotPhase =
  | 'aiming'
  | 'in_flight'
  | 'post_rebound'
  | 'goal_celebration'
  | 'saved_reset';

export interface SwipeSample {
  x: number;
  y: number;
  tMs: number;
}

export interface ComputedShot {
  valid: boolean;
  targetX: number;
  targetY: number;
  power: number;
  spinCurveX: number;
  previewPoints: Array<{ x: number; y: number }>;
}

export interface PenaltyBall {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spinCurveX: number;
  spinRollRad: number;
  scale: number;
}

export interface GoalkeeperState {
  x: number;
  y: number;
  baseY: number;
  diveDir: -1 | 0 | 1;
  diveProgress: number;
  targetX: number;
  targetY: number;
  reactionDelaySec: number;
  pose: 'idle' | 'diving' | 'caught' | 'beaten';
  swayPhase: number;
}

export interface NetRipple {
  active: boolean;
  x: number;
  y: number;
  amp: number;
  phase: number;
}

export interface TurfParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  ageSec: number;
  maxAgeSec: number;
}

export interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  angleRad: number;
  spinRate: number;
}

export type PenaltyEvent =
  | { type: 'woodwork_hit'; x: number; y: number }
  | { type: 'shot_saved'; x: number; y: number }
  | { type: 'goal_scored'; goalsScored: number; isTopCorner: boolean }
  | { type: 'shot_missed'; overBar: boolean }
  | { type: 'match_won' };

export interface PenaltyKickState {
  phase: ShotPhase;
  ball: PenaltyBall;
  keeper: GoalkeeperState;
  goalsScored: number;
  attempts: number;
  windX: number;
  netRipple: NetRipple;
  turfDivots: TurfParticle[];
  confetti: ConfettiPiece[];
  resetTimerMs: number;
  flightElapsedSec: number;
  elapsedSec: number;
  completed: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

function makeIdleBall(): PenaltyBall {
  return {
    x: SPOT_X,
    y: SPOT_Y,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    spinCurveX: 0,
    spinRollRad: 0,
    scale: 1,
  };
}

function makeIdleKeeper(swayPhase = 0): GoalkeeperState {
  return {
    x: KEEPER_CENTER_X,
    y: KEEPER_BASE_Y,
    baseY: KEEPER_BASE_Y,
    diveDir: 0,
    diveProgress: 0,
    targetX: KEEPER_CENTER_X,
    targetY: KEEPER_BASE_Y,
    reactionDelaySec: 0.16,
    pose: 'idle',
    swayPhase,
  };
}

export function createInitialPenaltyState(
  rng: () => number = Math.random,
): PenaltyKickState {
  return {
    phase: 'aiming',
    ball: makeIdleBall(),
    keeper: makeIdleKeeper(rng() * Math.PI * 2),
    goalsScored: 0,
    attempts: 0,
    windX: Math.round((rng() * 36 - 18) * 10) / 10, // -18..+18 px/s^2
    netRipple: {
      active: false,
      x: KEEPER_CENTER_X,
      y: 130,
      amp: 0,
      phase: 0,
    },
    turfDivots: [],
    confetti: [],
    resetTimerMs: 0,
    flightElapsedSec: 0,
    elapsedSec: 0,
    completed: false,
  };
}

function computeLaunchKinematics(shot: {
  targetX: number;
  targetY: number;
  power: number;
  spinCurveX: number;
}): { vz: number; vx: number; vy: number; flightTime: number } {
  const vz = 1.45 + shot.power * 0.9; // 1.45..2.35 / sec
  const T = 1 / vz;
  const vx = (shot.targetX - SPOT_X) / T - 0.35 * shot.spinCurveX * T;
  const vy = (shot.targetY - SPOT_Y - 0.5 * GRAVITY_Y * T * T) / T;
  return { vz, vx, vy, flightTime: T };
}

export function computeShotFromSwipe(samples: SwipeSample[]): ComputedShot {
  const empty: ComputedShot = {
    valid: false,
    targetX: SPOT_X,
    targetY: 130,
    power: 0,
    spinCurveX: 0,
    previewPoints: [],
  };

  if (samples.length < 2) return empty;
  const start = samples[0];
  const end = samples[samples.length - 1];

  const startDistFromBall = Math.hypot(start.x - SPOT_X, start.y - SPOT_Y);
  if (startDistFromBall > SWIPE_START_RADIUS_PX) return empty;

  const upDist = start.y - end.y;
  if (upDist < SWIPE_MIN_UP_PX) return empty;

  const dx = end.x - start.x;
  const totalDist = Math.hypot(dx, upDist);
  const power = clamp((totalDist - SWIPE_MIN_UP_PX) / 145, 0.35, 1.0);

  // Project aim vector cleanly onto goal-line plane
  const targetX = clamp(
    SPOT_X + (dx / Math.max(1, upDist)) * (SPOT_Y - 140),
    50,
    490,
  );
  const normUp = clamp((upDist - SWIPE_MIN_UP_PX) / 185, 0, 1.15);
  const targetY = clamp(GOAL_BOTTOM - 12 - normUp * 106, 46, GOAL_BOTTOM - 4);

  // Signed perpendicular deviation of interior swipe samples for banana curve
  const chordLen = Math.hypot(end.x - start.x, end.y - start.y) || 1;
  const chordDirX = (end.x - start.x) / chordLen;
  const chordDirY = (end.y - start.y) / chordLen;
  // Normal pointing right relative to upward chord
  const rightNormX = -chordDirY;
  const rightNormY = chordDirX;

  let peakDeviation = 0;
  for (let i = 1; i < samples.length - 1; i++) {
    const p = samples[i];
    const relX = p.x - start.x;
    const relY = p.y - start.y;
    const signedDist = relX * rightNormX + relY * rightNormY;
    if (Math.abs(signedDist) > Math.abs(peakDeviation)) {
      peakDeviation = signedDist;
    }
  }
  // If swiped rightward of chord, curve ball left to bend back in (negative); else positive
  const spinCurveX = clamp(-peakDeviation * 6.5, -MAX_SPIN_CURVE_X, MAX_SPIN_CURVE_X);

  const kin = computeLaunchKinematics({ targetX, targetY, power, spinCurveX });
  const previewPoints: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < 12; i++) {
    const frac = (i + 1) / 12;
    const t = frac * kin.flightTime;
    const px = SPOT_X + kin.vx * t + 0.5 * spinCurveX * t * t;
    const py = SPOT_Y + kin.vy * t + 0.5 * GRAVITY_Y * t * t;
    previewPoints.push({ x: px, y: py });
  }

  return {
    valid: true,
    targetX,
    targetY,
    power,
    spinCurveX,
    previewPoints,
  };
}

export function launchPenaltyShot(
  state: PenaltyKickState,
  shot: ComputedShot,
  rng: () => number = Math.random,
): void {
  if (state.phase !== 'aiming' || !shot.valid) return;

  const kin = computeLaunchKinematics(shot);
  state.phase = 'in_flight';
  state.attempts += 1;
  state.flightElapsedSec = 0;
  state.resetTimerMs = 0;

  state.ball = {
    x: SPOT_X,
    y: SPOT_Y,
    z: 0,
    vx: kin.vx,
    vy: kin.vy,
    vz: kin.vz,
    spinCurveX: shot.spinCurveX,
    spinRollRad: 0,
    scale: 1,
  };

  // Spawn 6-8 grass/dust divot specks at penalty spot
  const count = 6 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    const ang = -Math.PI * (0.15 + rng() * 0.7);
    const speed = 40 + rng() * 85;
    state.turfDivots.push({
      x: SPOT_X + (rng() - 0.5) * 16,
      y: SPOT_Y + 6 + (rng() - 0.5) * 6,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      r: 2 + rng() * 2.5,
      color: i % 2 === 0 ? '#4d7c0f' : '#92400e',
      ageSec: 0,
      maxAgeSec: 0.4 + rng() * 0.25,
    });
  }

  // Keeper reads initial linear launch velocity (NOT late Magnus curve!)
  const predictedX = SPOT_X + kin.vx * kin.flightTime;
  const clampedTargetX = clamp(
    predictedX,
    KEEPER_CENTER_X - KEEPER_MAX_REACH_X,
    KEEPER_CENTER_X + KEEPER_MAX_REACH_X,
  );
  const clampedTargetY = clamp(shot.targetY, GOAL_TOP + 26, GOAL_BOTTOM - 22);
  const reactionBase = state.goalsScored >= 1 ? 0.13 : 0.16;

  state.keeper.reactionDelaySec = reactionBase + rng() * 0.03;
  state.keeper.targetX = clampedTargetX;
  state.keeper.targetY = clampedTargetY;
  state.keeper.diveProgress = 0;
  state.keeper.diveDir =
    Math.abs(clampedTargetX - state.keeper.x) < 12
      ? 0
      : clampedTargetX < state.keeper.x
        ? -1
        : 1;
  state.keeper.pose = 'idle';
}

function spawnVictoryConfetti(state: PenaltyKickState, rng: () => number): void {
  const colors = ['#facc15', '#ef4444', '#22c55e', '#38bdf8', '#f472b6', '#ffffff'];
  for (let i = 0; i < 42; i++) {
    state.confetti.push({
      x: GOAL_LEFT + rng() * (GOAL_RIGHT - GOAL_LEFT),
      y: GOAL_TOP + rng() * 35,
      vx: (rng() - 0.5) * 140,
      vy: -(60 + rng() * 140),
      w: 5 + rng() * 5,
      h: 4 + rng() * 4,
      color: colors[i % colors.length],
      angleRad: rng() * Math.PI * 2,
      spinRate: (rng() - 0.5) * 10,
    });
  }
}

export function stepPenaltySimulation(
  state: PenaltyKickState,
  dtSec: number,
  rng: () => number = Math.random,
): PenaltyEvent[] {
  const dt = clamp(dtSec, 0, 0.033);
  if (dt <= 0) return [];

  const events: PenaltyEvent[] = [];
  state.elapsedSec += dt;

  // Step net ripple damped oscillation
  if (state.netRipple.active) {
    state.netRipple.phase += dt * 18;
    state.netRipple.amp *= Math.pow(0.08, dt);
    if (state.netRipple.amp < 0.25) {
      state.netRipple.amp = 0;
      state.netRipple.active = false;
    }
  }

  // Step turf particles
  for (let i = state.turfDivots.length - 1; i >= 0; i--) {
    const p = state.turfDivots[i];
    p.ageSec += dt;
    if (p.ageSec >= p.maxAgeSec) {
      state.turfDivots.splice(i, 1);
      continue;
    }
    p.vy += 320 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  // Step victory confetti
  for (const c of state.confetti) {
    c.vy += 220 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.angleRad += c.spinRate * dt;
  }

  // Goalkeeper animation & AI
  const k = state.keeper;
  if (state.phase === 'aiming') {
    k.swayPhase += dt * 2.5;
    k.x = KEEPER_CENTER_X + Math.sin(k.swayPhase) * 34;
    k.y = KEEPER_BASE_Y + Math.abs(Math.sin(k.swayPhase * 2)) * -4;
    k.pose = 'idle';
  } else if (state.phase === 'in_flight') {
    state.flightElapsedSec += dt;
    if (state.flightElapsedSec >= k.reactionDelaySec) {
      k.pose = 'diving';
      k.diveProgress = Math.min(1, k.diveProgress + dt * 2.8);
      const diveLerpX = 1 - Math.exp(-4.6 * dt);
      const diveLerpY = 1 - Math.exp(-4.0 * dt);
      k.x += (k.targetX - k.x) * diveLerpX;
      k.y += (k.targetY - k.y) * diveLerpY;
    }
  }

  // Ball physics
  const b = state.ball;
  if (state.phase === 'in_flight') {
    b.z += b.vz * dt;
    b.vx += (b.spinCurveX + state.windX) * dt;
    b.x += b.vx * dt;
    b.vy += GRAVITY_Y * dt;
    b.y += b.vy * dt;
    b.spinRollRad += (b.spinCurveX * 0.04 + b.vz * 6) * dt;
    b.scale = clamp(1.0 - b.z * 0.48, 0.45, 1.0);

    if (b.z >= 1.0) {
      b.z = 1.0;
      const hitLeftPost =
        Math.abs(b.x - GOAL_LEFT) <= POST_RADIUS + 7 &&
        b.y >= GOAL_TOP - 8 &&
        b.y <= GOAL_BOTTOM;
      const hitRightPost =
        Math.abs(b.x - GOAL_RIGHT) <= POST_RADIUS + 7 &&
        b.y >= GOAL_TOP - 8 &&
        b.y <= GOAL_BOTTOM;
      const hitCrossbar =
        Math.abs(b.y - GOAL_TOP) <= POST_RADIUS + 7 &&
        b.x >= GOAL_LEFT &&
        b.x <= GOAL_RIGHT;

      const inGoalBounds =
        b.x >= GOAL_LEFT + 6 &&
        b.x <= GOAL_RIGHT - 6 &&
        b.y >= GOAL_TOP + 6 &&
        b.y <= GOAL_BOTTOM + 4;

      const keeperNormDist =
        Math.pow((b.x - k.x) / 38, 2) + Math.pow((b.y - k.y) / 28, 2);

      if (hitLeftPost || hitRightPost || hitCrossbar) {
        if (hitCrossbar) {
          b.vy = Math.abs(b.vy) * 0.6 + 85;
          b.vx *= 0.65;
        } else {
          b.vx = -b.vx * 0.65 + (hitLeftPost ? -80 : 80);
          b.vy *= 0.7;
        }
        b.vz = -0.35;
        state.phase = 'post_rebound';
        state.resetTimerMs = RESET_DELAY_MS;
        events.push({ type: 'woodwork_hit', x: b.x, y: b.y });
      } else if (inGoalBounds && keeperNormDist <= 1) {
        k.pose = 'caught';
        b.vx = (b.x < k.x ? -1 : 1) * 110;
        b.vy = -55;
        b.vz = -0.3;
        state.phase = 'saved_reset';
        state.resetTimerMs = RESET_DELAY_MS;
        events.push({ type: 'shot_saved', x: b.x, y: b.y });
      } else if (inGoalBounds) {
        k.pose = 'beaten';
        state.netRipple = {
          active: true,
          x: b.x,
          y: b.y,
          amp: 14,
          phase: 0,
        };
        state.goalsScored += 1;
        state.phase = 'goal_celebration';
        state.resetTimerMs = RESET_DELAY_MS;
        const isTopCorner =
          b.y <= GOAL_TOP + 42 &&
          (b.x <= GOAL_LEFT + 64 || b.x >= GOAL_RIGHT - 64);
        events.push({
          type: 'goal_scored',
          goalsScored: state.goalsScored,
          isTopCorner,
        });
        if (state.goalsScored >= TARGET_GOALS) {
          state.completed = true;
          spawnVictoryConfetti(state, rng);
          events.push({ type: 'match_won' });
        }
      } else {
        state.phase = 'saved_reset';
        state.resetTimerMs = RESET_DELAY_MS;
        events.push({ type: 'shot_missed', overBar: b.y < GOAL_TOP });
      }
    }
  } else if (
    state.phase === 'post_rebound' ||
    state.phase === 'saved_reset' ||
    state.phase === 'goal_celebration'
  ) {
    // Damped aftermath ball movement
    if (state.phase === 'goal_celebration') {
      b.z = Math.min(1.16, b.z + dt * 0.45);
      b.vx *= Math.pow(0.1, dt);
      b.vy += 260 * dt;
      b.y = Math.min(GOAL_BOTTOM - 6, b.y + b.vy * dt);
      b.x += b.vx * dt;
    } else {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 260 * dt;
      b.z = Math.max(0.4, b.z + b.vz * dt);
    }

    if (!state.completed) {
      state.resetTimerMs -= dt * 1000;
      if (state.resetTimerMs <= 0) {
        state.phase = 'aiming';
        state.ball = makeIdleBall();
        state.keeper = makeIdleKeeper(state.keeper.swayPhase);
        state.flightElapsedSec = 0;
      }
    }
  }

  return events;
}
