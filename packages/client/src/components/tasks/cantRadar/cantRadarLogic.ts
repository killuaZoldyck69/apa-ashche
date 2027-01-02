export const SCENE_W = 520;
export const SCENE_H = 340;

export const RADAR_CX = 196;
export const RADAR_CY = 170;
export const RADAR_RADIUS = 148;
export const RANGE_RINGS = [49, 98, 148] as const;

export const TELEMETRY_RECT = { x: 364, y: 18, w: 144, h: 304 } as const;

export const SWEEP_ANGULAR_SPEED = 1.75; // rad/s (~3.6s per clockwise revolution)
export const RETICLE_RADIUS_PX = 28;
export const LOCK_DWELL_SEC = 0.9;
export const ACTIVE_CLAMP_MULTIPLIER = 1.35;
export const LOCK_DECAY_PER_SEC = 0.45;
export const TARGET_LOCKS = 3;
export const CIVILIAN_BANTER_COOLDOWN_SEC = 2.0;

export const TRAIL_SAMPLE_SEC = 0.11;
export const MAX_TRAIL_POINTS = 8;
export const LOCK_FLASH_DURATION_SEC = 0.75;
export const MIN_PHOSPHOR_GLOW = 0.38;
export const EXIT_MARGIN_PX = 20;
export const RETICLE_SCOPE_MARGIN_PX = 6;
export const INNER_AIM_RADIUS_PX = 68;
export const EVADE_TRIGGER_PROGRESS = 0.35;
export const EVADE_DURATION_SEC = 0.5;
export const EVADE_TURN_RATE_RAD = 0.9; // ±0.45 rad over 0.5s

export type RadarContactKind = 'chopper' | 'civilian' | 'bird_flock';

export interface RadarContact {
  id: string;
  kind: RadarContactKind;
  callsign: string;
  labelBn: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseSpeed: number;
  turnRateRad: number;
  evadeTimerSec: number;
  evadeDir: 1 | -1;
  hasEvaded: boolean;
  altitudeFt: number;
  phosphorGlow: number;
  lockProgress: number;
  locked: boolean;
  lockedFlashSec: number;
  trail: Array<{ x: number; y: number }>;
  trailAccumSec: number;
}

export interface LockedLogEntry {
  callsign: string;
  bearingDeg: number;
  altitudeFt: number;
}

export interface SonarBurst {
  x: number;
  y: number;
  ageSec: number;
  maxAgeSec: number;
}

export interface RadarPointerInput {
  inside: boolean;
  holding: boolean;
  x: number;
  y: number;
}

export type RadarEvent =
  | { type: 'sweep_revolution' }
  | { type: 'blip_pinged'; kind: RadarContactKind; contactId: string }
  | { type: 'civilian_hovered'; contact: RadarContact }
  | { type: 'chopper_escaped'; contact: RadarContact }
  | { type: 'chopper_locked'; contact: RadarContact; lockedCount: number }
  | { type: 'all_choppers_locked' };

export interface CantRadarState {
  sweepAngleRad: number;
  reticleX: number;
  reticleY: number;
  reticleActive: boolean;
  holdingClamp: boolean;
  lockedCount: number;
  lockedCallsigns: string[];
  lockedLog: LockedLogEntry[];
  escapedCount: number;
  contacts: RadarContact[];
  sonarBursts: SonarBurst[];
  hoveredContactId: string | null;
  activeLockProgress: number;
  civilianCooldownSec: number;
  nextContactSeq: number;
  elapsedSec: number;
  completed: boolean;
}

const CHOPPER_CALLSIGNS = [
  'UNK-01',
  'UNK-71',
  'VIP-HELI',
  'GHOST-04',
  'NO-IFF',
  'ROGUE-9',
] as const;

const CIVILIAN_AIRLINES = [
  { callsign: 'BG-147', labelBn: 'বিমান বাংলাদেশ' },
  { callsign: 'BS-311', labelBn: 'ইউএস-বাংলা' },
  { callsign: 'VQ-924', labelBn: 'নভোএয়ার' },
  { callsign: '2A-408', labelBn: 'এয়ার অ্যাস্ট্রা' },
] as const;

function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2;
  let a = rad % twoPi;
  if (a < 0) a += twoPi;
  return a;
}

function didSweepCross(prevAngle: number, nextAngle: number, targetAngle: number): boolean {
  const t = normalizeAngle(targetAngle);
  if (nextAngle >= prevAngle) {
    return t > prevAngle && t <= nextAngle;
  }
  // Wrapped past 2π
  return t > prevAngle || t <= nextAngle;
}

export function computeBearingDeg(x: number, y: number): number {
  const dx = x - RADAR_CX;
  const dy = y - RADAR_CY;
  // Compass bearing: 0° = North (-Y), 90° = East (+X), 180° = South (+Y), 270° = West (-X)
  const rad = Math.atan2(dx, -dy);
  const deg = Math.round(((rad * 180) / Math.PI + 360) % 360);
  return deg === 360 ? 0 : deg;
}

export function clampToRadarScope(
  x: number,
  y: number,
  margin = RETICLE_SCOPE_MARGIN_PX,
): { x: number; y: number } {
  const dx = x - RADAR_CX;
  const dy = y - RADAR_CY;
  const dist = Math.hypot(dx, dy);
  const maxR = Math.max(0, RADAR_RADIUS - margin);
  if (dist <= maxR || dist === 0) {
    return { x, y };
  }
  const scale = maxR / dist;
  return {
    x: RADAR_CX + dx * scale,
    y: RADAR_CY + dy * scale,
  };
}

function pickSpacedEntryAngle(existingContacts: RadarContact[], rng: () => number): number {
  let bestAngle = rng() * Math.PI * 2;
  let bestMinSep = -1;

  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = rng() * Math.PI * 2;
    let minSep = Math.PI;
    for (const c of existingContacts) {
      const ca = Math.atan2(c.y - RADAR_CY, c.x - RADAR_CX);
      let diff = Math.abs(normalizeAngle(candidate - ca));
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < minSep) minSep = diff;
    }
    if (minSep > bestMinSep) {
      bestMinSep = minSep;
      bestAngle = candidate;
    }
    if (minSep >= 0.9) break;
  }

  return bestAngle;
}

function buildContactAt(
  kind: RadarContactKind,
  x: number,
  y: number,
  aimX: number,
  aimY: number,
  rng: () => number,
  seq: number,
): RadarContact {
  const dx = aimX - x;
  const dy = aimY - y;
  const dist = Math.hypot(dx, dy) || 1;
  const dirX = dx / dist;
  const dirY = dy / dist;

  if (kind === 'chopper') {
    const baseSpeed = 52 + rng() * 18; // 52..70 px/s
    const turnSign = rng() < 0.5 ? 1 : -1;
    const turnRateRad = turnSign * (0.05 + rng() * 0.06);
    const callsign = CHOPPER_CALLSIGNS[seq % CHOPPER_CALLSIGNS.length];
    const altitudeFt = Math.round((750 + rng() * 1050) / 50) * 50;
    return {
      id: `chopper_${seq}`,
      kind,
      callsign,
      labelBn: 'অচেনা হেলিকপ্টার',
      x,
      y,
      vx: dirX * baseSpeed,
      vy: dirY * baseSpeed,
      baseSpeed,
      turnRateRad,
      evadeTimerSec: 0,
      evadeDir: rng() < 0.5 ? 1 : -1,
      hasEvaded: false,
      altitudeFt,
      phosphorGlow: 0.9,
      lockProgress: 0,
      locked: false,
      lockedFlashSec: 0,
      trail: [{ x, y }],
      trailAccumSec: 0,
    };
  }

  if (kind === 'civilian') {
    const baseSpeed = 44 + rng() * 10; // 44..54 px/s
    const airline = CIVILIAN_AIRLINES[seq % CIVILIAN_AIRLINES.length];
    const altitudeFt = Math.round((14500 + rng() * 5000) / 500) * 500;
    return {
      id: `civilian_${seq}`,
      kind,
      callsign: airline.callsign,
      labelBn: airline.labelBn,
      x,
      y,
      vx: dirX * baseSpeed,
      vy: dirY * baseSpeed,
      baseSpeed,
      turnRateRad: 0,
      evadeTimerSec: 0,
      evadeDir: 1,
      hasEvaded: true,
      altitudeFt,
      phosphorGlow: 0.85,
      lockProgress: 0,
      locked: false,
      lockedFlashSec: 0,
      trail: [{ x, y }],
      trailAccumSec: 0,
    };
  }

  // bird_flock
  const baseSpeed = 32 + rng() * 6; // 32..38 px/s
  const turnRateRad = (rng() - 0.5) * 0.14;
  return {
    id: `bird_${seq}`,
    kind,
    callsign: 'BIO-ECHO',
    labelBn: 'পাখির ঝাঁক',
    x,
    y,
    vx: dirX * baseSpeed,
    vy: dirY * baseSpeed,
    baseSpeed,
    turnRateRad,
    evadeTimerSec: 0,
    evadeDir: 1,
    hasEvaded: true,
    altitudeFt: Math.round((350 + rng() * 300) / 50) * 50,
    phosphorGlow: 0.7,
    lockProgress: 0,
    locked: false,
    lockedFlashSec: 0,
    trail: [{ x, y }],
    trailAccumSec: 0,
  };
}

export function spawnEdgeContact(
  kind: RadarContactKind,
  existingContacts: RadarContact[],
  rng: () => number = Math.random,
  seq = 1,
): RadarContact {
  const entryAngle = pickSpacedEntryAngle(existingContacts, rng);
  const spawnR = RADAR_RADIUS + 8;
  const x = RADAR_CX + Math.cos(entryAngle) * spawnR;
  const y = RADAR_CY + Math.sin(entryAngle) * spawnR;

  const aimAngle = rng() * Math.PI * 2;
  const aimDist = Math.sqrt(rng()) * INNER_AIM_RADIUS_PX;
  const aimX = RADAR_CX + Math.cos(aimAngle) * aimDist;
  const aimY = RADAR_CY + Math.sin(aimAngle) * aimDist;

  return buildContactAt(kind, x, y, aimX, aimY, rng, seq);
}

export function createInitialRadarState(
  rng: () => number = Math.random,
): CantRadarState {
  // Spawn 1 rogue chopper already comfortably inside the scope aimed across the center
  const chopperAngle = rng() * Math.PI * 2;
  const chopperR = 95 + rng() * 14;
  const cx = RADAR_CX + Math.cos(chopperAngle) * chopperR;
  const cy = RADAR_CY + Math.sin(chopperAngle) * chopperR;
  const aimOffsetAngle = rng() * Math.PI * 2;
  const aimOffsetR = rng() * 44;
  const chopper = buildContactAt(
    'chopper',
    cx,
    cy,
    RADAR_CX + Math.cos(aimOffsetAngle) * aimOffsetR,
    RADAR_CY + Math.sin(aimOffsetAngle) * aimOffsetR,
    rng,
    0,
  );

  // Spawn 1 civilian flight across the opposite quadrant
  const civAngle = chopperAngle + Math.PI * (0.7 + rng() * 0.6);
  const civR = 112 + rng() * 16;
  const vx = RADAR_CX + Math.cos(civAngle) * civR;
  const vy = RADAR_CY + Math.sin(civAngle) * civR;
  const civAimAngle = civAngle + Math.PI * (0.85 + rng() * 0.3);
  const civilian = buildContactAt(
    'civilian',
    vx,
    vy,
    RADAR_CX + Math.cos(civAimAngle) * 35,
    RADAR_CY + Math.sin(civAimAngle) * 35,
    rng,
    1,
  );

  return {
    sweepAngleRad: 0,
    reticleX: RADAR_CX,
    reticleY: RADAR_CY,
    reticleActive: false,
    holdingClamp: false,
    lockedCount: 0,
    lockedCallsigns: [],
    lockedLog: [],
    escapedCount: 0,
    contacts: [chopper, civilian],
    sonarBursts: [],
    hoveredContactId: null,
    activeLockProgress: 0,
    civilianCooldownSec: 0,
    nextContactSeq: 2,
    elapsedSec: 0,
    completed: false,
  };
}

function rotateVelocity(contact: RadarContact, angleRad: number): void {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const nx = contact.vx * cos - contact.vy * sin;
  const ny = contact.vx * sin + contact.vy * cos;
  const mag = Math.hypot(nx, ny) || 1;
  contact.vx = (nx / mag) * contact.baseSpeed;
  contact.vy = (ny / mag) * contact.baseSpeed;
}

export function stepRadarSimulation(
  state: CantRadarState,
  dtSec: number,
  pointer: RadarPointerInput,
  rng: () => number = Math.random,
): RadarEvent[] {
  const dt = Math.min(Math.max(dtSec, 0), 0.033);
  if (dt <= 0) return [];

  const events: RadarEvent[] = [];
  state.elapsedSec += dt;
  state.civilianCooldownSec = Math.max(0, state.civilianCooldownSec - dt);

  // 1. Advance radar sweep line
  const twoPi = Math.PI * 2;
  const prevSweep = state.sweepAngleRad;
  const rawNextSweep = prevSweep + SWEEP_ANGULAR_SPEED * dt;
  const nextSweep = rawNextSweep % twoPi;
  if (rawNextSweep >= twoPi) {
    events.push({ type: 'sweep_revolution' });
  }
  state.sweepAngleRad = nextSweep;

  // 2. Clamp reticle position inside circular scope
  const clamped = clampToRadarScope(pointer.x, pointer.y);
  state.reticleX = clamped.x;
  state.reticleY = clamped.y;
  state.reticleActive = pointer.inside;
  state.holdingClamp = pointer.inside && pointer.holding;

  // 3. Advance expanding sonar bursts
  for (let i = state.sonarBursts.length - 1; i >= 0; i--) {
    const burst = state.sonarBursts[i];
    burst.ageSec += dt;
    if (burst.ageSec >= burst.maxAgeSec) {
      state.sonarBursts.splice(i, 1);
    }
  }

  // 4. Advance contacts, sweep glow, evasion, trails, and edge exits
  for (let i = state.contacts.length - 1; i >= 0; i--) {
    const c = state.contacts[i];

    // Locked contact celebration hold
    if (c.locked) {
      c.lockedFlashSec -= dt;
      c.phosphorGlow = 1.0;
      if (c.lockedFlashSec <= 0) {
        state.contacts.splice(i, 1);
      }
      continue;
    }

    // Sweep beam illumination ping
    const contactAngle = normalizeAngle(Math.atan2(c.y - RADAR_CY, c.x - RADAR_CX));
    if (didSweepCross(prevSweep, nextSweep, contactAngle)) {
      c.phosphorGlow = 1.0;
      events.push({ type: 'blip_pinged', kind: c.kind, contactId: c.id });
    } else {
      c.phosphorGlow = Math.max(MIN_PHOSPHOR_GLOW, c.phosphorGlow - 0.32 * dt);
    }

    // Gentle evasive jink on choppers once lock passes 35%
    if (c.kind === 'chopper' && !c.hasEvaded && c.lockProgress > EVADE_TRIGGER_PROGRESS) {
      c.hasEvaded = true;
      c.evadeTimerSec = EVADE_DURATION_SEC;
      c.evadeDir = rng() < 0.5 ? 1 : -1;
    }

    let turnRate = c.turnRateRad;
    if (c.evadeTimerSec > 0) {
      c.evadeTimerSec = Math.max(0, c.evadeTimerSec - dt);
      turnRate = c.evadeDir * EVADE_TURN_RATE_RAD;
    }
    if (turnRate !== 0) {
      rotateVelocity(c, turnRate * dt);
    }

    c.x += c.vx * dt;
    c.y += c.vy * dt;

    // Breadcrumb trail sampling
    c.trailAccumSec += dt;
    if (c.trailAccumSec >= TRAIL_SAMPLE_SEC) {
      c.trailAccumSec -= TRAIL_SAMPLE_SEC;
      c.trail.push({ x: c.x, y: c.y });
      if (c.trail.length > MAX_TRAIL_POINTS) {
        c.trail.shift();
      }
    }

    // Check scope exit
    const distFromCenter = Math.hypot(c.x - RADAR_CX, c.y - RADAR_CY);
    if (distFromCenter > RADAR_RADIUS + EXIT_MARGIN_PX) {
      state.contacts.splice(i, 1);
      if (c.kind === 'chopper' && !state.completed) {
        state.escapedCount += 1;
        events.push({ type: 'chopper_escaped', contact: c });
      }
    }
  }

  // 5. Reticle target acquisition & lock progress
  let targeted: RadarContact | null = null;
  if (pointer.inside && !state.completed) {
    let bestChopper: RadarContact | null = null;
    let bestChopperDist = RETICLE_RADIUS_PX;
    let bestOther: RadarContact | null = null;
    let bestOtherDist = RETICLE_RADIUS_PX;

    for (const c of state.contacts) {
      if (c.locked) continue;
      const d = Math.hypot(c.x - state.reticleX, c.y - state.reticleY);
      if (d <= RETICLE_RADIUS_PX) {
        if (c.kind === 'chopper') {
          if (d <= bestChopperDist) {
            bestChopperDist = d;
            bestChopper = c;
          }
        } else if (d <= bestOtherDist) {
          bestOtherDist = d;
          bestOther = c;
        }
      }
    }
    targeted = bestChopper ?? bestOther;
  }

  state.hoveredContactId = targeted ? targeted.id : null;
  state.activeLockProgress = 0;

  if (targeted && targeted.kind === 'chopper' && !state.completed) {
    const rate =
      (dt / LOCK_DWELL_SEC) * (pointer.holding ? ACTIVE_CLAMP_MULTIPLIER : 1.0);
    targeted.lockProgress = Math.min(1, targeted.lockProgress + rate);
    state.activeLockProgress = targeted.lockProgress;

    if (targeted.lockProgress >= 1) {
      targeted.locked = true;
      targeted.lockedFlashSec = LOCK_FLASH_DURATION_SEC;
      targeted.phosphorGlow = 1.0;
      state.lockedCount += 1;
      state.lockedCallsigns.push(targeted.callsign);
      state.lockedLog.push({
        callsign: targeted.callsign,
        bearingDeg: computeBearingDeg(targeted.x, targeted.y),
        altitudeFt: targeted.altitudeFt,
      });
      state.sonarBursts.push({
        x: targeted.x,
        y: targeted.y,
        ageSec: 0,
        maxAgeSec: 0.72,
      });
      events.push({
        type: 'chopper_locked',
        contact: targeted,
        lockedCount: state.lockedCount,
      });

      if (state.lockedCount >= TARGET_LOCKS) {
        state.completed = true;
        events.push({ type: 'all_choppers_locked' });
      }
    }
  } else if (targeted && targeted.kind === 'civilian' && !state.completed) {
    if (state.civilianCooldownSec <= 0) {
      state.civilianCooldownSec = CIVILIAN_BANTER_COOLDOWN_SEC;
      events.push({ type: 'civilian_hovered', contact: targeted });
    }
  }

  // Smooth decay for any non-targeted unlocked choppers
  for (const c of state.contacts) {
    if (c.locked || c.kind !== 'chopper') continue;
    if (targeted && c.id === targeted.id) continue;
    if (c.lockProgress > 0) {
      c.lockProgress = Math.max(0, c.lockProgress - LOCK_DECAY_PER_SEC * dt);
    }
  }

  // 6. Maintain airspace density while match is active (zero soft-locks)
  if (!state.completed) {
    const activeChoppers = state.contacts.filter(
      (c) => c.kind === 'chopper' && !c.locked,
    ).length;
    const desiredChoppers =
      state.lockedCount >= 1
        ? Math.min(2, Math.max(1, TARGET_LOCKS - state.lockedCount))
        : 1;

    let missingChoppers = desiredChoppers - activeChoppers;
    while (missingChoppers > 0) {
      const seq = state.nextContactSeq++;
      state.contacts.push(spawnEdgeContact('chopper', state.contacts, rng, seq));
      missingChoppers -= 1;
    }

    const activeDecoys = state.contacts.filter(
      (c) => c.kind !== 'chopper' && !c.locked,
    ).length;
    if (activeDecoys < 1 || (activeDecoys < 2 && rng() < 0.008)) {
      const hasBird = state.contacts.some((c) => c.kind === 'bird_flock');
      const kind: RadarContactKind = !hasBird && rng() < 0.45 ? 'bird_flock' : 'civilian';
      const seq = state.nextContactSeq++;
      state.contacts.push(spawnEdgeContact(kind, state.contacts, rng, seq));
    }
  }

  return events;
}
