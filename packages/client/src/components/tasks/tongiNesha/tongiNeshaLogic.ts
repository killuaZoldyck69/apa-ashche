export type NeshaMode = 'dandy' | 'ganja' | 'yaba' | 'phensedyl';
export type GanjaStage = 'crush' | 'roll' | 'light';
export type PhensedylStage = 'twist_cap' | 'chug';

export const NESHA_MODES: readonly NeshaMode[] = [
  'dandy',
  'ganja',
  'yaba',
  'phensedyl',
] as const;

export const SCENE_W = 520;
export const SCENE_H = 330;

// Dandy constants
export const DANDY_TARGET_PUFFS = 3;
export const DANDY_INHALE_RATE = 0.88;
export const DANDY_SWEET_MIN = 0.62;
export const DANDY_SWEET_MAX = 0.96;
export const DANDY_OVER_INHALE = 1.05;
export const DANDY_REFILL_MS = 380;
export const DANDY_COUGH_MS = 700;

// Ganja constants
export const NEWSPAPER_RECT = { x: 95, y: 95, w: 330, h: 160 } as const;
export const ROLL_STRIP_RECT = { x: 110, y: 125, w: 300, h: 110 } as const;
export const TARGET_CRUSH_PX = 420;
export const TARGET_ROLL_PX = 360;
export const GANJA_LIGHT_DURATION_SEC = 1.4;

// Yaba constants
export const FOIL_MIN_X = 90;
export const FOIL_MAX_X = 430;
export const FOIL_Y = 185;
export const PILL_MIN_X = 110;
export const PILL_MAX_X = 410;
export const YABA_ALIGN_RADIUS_PX = 34;
export const YABA_DECAY_RADIUS_PX = 48;
export const YABA_VAPOR_DURATION_SEC = 3.4;
export const YABA_DECAY_PER_SEC = 0.08;
export const YABA_KEY_SPEED_PX_S = 240;

// Phensedyl constants
export const CAP_CENTER_X = 260;
export const CAP_CENTER_Y = 118;
export const CAP_TARGET_DEG = 380;
export const PHENSY_MAX_TILT_DEG = 72;
export const PHENSY_SWEET_MIN_DEG = 30;
export const PHENSY_SWEET_MAX_DEG = 54;
export const PHENSY_OVER_TILT_DEG = 58;
export const PHENSY_TILT_ACCEL_DEG_S2 = 165;
export const PHENSY_TILT_RETURN_DEG_S2 = 220;
export const PHENSY_GULP_DURATION_SEC = 3.2;
export const PHENSY_GAG_MS = 450;

export interface VaporParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  age: number;
  life: number;
  color: string;
}

export interface SmokeRing {
  x: number;
  y: number;
  vy: number;
  radius: number;
  age: number;
  life: number;
}

export interface HerbClump {
  id: number;
  kind: 'herb' | 'twig';
  x: number;
  y: number;
  radius: number;
  angle: number;
}

export interface TrailMark {
  x: number;
  age: number;
}

export interface NeshaInput {
  /** Pointer button or Space held down */
  holding?: boolean;
  /** Pointer position inside logical 520x330 canvas */
  pointerX?: number;
  pointerY?: number;
  /** Incremental pointer movement since last step */
  dragDx?: number;
  dragDy?: number;
  dragDistPx?: number;
  /** True while pointer is hovering over canvas (for yaba lighter) */
  pointerActive?: boolean;
  /** Keyboard left/right fallback (-1, 0, 1) for yaba */
  arrowDir?: -1 | 0 | 1;
  /** Incremental circular twist angle in degrees around cap center for phensedyl */
  capDeltaDeg?: number;
}

export type NeshaEvent =
  | { type: 'dandy_puff'; puffsDone: number }
  | { type: 'dandy_early' }
  | { type: 'dandy_cough' }
  | { type: 'ganja_scrub' }
  | { type: 'ganja_stage'; stage: GanjaStage }
  | { type: 'lighter_flick' }
  | { type: 'yaba_sizzle'; active: boolean }
  | { type: 'cap_click' }
  | { type: 'cap_pop' }
  | { type: 'syrup_glug' }
  | { type: 'phensedyl_gag' }
  | { type: 'completed' };

export interface DandyState {
  bagInflation: number;
  fumeDensity: number;
  inhaleGauge: number;
  puffsDone: number;
  refillMs: number;
}

export interface GanjaState {
  stage: GanjaStage;
  clumps: HerbClump[];
  crushTravelPx: number;
  crushProgress: number;
  rollTravelPx: number;
  rollProgress: number;
  lightProgress: number;
  smokeRings: SmokeRing[];
  scrubEmitTimerSec: number;
  ringEmitTimerSec: number;
}

export interface YabaState {
  pillX: number;
  pillVx: number;
  turnTimerSec: number;
  lighterX: number;
  flameActive: boolean;
  isAligned: boolean;
  vaporProgress: number;
  burntTrail: TrailMark[];
  trailEmitTimerSec: number;
}

export interface PhensedylState {
  stage: PhensedylStage;
  capAngleVisualDeg: number;
  capAngleTotalDeg: number;
  capClickAccumDeg: number;
  capPopX: number;
  capPopY: number;
  capPopVx: number;
  capPopVy: number;
  capPopRot: number;
  capPopped: boolean;
  tiltDeg: number;
  tiltVel: number;
  gulpProgress: number;
  gagMs: number;
  glugEmitTimerSec: number;
}

export interface NeshaState {
  mode: NeshaMode;
  elapsedSec: number;
  dizzyIntensity: number;
  coughingMs: number;
  prevHolding: boolean;
  completed: boolean;
  particles: VaporParticle[];
  dandy: DandyState;
  ganja: GanjaState;
  yaba: YabaState;
  phensedyl: PhensedylState;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function pickRandomNeshaMode(
  lastMode?: NeshaMode | null,
  rng: () => number = Math.random,
): NeshaMode {
  const pool = lastMode
    ? NESHA_MODES.filter((m) => m !== lastMode)
    : NESHA_MODES;
  const idx = clamp(Math.floor(rng() * pool.length), 0, pool.length - 1);
  return pool[idx] ?? 'dandy';
}

function createInitialClumps(rng: () => number): HerbClump[] {
  const clumps: HerbClump[] = [];
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    clumps.push({
      id: i,
      kind: 'herb',
      x: 175 + col * 80 + (rng() - 0.5) * 26,
      y: 148 + row * 50 + (rng() - 0.5) * 18,
      radius: 17 + rng() * 5,
      angle: rng() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 3; i++) {
    clumps.push({
      id: 6 + i,
      kind: 'twig',
      x: 195 + i * 65 + (rng() - 0.5) * 22,
      y: 172 + (rng() - 0.5) * 44,
      radius: 13 + rng() * 4,
      angle: (rng() - 0.5) * Math.PI,
    });
  }
  return clumps;
}

export function createInitialNeshaState(
  mode: NeshaMode,
  rng: () => number = Math.random,
): NeshaState {
  const dir = rng() < 0.5 ? 1 : -1;
  const startSpeed = 58 + rng() * 28;
  return {
    mode,
    elapsedSec: 0,
    dizzyIntensity: 0,
    coughingMs: 0,
    prevHolding: false,
    completed: false,
    particles: [],
    dandy: {
      bagInflation: 1,
      fumeDensity: 0.85,
      inhaleGauge: 0,
      puffsDone: 0,
      refillMs: 0,
    },
    ganja: {
      stage: 'crush',
      clumps: createInitialClumps(rng),
      crushTravelPx: 0,
      crushProgress: 0,
      rollTravelPx: 0,
      rollProgress: 0,
      lightProgress: 0,
      smokeRings: [],
      scrubEmitTimerSec: 0,
      ringEmitTimerSec: 0,
    },
    yaba: {
      pillX: 260,
      pillVx: dir * startSpeed,
      turnTimerSec: 1.1 + rng() * 1.1,
      lighterX: 260,
      flameActive: false,
      isAligned: false,
      vaporProgress: 0,
      burntTrail: [],
      trailEmitTimerSec: 0,
    },
    phensedyl: {
      stage: 'twist_cap',
      capAngleVisualDeg: 0,
      capAngleTotalDeg: 0,
      capClickAccumDeg: 0,
      capPopX: CAP_CENTER_X,
      capPopY: CAP_CENTER_Y,
      capPopVx: 0,
      capPopVy: 0,
      capPopRot: 0,
      capPopped: false,
      tiltDeg: 0,
      tiltVel: 0,
      gulpProgress: 0,
      gagMs: 0,
      glugEmitTimerSec: 0,
    },
  };
}

function pointInRect(
  x: number,
  y: number,
  rect: { x: number; y: number; w: number; h: number },
  pad = 0,
): boolean {
  return (
    x >= rect.x - pad &&
    x <= rect.x + rect.w + pad &&
    y >= rect.y - pad &&
    y <= rect.y + rect.h + pad
  );
}

function updateParticles(
  particles: VaporParticle[],
  dtSec: number,
): VaporParticle[] {
  const next: VaporParticle[] = [];
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const age = p.age + dtSec;
    if (age >= p.life) continue;
    next.push({
      ...p,
      age,
      x: p.x + p.vx * dtSec,
      y: p.y + p.vy * dtSec,
      radius: p.radius + dtSec * 8,
    });
  }
  return next.length > 90 ? next.slice(next.length - 90) : next;
}

function updateSmokeRings(rings: SmokeRing[], dtSec: number): SmokeRing[] {
  const next: SmokeRing[] = [];
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    const age = r.age + dtSec;
    if (age >= r.life) continue;
    next.push({
      ...r,
      age,
      y: r.y + r.vy * dtSec,
      radius: r.radius + dtSec * 16,
    });
  }
  return next.length > 24 ? next.slice(next.length - 24) : next;
}

function pushParticle(
  particles: VaporParticle[],
  p: Omit<VaporParticle, 'age'>,
): void {
  particles.push({ ...p, age: 0 });
}

export function stepNeshaSimulation(
  prev: NeshaState,
  rawDtSec: number,
  input: NeshaInput,
  rng: () => number = Math.random,
): { state: NeshaState; events: NeshaEvent[] } {
  const dtSec = clamp(rawDtSec, 0, 0.05);
  const events: NeshaEvent[] = [];
  const holding = Boolean(input.holding);
  const justPressed = holding && !prev.prevHolding;
  const justReleased = !holding && prev.prevHolding;

  const particles = updateParticles(prev.particles, dtSec);
  const state: NeshaState = {
    ...prev,
    elapsedSec: prev.elapsedSec + dtSec,
    coughingMs: Math.max(0, prev.coughingMs - dtSec * 1000),
    prevHolding: holding,
    particles,
    dandy: { ...prev.dandy },
    ganja: {
      ...prev.ganja,
      clumps: prev.ganja.clumps.map((c) => ({ ...c })),
      smokeRings: updateSmokeRings(prev.ganja.smokeRings, dtSec),
    },
    yaba: {
      ...prev.yaba,
      burntTrail: prev.yaba.burntTrail
        .map((t) => ({ x: t.x, age: t.age + dtSec }))
        .filter((t) => t.age < 2.6),
    },
    phensedyl: { ...prev.phensedyl },
  };

  if (state.completed) {
    // Keep soft victory wisps drifting even after completion
    if (rng() < dtSec * 8) {
      pushParticle(state.particles, {
        x: 260 + (rng() - 0.5) * 90,
        y: 170,
        vx: (rng() - 0.5) * 18,
        vy: -28 - rng() * 20,
        radius: 5 + rng() * 5,
        alpha: 0.38,
        life: 1.5,
        color: '#e5e7eb',
      });
    }
    return { state, events };
  }

  switch (state.mode) {
    case 'dandy': {
      const d = state.dandy;
      if (d.refillMs > 0) {
        d.refillMs = Math.max(0, d.refillMs - dtSec * 1000);
        d.bagInflation = clamp(1 - d.refillMs / DANDY_REFILL_MS, 0.25, 1);
      }

      if (state.coughingMs <= 0 && d.refillMs <= 0) {
        if (holding) {
          d.inhaleGauge = Math.min(1.25, d.inhaleGauge + DANDY_INHALE_RATE * dtSec);
          d.bagInflation = Math.max(0.25, 1 - Math.min(1, d.inhaleGauge) * 0.75);

          if (rng() < dtSec * 16) {
            pushParticle(state.particles, {
              x: 260 + (rng() - 0.5) * 52,
              y: 158 + (rng() - 0.5) * 16,
              vx: (rng() - 0.5) * 20,
              vy: -42 - rng() * 30,
              radius: 4 + rng() * 5,
              alpha: 0.48,
              life: 0.85,
              color: d.inhaleGauge >= DANDY_SWEET_MIN ? '#bef264' : '#fde047',
            });
          }

          if (d.inhaleGauge > DANDY_OVER_INHALE) {
            state.coughingMs = DANDY_COUGH_MS;
            d.inhaleGauge = 0;
            d.bagInflation = 1;
            events.push({ type: 'dandy_cough' });
            for (let i = 0; i < 6; i++) {
              pushParticle(state.particles, {
                x: 260 + (rng() - 0.5) * 40,
                y: 120,
                vx: (rng() - 0.5) * 90,
                vy: -30 - rng() * 45,
                radius: 5 + rng() * 4,
                alpha: 0.6,
                life: 0.7,
                color: '#cbd5e1',
              });
            }
          }
        } else if (justReleased) {
          if (
            d.inhaleGauge >= DANDY_SWEET_MIN &&
            d.inhaleGauge <= DANDY_SWEET_MAX
          ) {
            d.puffsDone += 1;
            state.dizzyIntensity = clamp(state.dizzyIntensity + 0.32, 0, 1);
            d.refillMs = DANDY_REFILL_MS;
            d.inhaleGauge = 0;
            events.push({ type: 'dandy_puff', puffsDone: d.puffsDone });

            for (let i = 0; i < 7; i++) {
              pushParticle(state.particles, {
                x: 260 + (rng() - 0.5) * 58,
                y: 125 + (rng() - 0.5) * 18,
                vx: (rng() - 0.5) * 50,
                vy: -38 - rng() * 34,
                radius: 5 + rng() * 4,
                alpha: 0.55,
                life: 1.0,
                color: '#a3e635',
              });
            }

            if (d.puffsDone >= DANDY_TARGET_PUFFS) {
              state.completed = true;
              state.dizzyIntensity = 1;
              events.push({ type: 'completed' });
            }
          } else {
            if (d.inhaleGauge > 0.08 && d.inhaleGauge < DANDY_SWEET_MIN) {
              events.push({ type: 'dandy_early' });
            }
            d.inhaleGauge = 0;
            d.bagInflation = 1;
          }
        } else if (d.inhaleGauge > 0) {
          d.inhaleGauge = 0;
          d.bagInflation = 1;
        }
      }
      break;
    }

    case 'ganja': {
      const g = state.ganja;
      g.scrubEmitTimerSec = Math.max(0, g.scrubEmitTimerSec - dtSec);

      if (g.stage === 'crush') {
        const px = input.pointerX ?? 260;
        const py = input.pointerY ?? 175;
        const dist = input.dragDistPx ?? 0;
        if (holding && dist > 0.1 && pointInRect(px, py, NEWSPAPER_RECT, 28)) {
          g.crushTravelPx = Math.min(TARGET_CRUSH_PX, g.crushTravelPx + dist);
          g.crushProgress = clamp(g.crushTravelPx / TARGET_CRUSH_PX, 0, 1);

          // Scatter and break down clumps smoothly as progress rises
          const shrink = 1 - g.crushProgress * 0.65;
          for (const c of g.clumps) {
            if (Math.hypot(c.x - px, c.y - py) < 58) {
              c.radius = Math.max(c.kind === 'twig' ? 5 : 6, c.radius * (0.985));
              c.angle += (rng() - 0.5) * 0.25;
            } else {
              c.radius = Math.max(c.kind === 'twig' ? 5 : 6, Math.min(c.radius, 22 * shrink + 4));
            }
          }

          if (rng() < 0.7) {
            pushParticle(state.particles, {
              x: px + (rng() - 0.5) * 28,
              y: py + (rng() - 0.5) * 18,
              vx: (rng() - 0.5) * 55,
              vy: -15 - rng() * 30,
              radius: 2 + rng() * 2.5,
              alpha: 0.85,
              life: 0.45,
              color: rng() < 0.3 ? '#92400e' : '#4d7c0f',
            });
          }

          if (g.scrubEmitTimerSec <= 0) {
            g.scrubEmitTimerSec = 0.12;
            events.push({ type: 'ganja_scrub' });
          }

          if (g.crushProgress >= 1) {
            g.stage = 'roll';
            state.dizzyIntensity = Math.max(state.dizzyIntensity, 0.2);
            events.push({ type: 'ganja_stage', stage: 'roll' });
          }
        }
      } else if (g.stage === 'roll') {
        const px = input.pointerX ?? 260;
        const py = input.pointerY ?? 180;
        const dx = input.dragDx ?? 0;
        const dy = input.dragDy ?? 0;
        const strokeAmt = Math.abs(dx) + Math.max(0, -dy);
        if (holding && strokeAmt > 0.1 && pointInRect(px, py, ROLL_STRIP_RECT, 36)) {
          g.rollTravelPx = Math.min(TARGET_ROLL_PX, g.rollTravelPx + strokeAmt);
          g.rollProgress = clamp(g.rollTravelPx / TARGET_ROLL_PX, 0, 1);
          state.dizzyIntensity = Math.max(
            state.dizzyIntensity,
            0.2 + g.rollProgress * 0.3,
          );

          if (g.scrubEmitTimerSec <= 0) {
            g.scrubEmitTimerSec = 0.12;
            events.push({ type: 'ganja_scrub' });
          }

          if (g.rollProgress >= 1) {
            g.stage = 'light';
            events.push({ type: 'ganja_stage', stage: 'light' });
          }
        }
      } else if (g.stage === 'light') {
        g.ringEmitTimerSec = Math.max(0, g.ringEmitTimerSec - dtSec);
        if (justPressed) {
          events.push({ type: 'lighter_flick' });
        }
        if (holding) {
          g.lightProgress = Math.min(
            1,
            g.lightProgress + dtSec / GANJA_LIGHT_DURATION_SEC,
          );
          state.dizzyIntensity = clamp(0.5 + g.lightProgress * 0.5, 0, 1);

          if (rng() < dtSec * 18) {
            pushParticle(state.particles, {
              x: 342 + (rng() - 0.5) * 14,
              y: 162,
              vx: (rng() - 0.5) * 18,
              vy: -40 - rng() * 28,
              radius: 3 + rng() * 4,
              alpha: 0.72,
              life: 0.85,
              color: rng() < 0.35 ? '#fb923c' : '#e2e8f0',
            });
          }

          if (g.ringEmitTimerSec <= 0 && g.lightProgress > 0.2) {
            g.ringEmitTimerSec = 0.34;
            g.smokeRings.push({
              x: 346 + (rng() - 0.5) * 10,
              y: 148,
              vy: -42 - rng() * 14,
              radius: 6,
              age: 0,
              life: 1.45,
            });
          }

          if (g.lightProgress >= 1) {
            state.completed = true;
            state.dizzyIntensity = 1;
            events.push({ type: 'completed' });
          }
        } else {
          // Gentle fade if released early, no harsh reset
          g.lightProgress = Math.max(0, g.lightProgress - dtSec * 0.1);
        }
      }
      break;
    }

    case 'yaba': {
      const y = state.yaba;
      y.trailEmitTimerSec = Math.max(0, y.trailEmitTimerSec - dtSec);

      // Move pill unpredictably along foil
      y.turnTimerSec -= dtSec;
      if (y.turnTimerSec <= 0) {
        y.turnTimerSec = 0.8 + rng() * 1.2;
        const speed = 55 + rng() * 40;
        const nextDir = rng() < 0.5 ? -1 : 1;
        y.pillVx = nextDir * speed;
      }

      y.pillX += y.pillVx * dtSec;
      if (y.pillX <= PILL_MIN_X) {
        y.pillX = PILL_MIN_X;
        y.pillVx = Math.abs(y.pillVx) || 70;
      } else if (y.pillX >= PILL_MAX_X) {
        y.pillX = PILL_MAX_X;
        y.pillVx = -(Math.abs(y.pillVx) || 70);
      }

      if (y.trailEmitTimerSec <= 0) {
        y.trailEmitTimerSec = 0.08;
        y.burntTrail.push({ x: y.pillX, age: 0 });
      }

      // Move lighter via pointer or arrow keys
      const arrowDir = input.arrowDir ?? 0;
      if (arrowDir !== 0) {
        y.lighterX = clamp(
          y.lighterX + arrowDir * YABA_KEY_SPEED_PX_S * dtSec,
          FOIL_MIN_X,
          FOIL_MAX_X,
        );
      } else if (typeof input.pointerX === 'number' && (input.pointerActive || holding)) {
        y.lighterX = clamp(input.pointerX, FOIL_MIN_X, FOIL_MAX_X);
      }

      const prevAligned = y.isAligned;
      y.flameActive = Boolean(holding || input.pointerActive || arrowDir !== 0);
      const dist = Math.abs(y.lighterX - y.pillX);

      if (y.flameActive && dist <= YABA_ALIGN_RADIUS_PX) {
        y.isAligned = true;
        y.vaporProgress = Math.min(
          1,
          y.vaporProgress + dtSec / YABA_VAPOR_DURATION_SEC,
        );
        state.dizzyIntensity = clamp(y.vaporProgress * 0.95, 0, 1);

        if (rng() < dtSec * 22) {
          // Vapor curling toward straw tip around (pillX + 36, 98)
          pushParticle(state.particles, {
            x: y.pillX + (rng() - 0.5) * 10,
            y: FOIL_Y - 12,
            vx: 26 + (rng() - 0.5) * 16,
            vy: -76 - rng() * 24,
            radius: 3.5 + rng() * 3.5,
            alpha: 0.65,
            life: 0.85,
            color: rng() < 0.35 ? '#fda4af' : '#f1f5f9',
          });
        }

        if (y.vaporProgress >= 1) {
          state.completed = true;
          state.dizzyIntensity = 1;
          events.push({ type: 'yaba_sizzle', active: false });
          events.push({ type: 'completed' });
          break;
        }
      } else {
        y.isAligned = false;
        if (!y.flameActive || dist > YABA_DECAY_RADIUS_PX) {
          y.vaporProgress = Math.max(0, y.vaporProgress - YABA_DECAY_PER_SEC * dtSec);
        }
        if (y.flameActive && rng() < dtSec * 8) {
          pushParticle(state.particles, {
            x: y.lighterX + (rng() - 0.5) * 8,
            y: FOIL_Y - 10,
            vx: (rng() - 0.5) * 28,
            vy: -30 - rng() * 20,
            radius: 3 + rng() * 2,
            alpha: 0.3,
            life: 0.65,
            color: '#94a3b8',
          });
        }
      }

      if (y.isAligned !== prevAligned) {
        events.push({ type: 'yaba_sizzle', active: y.isAligned });
      }
      break;
    }

    case 'phensedyl': {
      const p = state.phensedyl;
      p.gagMs = Math.max(0, p.gagMs - dtSec * 1000);
      p.glugEmitTimerSec = Math.max(0, p.glugEmitTimerSec - dtSec);

      if (p.stage === 'twist_cap') {
        const degFromCircle = Math.abs(input.capDeltaDeg ?? 0);
        const flickPx = holding ? Math.abs(input.dragDx ?? 0) : 0;
        const deltaDeg = degFromCircle > 0 ? degFromCircle : flickPx * 1.45;
        if (deltaDeg > 0.1) {
          p.capAngleVisualDeg += input.capDeltaDeg
            ? input.capDeltaDeg
            : (input.dragDx ?? 0) * 1.45;
          p.capAngleTotalDeg += deltaDeg;
          p.capClickAccumDeg += deltaDeg;

          if (p.capClickAccumDeg >= 45) {
            p.capClickAccumDeg %= 45;
            events.push({ type: 'cap_click' });
          }

          if (p.capAngleTotalDeg >= CAP_TARGET_DEG) {
            p.stage = 'chug';
            p.capPopped = true;
            p.capPopVx = 120;
            p.capPopVy = -195;
            state.dizzyIntensity = Math.max(state.dizzyIntensity, 0.2);
            events.push({ type: 'cap_pop' });
          }
        }
      } else if (p.stage === 'chug') {
        // Animate popped cap flying away
        if (p.capPopped) {
          p.capPopX += p.capPopVx * dtSec;
          p.capPopY += p.capPopVy * dtSec;
          p.capPopVy += 520 * dtSec;
          p.capPopRot += 7 * dtSec;
        }

        if (p.gagMs > 0) {
          // Ease bottle back toward safe zone during gag cough
          p.tiltVel = -110;
          p.tiltDeg = clamp(p.tiltDeg + p.tiltVel * dtSec, 0, PHENSY_MAX_TILT_DEG);
        } else {
          const accel = holding
            ? PHENSY_TILT_ACCEL_DEG_S2
            : -PHENSY_TILT_RETURN_DEG_S2;
          // Mild viscous damping so feathering inside the sweet spot feels steady & controllable
          p.tiltVel = clamp(
            p.tiltVel * Math.exp(-3.4 * dtSec) + accel * dtSec,
            -95,
            78,
          );
          p.tiltDeg = p.tiltDeg + p.tiltVel * dtSec;
          if (p.tiltDeg <= 0) {
            p.tiltDeg = 0;
            p.tiltVel = 0;
          } else if (p.tiltDeg >= PHENSY_MAX_TILT_DEG) {
            p.tiltDeg = PHENSY_MAX_TILT_DEG;
            p.tiltVel = 0;
          }

          if (p.tiltDeg > PHENSY_OVER_TILT_DEG) {
            p.gagMs = PHENSY_GAG_MS;
            state.coughingMs = PHENSY_GAG_MS;
            p.tiltVel = -120;
            p.tiltDeg = Math.min(p.tiltDeg, 50);
            events.push({ type: 'phensedyl_gag' });
            for (let i = 0; i < 8; i++) {
              pushParticle(state.particles, {
                x: 285 + (rng() - 0.5) * 20,
                y: 190,
                vx: 40 + rng() * 60,
                vy: -25 + rng() * 80,
                radius: 3 + rng() * 3.5,
                alpha: 0.9,
                life: 0.55,
                color: '#7f1d1d',
              });
            }
          } else if (
            p.tiltDeg >= PHENSY_SWEET_MIN_DEG &&
            p.tiltDeg <= PHENSY_SWEET_MAX_DEG
          ) {
            p.gulpProgress = Math.min(
              1,
              p.gulpProgress + dtSec / PHENSY_GULP_DURATION_SEC,
            );
            state.dizzyIntensity = clamp(0.2 + p.gulpProgress * 0.8, 0, 1);

            if (p.glugEmitTimerSec <= 0) {
              p.glugEmitTimerSec = 0.24;
              events.push({ type: 'syrup_glug' });
            }

            if (rng() < dtSec * 14) {
              pushParticle(state.particles, {
                x: 298 + (rng() - 0.5) * 8,
                y: 168 + (rng() - 0.5) * 10,
                vx: 22 + rng() * 14,
                vy: 85 + rng() * 45,
                radius: 2.5 + rng() * 2.5,
                alpha: 0.85,
                life: 0.5,
                color: '#991b1b',
              });
            }

            if (p.gulpProgress >= 1) {
              state.completed = true;
              state.dizzyIntensity = 1;
              events.push({ type: 'completed' });
            }
          }
        }
      }
      break;
    }
  }

  return { state, events };
}
