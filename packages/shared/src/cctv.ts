import type { ZoneId } from './map.js';

export const CCTV_CONFIG = {
  DRAIN_PER_SEC: 2,
  RECHARGE_PER_SEC: 1.5,
  MIN_POWER_TO_OPEN: 10,
  MAX_STAMPED_EVIDENCE: 3,
  MAX_INTERCEPTED_TAPES: 6,
  RUMOR_INTERVAL_MS: 35_000,
} as const;

export interface CctvCameraDef {
  id: 'cam_ward' | 'cam_secretariat' | 'cam_bus' | 'cam_bazar';
  zoneId: ZoneId;
  label: string;
  banglaLabel: string;
  online: boolean;
  offlineReason?: string;
}

export const CCTV_CAMERAS: readonly CctvCameraDef[] = [
  {
    id: 'cam_ward',
    zoneId: 'ward_office',
    label: 'CAM 01 — WARD OFFICE',
    banglaLabel: 'ওয়ার্ড অফিস',
    online: true,
  },
  {
    id: 'cam_secretariat',
    zoneId: 'secretariat',
    label: 'CAM 02 — SECRETARIAT GATE',
    banglaLabel: 'সচিবালয় গেট',
    online: true,
  },
  {
    id: 'cam_bus',
    zoneId: 'bus_stand',
    label: 'CAM 03 — BUS STAND & PUMP',
    banglaLabel: 'বাস স্ট্যান্ড',
    online: true,
  },
  {
    id: 'cam_bazar',
    zoneId: 'karwan_bazar',
    label: 'CAM 04 — KARWAN BAZAR',
    banglaLabel: 'কারওয়ান বাজার',
    online: false,
    offlineReason: 'BLIND SPOT — CABLE CUT',
  },
] as const;

export type TapeEventKind =
  | 'desco_blackout'
  | 'bus_arson'
  | 'vent_activity'
  | 'chada_extortion'
  | 'bkash_bribe'
  | 'kill_incident'
  | 'deepfake_rumor';

export type AudioTapeStatus = 'unverified' | 'authentic' | 'deepfake';

export interface SuspectVoiceprint {
  name: string;
  color: string;
}

/**
 * Sanitized tape summary sent privately to the DB Inspector.
 * Intentionally omits authenticity/culprit fields while unverified.
 */
export interface AudioTapeSummary {
  id: string;
  code: string;
  capturedAt: number;
  zoneId: ZoneId;
  eventHint: string;
  status: AudioTapeStatus;
  targetFreqHz: number;
  stamped: boolean;
  verifiedSummary?: string;
  suspectPool?: SuspectVoiceprint[];
}

export interface StampedEvidenceItem {
  id: string;
  code: string;
  stampedBy: string;
  zoneId: ZoneId;
  summary: string;
  suspectPool: SuspectVoiceprint[];
  capturedAt: number;
}

export interface VerifyAudioTapePayload {
  tapeId: string;
  matchedFreqHz: number;
}

export interface StampEvidencePayload {
  tapeId: string;
}

export interface CctvStatePayload {
  isOpen: boolean;
  reason?: string;
}

export interface AudioTapesSyncPayload {
  tapes: AudioTapeSummary[];
}

export interface EvidenceLogSyncPayload {
  items: StampedEvidenceItem[];
}

export function stepDescoPower(
  currentPower: number,
  viewerCount: number,
  blackoutActive: boolean,
  deltaSec: number,
): number {
  if (blackoutActive) {
    return 0;
  }
  const safeCurrent = Number.isFinite(currentPower)
    ? Math.min(100, Math.max(0, currentPower))
    : 0;
  if (!Number.isFinite(deltaSec) || deltaSec <= 0) {
    return safeCurrent;
  }
  const safeViewers =
    Number.isFinite(viewerCount) && viewerCount > 0 ? viewerCount : 0;
  const delta =
    safeViewers > 0
      ? -CCTV_CONFIG.DRAIN_PER_SEC * deltaSec
      : CCTV_CONFIG.RECHARGE_PER_SEC * deltaSec;
  return Math.min(100, Math.max(0, safeCurrent + delta));
}

export function buildSuspectVoiceprintPool(
  culprit: { sessionId: string; name: string; color: string },
  alivePlayers: readonly { sessionId: string; name: string; color: string }[],
  rng: () => number = Math.random,
): SuspectVoiceprint[] {
  const decoys = alivePlayers.filter((p) => p.sessionId !== culprit.sessionId);
  const culpritEntry: SuspectVoiceprint = {
    name: culprit.name,
    color: culprit.color,
  };

  if (decoys.length === 0) {
    return [culpritEntry];
  }

  const pickIdx = Math.max(
    0,
    Math.min(decoys.length - 1, Math.floor(rng() * decoys.length)),
  );
  const decoy = decoys[pickIdx];
  const decoyEntry: SuspectVoiceprint = {
    name: decoy.name,
    color: decoy.color,
  };

  return rng() < 0.5
    ? [culpritEntry, decoyEntry]
    : [decoyEntry, culpritEntry];
}

export function isFrequencyMatched(
  targetHz: number,
  submittedHz: number,
  toleranceHz: number = 35,
): boolean {
  if (
    !Number.isFinite(targetHz) ||
    !Number.isFinite(submittedHz) ||
    !Number.isFinite(toleranceHz) ||
    toleranceHz < 0
  ) {
    return false;
  }
  return Math.abs(targetHz - submittedHz) <= toleranceHz;
}
