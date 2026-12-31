export const SCENE_W = 540;
export const SCENE_H = 310;

export const BELT_Y = 122;
export const BELT_HEIGHT = 76;

export const TUNNEL_MIN_X = 160;
export const TUNNEL_MAX_X = 380;
export const TUNNEL_CENTER_X = (TUNNEL_MIN_X + TUNNEL_MAX_X) / 2;

export const SEIZE_CHUTE_RECT = {
  x: 185,
  y: 218,
  w: 200,
  h: 80,
} as const;
export const CHUTE_CENTER_X = SEIZE_CHUTE_RECT.x + SEIZE_CHUTE_RECT.w / 2;
export const CHUTE_CENTER_Y = SEIZE_CHUTE_RECT.y + SEIZE_CHUTE_RECT.h / 2;
export const CHUTE_PAD_PX = 16;

export const NORMAL_BELT_SPEED = 94;
export const SLOW_BELT_SPEED = 36;
export const TARGET_SEIZURES = 3;

export const SPAWN_X = -52;
export const SPAWN_CLEARANCE_X = 115;
export const ESCAPE_X = SCENE_W + 46;

export const TOSS_DURATION_SEC = 0.28;
export const RETURN_DURATION_SEC = 0.22;

export type BagShellType = 'hardshell' | 'briefcase' | 'expat_carton' | 'duffel';
export type XrayContentKind =
  | 'saree_dates'
  | 'laptop_kit'
  | 'hilsa_fish'
  | 'gold_bars'
  | 'sweetbox_gold'
  | 'offshore_cash_gold';

export type BagStatus =
  | 'on_belt'
  | 'dragging'
  | 'tossing_to_chute'
  | 'returning_to_belt';

export interface LuggageArchetype {
  id: string;
  shellType: BagShellType;
  outerColor: string;
  stripeColor: string;
  w: number;
  h: number;
  isContraband: boolean;
  labelBn: string;
  stickerText?: string;
  xrayKind: XrayContentKind;
}

export const LUGGAGE_ARCHETYPES: readonly LuggageArchetype[] = [
  // 3 Innocent Expat / Passenger Bags
  {
    id: 'expat_dates_saree',
    shellType: 'expat_carton',
    outerColor: '#c99b66',
    stripeColor: '#e9d8a6',
    w: 78,
    h: 54,
    isContraband: false,
    labelBn: 'প্রবাসীর উপহার ও শাড়ি',
    stickerText: 'DAC',
    xrayKind: 'saree_dates',
  },
  {
    id: 'student_laptop',
    shellType: 'duffel',
    outerColor: '#2b6cb0',
    stripeColor: '#90cdf4',
    w: 76,
    h: 50,
    isContraband: false,
    labelBn: 'স্টুডেন্টের ল্যাপটপ',
    stickerText: 'CABIN',
    xrayKind: 'laptop_kit',
  },
  {
    id: 'padma_hilsa',
    shellType: 'hardshell',
    outerColor: '#94a3b8',
    stripeColor: '#38bdf8',
    w: 78,
    h: 52,
    isContraband: false,
    labelBn: 'পদ্মার ইলিশ ও আচার',
    stickerText: 'COOL',
    xrayKind: 'hilsa_fish',
  },
  // 3 Contraband Smuggler Bags
  {
    id: 'vip_gold_bars',
    shellType: 'hardshell',
    outerColor: '#1e2430',
    stripeColor: '#d4a65a',
    w: 80,
    h: 54,
    isContraband: true,
    labelBn: 'ভিআইপি লাগেজে স্বর্ণের বার!',
    stickerText: 'VIP',
    xrayKind: 'gold_bars',
  },
  {
    id: 'sweetbox_bullion',
    shellType: 'expat_carton',
    outerColor: '#b97e4c',
    stripeColor: '#e11d48',
    w: 76,
    h: 52,
    isContraband: true,
    labelBn: 'মিষ্টির বক্সে স্বর্ণের বিস্কুট!',
    stickerText: 'মিষ্টি',
    xrayKind: 'sweetbox_gold',
  },
  {
    id: 'offshore_briefcase',
    shellType: 'briefcase',
    outerColor: '#2f2724',
    stripeColor: '#a16207',
    w: 74,
    h: 50,
    isContraband: true,
    labelBn: 'পাচারের স্বর্ণ ও হুন্ডি ক্যাশ!',
    stickerText: 'PRI',
    xrayKind: 'offshore_cash_gold',
  },
];

const INNOCENT_ARCHETYPES = LUGGAGE_ARCHETYPES.filter((a) => !a.isContraband);
const CONTRABAND_ARCHETYPES = LUGGAGE_ARCHETYPES.filter((a) => a.isContraband);

export interface LuggageBag {
  id: number;
  archetypeId: string;
  shellType: BagShellType;
  outerColor: string;
  stripeColor: string;
  w: number;
  h: number;
  isContraband: boolean;
  labelBn: string;
  stickerText?: string;
  xrayKind: XrayContentKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  scale: number;
  status: BagStatus;
  pingedCenter: boolean;
  animProgress: number;
  animStartX: number;
  animStartY: number;
  targetX: number;
  grabbedAtMs: number;
}

export interface XraySimulationState {
  bags: LuggageBag[];
  spawnQueue: LuggageArchetype[];
  nextBagId: number;
  treadOffset: number;
  seizedCount: number;
  missedCount: number;
  wrongCount: number;
}

export type XraySimEvent =
  | { type: 'xray_ping'; bag: LuggageBag }
  | { type: 'contraband_escaped'; bag: LuggageBag }
  | { type: 'innocent_cleared'; bag: LuggageBag }
  | { type: 'seized_contraband'; bag: LuggageBag }
  | { type: 'wrong_seizure'; bag: LuggageBag };

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.min(Math.max(rng(), 0), 0.999999) * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function buildBalancedBatch(rng: () => number): LuggageArchetype[] {
  const innocents = shuffle(INNOCENT_ARCHETYPES, rng);
  const contrabands = shuffle(CONTRABAND_ARCHETYPES, rng);
  // Guarantee 3 contraband bags inside every 6-bag batch with max 2 innocent in a row
  const flags = shuffle([true, true, true, false, false, false], rng);
  // Enforce no 3 consecutive innocents
  for (let i = 0; i <= flags.length - 3; i++) {
    if (!flags[i] && !flags[i + 1] && !flags[i + 2]) {
      const swapIdx = flags.findIndex((f, idx) => f && (idx < i || idx > i + 2));
      if (swapIdx >= 0) {
        flags[i + 2] = true;
        flags[swapIdx] = false;
      }
    }
  }
  const batch: LuggageArchetype[] = [];
  let ci = 0;
  let ii = 0;
  for (const isC of flags) {
    if (isC) {
      batch.push(contrabands[ci++ % contrabands.length]);
    } else {
      batch.push(innocents[ii++ % innocents.length]);
    }
  }
  return batch;
}

function makeBag(id: number, arch: LuggageArchetype, x: number): LuggageBag {
  return {
    id,
    archetypeId: arch.id,
    shellType: arch.shellType,
    outerColor: arch.outerColor,
    stripeColor: arch.stripeColor,
    w: arch.w,
    h: arch.h,
    isContraband: arch.isContraband,
    labelBn: arch.labelBn,
    stickerText: arch.stickerText,
    xrayKind: arch.xrayKind,
    x,
    y: BELT_Y,
    vx: 0,
    vy: 0,
    angle: 0,
    scale: 1,
    status: 'on_belt',
    pingedCenter: false,
    animProgress: 0,
    animStartX: x,
    animStartY: BELT_Y,
    targetX: x,
    grabbedAtMs: 0,
  };
}

export function createInitialXrayState(
  rng: () => number = Math.random,
): XraySimulationState {
  const queue = [...buildBalancedBatch(rng), ...buildBalancedBatch(rng)];
  const firstArch = queue.shift()!;
  return {
    bags: [makeBag(1, firstArch, 40)],
    spawnQueue: queue,
    nextBagId: 2,
    treadOffset: 0,
    seizedCount: 0,
    missedCount: 0,
    wrongCount: 0,
  };
}

export function canGrabBag(bag: LuggageBag): boolean {
  return bag.status === 'on_belt' && bag.x + bag.w * 0.5 >= TUNNEL_MIN_X - 8;
}

export function evaluateBagRelease(
  bag: LuggageBag,
  vx: number,
  vy: number,
): 'tossing_to_chute' | 'returning_to_belt' {
  const minX = SEIZE_CHUTE_RECT.x - CHUTE_PAD_PX;
  const maxX = SEIZE_CHUTE_RECT.x + SEIZE_CHUTE_RECT.w + CHUTE_PAD_PX;
  const minY = SEIZE_CHUTE_RECT.y - CHUTE_PAD_PX;
  const maxY = SEIZE_CHUTE_RECT.y + SEIZE_CHUTE_RECT.h + CHUTE_PAD_PX;

  const inside = (px: number, py: number) =>
    px >= minX && px <= maxX && py >= minY && py <= maxY;

  const projX = bag.x + vx * 0.11;
  const projY = bag.y + vy * 0.11;
  return inside(bag.x, bag.y) || inside(projX, projY)
    ? 'tossing_to_chute'
    : 'returning_to_belt';
}

export function startTossToChute(bag: LuggageBag, vx: number, vy: number): void {
  bag.status = 'tossing_to_chute';
  bag.animProgress = 0;
  bag.animStartX = bag.x;
  bag.animStartY = bag.y;
  bag.vx = vx * 0.25;
  bag.vy = vy * 0.25;
}

export function startReturnToBelt(bag: LuggageBag): void {
  bag.status = 'returning_to_belt';
  bag.animProgress = 0;
  bag.animStartX = bag.x;
  bag.animStartY = bag.y;
  bag.targetX = Math.min(Math.max(bag.x, 60), SCENE_W - 70);
  bag.vx = 0;
  bag.vy = 0;
}

export function stepConveyorSimulation(
  state: XraySimulationState,
  dtSec: number,
  beltSlowHeld: boolean,
  rng: () => number = Math.random,
): XraySimEvent[] {
  const events: XraySimEvent[] = [];
  if (!Number.isFinite(dtSec) || dtSec <= 0) return events;

  const dt = Math.min(dtSec, 0.05);
  const speed = beltSlowHeld ? SLOW_BELT_SPEED : NORMAL_BELT_SPEED;
  state.treadOffset = (state.treadOffset + speed * dt) % 28;

  // Move and resolve bags
  for (let i = state.bags.length - 1; i >= 0; i--) {
    const bag = state.bags[i];

    if (bag.status === 'on_belt') {
      bag.x += speed * dt;
      bag.y = BELT_Y;
      bag.angle *= Math.pow(0.01, dt);
      bag.scale = 1;

      if (!bag.pingedCenter && bag.x >= TUNNEL_CENTER_X) {
        bag.pingedCenter = true;
        events.push({ type: 'xray_ping', bag });
      }

      if (bag.x > ESCAPE_X) {
        state.bags.splice(i, 1);
        if (bag.isContraband) {
          state.missedCount += 1;
          events.push({ type: 'contraband_escaped', bag });
          // Enqueue replacement contraband bag so soft-locking is impossible
          const replArch =
            CONTRABAND_ARCHETYPES[
              Math.floor(Math.min(Math.max(rng(), 0), 0.999999) * CONTRABAND_ARCHETYPES.length)
            ];
          state.spawnQueue.splice(Math.min(2, state.spawnQueue.length), 0, replArch);
        } else {
          events.push({ type: 'innocent_cleared', bag });
        }
      }
      continue;
    }

    if (bag.status === 'tossing_to_chute') {
      bag.animProgress += dt / TOSS_DURATION_SEC;
      const t = Math.min(1, bag.animProgress);
      bag.vy += 980 * dt;
      const ease = 1 - Math.pow(1 - t, 2);
      bag.x = bag.animStartX + (CHUTE_CENTER_X - bag.animStartX) * ease;
      bag.y = bag.animStartY + (CHUTE_CENTER_Y - bag.animStartY) * (t * t);
      bag.angle += (bag.isContraband ? 3.4 : -4.2) * dt;
      bag.scale = 1 - 0.65 * t;

      if (bag.animProgress >= 1) {
        if (bag.isContraband) {
          state.seizedCount += 1;
          state.bags.splice(i, 1);
          events.push({ type: 'seized_contraband', bag });
        } else {
          state.wrongCount += 1;
          events.push({ type: 'wrong_seizure', bag });
          // Bounce innocent bag safely back onto belt with zero progress loss
          startReturnToBelt(bag);
          bag.targetX = Math.min(Math.max(bag.animStartX, 180), SCENE_W - 90);
          bag.scale = 1;
        }
      }
      continue;
    }

    if (bag.status === 'returning_to_belt') {
      bag.animProgress += dt / RETURN_DURATION_SEC;
      const t = Math.min(1, bag.animProgress);
      const ease = 1 - Math.pow(1 - t, 3);
      const bounce = Math.sin(t * Math.PI) * 14;
      bag.x = bag.animStartX + (bag.targetX - bag.animStartX) * ease;
      bag.y = bag.animStartY + (BELT_Y - bag.animStartY) * ease - bounce;
      bag.angle *= 1 - ease * 0.4;
      bag.scale = 1;

      if (bag.animProgress >= 1) {
        bag.status = 'on_belt';
        bag.x = bag.targetX;
        bag.y = BELT_Y;
        bag.angle = 0;
        bag.vx = 0;
        bag.vy = 0;
      }
    }
  }

  // Ensure queue always has ample bags
  if (state.spawnQueue.length < 4) {
    state.spawnQueue.push(...buildBalancedBatch(rng));
  }

  // Spawn next bag when leftmost on-belt bag has cleared SPAWN_CLEARANCE_X
  let leftmostBeltX = Infinity;
  for (const b of state.bags) {
    if (b.status === 'on_belt' && b.x < leftmostBeltX) {
      leftmostBeltX = b.x;
    }
  }
  if (leftmostBeltX >= SPAWN_CLEARANCE_X) {
    const nextArch = state.spawnQueue.shift()!;
    state.bags.push(makeBag(state.nextBagId++, nextArch, SPAWN_X));
  }

  return events;
}
