import type { HatId } from './cosmetics.js';
import type { GamePhase, RoleId } from './index.js';
import type { MatchPresetId } from './settings.js';

export type FactionId = 'coalition' | 'underground' | 'syndicate';

export type WinReason =
  | 'civic_stability'
  | 'sleepers_detained'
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
      'Complete Ward 10 civic tasks or detain all Underground Sleepers before Return Panic hits 100%.',
  },
  db_inspector: {
    title: 'DB Inspector',
    banglaTitle: 'ডিবি ইন্সপেক্টর',
    faction: 'coalition',
    color: '#3b82f6',
    objective:
      'Monitor Thana CCTV, verify leaked audio tapes to expose real culprits vs AI deepfakes, and stamp verified evidence into the Boithok log.',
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
      'Launch Civic Rallies to block Chada extortion in your zone and pull Bazaar Inflation down.',
  },
  sleeper: {
    title: 'Banned Sleeper',
    banglaTitle: 'গুপ্ত স্লিপার',
    faction: 'underground',
    color: '#ef4444',
    objective:
      'Trigger sabotages, use Storm Vents, and push Return Panic to 100% without getting caught.',
  },
  handler: {
    title: 'Cross-Border Handler',
    banglaTitle: 'সীমান্ত হ্যান্ডলার',
    faction: 'underground',
    color: '#e11d48',
    objective:
      'Fund underground operations with offshore bKash transfers—bribe targets to spike Return Panic or fast-track your Sleeper teammate.',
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

export function isUndergroundRole(role: RoleId): boolean {
  return role === 'sleeper' || role === 'handler';
}

export const MUSCLE_WEALTH_TARGET_TK = 5000;
export const ROLE_REVEAL_DURATION_MS = 5000;

export interface RoleAssignedPayload {
  role: RoleId;
  teammates: Array<{ sessionId: string; name: string }>;
  sleeperCount: number;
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
 * and assigns match roles:
 * - 2 players: 1 handler, 1 db_inspector
 * - 3 players: 1 handler, 1 journalist, 1 muscle
 * - 4 players: 1 sleeper, 1 db_inspector, 1 journalist, 1 muscle
 * - 5 players: 1 sleeper, 1 handler, 1 db_inspector, 1 journalist, 1 student_lead
 * - 6 players: 1 sleeper, 1 handler, 1 db_inspector, 1 journalist, 1 student_lead, 1 muscle
 * - 7-8 players: 1 sleeper, 1 handler, 1 db_inspector, 1 journalist, 1 student_lead, 1 muscle, remaining citizen
 * - 9-10 players: 2 sleeper, 1 handler, 1 db_inspector, 1 journalist, 1 student_lead, 1 muscle, remaining citizen
 */
export function assignMatchRoles(
  sessionIds: readonly string[],
  rng: () => number = Math.random,
): Map<string, RoleId> {
  const pool = [...sessionIds];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const clampedJ = Math.max(0, Math.min(i, j));
    const tmp = pool[i];
    pool[i] = pool[clampedJ];
    pool[clampedJ] = tmp;
  }

  const count = pool.length;
  let roleList: RoleId[];
  if (count === 0) {
    roleList = [];
  } else if (count === 1) {
    roleList = ['citizen'];
  } else if (count === 2) {
    roleList = ['handler', 'db_inspector'];
  } else if (count === 3) {
    roleList = ['handler', 'journalist', 'muscle'];
  } else if (count === 4) {
    roleList = ['sleeper', 'db_inspector', 'journalist', 'muscle'];
  } else if (count === 5) {
    roleList = [
      'sleeper',
      'handler',
      'db_inspector',
      'journalist',
      'student_lead',
    ];
  } else if (count >= 9) {
    roleList = [
      'sleeper',
      'sleeper',
      'handler',
      'db_inspector',
      'journalist',
      'student_lead',
      'muscle',
    ];
  } else {
    roleList = [
      'sleeper',
      'handler',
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
 * Evaluates authoritative win conditions during active match phases.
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

  const activeUnderground = input.players.filter(
    (p) => isUndergroundRole(p.role) && !p.isDetained,
  ).length;
  if (activeUnderground === 0) {
    return { winnerFaction: 'coalition', winReason: 'sleepers_detained' };
  }

  const wealthTarget =
    typeof input.muscleWinTargetTk === 'number' &&
    Number.isFinite(input.muscleWinTargetTk)
      ? input.muscleWinTargetTk
      : MUSCLE_WEALTH_TARGET_TK;

  const wealthyMuscle = input.players.some(
    (p) => p.role === 'muscle' && !p.isDetained && p.walletTk >= wealthTarget,
  );
  if (wealthyMuscle) {
    return { winnerFaction: 'syndicate', winReason: 'muscle_wealth' };
  }

  return null;
}
