import type { HatId } from './cosmetics.js';
import type { GamePhase, RoleId } from './index.js';
import type { ZoneId } from './map.js';
import type { MatchPresetId } from './settings.js';

export type FactionId = 'coalition' | 'underground' | 'syndicate';
export type ImpostorRoleId = 'sheikh_hasina' | 'chhatra_league' | 'pm_modi';

export type WinReason =
  | 'civic_stability'
  | 'impostors_detained'
  | 'impostor_parity'
  | 'return_panic'
  | 'muscle_wealth';

export interface RoleMeta {
  title: string;
  banglaTitle: string;
  faction: FactionId;
  color: string;
  objective: string;
}

export const ROLE_METADATA: Record<RoleId, RoleMeta> = {
  citizen: {
    title: 'Citizen Coalition',
    banglaTitle: 'নাগরিক জোট',
    faction: 'coalition',
    color: '#22c55e',
    objective:
      'Complete Ward 10 civic tasks, report dead bodies, and detain all Underground Impostors before Return Panic hits 100%.',
  },
  db_inspector: {
    title: 'DB Inspector',
    banglaTitle: 'ডিবি ইন্সপেক্টর',
    faction: 'coalition',
    color: '#3b82f6',
    objective:
      'Monitor Thana CCTV, verify leaked audio tapes (including delayed kill reports) to expose real culprits vs AI deepfakes, and stamp verified evidence.',
  },
  journalist: {
    title: 'Press Journalist',
    banglaTitle: 'সাংবাদিক',
    faction: 'coalition',
    color: '#0ea5e9',
    objective:
      'Publish verified Press Fact-Checks to calm Return Panic and complete Ward 10 civic tasks.',
  },
  student_lead: {
    title: 'Student Coordinator',
    banglaTitle: 'ছাত্র সমন্বয়ক',
    faction: 'coalition',
    color: '#10b981',
    objective:
      'Launch Civic Rallies to block Chada/Obrodh, clear Curfew Heat inside your zone, and pull Bazaar Inflation down.',
  },
  sheikh_hasina: {
    title: 'Sheikh Hasina (Apa)',
    banglaTitle: 'শেখ হাসিনা (আপা)',
    faction: 'underground',
    color: '#ef4444',
    objective:
      'Eliminate rivals, command Blackouts/Arson, trigger TV Unnoyon Broadcasts or False Case frame-jobs, and reach parity or 100% Return Panic.',
  },
  chhatra_league: {
    title: 'Chhatra League',
    banglaTitle: 'নিষিদ্ধ ছাত্রলীগ',
    faction: 'underground',
    color: '#dc2626',
    objective:
      'Use Street Mob Adrenaline, eliminate targets, barricade interactables or shove Coalition players with Obrodh, and trigger Bus Arson.',
  },
  pm_modi: {
    title: 'PM Modi',
    banglaTitle: 'দিল্লির বিশেষ দূত (মোদি)',
    faction: 'underground',
    color: '#e11d48',
    objective:
      'Use VIP Transit Clearance, Backchannel Wires, and Diplomatic Leverage (Supply Squeeze / Grid Hold) while eliminating targets from the shadows.',
  },
  muscle: {
    title: 'Stand-Baji Muscle',
    banglaTitle: 'চাঁদাবাজ মাস্তান',
    faction: 'syndicate',
    color: '#f59e0b',
    objective:
      'Skim Chada tolls across Ward 10 to hit your secret Taka wealth target before the match ends.',
  },
};

export function isCoalitionRole(role: RoleId): boolean {
  return (
    role === 'citizen' ||
    role === 'db_inspector' ||
    role === 'journalist' ||
    role === 'student_lead'
  );
}

export function isImpostorRole(role: RoleId): boolean {
  return (
    role === 'sheikh_hasina' ||
    role === 'chhatra_league' ||
    role === 'pm_modi'
  );
}

export const isUndergroundRole = isImpostorRole;

export function isGhost(player: {
  isDetained: boolean;
  isKilled?: boolean;
}): boolean {
  return Boolean(player.isDetained || player.isKilled);
}

export function isAlive(player: {
  isDetained: boolean;
  isKilled?: boolean;
}): boolean {
  return !isGhost(player);
}

export const MUSCLE_WEALTH_TARGET_TK = 5000;
export const ROLE_REVEAL_DURATION_MS = 5_500;

export interface RoleRevealLineupMember {
  sessionId: string;
  name: string;
  color: string;
  hatId?: string;
  role?: RoleId;
}

export interface RoleRevealPayload {
  myRole: RoleId;
  myFaction: FactionId;
  impostorCount: number;
  durationMs: number;
  lineup: RoleRevealLineupMember[];
}

export interface YouWereKilledPayload {
  killerName: string;
  killerColor: string;
  killerRole: ImpostorRoleId;
  victimName: string;
  victimColor: string;
  zoneId: ZoneId;
}

export function buildRoleRevealPayload(
  viewerSessionId: string,
  roster: readonly {
    sessionId: string;
    name: string;
    color: string;
    hatId?: string;
    role: RoleId;
  }[],
  durationMs: number = ROLE_REVEAL_DURATION_MS,
): RoleRevealPayload {
  const viewer = roster.find((p) => p.sessionId === viewerSessionId);
  if (!viewer) {
    throw new Error(`Viewer ${viewerSessionId} missing from role reveal roster`);
  }
  const myRole = viewer.role;
  const myFaction = ROLE_METADATA[myRole].faction;
  const impostorCount = roster.filter((p) => isImpostorRole(p.role)).length;

  let lineup: RoleRevealLineupMember[];
  if (isImpostorRole(myRole)) {
    const imps = roster.filter((p) => isImpostorRole(p.role));
    const ordered = [viewer, ...imps.filter((p) => p.sessionId !== viewerSessionId)];
    lineup = ordered.map((p) => ({
      sessionId: p.sessionId,
      name: p.name,
      color: p.color,
      hatId: p.hatId,
      role: p.role,
    }));
  } else if (myRole === 'muscle') {
    lineup = [
      {
        sessionId: viewer.sessionId,
        name: viewer.name,
        color: viewer.color,
        hatId: viewer.hatId,
      },
    ];
  } else {
    const ordered = [viewer, ...roster.filter((p) => p.sessionId !== viewerSessionId)];
    lineup = ordered.map((p) => ({
      sessionId: p.sessionId,
      name: p.name,
      color: p.color,
      hatId: p.hatId,
    }));
  }

  return {
    myRole,
    myFaction,
    impostorCount,
    durationMs,
    lineup,
  };
}

export interface RoleAssignedPayload {
  role: RoleId;
  teammates: Array<{ sessionId: string; name: string }>;
  impostorCount: number;
  muscleCount: number;
}

export interface MatchEndedPlayer {
  sessionId: string;
  name: string;
  color: string;
  hat?: HatId;
  role: RoleId;
  walletTk: number;
  isDetained: boolean;
  isKilled?: boolean;
}

export interface MatchEndedPayload {
  winnerFaction: FactionId;
  winReason: WinReason;
  preset?: MatchPresetId;
  players: MatchEndedPlayer[];
  stats: {
    civicStability: number;
    returnPanic: number;
    inflation: number;
  };
}

export interface MatchErrorPayload {
  message: string;
}

export interface WinCheckPlayer {
  role: RoleId;
  isDetained: boolean;
  isKilled?: boolean;
  walletTk: number;
}

export interface WinCheckInput {
  phase: GamePhase;
  civicStability: number;
  returnPanic: number;
  players: readonly WinCheckPlayer[];
  muscleWinTargetTk?: number;
}

export interface WinResult {
  winnerFaction: FactionId;
  winReason: WinReason;
}

/**
 * Deterministically shuffles session IDs using Fisher-Yates + provided RNG
 * and assigns match roles for 5–12 players:
 * - 5 players (1 Imp): sheikh_hasina, db_inspector, journalist, student_lead, citizen
 * - 6 players (1 Imp): sheikh_hasina, db_inspector, journalist, student_lead, muscle, citizen
 * - 7–9 players (2 Imps): sheikh_hasina, chhatra_league, db_inspector, journalist, student_lead, muscle, remaining citizen
 * - 10–12 players (3 Imps): sheikh_hasina, chhatra_league, pm_modi, db_inspector, journalist, student_lead, muscle, remaining citizen
 */
export function assignMatchRoles(
  sessionIds: readonly string[],
  rng: () => number = Math.random,
): Map<string, RoleId> {
  const count = sessionIds.length;
  if (count < 5 || count > 12) {
    throw new RangeError(
      `assignMatchRoles requires 5 to 12 players (received ${count}).`,
    );
  }

  const pool = [...sessionIds];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const clampedJ = Math.max(0, Math.min(i, j));
    const tmp = pool[i];
    pool[i] = pool[clampedJ];
    pool[clampedJ] = tmp;
  }

  let roleList: RoleId[];
  if (count === 5) {
    roleList = [
      'sheikh_hasina',
      'db_inspector',
      'journalist',
      'student_lead',
      'citizen',
    ];
  } else if (count === 6) {
    roleList = [
      'sheikh_hasina',
      'db_inspector',
      'journalist',
      'student_lead',
      'muscle',
      'citizen',
    ];
  } else if (count >= 10) {
    roleList = [
      'sheikh_hasina',
      'chhatra_league',
      'pm_modi',
      'db_inspector',
      'journalist',
      'student_lead',
      'muscle',
    ];
  } else {
    roleList = [
      'sheikh_hasina',
      'chhatra_league',
      'db_inspector',
      'journalist',
      'student_lead',
      'muscle',
    ];
  }

  const assignments = new Map<string, RoleId>();
  for (let i = 0; i < count; i += 1) {
    assignments.set(pool[i], roleList[i] ?? 'citizen');
  }

  return assignments;
}

export const assignPhase1Roles = assignMatchRoles;

/**
 * Evaluates authoritative win conditions during active match phases in strict priority order:
 * 1. coalition — civic_stability (100%)
 * 2. underground — return_panic (100%)
 * 3. coalition — impostors_detained (0 active impostors)
 * 4. underground — impostor_parity (activeImpostors >= aliveNonImpostors)
 * 5. syndicate — muscle_wealth (alive muscle >= wealth target)
 */
export function evaluateWinCondition(input: WinCheckInput): WinResult | null {
  if (input.phase === 'lobby' || input.phase === 'ended') {
    return null;
  }

  if (input.civicStability >= 100) {
    return { winnerFaction: 'coalition', winReason: 'civic_stability' };
  }

  if (input.returnPanic >= 100) {
    return { winnerFaction: 'underground', winReason: 'return_panic' };
  }

  let activeImpostors = 0;
  let aliveNonImpostors = 0;
  for (const p of input.players) {
    if (!isAlive(p)) {
      continue;
    }
    if (isImpostorRole(p.role)) {
      activeImpostors += 1;
    } else {
      aliveNonImpostors += 1;
    }
  }

  if (activeImpostors === 0) {
    return { winnerFaction: 'coalition', winReason: 'impostors_detained' };
  }

  if (activeImpostors > 0 && activeImpostors >= aliveNonImpostors) {
    return { winnerFaction: 'underground', winReason: 'impostor_parity' };
  }

  const wealthTarget =
    typeof input.muscleWinTargetTk === 'number' &&
    Number.isFinite(input.muscleWinTargetTk)
      ? input.muscleWinTargetTk
      : MUSCLE_WEALTH_TARGET_TK;

  const wealthyMuscle = input.players.some(
    (p) => p.role === 'muscle' && isAlive(p) && p.walletTk >= wealthTarget,
  );
  if (wealthyMuscle) {
    return { winnerFaction: 'syndicate', winReason: 'muscle_wealth' };
  }

  return null;
}
