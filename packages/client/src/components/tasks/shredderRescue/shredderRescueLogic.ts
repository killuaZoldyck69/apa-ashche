export const SCENE_W = 520;
export const SCENE_H = 340;

export const SAFE_TRAY_RECT = {
  x: 90,
  y: 8,
  w: 340,
  h: 70,
} as const;
export const SAFE_RELEASE_Y = 92;

export const SHREDDER_SLOT_Y = 224;
export const SHREDDER_SLOT_MIN_X = 72;
export const SHREDDER_SLOT_MAX_X = 448;

export const BIN_WINDOW_RECT = {
  x: 96,
  y: 248,
  w: 328,
  h: 78,
} as const;

export const SHEET_W = 112;
export const SHEET_H = 124;
export const TARGET_RESCUES = 4;

export const DESTRUCTION_BITE_THRESHOLD = 0.72;
export const JAM_DURATION_MS = 1_600;
export const JAM_COOLDOWN_MS = 4_500;
export const SPAWN_COOLDOWN_MS = 1_550;
export const MAX_SIMULTANEOUS_SHEETS = 2;
export const MAX_CONFETTI_STRIPS = 90;

export const SPAWN_LANES = [148, 260, 372] as const;

export type SheetKind = 'audit' | 'junk';
export type SheetStatus =
  | 'feeding'
  | 'grabbed'
  | 'flying_to_tray'
  | 'bouncing_back'
  | 'shredded';

export interface SheetTemplate {
  kind: SheetKind;
  titleBn: string;
  codeLabel: string;
}

export const AUDIT_TEMPLATES: readonly SheetTemplate[] = [
  { kind: 'audit', titleBn: 'বালিশ প্রকল্পের আসল বিল', codeLabel: 'AUDIT-5957' },
  { kind: 'audit', titleBn: 'সুইস ব্যাংক পাচার তালিকা', codeLabel: 'OFFSHORE-01' },
  { kind: 'audit', titleBn: '৫০০ কোটির মশা প্রজেক্ট', codeLabel: 'MOSQUITO-500' },
  { kind: 'audit', titleBn: 'ভুয়া ভোটারের আসল ফাইল', codeLabel: 'VOTER-172' },
  { kind: 'audit', titleBn: 'বেগমপাড়া প্লট দলিল', codeLabel: 'TORONTO-VIP' },
  { kind: 'audit', titleBn: 'গোপন টেন্ডার ও কমিশন', codeLabel: 'TENDER-X' },
];

export const JUNK_TEMPLATES: readonly SheetTemplate[] = [
  { kind: 'junk', titleBn: 'ক্যান্টিনের লাঞ্চ মেনু', codeLabel: 'JUNK-MENU' },
  { kind: 'junk', titleBn: 'পুরোনো মিটিং চা বিল', codeLabel: 'JUNK-TEA' },
];

export interface ShredderSheet {
  id: string;
  kind: SheetKind;
  titleBn: string;
  codeLabel: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  tiltRad: number;
  status: SheetStatus;
  shredFraction: number;
  maxShredFraction: number;
  tension: number;
  animTimer: number;
}

export interface ShredStrip {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  angle: number;
  spin: number;
  color: string;
  settled: boolean;
}

export interface PointerTarget {
  sheetId: string;
  x: number;
  y: number;
}

export interface ShredderState {
  sheets: ShredderSheet[];
  deck: SheetTemplate[];
  nextSheetSeq: number;
  rescuedCount: number;
  shreddedAuditCount: number;
  motorJamUntilMs: number;
  motorJamReadyAtMs: number;
  lastSpawnAtMs: number;
  toothAngleRad: number;
  confettiStrips: ShredStrip[];
}

export type ShredderSimEvent =
  | { type: 'audit_rescued'; closeCall: boolean; sheet: ShredderSheet }
  | { type: 'junk_rejected'; sheet: ShredderSheet }
  | { type: 'audit_shredded'; sheet: ShredderSheet }
  | { type: 'junk_shredded'; sheet: ShredderSheet };

function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(clamp(rng(), 0, 0.999999) * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function buildDeck(rng: () => number): SheetTemplate[] {
  const audits = shuffle(AUDIT_TEMPLATES, rng);
  const junks = shuffle(JUNK_TEMPLATES, rng);
  const deck: SheetTemplate[] = [];
  let ji = 0;

  for (let i = 0; i < audits.length; i++) {
    deck.push(audits[i]);
    // Interleave at most 1 junk memo every 2–3 audit files
    if ((i + 1) % 2 === 0 && ji < junks.length) {
      deck.push(junks[ji++]);
    }
  }
  return deck;
}

function makeSheet(
  id: string,
  tpl: SheetTemplate,
  x: number,
  y: number,
): ShredderSheet {
  return {
    id,
    kind: tpl.kind,
    titleBn: tpl.titleBn,
    codeLabel: tpl.codeLabel,
    x: clamp(x, 128, 392),
    y,
    w: SHEET_W,
    h: SHEET_H,
    vy: 0,
    tiltRad: 0,
    status: 'feeding',
    shredFraction: 0,
    maxShredFraction: 0,
    tension: 0,
    animTimer: 0,
  };
}

export function createInitialShredderState(
  rng: () => number = Math.random,
): ShredderState {
  const deck = buildDeck(rng);
  const firstAuditIdx = deck.findIndex((t) => t.kind === 'audit');
  const firstTpl = firstAuditIdx >= 0 ? deck.splice(firstAuditIdx, 1)[0] : AUDIT_TEMPLATES[0];

  return {
    sheets: [makeSheet('sheet_1', firstTpl, 260, 74)],
    deck,
    nextSheetSeq: 2,
    rescuedCount: 0,
    shreddedAuditCount: 0,
    motorJamUntilMs: 0,
    motorJamReadyAtMs: 0,
    lastSpawnAtMs: 0,
    toothAngleRad: 0,
    confettiStrips: [],
  };
}

export function triggerMotorJam(state: ShredderState, nowMs: number): boolean {
  if (nowMs < state.motorJamReadyAtMs) return false;
  state.motorJamUntilMs = nowMs + JAM_DURATION_MS;
  state.motorJamReadyAtMs = nowMs + JAM_COOLDOWN_MS;
  return true;
}

export function hitTestSheet(
  sheets: readonly ShredderSheet[],
  px: number,
  py: number,
): string | null {
  const pad = 10;
  for (let i = sheets.length - 1; i >= 0; i--) {
    const sh = sheets[i];
    if (sh.status !== 'feeding') continue;
    const minX = sh.x - sh.w / 2 - pad;
    const maxX = sh.x + sh.w / 2 + pad;
    const minY = sh.y - pad;
    const maxY = Math.min(sh.y + sh.h, SHREDDER_SLOT_Y + 8) + pad;
    if (px >= minX && px <= maxX && py >= minY && py <= maxY) {
      return sh.id;
    }
  }
  return null;
}

function spawnConfettiForSheet(
  state: ShredderState,
  sheet: ShredderSheet,
  rng: () => number,
): void {
  const count = 14 + Math.floor(rng() * 5); // 14..18 strips
  const palette =
    sheet.kind === 'audit'
      ? ['#f7edd5', '#f2e0b6', '#d85745', '#e8c47a']
      : ['#cbd5e1', '#94a3b8', '#e2e8f0'];

  for (let i = 0; i < count; i++) {
    const sx = clamp(
      sheet.x + (rng() - 0.5) * (sheet.w * 0.85),
      BIN_WINDOW_RECT.x + 8,
      BIN_WINDOW_RECT.x + BIN_WINDOW_RECT.w - 8,
    );
    state.confettiStrips.push({
      x: sx,
      y: BIN_WINDOW_RECT.y + 4 + rng() * 8,
      vx: (rng() - 0.5) * 44,
      vy: 30 + rng() * 55,
      w: 4 + rng() * 3,
      h: 14 + rng() * 12,
      angle: (rng() - 0.5) * 0.8,
      spin: (rng() - 0.5) * 4.5,
      color: palette[Math.floor(rng() * palette.length)],
      settled: false,
    });
  }

  if (state.confettiStrips.length > MAX_CONFETTI_STRIPS) {
    state.confettiStrips.splice(0, state.confettiStrips.length - MAX_CONFETTI_STRIPS);
  }
}

export function stepShredderSimulation(
  state: ShredderState,
  dtSec: number,
  nowMs: number,
  pointerTarget: PointerTarget | null,
  rng: () => number = Math.random,
): ShredderSimEvent[] {
  const events: ShredderSimEvent[] = [];
  if (!Number.isFinite(dtSec) || dtSec <= 0) return events;

  const dt = Math.min(dtSec, 0.05);
  const jammed = nowMs < state.motorJamUntilMs;

  if (!jammed) {
    state.toothAngleRad = (state.toothAngleRad + dt * 6.5) % (Math.PI * 2);
  }

  // Track active non-completed sheets for spawning
  const activeCount = state.sheets.filter(
    (s) => s.status === 'feeding' || s.status === 'grabbed' || s.status === 'bouncing_back',
  ).length;

  if (
    activeCount < MAX_SIMULTANEOUS_SHEETS &&
    nowMs - state.lastSpawnAtMs >= SPAWN_COOLDOWN_MS
  ) {
    if (state.deck.length < 3) {
      state.deck.push(...buildDeck(rng));
    }
    const occupiedLanes = state.sheets
      .filter((s) => s.status === 'feeding' || s.status === 'grabbed')
      .map((s) => s.x);
    const openLanes = SPAWN_LANES.filter(
      (lx) => occupiedLanes.every((ox) => Math.abs(ox - lx) >= 100),
    );
    const pool = openLanes.length > 0 ? openLanes : SPAWN_LANES;
    const laneX = pool[Math.floor(clamp(rng(), 0, 0.999999) * pool.length)];
    const nextTpl = state.deck.shift()!;
    state.sheets.push(makeSheet(`sheet_${state.nextSheetSeq++}`, nextTpl, laneX, 24));
    state.lastSpawnAtMs = nowMs;
  }

  for (let i = state.sheets.length - 1; i >= 0; i--) {
    const sh = state.sheets[i];

    if (sh.status === 'flying_to_tray') {
      sh.animTimer += dt;
      sh.y += (SAFE_TRAY_RECT.y - sh.y) * Math.min(1, dt * 11);
      sh.x += (260 - sh.x) * Math.min(1, dt * 7);
      sh.tiltRad *= Math.pow(0.05, dt);
      sh.tension = 0;
      if (sh.animTimer >= 0.34) {
        state.sheets.splice(i, 1);
      }
      continue;
    }

    if (sh.status === 'bouncing_back') {
      sh.animTimer += dt;
      sh.vy += 280 * dt;
      sh.y += sh.vy * dt;
      sh.tiltRad *= Math.pow(0.2, dt);
      if (sh.y >= SAFE_RELEASE_Y + 26 || sh.animTimer >= 0.35) {
        sh.status = 'feeding';
        sh.vy = 20;
      }
      continue;
    }

    if (sh.status === 'shredded') {
      state.sheets.splice(i, 1);
      continue;
    }

    const biteDepth = clamp((sh.y + sh.h - SHREDDER_SLOT_Y) / sh.h, 0, 1);
    sh.shredFraction = biteDepth;
    if (biteDepth > sh.maxShredFraction) {
      sh.maxShredFraction = biteDepth;
    }

    if (sh.status === 'feeding') {
      const feedSpeed = jammed ? 0 : biteDepth > 0 ? 62 : 44;
      sh.vy = feedSpeed;
      sh.y += feedSpeed * dt;
      sh.tension = 0;
      sh.tiltRad *= Math.pow(0.08, dt);
    } else if (sh.status === 'grabbed') {
      const target =
        pointerTarget && pointerTarget.sheetId === sh.id ? pointerTarget : null;
      if (!target) {
        sh.status = 'feeding';
        continue;
      }

      // Smooth horizontal tracking inside feed slot bounds
      const prevX = sh.x;
      const clampedTargetX = clamp(target.x, 128, 392);
      sh.x += (clampedTargetX - sh.x) * Math.min(1, dt * 15);
      sh.tiltRad = clamp(((sh.x - prevX) / Math.max(0.008, dt)) * 0.0005, -0.22, 0.22);

      // Tug-of-war vertical physics: spring pull minus opposing roller resistance
      const motorResistance =
        biteDepth === 0 || jammed ? 18 : 115 + biteDepth * 105;
      const pullVel = (target.y - sh.y) * 14;
      const netVy = pullVel + motorResistance;
      const prevVy = sh.vy;
      sh.vy = prevVy + (netVy - prevVy) * Math.min(1, dt * 12);
      sh.y += sh.vy * dt;
      sh.y = Math.max(20, sh.y);

      sh.tension =
        biteDepth > 0 && !jammed && target.y < sh.y
          ? clamp((sh.y - target.y) / 90, 0, 1)
          : 0;

      // Recalculate bite depth after pull
      const newBite = clamp((sh.y + sh.h - SHREDDER_SLOT_Y) / sh.h, 0, 1);
      sh.shredFraction = newBite;
      if (newBite > sh.maxShredFraction) sh.maxShredFraction = newBite;

      const pulledFree =
        sh.y <= SAFE_RELEASE_Y ||
        (sh.y + sh.h <= SHREDDER_SLOT_Y - 12 && sh.vy < -180);

      if (pulledFree) {
        sh.tension = 0;
        if (sh.kind === 'audit') {
          sh.status = 'flying_to_tray';
          sh.animTimer = 0;
          state.rescuedCount += 1;
          events.push({
            type: 'audit_rescued',
            closeCall: sh.maxShredFraction >= 0.35,
            sheet: sh,
          });
        } else {
          sh.status = 'bouncing_back';
          sh.animTimer = 0;
          sh.vy = 110;
          events.push({ type: 'junk_rejected', sheet: sh });
        }
        continue;
      }
    }

    // Destruction threshold: ripped completely into bin
    const finalBite = clamp((sh.y + sh.h - SHREDDER_SLOT_Y) / sh.h, 0, 1);
    if (finalBite >= DESTRUCTION_BITE_THRESHOLD) {
      sh.status = 'shredded';
      spawnConfettiForSheet(state, sh, rng);
      state.sheets.splice(i, 1);

      if (sh.kind === 'audit') {
        state.shreddedAuditCount += 1;
        events.push({ type: 'audit_shredded', sheet: sh });
        // Automatically enqueue replacement audit file so soft-locking is impossible
        const repl =
          AUDIT_TEMPLATES[
            Math.floor(clamp(rng(), 0, 0.999999) * AUDIT_TEMPLATES.length)
          ];
        state.deck.splice(Math.min(1, state.deck.length), 0, repl);
      } else {
        events.push({ type: 'junk_shredded', sheet: sh });
      }
    }
  }

  // Advance tumbling paper confetti strips inside bin window
  const binFloor = BIN_WINDOW_RECT.y + BIN_WINDOW_RECT.h - 6;
  for (const st of state.confettiStrips) {
    if (st.settled) continue;
    st.vy += 180 * dt;
    st.vx *= Math.pow(0.28, dt);
    st.x = clamp(
      st.x + st.vx * dt,
      BIN_WINDOW_RECT.x + 6,
      BIN_WINDOW_RECT.x + BIN_WINDOW_RECT.w - 6,
    );
    st.y += st.vy * dt;
    st.angle += st.spin * dt;
    if (st.y >= binFloor - st.h * 0.35) {
      st.y = binFloor - st.h * 0.35 - Math.min(12, rng() * 12);
      st.settled = true;
    }
  }

  return events;
}
