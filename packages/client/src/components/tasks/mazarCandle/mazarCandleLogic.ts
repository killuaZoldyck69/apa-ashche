export const SCENE_W = 520;
export const SCENE_H = 330;

export const MATCHBOX_RECT = {
  x: 26,
  y: 222,
  w: 148,
  h: 80,
} as const;

export const STRIKE_STRIP_RECT = {
  x: 34,
  y: 218,
  w: 132,
  h: 24,
} as const;

export const MATCH_SPAWN = {
  x: 112,
  y: 282,
} as const;

export const STRIKE_MIN_SPEED_PX_S = 285;
export const STRIKE_MIN_TRAVEL_PX = 34;

export const SAFE_CARRY_SPEED_PX_S = 265;
export const BLOWOUT_DANGER_SPEED_PX_S = 300;
export const INSTANT_WHIP_SPEED_PX_S = 740;

export const WICK_IGNITE_RADIUS_PX = 25;
export const WICK_IGNITE_DURATION_SEC = 0.28;
export const MATCH_BURN_DURATION_SEC = 12.5;

export const BLOWOUT_RELOAD_MS = 580;
export const BURNOUT_RELOAD_MS = 650;

export type MatchStatus =
  | 'ready_in_box'
  | 'unlit_held'
  | 'lit_held'
  | 'blown_out'
  | 'burned_out';

export interface MazarCandle {
  id: string;
  baseX: number;
  baseY: number;
  wickX: number;
  wickY: number;
  bodyW: number;
  bodyH: number;
  color: string;
  lit: boolean;
  igniteHeat: number;
  flamePhase: number;
}

export interface FlameSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
}

export interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
}

export interface MazarState {
  candles: MazarCandle[];
  matchStatus: MatchStatus;
  tipX: number;
  tipY: number;
  vx: number;
  vy: number;
  strikeTravelPx: number;
  wasOnStrip: boolean;
  strikePeakSpeed: number;
  burnLife: number;
  blowoutStress: number;
  flameTiltRad: number;
  flameLengthScale: number;
  reloadingMs: number;
  matchesUsed: number;
  windPhase: number;
  activeWindGustX: number;
  sparks: FlameSpark[];
  smokePuffs: SmokePuff[];
  completed: boolean;
}

export type MazarEvent =
  | { type: 'match_ignited' }
  | { type: 'weak_scrape' }
  | { type: 'flame_blown_out'; dropped: boolean }
  | { type: 'match_burned_out' }
  | { type: 'candle_lit'; litCount: number; candleId: string }
  | { type: 'all_candles_lit' };

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

export function createInitialMazarState(): MazarState {
  return {
    candles: [
      {
        id: 'candle_left',
        baseX: 236,
        baseY: 268,
        wickX: 236,
        wickY: 178,
        bodyW: 34,
        bodyH: 80,
        color: '#f7eed7',
        lit: false,
        igniteHeat: 0,
        flamePhase: 0.4,
      },
      {
        id: 'candle_center',
        baseX: 338,
        baseY: 262,
        wickX: 338,
        wickY: 128,
        bodyW: 38,
        bodyH: 124,
        color: '#b83227',
        lit: false,
        igniteHeat: 0,
        flamePhase: 1.9,
      },
      {
        id: 'candle_right',
        baseX: 438,
        baseY: 272,
        wickX: 438,
        wickY: 186,
        bodyW: 44,
        bodyH: 76,
        color: '#c96b3b',
        lit: false,
        igniteHeat: 0,
        flamePhase: 3.1,
      },
    ],
    matchStatus: 'ready_in_box',
    tipX: MATCH_SPAWN.x,
    tipY: MATCH_SPAWN.y,
    vx: 0,
    vy: 0,
    strikeTravelPx: 0,
    wasOnStrip: false,
    strikePeakSpeed: 0,
    burnLife: 1.0,
    blowoutStress: 0,
    flameTiltRad: 0,
    flameLengthScale: 1.0,
    reloadingMs: 0,
    matchesUsed: 0,
    windPhase: 0,
    activeWindGustX: 0,
    sparks: [],
    smokePuffs: [],
    completed: false,
  };
}

export function beginMatchGrab(
  state: MazarState,
  px: number,
  py: number,
): boolean {
  if (state.completed || state.matchStatus !== 'ready_in_box') return false;

  const pad = 28;
  const nearBox =
    px >= MATCHBOX_RECT.x - pad &&
    px <= MATCHBOX_RECT.x + MATCHBOX_RECT.w + pad &&
    py >= MATCHBOX_RECT.y - pad &&
    py <= MATCHBOX_RECT.y + MATCHBOX_RECT.h + pad;

  if (!nearBox) return false;

  state.matchStatus = 'unlit_held';
  state.tipX = clamp(px, 16, SCENE_W - 16);
  state.tipY = clamp(py, 16, SCENE_H - 16);
  state.vx = 0;
  state.vy = 0;
  state.strikeTravelPx = 0;
  state.wasOnStrip = false;
  state.strikePeakSpeed = 0;
  state.blowoutStress = 0;
  state.matchesUsed += 1;
  return true;
}

function isInsideStrikeStrip(x: number, y: number): boolean {
  const pad = 4;
  return (
    x >= STRIKE_STRIP_RECT.x - pad &&
    x <= STRIKE_STRIP_RECT.x + STRIKE_STRIP_RECT.w + pad &&
    y >= STRIKE_STRIP_RECT.y - pad &&
    y <= STRIKE_STRIP_RECT.y + STRIKE_STRIP_RECT.h + pad
  );
}

function spawnSpark(
  state: MazarState,
  x: number,
  y: number,
  count: number,
  speedScale: number,
  rng: () => number,
): void {
  const palette = ['#fffbe0', '#ffd13b', '#ff6a00'];
  for (let i = 0; i < count; i++) {
    if (state.sparks.length > 64) break;
    const angle = -Math.PI * 0.1 - rng() * Math.PI * 0.8;
    const spd = (45 + rng() * 140) * speedScale;
    state.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 15,
      age: 0,
      life: 0.18 + rng() * 0.28,
      color: palette[Math.floor(rng() * palette.length)],
    });
  }
}

function spawnSmoke(
  state: MazarState,
  x: number,
  y: number,
  count: number,
  rng: () => number,
): void {
  for (let i = 0; i < count; i++) {
    if (state.smokePuffs.length > 40) break;
    state.smokePuffs.push({
      x: x + (rng() - 0.5) * 6,
      y: y - rng() * 4,
      vx: (rng() - 0.5) * 18 + state.activeWindGustX * 0.12,
      vy: -32 - rng() * 24,
      r: 4 + rng() * 4,
      age: 0,
      life: 0.85 + rng() * 0.55,
    });
  }
}

export function stepMazarSimulation(
  state: MazarState,
  dtSec: number,
  pointer: { active: boolean; x: number; y: number },
  rng: () => number = Math.random,
): MazarEvent[] {
  const events: MazarEvent[] = [];
  if (!Number.isFinite(dtSec) || dtSec <= 0) return events;

  const dt = Math.min(dtSec, 0.033);

  // Subtle periodic Turag river breeze every ~4.5s (1.2s soft gust, max ±75 px/s)
  state.windPhase += dt;
  const cyclePos = state.windPhase % 4.5;
  if (cyclePos >= 3.3) {
    const t = (cyclePos - 3.3) / 1.2;
    const dir = Math.floor(state.windPhase / 4.5) % 2 === 0 ? 1 : -1;
    state.activeWindGustX = Math.sin(t * Math.PI) * 75 * dir;
  } else {
    state.activeWindGustX = 0;
  }

  // Advance ambient candle flame phases
  for (const c of state.candles) {
    c.flamePhase += dt * 7.5;
  }

  if (state.matchStatus === 'blown_out' || state.matchStatus === 'burned_out') {
    state.reloadingMs -= dt * 1000;
    if (state.reloadingMs <= 0) {
      state.matchStatus = 'ready_in_box';
      state.tipX = MATCH_SPAWN.x;
      state.tipY = MATCH_SPAWN.y;
      state.vx = 0;
      state.vy = 0;
      state.burnLife = 1.0;
      state.blowoutStress = 0;
      state.flameTiltRad = 0;
      state.flameLengthScale = 1.0;
      state.strikeTravelPx = 0;
      state.wasOnStrip = false;
    }
  } else if (state.matchStatus === 'unlit_held') {
    if (!pointer.active) {
      state.matchStatus = 'ready_in_box';
      state.tipX = MATCH_SPAWN.x;
      state.tipY = MATCH_SPAWN.y;
      state.vx = 0;
      state.vy = 0;
      state.strikeTravelPx = 0;
      state.wasOnStrip = false;
    } else {
      const nextX = clamp(pointer.x, 12, SCENE_W - 12);
      const nextY = clamp(pointer.y, 12, SCENE_H - 12);
      const stepDist = Math.hypot(nextX - state.tipX, nextY - state.tipY);
      const instVx = (nextX - state.tipX) / dt;
      const instVy = (nextY - state.tipY) / dt;
      const smooth = Math.min(1, dt * 22);
      state.vx += (instVx - state.vx) * smooth;
      state.vy += (instVy - state.vy) * smooth;
      state.tipX = nextX;
      state.tipY = nextY;

      const speed = Math.hypot(instVx, instVy);
      const onStrip = isInsideStrikeStrip(nextX, nextY);

      if (onStrip) {
        state.wasOnStrip = true;
        state.strikeTravelPx += stepDist;
        if (speed > state.strikePeakSpeed) {
          state.strikePeakSpeed = speed;
        }
        if (speed > 120 && state.sparks.length < 36) {
          spawnSpark(state, nextX, nextY, 2, 0.7, rng);
        }
        if (
          state.strikeTravelPx >= STRIKE_MIN_TRAVEL_PX &&
          state.strikePeakSpeed >= STRIKE_MIN_SPEED_PX_S
        ) {
          state.matchStatus = 'lit_held';
          state.burnLife = 1.0;
          state.blowoutStress = 0;
          state.vx = 0;
          state.vy = 0;
          spawnSpark(state, nextX, nextY, 14, 1.0, rng);
          events.push({ type: 'match_ignited' });
        }
      } else if (state.wasOnStrip) {
        if (state.strikeTravelPx >= 28 && state.strikePeakSpeed < STRIKE_MIN_SPEED_PX_S) {
          events.push({ type: 'weak_scrape' });
        }
        state.strikeTravelPx = 0;
        state.strikePeakSpeed = 0;
        state.wasOnStrip = false;
      }
    }
  } else if (state.matchStatus === 'lit_held' && !state.completed) {
    if (!pointer.active) {
      state.matchStatus = 'blown_out';
      state.reloadingMs = BLOWOUT_RELOAD_MS;
      spawnSmoke(state, state.tipX, state.tipY, 7, rng);
      events.push({ type: 'flame_blown_out', dropped: true });
    } else {
      const nextX = clamp(pointer.x, 12, SCENE_W - 12);
      const nextY = clamp(pointer.y, 12, SCENE_H - 12);
      const instVx = (nextX - state.tipX) / dt;
      const instVy = (nextY - state.tipY) / dt;
      const smooth = Math.min(1, dt * 16);
      state.vx += (instVx - state.vx) * smooth;
      state.vy += (instVy - state.vy) * smooth;
      state.tipX = nextX;
      state.tipY = nextY;

      const effectiveAirSpeed = Math.hypot(
        state.vx - state.activeWindGustX,
        state.vy,
      );
      const targetTilt = clamp(
        (-state.vx + state.activeWindGustX) * 0.0024,
        -1.05,
        1.05,
      );
      state.flameTiltRad += (targetTilt - state.flameTiltRad) * Math.min(1, dt * 14);
      const targetLen = clamp(1.0 - effectiveAirSpeed / 950, 0.52, 1.08);
      state.flameLengthScale += (targetLen - state.flameLengthScale) * Math.min(1, dt * 12);

      // Blowout stress integration
      if (effectiveAirSpeed > INSTANT_WHIP_SPEED_PX_S) {
        state.blowoutStress = 1.0;
      } else if (effectiveAirSpeed > BLOWOUT_DANGER_SPEED_PX_S) {
        state.blowoutStress += ((effectiveAirSpeed - BLOWOUT_DANGER_SPEED_PX_S) / 140) * dt;
      } else {
        state.blowoutStress = Math.max(0, state.blowoutStress - 1.9 * dt);
      }

      if (state.blowoutStress >= 1.0) {
        state.matchStatus = 'blown_out';
        state.reloadingMs = BLOWOUT_RELOAD_MS;
        spawnSmoke(state, state.tipX, state.tipY, 9, rng);
        events.push({ type: 'flame_blown_out', dropped: false });
      } else {
        // Burn down
        state.burnLife -= dt / MATCH_BURN_DURATION_SEC;
        if (state.burnLife <= 0) {
          state.burnLife = 0;
          state.matchStatus = 'burned_out';
          state.reloadingMs = BURNOUT_RELOAD_MS;
          spawnSmoke(state, state.tipX, state.tipY, 8, rng);
          events.push({ type: 'match_burned_out' });
        } else {
          // Candle wick ignition check
          for (const c of state.candles) {
            if (c.lit) continue;
            const dist = Math.hypot(state.tipX - c.wickX, state.tipY - c.wickY);
            if (dist <= WICK_IGNITE_RADIUS_PX) {
              c.igniteHeat = Math.min(1, c.igniteHeat + dt / WICK_IGNITE_DURATION_SEC);
              if (rng() < 0.35) {
                spawnSpark(state, c.wickX, c.wickY, 1, 0.45, rng);
              }
              if (c.igniteHeat >= 1) {
                c.lit = true;
                spawnSpark(state, c.wickX, c.wickY, 10, 0.75, rng);
                const litCount = state.candles.filter((item) => item.lit).length;
                events.push({ type: 'candle_lit', litCount, candleId: c.id });
                if (litCount === state.candles.length) {
                  state.completed = true;
                  events.push({ type: 'all_candles_lit' });
                }
              }
            } else {
              c.igniteHeat = Math.max(0, c.igniteHeat - 0.9 * dt);
            }
          }
        }
      }
    }
  }

  // Step sparks
  for (let i = state.sparks.length - 1; i >= 0; i--) {
    const sp = state.sparks[i];
    sp.age += dt;
    if (sp.age >= sp.life) {
      state.sparks.splice(i, 1);
      continue;
    }
    sp.vy += 260 * dt;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
  }

  // Step smoke puffs
  for (let i = state.smokePuffs.length - 1; i >= 0; i--) {
    const sm = state.smokePuffs[i];
    sm.age += dt;
    if (sm.age >= sm.life) {
      state.smokePuffs.splice(i, 1);
      continue;
    }
    sm.x += (sm.vx + state.activeWindGustX * 0.25) * dt;
    sm.y += sm.vy * dt;
    sm.r += 9 * dt;
  }

  return events;
}
