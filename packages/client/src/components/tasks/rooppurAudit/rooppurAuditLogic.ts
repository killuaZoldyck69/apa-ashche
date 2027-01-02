export const SCENE_W = 540;
export const SCENE_H = 340;

export const CLIPBOARD_RECT = { x: 34, y: 14, w: 472, h: 312 } as const;
export const LEDGER_RECT = { x: 48, y: 26, w: 444, h: 288 } as const;

export const ROWS_TOP_Y = 94;
export const ROW_HEIGHT = 35;
export const ROW_COUNT = 6;
export const PRICE_COL_X = 412;

export const LENS_RADIUS_PX = 56;
export const LENS_ZOOM_FACTOR = 1.38;
export const INSPECT_FOCUS_SEC = 0.28;
export const TARGET_STAMPS = 3;

export const STAMP_SLAM_DURATION_SEC = 0.14;
export const STAMP_DROP_TOTAL_SEC = 0.26; // 140ms slam down + 120ms lift away

interface CatalogEntry {
  id: string;
  itemBn: string;
  qtyLabel: string;
  surfacePriceBn: string;
  truePriceBn: string;
  hiddenNoteBn: string;
}

export const SCAM_CATALOG: readonly CatalogEntry[] = [
  {
    id: 'balish_unit',
    itemBn: '১টি বালিশ',
    qtyLabel: '১ পিস',
    surfacePriceBn: '৳৫৯',
    truePriceBn: '৳৫,৯৫৭',
    hiddenNoteBn: 'হোয়াইটনারে লুকানো ৯৫৭!',
  },
  {
    id: 'balish_lift',
    itemBn: 'বালিশ তোলার লিফট ভাড়া',
    qtyLabel: '১ ট্রিপ',
    surfacePriceBn: '৳৭৬',
    truePriceBn: '৳৭৬০',
    hiddenNoteBn: 'প্রতি বালিশে ১০ গুণ!',
  },
  {
    id: 'electric_kettle',
    itemBn: 'ইলেকট্রিক কেটলি',
    qtyLabel: '১ পিস',
    surfacePriceBn: '৳৫৩১',
    truePriceBn: '৳৫,৩১৩',
    hiddenNoteBn: 'তোলার খরচ আলাদা ৳২,৯৪৫!',
  },
  {
    id: 'room_iron',
    itemBn: 'রুমের ইস্ত্রি (আয়রন)',
    qtyLabel: '১ পিস',
    surfacePriceBn: '৳৪১৫',
    truePriceBn: '৳৪,১৫৪',
    hiddenNoteBn: 'ভুয়া ইমপোর্ট শূন্য!',
  },
  {
    id: 'washing_machine_lift',
    itemBn: 'ওয়াশিং মেশিন তোলা',
    qtyLabel: '১ সেট',
    surfacePriceBn: '৳৩০৪',
    truePriceBn: '৳৩০,৪১৯',
    hiddenNoteBn: 'সিঁড়ি ভাড়া ৩০ হাজার!',
  },
  {
    id: 'bed_carry_wage',
    itemBn: 'খাট তোলার মজুরি',
    qtyLabel: '১ পিস',
    surfacePriceBn: '৳১০৭',
    truePriceBn: '৳১০,৭৭৩',
    hiddenNoteBn: '২ তলায় তুলতেই ১০ হাজার!',
  },
];

export const LEGIT_CATALOG: readonly CatalogEntry[] = [
  {
    id: 'ceiling_fan',
    itemBn: 'সিলিং ফ্যান (স্ট্যান্ডার্ড)',
    qtyLabel: '১ পিস',
    surfacePriceBn: '৳৩,২০০',
    truePriceBn: '৳৩,২০০',
    hiddenNoteBn: '✓ ন্যায্য বাজারদর',
  },
  {
    id: 'study_lamp',
    itemBn: 'স্টাডি টেবিল ল্যাম্প',
    qtyLabel: '১ পিস',
    surfacePriceBn: '৳৮৫০',
    truePriceBn: '৳৮৫০',
    hiddenNoteBn: '✓ যাচাইকৃত রশিদ',
  },
  {
    id: 'window_curtain',
    itemBn: 'জানালার সুতি পর্দা',
    qtyLabel: '২ সেট',
    surfacePriceBn: '৳১,৪০০',
    truePriceBn: '৳১,৪০০',
    hiddenNoteBn: '✓ সঠিক ভাউচার',
  },
  {
    id: 'dining_chair',
    itemBn: 'কাঠের ডাইনিং চেয়ার',
    qtyLabel: '১ পিস',
    surfacePriceBn: '৳২,৬০০',
    truePriceBn: '৳২,৬০০',
    hiddenNoteBn: '✓ অনুমোদিত দাম',
  },
  {
    id: 'water_filter',
    itemBn: 'পানির ফিল্টার জার',
    qtyLabel: '১ পিস',
    surfacePriceBn: '৳১,৯৫০',
    truePriceBn: '৳১,৯৫০',
    hiddenNoteBn: '✓ ন্যায্য বাজারদর',
  },
];

export interface AuditRow {
  id: string;
  rowIndex: number;
  itemBn: string;
  qtyLabel: string;
  surfacePriceBn: string;
  truePriceBn: string;
  hiddenNoteBn: string;
  isScam: boolean;
  inspectProgress: number;
  revealed: boolean;
  stamped: boolean;
  stampAngleRad: number;
  stampSlamProgress: number;
  rect: { x: number; y: number; w: number; h: number };
  priceCenterX: number;
  priceCenterY: number;
}

export interface InkSplatter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  ageSec: number;
  maxAgeSec: number;
}

export interface StampDropAnim {
  x: number;
  y: number;
  angleRad: number;
  ageSec: number;
  durationSec: number;
}

export type AuditEvent =
  | { type: 'scam_exposed'; row: AuditRow }
  | { type: 'legit_verified'; row: AuditRow }
  | { type: 'scam_stamped'; row: AuditRow; stampedCount: number }
  | { type: 'audit_completed'; row: AuditRow }
  | { type: 'need_inspection'; row: AuditRow }
  | { type: 'wrong_legit_stamp'; row: AuditRow }
  | { type: 'noop' };

export interface RooppurAuditState {
  rows: AuditRow[];
  lensX: number;
  lensY: number;
  lensVelX: number;
  lensVelY: number;
  stampedCount: number;
  revealedScamCount: number;
  wrongStampCount: number;
  shakeMs: number;
  inkSplatters: InkSplatter[];
  activeStampDrop: StampDropAnim | null;
  elapsedSec: number;
  completed: boolean;
}

function shuffleArray<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function clampLensToDesk(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.min(Math.max(x, 42), SCENE_W - 42),
    y: Math.min(Math.max(y, 34), SCENE_H - 34),
  };
}

export function createInitialAuditState(
  rng: () => number = Math.random,
): RooppurAuditState {
  const pickedScams = shuffleArray([...SCAM_CATALOG], rng)
    .slice(0, TARGET_STAMPS)
    .map((entry) => ({ entry, isScam: true }));
  const pickedLegit = shuffleArray([...LEGIT_CATALOG], rng)
    .slice(0, ROW_COUNT - TARGET_STAMPS)
    .map((entry) => ({ entry, isScam: false }));

  const combined = shuffleArray([...pickedScams, ...pickedLegit], rng);

  const rows: AuditRow[] = combined.map(({ entry, isScam }, rowIndex) => {
    const rect = {
      x: LEDGER_RECT.x + 12,
      y: ROWS_TOP_Y + rowIndex * ROW_HEIGHT,
      w: LEDGER_RECT.w - 24,
      h: ROW_HEIGHT - 2,
    };
    return {
      id: entry.id,
      rowIndex,
      itemBn: entry.itemBn,
      qtyLabel: entry.qtyLabel,
      surfacePriceBn: entry.surfacePriceBn,
      truePriceBn: entry.truePriceBn,
      hiddenNoteBn: entry.hiddenNoteBn,
      isScam,
      inspectProgress: 0,
      revealed: false,
      stamped: false,
      stampAngleRad: 0,
      stampSlamProgress: 0,
      rect,
      priceCenterX: PRICE_COL_X,
      priceCenterY: rect.y + rect.h / 2,
    };
  });

  return {
    rows,
    lensX: 160,
    lensY: 170,
    lensVelX: 0,
    lensVelY: 0,
    stampedCount: 0,
    revealedScamCount: 0,
    wrongStampCount: 0,
    shakeMs: 0,
    inkSplatters: [],
    activeStampDrop: null,
    elapsedSec: 0,
    completed: false,
  };
}

export function findRowUnderPoint(
  state: RooppurAuditState,
  px: number,
  py: number,
): AuditRow | null {
  for (const row of state.rows) {
    if (
      px >= row.rect.x &&
      px <= row.rect.x + row.rect.w &&
      py >= row.rect.y &&
      py <= row.rect.y + row.rect.h
    ) {
      return row;
    }
  }
  return null;
}

export function findRevealedScamUnderLens(
  state: RooppurAuditState,
): AuditRow | null {
  const row = findRowUnderPoint(state, state.lensX, state.lensY);
  if (row && row.isScam && row.revealed && !row.stamped) {
    return row;
  }
  // Also allow generous proximity matching against the price zone inside the lens
  for (const r of state.rows) {
    if (!r.isScam || !r.revealed || r.stamped) continue;
    if (
      Math.hypot(r.priceCenterX - state.lensX, r.priceCenterY - state.lensY) <=
      LENS_RADIUS_PX * 0.92
    ) {
      return r;
    }
  }
  return null;
}

export function stepAuditSimulation(
  state: RooppurAuditState,
  dtSec: number,
  lensTarget: { x: number; y: number },
  _rng: () => number = Math.random,
): AuditEvent[] {
  const dt = Math.min(Math.max(dtSec, 0), 0.033);
  if (dt <= 0) return [];

  const events: AuditEvent[] = [];
  state.elapsedSec += dt;

  // Smoothly glide magnifying lens toward pointer target
  const clamped = clampLensToDesk(lensTarget.x, lensTarget.y);
  const alpha = 1 - Math.exp(-26 * dt);
  const prevX = state.lensX;
  const prevY = state.lensY;
  state.lensX += (clamped.x - state.lensX) * alpha;
  state.lensY += (clamped.y - state.lensY) * alpha;
  state.lensVelX = (state.lensX - prevX) / dt;
  state.lensVelY = (state.lensY - prevY) / dt;

  // Optical focus inspection detection
  if (!state.completed) {
    const focusRadius = LENS_RADIUS_PX * 0.92;
    for (const row of state.rows) {
      if (row.stamped || row.revealed) continue;
      const dist = Math.hypot(
        row.priceCenterX - state.lensX,
        row.priceCenterY - state.lensY,
      );
      if (dist <= focusRadius) {
        row.inspectProgress = Math.min(
          1,
          row.inspectProgress + dt / INSPECT_FOCUS_SEC,
        );
        if (row.inspectProgress >= 1) {
          row.revealed = true;
          if (row.isScam) {
            state.revealedScamCount += 1;
            events.push({ type: 'scam_exposed', row });
          } else {
            events.push({ type: 'legit_verified', row });
          }
        }
      }
    }
  }

  // Advance stamped row elastic drop-slam progress
  for (const row of state.rows) {
    if (row.stamped && row.stampSlamProgress < 1) {
      row.stampSlamProgress = Math.min(
        1,
        row.stampSlamProgress + dt / STAMP_SLAM_DURATION_SEC,
      );
    }
  }

  // Advance 3D wooden rubber-stamp drop animation
  if (state.activeStampDrop) {
    state.activeStampDrop.ageSec += dt;
    if (state.activeStampDrop.ageSec >= state.activeStampDrop.durationSec) {
      state.activeStampDrop = null;
    }
  }

  // Decay desk micro-shake
  if (state.shakeMs > 0) {
    state.shakeMs = Math.max(0, state.shakeMs - dt * 1000);
  }

  // Advance crimson ink droplets
  for (let i = state.inkSplatters.length - 1; i >= 0; i--) {
    const s = state.inkSplatters[i];
    s.ageSec += dt;
    if (s.ageSec >= s.maxAgeSec) {
      // Settle dried droplets permanently on paper? Keep brief lively splash then fade out cleanly.
      state.inkSplatters.splice(i, 1);
      continue;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= Math.pow(0.08, dt);
    s.vy *= Math.pow(0.08, dt);
    s.alpha = Math.max(0, 1 - s.ageSec / s.maxAgeSec);
  }

  return events;
}

export function attemptStampAt(
  state: RooppurAuditState,
  px: number,
  py: number,
  rng: () => number = Math.random,
): AuditEvent {
  if (state.completed) {
    return { type: 'noop' };
  }

  const row =
    findRowUnderPoint(state, px, py) ??
    findRevealedScamUnderLens(state) ??
    findRowUnderPoint(state, state.lensX, state.lensY);

  if (!row || row.stamped) {
    return { type: 'noop' };
  }

  if (!row.revealed) {
    return { type: 'need_inspection', row };
  }

  if (!row.isScam) {
    state.wrongStampCount += 1;
    state.shakeMs = 80;
    return { type: 'wrong_legit_stamp', row };
  }

  // Case 1: Valid revealed scam row — SLAM!
  row.stamped = true;
  row.stampSlamProgress = 0;
  row.stampAngleRad = (rng() * 2 - 1) * 0.08;
  state.shakeMs = 150;
  state.stampedCount += 1;

  const stampX = row.priceCenterX - 6;
  const stampY = row.priceCenterY;
  state.activeStampDrop = {
    x: stampX,
    y: stampY,
    angleRad: row.stampAngleRad,
    ageSec: 0,
    durationSec: STAMP_DROP_TOTAL_SEC,
  };

  // Spawn 10–14 crimson ink-droplet splatters
  const count = 10 + Math.floor(rng() * 5);
  for (let i = 0; i < count; i++) {
    const ang = rng() * Math.PI * 2;
    const speed = 35 + rng() * 95;
    state.inkSplatters.push({
      x: stampX + (rng() - 0.5) * 44,
      y: stampY + (rng() - 0.5) * 14,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      r: 1.5 + rng() * 2.8,
      alpha: 1,
      ageSec: 0,
      maxAgeSec: 0.45 + rng() * 0.35,
    });
  }

  if (state.stampedCount >= TARGET_STAMPS) {
    state.completed = true;
    return { type: 'audit_completed', row };
  }

  return { type: 'scam_stamped', row, stampedCount: state.stampedCount };
}
