export const SCENE_W = 540;
export const SCENE_H = 330;

export const WATER_RECT = { x: 18, y: 32, w: 390, h: 276 } as const; // x: 18..408, y: 32..308
export const BASKET_X = 468;
export const BASKET_BASE_Y = 172;
export const BASKET_DROP_RADIUS_PX = 58;

export const NET_RADIUS_PX = 31;
export const NET_CAPACITY = 3;
export const TARGET_COLLECT = 7;

export const INITIAL_TRASH_COUNT = 8;
export const MIN_SPAWN_SPACING_PX = 46;
export const TUMBLE_DURATION_SEC = 0.24;
export const NET_DUMP_ANIM_SEC = 0.28;
export const DUCK_HOP_DURATION_SEC = 0.65;

export type TrashKind =
  | 'plastic_bottle'
  | 'chips_packet'
  | 'polythene_bag'
  | 'foam_cup'
  | 'soda_can';

export type FloatingStatus =
  | 'floating'
  | 'in_net'
  | 'tumbling_to_basket'
  | 'collected';

export interface LakeTrashItem {
  id: string;
  kind: TrashKind;
  labelBn: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angleRad: number;
  spinRate: number;
  bobPhase: number;
  radius: number;
  color: string;
  status: FloatingStatus;
  netSlotOffset?: { dx: number; dy: number };
  tumbleProgress?: number;
  tumbleStartX?: number;
  tumbleStartY?: number;
}

export interface LakeDuck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingLeft: boolean;
  hopTimerSec: number;
  bobPhase: number;
}

export interface WaterRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface WaterDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  ageSec: number;
  maxAgeSec: number;
}

export interface StinkWisp {
  x: number;
  y: number;
  vy: number;
  phase: number;
  ageSec: number;
  maxAgeSec: number;
}

export interface ComboPop {
  x: number;
  y: number;
  text: string;
  ageSec: number;
  maxAgeSec: number;
}

export type SkimEvent =
  | { type: 'trash_scooped'; item: LakeTrashItem; netCount: number }
  | { type: 'net_full' }
  | { type: 'dump_started'; count: number }
  | { type: 'trash_collected'; item: LakeTrashItem; collectedCount: number }
  | { type: 'duck_bumped' }
  | { type: 'lake_cleaned' };

export interface HatirSkimState {
  items: LakeTrashItem[];
  duck: LakeDuck;
  netX: number;
  netY: number;
  netVx: number;
  netVy: number;
  netAngleRad: number;
  netDumpAnimSec: number;
  collectedCount: number;
  waterPurity: number; // 0..1 smoothly easing toward collectedCount / TARGET_COLLECT
  ripples: WaterRipple[];
  droplets: WaterDroplet[];
  stinkWisps: StinkWisp[];
  comboPops: ComboPop[];
  duckBumps: number;
  rippleCooldownSec: number;
  stinkCooldownSec: number;
  nextItemSeq: number;
  elapsedSec: number;
  completed: boolean;
}

interface TrashTemplate {
  kind: TrashKind;
  labelBn: string;
  radius: number;
  color: string;
}

const TRASH_TEMPLATES: readonly TrashTemplate[] = [
  { kind: 'plastic_bottle', labelBn: 'প্লাস্টিক বোতল', radius: 16, color: '#60a5fa' },
  { kind: 'chips_packet', labelBn: 'চিপসের প্যাকেট', radius: 17, color: '#facc15' },
  { kind: 'polythene_bag', labelBn: 'পলিথিন ব্যাগ', radius: 18, color: '#fbcfe8' },
  { kind: 'foam_cup', labelBn: 'ওয়ান-টাইম কাপ', radius: 15, color: '#f8fafc' },
  { kind: 'soda_can', labelBn: 'কোমল পানীয়র ক্যান', radius: 15, color: '#ef4444' },
];

const NET_SLOTS: readonly { dx: number; dy: number }[] = [
  { dx: -10, dy: -5 },
  { dx: 11, dy: -3 },
  { dx: 0, dy: 10 },
];

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

export function getBasketY(elapsedSec: number): number {
  return BASKET_BASE_Y + Math.sin(elapsedSec * 2.4) * 3.5;
}

function makeTrashItem(
  seq: number,
  x: number,
  y: number,
  rng: () => number,
): LakeTrashItem {
  const tpl = TRASH_TEMPLATES[seq % TRASH_TEMPLATES.length];
  return {
    id: `trash_${seq}`,
    kind: tpl.kind,
    labelBn: tpl.labelBn,
    x,
    y,
    vx: 12 + rng() * 10, // 12..22 px/s gentle eastward current
    vy: (rng() - 0.5) * 6,
    angleRad: (rng() - 0.5) * Math.PI * 1.4,
    spinRate: (rng() - 0.5) * 0.45,
    bobPhase: rng() * Math.PI * 2,
    radius: tpl.radius,
    color: tpl.color,
    status: 'floating',
  };
}

function spawnSplashDroplets(
  state: HatirSkimState,
  x: number,
  y: number,
  count: number,
  rng: () => number,
): void {
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const speed = 28 + rng() * 68;
    state.droplets.push({
      x,
      y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 18,
      r: 1.6 + rng() * 2,
      ageSec: 0,
      maxAgeSec: 0.28 + rng() * 0.22,
    });
  }
}

export function createInitialSkimState(
  rng: () => number = Math.random,
): HatirSkimState {
  const items: LakeTrashItem[] = [];

  for (let i = 0; i < INITIAL_TRASH_COUNT; i++) {
    let px = 70;
    let py = 80;
    let placed = false;

    for (let attempt = 0; attempt < 36; attempt++) {
      const cx = 45 + rng() * (370 - 45);
      const cy = 55 + rng() * (285 - 55);
      const ok = items.every(
        (other) => Math.hypot(other.x - cx, other.y - cy) >= MIN_SPAWN_SPACING_PX,
      );
      if (ok) {
        px = cx;
        py = cy;
        placed = true;
        break;
      }
    }

    if (!placed) {
      // Deterministic safe fallback grid
      const col = i % 4;
      const row = Math.floor(i / 4);
      px = 68 + col * 88;
      py = 96 + row * 120;
    }

    items.push(makeTrashItem(i, px, py, rng));
  }

  return {
    items,
    duck: {
      x: 195,
      y: 230,
      vx: 16,
      vy: -5,
      facingLeft: false,
      hopTimerSec: 0,
      bobPhase: rng() * Math.PI * 2,
    },
    netX: 220,
    netY: 175,
    netVx: 0,
    netVy: 0,
    netAngleRad: 0,
    netDumpAnimSec: 0,
    collectedCount: 0,
    waterPurity: 0,
    ripples: [],
    droplets: [],
    stinkWisps: [],
    comboPops: [],
    duckBumps: 0,
    rippleCooldownSec: 0,
    stinkCooldownSec: 0,
    nextItemSeq: INITIAL_TRASH_COUNT,
    elapsedSec: 0,
    completed: false,
  };
}

export function stepSkimSimulation(
  state: HatirSkimState,
  dtSec: number,
  pointer: { active: boolean; x: number; y: number },
  rng: () => number = Math.random,
): SkimEvent[] {
  const dt = clamp(dtSec, 0, 0.033);
  if (dt <= 0) return [];

  const events: SkimEvent[] = [];
  state.elapsedSec += dt;
  const basketY = getBasketY(state.elapsedSec);

  // 1. Smooth net glide toward pointer
  const targetX = clamp(pointer.x, 22, SCENE_W - 22);
  const targetY = clamp(pointer.y, 26, SCENE_H - 22);
  const prevNetX = state.netX;
  const prevNetY = state.netY;
  const alpha = 1 - Math.exp(-24 * dt);
  state.netX += (targetX - state.netX) * alpha;
  state.netY += (targetY - state.netY) * alpha;
  state.netVx = (state.netX - prevNetX) / dt;
  state.netVy = (state.netY - prevNetY) / dt;
  const netSpeed = Math.hypot(state.netVx, state.netVy);

  state.netAngleRad = clamp(state.netVx * 0.0012, -0.35, 0.35);
  if (state.netDumpAnimSec > 0) {
    state.netDumpAnimSec = Math.max(0, state.netDumpAnimSec - dt);
  }

  // Wake ripples & spray droplets when sweeping over open water
  state.rippleCooldownSec = Math.max(0, state.rippleCooldownSec - dt);
  if (netSpeed > 55 && state.netX < 412 && state.rippleCooldownSec <= 0) {
    state.rippleCooldownSec = 0.085;
    state.ripples.push({
      x: state.netX,
      y: state.netY,
      radius: 10,
      maxRadius: 44,
      alpha: 0.45,
    });
    if (rng() < 0.6) {
      spawnSplashDroplets(state, state.netX, state.netY, 2, rng);
    }
  }

  // 2. Harmless paddling Hatirjheel duck
  const duck = state.duck;
  duck.bobPhase += dt * 4.2;
  if (duck.hopTimerSec > 0) {
    duck.hopTimerSec = Math.max(0, duck.hopTimerSec - dt);
  }
  duck.x += duck.vx * dt;
  duck.y += duck.vy * dt;
  if (duck.x < 56) {
    duck.x = 56;
    duck.vx = Math.abs(duck.vx);
  } else if (duck.x > 362) {
    duck.x = 362;
    duck.vx = -Math.abs(duck.vx);
  }
  if (duck.y < 68) {
    duck.y = 68;
    duck.vy = Math.abs(duck.vy);
  } else if (duck.y > 282) {
    duck.y = 282;
    duck.vy = -Math.abs(duck.vy);
  }
  duck.facingLeft = duck.vx < 0;

  if (
    !state.completed &&
    duck.hopTimerSec <= 0 &&
    Math.hypot(state.netX - duck.x, state.netY - duck.y) <= 30
  ) {
    duck.hopTimerSec = DUCK_HOP_DURATION_SEC;
    state.duckBumps += 1;
    const dx = duck.x - state.netX || 1;
    const dy = duck.y - state.netY || -1;
    const dLen = Math.hypot(dx, dy) || 1;
    duck.vx = (dx / dLen) * 28;
    duck.vy = (dy / dLen) * 18;
    state.ripples.push({
      x: duck.x,
      y: duck.y,
      radius: 8,
      maxRadius: 38,
      alpha: 0.65,
    });
    spawnSplashDroplets(state, duck.x, duck.y, 4, rng);
    events.push({ type: 'duck_bumped' });
  }

  // Count items currently inside mesh net
  const inNetItems = state.items.filter((i) => i.status === 'in_net');
  let inNetCount = inNetItems.length;

  // 3. Step floating trash drift, bow-wave push, scoop capture, and tumbling
  for (const item of state.items) {
    if (item.status === 'floating') {
      item.bobPhase += dt * 3.1;
      item.angleRad += item.spinRate * dt;
      item.x += item.vx * dt;
      item.y += (item.vy + Math.sin(item.bobPhase) * 8) * dt;

      // Vertical bounce inside open water
      if (item.y < 44) {
        item.y = 44;
        item.vy = Math.abs(item.vy);
      } else if (item.y > 296) {
        item.y = 296;
        item.vy = -Math.abs(item.vy);
      }

      // Wrap safely on right pontoon edge so trash never vanishes
      if (item.x > 406) {
        item.x = 22;
        item.y = 55 + rng() * 230;
      } else if (item.x < 20) {
        item.x = 20;
        item.vx = Math.abs(item.vx);
      }

      const distToNet = Math.hypot(item.x - state.netX, item.y - state.netY);

      if (inNetCount >= NET_CAPACITY) {
        // Subtle bow-wave push when net is full
        const pushRange = NET_RADIUS_PX + item.radius + 8;
        if (distToNet < pushRange && distToNet > 0.001) {
          const push = ((pushRange - distToNet) / pushRange) * 75 * dt;
          item.x = clamp(item.x + ((item.x - state.netX) / distToNet) * push, 22, 398);
          item.y = clamp(item.y + ((item.y - state.netY) / distToNet) * push, 44, 296);
        }
      } else if (
        !state.completed &&
        (pointer.active || netSpeed > 12) &&
        distToNet <= NET_RADIUS_PX + item.radius * 0.35
      ) {
        // Tactile scoop capture!
        item.status = 'in_net';
        const slot = NET_SLOTS[inNetCount % NET_SLOTS.length];
        item.netSlotOffset = { dx: slot.dx, dy: slot.dy };
        inNetCount += 1;
        spawnSplashDroplets(state, item.x, item.y, 6, rng);
        state.ripples.push({
          x: item.x,
          y: item.y,
          radius: 8,
          maxRadius: 34,
          alpha: 0.55,
        });
        events.push({ type: 'trash_scooped', item, netCount: inNetCount });
        if (inNetCount === NET_CAPACITY) {
          events.push({ type: 'net_full' });
        }
      }
    } else if (item.status === 'in_net') {
      const slot = item.netSlotOffset ?? { dx: 0, dy: 0 };
      const lagX = clamp(-state.netVx * 0.014, -7, 7);
      const lagY = clamp(-state.netVy * 0.014, -7, 7);
      item.x = state.netX + slot.dx + lagX;
      item.y = state.netY + slot.dy + lagY;
      item.angleRad += dt * 1.1;
    } else if (item.status === 'tumbling_to_basket') {
      const nextP = (item.tumbleProgress ?? 0) + dt / TUMBLE_DURATION_SEC;
      item.tumbleProgress = Math.min(1, nextP);
      const sx = item.tumbleStartX ?? BASKET_X;
      const sy = item.tumbleStartY ?? basketY;
      const arcLift = Math.sin(item.tumbleProgress * Math.PI) * 28;
      item.x = sx + (BASKET_X - sx) * item.tumbleProgress;
      item.y = sy + (basketY - sy) * item.tumbleProgress - arcLift;
      item.angleRad += dt * 8.5;

      if (item.tumbleProgress >= 1) {
        item.status = 'collected';
        item.x = BASKET_X + (rng() - 0.5) * 22;
        item.y = basketY + (rng() - 0.5) * 18;
        state.collectedCount += 1;
        events.push({
          type: 'trash_collected',
          item,
          collectedCount: state.collectedCount,
        });
      }
    }
  }

  // 4. Basket auto-dump when loaded net enters capture radius
  const readyToDump = state.items.filter((i) => i.status === 'in_net');
  if (
    readyToDump.length > 0 &&
    Math.hypot(state.netX - BASKET_X, state.netY - basketY) <= BASKET_DROP_RADIUS_PX
  ) {
    state.netDumpAnimSec = NET_DUMP_ANIM_SEC;
    for (const item of readyToDump) {
      item.status = 'tumbling_to_basket';
      item.tumbleProgress = 0;
      item.tumbleStartX = item.x;
      item.tumbleStartY = item.y;
    }
    spawnSplashDroplets(state, BASKET_X, basketY, 8, rng);
    state.comboPops.push({
      x: BASKET_X,
      y: basketY - 34,
      text:
        readyToDump.length >= 3
          ? '+3 কম্বো!'
          : readyToDump.length === 2
            ? '+2!'
            : '+1',
      ageSec: 0,
      maxAgeSec: 0.78,
    });
    events.push({ type: 'dump_started', count: readyToDump.length });
  }

  // 5. Ensure zero soft-locks: keep enough uncollected trash available
  if (!state.completed) {
    const remainingNeeded = Math.max(0, TARGET_COLLECT - state.collectedCount);
    const available = state.items.filter((i) => i.status !== 'collected').length;
    if (available < remainingNeeded) {
      for (let k = available; k < remainingNeeded; k++) {
        state.items.push(
          makeTrashItem(state.nextItemSeq++, 22, 55 + rng() * 230, rng),
        );
      }
    }
  }

  // 6. Smooth water purity interpolation & completion check
  const targetPurity = Math.min(1, state.collectedCount / TARGET_COLLECT);
  if (state.waterPurity < targetPurity) {
    state.waterPurity = Math.min(targetPurity, state.waterPurity + 1.6 * dt);
  }

  const anyTumbling = state.items.some((i) => i.status === 'tumbling_to_basket');
  if (!state.completed && state.collectedCount >= TARGET_COLLECT && !anyTumbling) {
    state.completed = true;
    events.push({ type: 'lake_cleaned' });
  }

  // 7. Step ripples, droplets, combo pops, and fading green stink wisps
  for (let i = state.ripples.length - 1; i >= 0; i--) {
    const r = state.ripples[i];
    r.radius += 58 * dt;
    r.alpha -= 0.72 * dt;
    if (r.alpha <= 0 || r.radius >= r.maxRadius) {
      state.ripples.splice(i, 1);
    }
  }

  for (let i = state.droplets.length - 1; i >= 0; i--) {
    const d = state.droplets[i];
    d.ageSec += dt;
    if (d.ageSec >= d.maxAgeSec) {
      state.droplets.splice(i, 1);
      continue;
    }
    d.vy += 200 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
  }

  for (let i = state.comboPops.length - 1; i >= 0; i--) {
    const p = state.comboPops[i];
    p.ageSec += dt;
    p.y -= 34 * dt;
    if (p.ageSec >= p.maxAgeSec) {
      state.comboPops.splice(i, 1);
    }
  }

  state.stinkCooldownSec = Math.max(0, state.stinkCooldownSec - dt);
  const stinkIntensity = 1 - state.waterPurity;
  if (stinkIntensity > 0.08 && state.stinkCooldownSec <= 0) {
    state.stinkCooldownSec = 0.28 + state.waterPurity * 0.65;
    state.stinkWisps.push({
      x: 42 + rng() * 340,
      y: 78 + rng() * 210,
      vy: 18 + rng() * 14,
      phase: rng() * Math.PI * 2,
      ageSec: 0,
      maxAgeSec: 1.3 + rng() * 0.5,
    });
  }
  for (let i = state.stinkWisps.length - 1; i >= 0; i--) {
    const w = state.stinkWisps[i];
    w.ageSec += dt;
    w.y -= w.vy * dt;
    if (w.ageSec >= w.maxAgeSec) {
      state.stinkWisps.splice(i, 1);
    }
  }

  return events;
}
