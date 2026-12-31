import type { HatId } from './cosmetics.js';
import type { ZoneId } from './map.js';

export const BOITHOK_CONFIG = {
  CALL_COOLDOWN_MS: 25_000,
  DISCUSSION_MS: 10_000,
  VOTING_MS: 45_000,
  EJECTION_MS: 5_500,
  QUALITY_ARREST_PANIC_PENALTY: 20,
  MAX_CALLS_PER_PLAYER: 1,
  CHAT_MAX_LENGTH: 140,
  CHAT_RATE_LIMIT_MS: 600,
  EARLY_LOCKIN_DELAY_MS: 1_200,
} as const;

export const QUICK_CHAT_LINES = [
  { key: '1', text: 'Khela Hobe! (খেলা হবে!)', tone: 'amber' },
  { key: '2', text: 'Plot-ta Bujhen! (প্লটটা বুঝেন!)', tone: 'blue' },
  { key: '3', text: 'Shobkichu Thik Ache (সবকিছু ঠিক আছে)', tone: 'emerald' },
  { key: '4', text: 'Chadabaj Dhoren! (চাঁদাবাজ ধরেন!)', tone: 'rose' },
] as const;

export type QuickChatTone = (typeof QUICK_CHAT_LINES)[number]['tone'];

export interface BoithokChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor: string;
  text: string;
  isQuickChat: boolean;
  timestamp: number;
}

export type EjectionOutcome = 'detained' | 'skipped' | 'tie';

export interface BoithokStartedPayload {
  callerId: string;
  callerName: string;
  reason: 'bell' | 'body';
  victimName?: string;
  zoneId?: ZoneId;
  votingOpenAt: number;
  endsAt: number;
}

export interface CastVotePayload {
  target: string; // sessionId or 'skip'
}

export interface SendBoithokChatPayload {
  text: string;
  isQuickChat?: boolean;
}

export interface EjectionResultPayload {
  outcome: EjectionOutcome;
  targetSessionId?: string;
  targetName?: string;
  targetColor?: string;
  targetHat?: HatId;
  wasImpostor?: boolean;
  remainingImpostors: number;
  qualityArrestTriggered: boolean;
  panicBefore: number;
  panicAfter: number;
  tally: Record<string, string[]>;
}

export interface VoteTallyResult {
  outcome: EjectionOutcome;
  targetSessionId?: string;
  tally: Record<string, string[]>;
}

/**
 * Tallies Boithok votes strictly from currently alive sessionIds.
 * Ties (player-player or player-skip) result in no detention.
 */
export function tallyBoithokVotes(
  votes: Map<string, string>,
  aliveSessionIds: readonly string[],
): VoteTallyResult {
  const aliveSet = new Set(aliveSessionIds);
  const tally: Record<string, string[]> = {};
  let validVoteCount = 0;

  votes.forEach((target, voterId) => {
    if (!aliveSet.has(voterId)) {
      return;
    }
    if (target !== 'skip' && !aliveSet.has(target)) {
      return;
    }
    if (!tally[target]) {
      tally[target] = [];
    }
    tally[target].push(voterId);
    validVoteCount += 1;
  });

  if (validVoteCount === 0) {
    return { outcome: 'skipped', tally };
  }

  let maxCount = 0;
  let topTargets: string[] = [];

  for (const [target, voters] of Object.entries(tally)) {
    const count = voters.length;
    if (count > maxCount) {
      maxCount = count;
      topTargets = [target];
    } else if (count === maxCount) {
      topTargets.push(target);
    }
  }

  if (topTargets.length !== 1) {
    return { outcome: 'tie', tally };
  }

  const winner = topTargets[0];
  if (winner === 'skip') {
    return { outcome: 'skipped', tally };
  }

  return { outcome: 'detained', targetSessionId: winner, tally };
}
