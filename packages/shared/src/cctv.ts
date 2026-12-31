import type { ZoneId } from './map.js';

export const CCTV_CONFIG = {
  DRAIN_PER_SEC: 2,
  RADAR_DRAIN_PER_SEC: 1.5,
  RECHARGE_PER_SEC: 1.5,
  MIN_POWER_TO_OPEN: 10,
  MAX_STAMPED_EVIDENCE: 3,
  MAX_INTERCEPTED_TAPES: 6,
  RUMOR_INTERVAL_MS: 35_000,
  RADAR_SNAPSHOT_INTERVAL_MS: 500,
  MAX_TRANSIT_LOGS: 5,
} as const;

export interface CctvCameraDef {
  id:
    | 'cam_ward'
    | 'cam_secretariat'
    | 'cam_bus'
    | 'cam_bazar'
    | 'cam_hsia'
    | 'cam_sadarghat'
    | 'cam_rooppur'
    | 'cam_tongi';
  page: 1 | 2;
  zoneId: ZoneId;
  label: string;
  banglaLabel: string;
  online: boolean;
  offlineReason?: string;
}

export const CCTV_CAMERAS: readonly CctvCameraDef[] = [
  // Page 1 — Core Dhaka
  {
    id: 'cam_ward',
    page: 1,
    zoneId: 'ward_office',
    label: 'CAM 01 — WARD OFFICE',
    banglaLabel: 'ওয়ার্ড অফিস',
    online: true,
  },
  {
    id: 'cam_secretariat',
    page: 1,
    zoneId: 'secretariat',
    label: 'CAM 02 — SECRETARIAT GATE',
    banglaLabel: 'সচিবালয় গেট',
    online: true,
  },
  {
    id: 'cam_bus',
    page: 1,
    zoneId: 'bus_stand',
    label: 'CAM 03 — BUS STAND & PUMP',
    banglaLabel: 'বাস স্ট্যান্ড',
    online: true,
  },
  {
    id: 'cam_bazar',
    page: 1,
    zoneId: 'karwan_bazar',
    label: 'CAM 04 — KARWAN BAZAR',
    banglaLabel: 'কারওয়ান বাজার',
    online: false,
    offlineReason: 'BLIND SPOT — CABLE CUT',
  },
  // Page 2 — Outer Gateways
  {
    id: 'cam_hsia',
    page: 2,
    zoneId: 'hsia_airport',
    label: 'CAM 05 — AIRPORT TERMINAL 3',
    banglaLabel: 'বিমানবন্দর টার্মিনাল ৩',
    online: true,
  },
  {
    id: 'cam_sadarghat',
    page: 2,
    zoneId: 'sadarghat',
    label: 'CAM 06 — SADARGHAT GHAT',
    banglaLabel: 'সদরঘাট লঞ্চ টার্মিনাল',
    online: true,
  },
  {
    id: 'cam_rooppur',
    page: 2,
    zoneId: 'rooppur_atomic',
    label: 'CAM 07 — ROOPPUR REACTOR',
    banglaLabel: 'রূপপুর পারমাণবিক কেন্দ্র',
    online: true,
  },
  {
    id: 'cam_tongi',
    page: 2,
    zoneId: 'tongi_mazar_bosti',
    label: 'CAM 08 — TONGI BOSTI',
    banglaLabel: 'টঙ্গী মাজার বস্তি',
    online: true,
  },
] as const;

export type TapeEventKind =
  | 'desco_blackout'
  | 'bus_arson'
  | 'rooppur_grid_trip'
  | 'wasa_flood'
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

export interface RadarZoneCount {
  zoneId: ZoneId;
  count: number;
}

export interface RadarStatePayload {
  isOpen: boolean;
  reason?: string;
}

export interface RadarSnapshotPayload {
  zones: RadarZoneCount[];
  scrambled: boolean;
}

export interface TransitLogSummary {
  id: string;
  network: import('./map.js').TransitNetwork;
  fromZoneId: ZoneId;
  toZoneId: ZoneId;
  departedAtMs: number;
}

export function stepDescoPower(
  currentPower: number,
  viewerCount: number,
  blackoutActive: boolean,
  deltaSec: number,
  radarViewerCount: number = 0,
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
  const safeCctv =
    Number.isFinite(viewerCount) && viewerCount > 0 ? viewerCount : 0;
  const safeRadar =
    Number.isFinite(radarViewerCount) && radarViewerCount > 0
      ? radarViewerCount
      : 0;

  let ratePerSec = 0;
  if (safeCctv > 0) ratePerSec -= CCTV_CONFIG.DRAIN_PER_SEC;
  if (safeRadar > 0) ratePerSec -= CCTV_CONFIG.RADAR_DRAIN_PER_SEC;
  if (ratePerSec === 0) ratePerSec = CCTV_CONFIG.RECHARGE_PER_SEC;

  return Math.min(100, Math.max(0, safeCurrent + ratePerSec * deltaSec));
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
