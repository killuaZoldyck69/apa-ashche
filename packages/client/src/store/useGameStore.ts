import { Callbacks, Client, CloseCode, type Room } from '@colyseus/sdk';
import {
  CLIENT_MESSAGES,
  MATCH_PRESETS,
  PATROL_WAYPOINTS,
  RECONNECT_CONFIG,
  ROLE_METADATA,
  SERVER_MESSAGES,
  normalizeRoomCode,
  type AbilitySyncPayload,
  type ActionToastPayload,
  type ActionToastTone,
  type ActiveSabotage,
  type AudioTapeSummary,
  type AudioTapesSyncPayload,
  type BazaarEventKind,
  type BazaarEventSyncPayload,
  type BkashOfferClosedPayload,
  type BkashOfferReceivedPayload,
  type BoithokChatMessage,
  type BoithokStartedPayload,
  type BreakingNewsPayload,
  type CctvStatePayload,
  type ChainStepAdvancedPayload,
  type CooldownSyncPayload,
  type CurfewStoppedPayload,
  type EjectionResultPayload,
  type EvidenceLogSyncPayload,
  type GamePhase,
  type GraffitiArtworkPayload,
  type HatId,
  type InteractableDef,
  type JoinRoomOptions,
  type KillCommotionPayload,
  type KillCooldownSyncPayload,
  type MatchEndedPayload,
  type MatchErrorPayload,
  type MatchPresetId,
  type MatchSettings,
  type ModiStateSyncPayload,
  type PublishedShahbaghMural,
  type RadarSnapshotPayload,
  type RadarStatePayload,
  type RoleAssignedPayload,
  type RoleId,
  type RoleRevealPayload,
  type SabotageFixReadyPayload,
  type SabotageKind,
  type SetCosmeticsPayload,
  type ShahbaghMuralPostedPayload,
  type StampedEvidenceItem,
  type TaskId,
  type TaskSessionReadyPayload,
  type TaskSyncPayload,
  type TransitAndToiletSyncPayload,
  type TransitArrivalPayload,
  type TransitLogSummary,
  type VentPuffPayload,
  type YouWereKilledPayload,
  type ZoneId,
  getTransitStationById,
} from '@apa-ashche/shared';
import { create } from 'zustand';
import type {
  PlayerState,
  WardRoomState,
} from '../../../server/src/rooms/WardRoom.js';
import {
  isMuted,
  playBkashPing,
  playBoithokBell,
  playBreakingNewsSting,
  playEjectionSiren,
  playKillCommotion,
  playPatrolSiren,
  playQuickChatTone,
  playSabotageAlarm,
  playToiletDoorSound,
  playTransitChime,
  playVictoryFanfare,
  playVoteStamp,
  toggleMute,
} from '../utils/soundboard';
import { getHttpHealthUrl, getWsServerUrl } from '../utils/serverUrl';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';
export type ActiveModal =
  | null
  | TaskId
  | 'defuse_arson'
  | 'desco_blackout_fix'
  | 'rooppur_left'
  | 'rooppur_right'
  | 'wasa_flood_fix'
  | 'sabotage_menu'
  | 'wardrobe'
  | 'bkash_bribe'
  | 'hasina_gaslight'
  | 'modi_leverage'
  | 'bazaar_stabilize'
  | 'match_settings'
  | 'transit_picker';

export interface RosterPlayer {
  sessionId: string;
  name: string;
  color: string;
  hat: HatId;
  isHost: boolean;
  isDetained: boolean;
  isKilled: boolean;
  hasVoted: boolean;
  walletTk: number;
  isDisconnected: boolean;
}

export interface NearbyBodyInfo {
  bodyId: string;
  victimName: string;
  zoneId: ZoneId;
}

export interface NearbyKillTargetInfo {
  sessionId: string;
  name: string;
}

export interface NearbyObrodhSlipInfo {
  slipId: string;
  zoneId: ZoneId;
}

interface SavedReconnectSession {
  token: string;
  roomCode: string;
  name: string;
}

interface GameStoreState {
  status: ConnectionStatus;
  isReconnecting: boolean;
  roomCode: string;
  playerName: string;
  mySessionId: string | null;
  playerCount: number;
  roster: RosterPlayer[];
  errorMessage: string | null;
  room: Room<unknown, WardRoomState> | null;

  // Match lifecycle & secret role state
  phase: GamePhase;
  phaseEndsAt: number;
  isHost: boolean;
  myColor: string;
  myHat: HatId;
  isDetained: boolean;
  isKilled: boolean;
  emergencyCallsLeft: number;
  myRole: RoleId | null;
  roleRevealPayload: RoleRevealPayload | null;
  killCutscene: (YouWereKilledPayload & { receivedAt: number }) | null;
  localKillFlashSeq: number;
  teammates: Array<{ sessionId: string; name: string }>;
  impostorCount: number;
  muscleCount: number;
  matchResult: MatchEndedPayload | null;
  hideRoleBadge: boolean;

  // Street mechanics state
  activeSabotage: ActiveSabotage;
  sabotageEndsAt: number;
  sabotageGraceUntilMs: number;
  rooppurLeftLatchUntilMs: number;
  rooppurRightLatchUntilMs: number;
  cctvScrambledUntilMs: number;
  activeObrodhInteractableId: string;
  obrodhExpiresAtMs: number;
  rallyZoneId: ZoneId | '';
  rallyEndsAt: number;
  patrolActive: boolean;
  patrolX: number;
  patrolY: number;
  lastCurfewStoppedAt: number;
  activeBazaarEvent: BazaarEventKind | '';
  bazaarEventEndsAt: number;
  curfewFrozenUntil: number;
  assignedTasks: TaskId[];
  completedTasks: TaskId[];
  taskSteps: Partial<Record<TaskId, number>>;
  sabotageReadyAt: number;
  ventReadyAt: number;
  chadaReadyAt: number;
  killReadyAtMs: number;
  secondaryReadyAtMs: number;
  secondaryUsesLeft: number;
  modiFunds: number;
  bribeReadyAt: number;
  pendingBribeTargetId: string | null;
  fastTrackUsesLeft: number;
  incomingBribeOffer: BkashOfferReceivedPayload | null;
  breakingNews: BreakingNewsPayload | null;
  lastKillCommotion: (KillCommotionPayload & { seq: number }) | null;
  abilityReadyAt: number;
  abilityUsesLeft: number;
  activeModal: ActiveModal;
  activeTaskToken: string | null;
  activeSabotageToken: string | null;
  ventPickerOriginId: string | null;
  lastVentPuff: (VentPuffPayload & { seq: number }) | null;

  // Fast Transit & Public Toilet state
  activeTransitStationId: string | null;
  boardingStationId: string | null;
  boardingTargetStationId: string | null;
  boardingEndsAt: number;
  transitReadyAt: number;
  toiletReadyAt: number;
  toiletEjectAt: number;
  myHiddenInToiletId: string;
  lastTransitArrival: (TransitArrivalPayload & { seq: number }) | null;

  // Boithok & ejection state
  meetingCallerId: string;
  meetingReason: 'bell' | 'body' | '';
  meetingVictimName: string;
  meetingZoneId: ZoneId | '';
  meetingReporterName: string;
  votingOpenAt: number;
  boithokReadyAt: number;
  boithokChat: BoithokChatMessage[];
  ejectionResult: EjectionResultPayload | null;
  myVoteTarget: string | null;
  myHasVoted: boolean;
  isSoundMuted: boolean;
  matchSettings: MatchSettings;

  // Authoritative telemetry & local player HUD state
  civicStability: number;
  returnPanic: number;
  inflation: number;
  descoPower: number;
  currentZone: ZoneId;
  walletTk: number;

  // Client UI bridge state
  nearbyInteractable: InteractableDef | null;
  nearbyBody: NearbyBodyInfo | null;
  nearbyKillTarget: NearbyKillTargetInfo | null;
  nearbyObrodhSlip: NearbyObrodhSlipInfo | null;
  isMapOpen: boolean;
  isCctvOpen: boolean;
  cctvViewerCount: number;
  isRadarOpen: boolean;
  radarViewerCount: number;
  radarSnapshot: RadarSnapshotPayload | null;
  transitLogs: TransitLogSummary[];
  shahbaghMurals: PublishedShahbaghMural[];
  lastShahbaghMuralPosted: (ShahbaghMuralPostedPayload & { seq: number }) | null;
  audioTapes: AudioTapeSummary[];
  stampedEvidence: StampedEvidenceItem[];
  toastMessage: string | null;
  toastTone: ActionToastTone;

  connectToRoom: (name: string, rawRoomCode: string) => Promise<void>;
  tryAutoReconnect: () => Promise<void>;
  cancelReconnect: () => Promise<void>;
  leaveRoom: () => Promise<void>;
  clearError: () => void;
  startMatch: () => void;
  playAgain: () => void;
  toggleHideRoleBadge: () => void;
  toggleSoundMuted: () => void;
  setActiveModal: (modal: ActiveModal) => void;
  startTask: (taskId: TaskId) => void;
  completeTask: (
    taskId: TaskId,
    token?: string,
    graffitiArtwork?: GraffitiArtworkPayload,
  ) => void;
  triggerSabotage: (kind: SabotageKind) => void;
  startSabotageFix: (kind: SabotageKind, side?: 'left' | 'right') => void;
  latchRooppurConsole: (side: 'left' | 'right') => void;
  resolveSabotage: (kind: SabotageKind, token?: string) => void;
  useVent: (targetVentId: string) => void;
  setVentPickerOriginId: (originVentId: string | null) => void;
  skimChada: () => void;
  killPlayer: (targetSessionId: string) => void;
  clearKillCutscene: () => void;
  setDevRoleRevealPreview: (payload: RoleRevealPayload | null) => void;
  setDevKillCutscenePreview: (payload: YouWereKilledPayload | null) => void;
  reportBody: (bodyId: string) => void;
  callBoithok: () => void;
  castVote: (target: string) => void;
  sendBoithokChat: (text: string, isQuickChat?: boolean, quickKey?: string) => void;
  setNearbyInteractable: (item: InteractableDef | null) => void;
  setNearbyBody: (body: NearbyBodyInfo | null) => void;
  setNearbyKillTarget: (target: NearbyKillTargetInfo | null) => void;
  setNearbyObrodhSlip: (slip: NearbyObrodhSlipInfo | null) => void;
  toggleMap: () => void;
  setMapOpen: (open: boolean) => void;
  openCctv: () => void;
  closeCctv: () => void;
  openRadar: () => void;
  closeRadar: () => void;
  verifyAudioTape: (tapeId: string, matchedFreqHz: number) => void;
  stampEvidence: (tapeId: string) => void;
  setCosmetics: (payload: SetCosmeticsPayload) => void;
  sendBkashBribe: (targetSessionId: string) => void;
  respondBkashBribe: (offerId: string, accept: boolean) => void;
  useHasinaGaslight: (mode: 'broadcast' | 'frame_job') => void;
  useClObrodh: () => void;
  inspectObrodhSlip: (slipId: string) => void;
  useModiLeverage: (mode: 'supply_squeeze' | 'grid_hold') => void;
  useFactCheck: () => void;
  useCivicRally: () => void;
  stabilizeBazaar: () => void;
  updateMatchSettings: (patch: Partial<MatchSettings>) => void;
  openTransitPicker: (stationId: string) => void;
  boardTransit: (stationId: string, targetStationId: string) => void;
  toggleToilet: (toiletId: string) => void;
  showToast: (message: string, tone?: ActionToastTone, durationMs?: number) => void;
}

let activeCleanups: Array<() => void> = [];
let toastTimer: number | null = null;
let newsTimer: number | null = null;
let reconnectEpoch = 0;
let arrivalSeq = 0;
let commotionSeq = 0;
let ventPuffSeq = 0;
let localKillFlashCounter = 0;
let shahbaghMuralPostedSeq = 0;

function saveReconnectSession(token: string, roomCode: string, name: string): void {
  if (!token) return;
  try {
    const payload: SavedReconnectSession = { token, roomCode, name };
    window.sessionStorage.setItem(
      RECONNECT_CONFIG.STORAGE_KEY,
      JSON.stringify(payload),
    );
  } catch {
    // sessionStorage may be blocked in restricted contexts.
  }
}

function loadReconnectSession(): SavedReconnectSession | null {
  try {
    const raw = window.sessionStorage.getItem(RECONNECT_CONFIG.STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedReconnectSession>;
    if (
      typeof parsed?.token === 'string' &&
      parsed.token.length > 0 &&
      typeof parsed.roomCode === 'string' &&
      typeof parsed.name === 'string'
    ) {
      return {
        token: parsed.token,
        roomCode: parsed.roomCode,
        name: parsed.name,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function clearReconnectSession(): void {
  try {
    window.sessionStorage.removeItem(RECONNECT_CONFIG.STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function isTransientNetworkError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  return /failed to fetch|network|econnrefused|websocket|timeout|502|503|504/i.test(
    raw,
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function joinRoomWithWakeupRetry(
  roomCode: string,
  name: string,
): Promise<Room<unknown, WardRoomState>> {
  const serverUrl = getWsServerUrl();
  const healthUrl = getHttpHealthUrl();
  const joinOptions: JoinRoomOptions = { roomCode, name };
  const maxAttempts = 3;

  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const client = new Client(serverUrl);
      return await client.joinOrCreate<WardRoomState>('ward_room', joinOptions);
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts && isTransientNetworkError(err)) {
        // Ping /health to help wake cold-starting free-tier servers
        void fetch(healthUrl, { cache: 'no-store' }).catch(() => {});
        await sleep(attempt * 2500);
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

function runCleanups() {
  for (const fn of activeCleanups) {
    try {
      fn();
    } catch {
      // Ignore cleanup errors from already-disposed decoders.
    }
  }
  activeCleanups = [];
}

function clearToastTimer() {
  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
}

function formatConnectionError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (/failed to fetch|network|econnrefused|websocket/i.test(raw)) {
    return 'Cannot reach Ward 10 server. If it is waking up on a free tier, wait a few seconds and retry.';
  }
  if (/locked|full|maxclients/i.test(raw)) {
    return 'That ward room is locked or full. Try another code.';
  }
  return raw || 'Could not join the ward room. Please try again.';
}

function snapshotRoster(room: Room<unknown, WardRoomState>): RosterPlayer[] {
  const list: RosterPlayer[] = [];
  room.state?.players?.forEach((p, sid) => {
    list.push({
      sessionId: sid,
      name: p.name,
      color: p.color,
      hat: (p.hat || 'none') as HatId,
      isHost: p.isHost,
      isDetained: p.isDetained,
      isKilled: Boolean(p.isKilled),
      hasVoted: p.hasVoted,
      walletTk: p.walletTk,
      isDisconnected: Boolean(p.isDisconnected),
    });
  });
  return list;
}

const DEFAULT_MATCH_STATE = {
  phase: 'lobby' as GamePhase,
  phaseEndsAt: 0,
  isHost: false,
  myColor: '#3b82f6',
  myHat: 'none' as HatId,
  isDetained: false,
  isKilled: false,
  emergencyCallsLeft: 1,
  myRole: null as RoleId | null,
  roleRevealPayload: null as RoleRevealPayload | null,
  killCutscene: null as (YouWereKilledPayload & { receivedAt: number }) | null,
  localKillFlashSeq: 0,
  teammates: [] as Array<{ sessionId: string; name: string }>,
  impostorCount: 0,
  muscleCount: 0,
  matchResult: null as MatchEndedPayload | null,
  hideRoleBadge: false,
};

const DEFAULT_MECHANICS_STATE = {
  activeSabotage: '' as ActiveSabotage,
  sabotageEndsAt: 0,
  sabotageGraceUntilMs: 0,
  rooppurLeftLatchUntilMs: 0,
  rooppurRightLatchUntilMs: 0,
  cctvScrambledUntilMs: 0,
  activeObrodhInteractableId: '',
  obrodhExpiresAtMs: 0,
  rallyZoneId: '' as ZoneId | '',
  rallyEndsAt: 0,
  patrolActive: false,
  patrolX: PATROL_WAYPOINTS[0].x,
  patrolY: PATROL_WAYPOINTS[0].y,
  lastCurfewStoppedAt: 0,
  activeBazaarEvent: '' as BazaarEventKind | '',
  bazaarEventEndsAt: 0,
  curfewFrozenUntil: 0,
  assignedTasks: [] as TaskId[],
  completedTasks: [] as TaskId[],
  taskSteps: {} as Partial<Record<TaskId, number>>,
  sabotageReadyAt: 0,
  ventReadyAt: 0,
  chadaReadyAt: 0,
  killReadyAtMs: 0,
  secondaryReadyAtMs: 0,
  secondaryUsesLeft: 0,
  modiFunds: 0,
  bribeReadyAt: 0,
  pendingBribeTargetId: null as string | null,
  fastTrackUsesLeft: 0,
  incomingBribeOffer: null as BkashOfferReceivedPayload | null,
  breakingNews: null as BreakingNewsPayload | null,
  lastKillCommotion: null as (KillCommotionPayload & { seq: number }) | null,
  abilityReadyAt: 0,
  abilityUsesLeft: 0,
  activeModal: null as ActiveModal,
  activeTaskToken: null as string | null,
  activeSabotageToken: null as string | null,
  ventPickerOriginId: null as string | null,
  lastVentPuff: null as (VentPuffPayload & { seq: number }) | null,
  activeTransitStationId: null as string | null,
  boardingStationId: null as string | null,
  boardingTargetStationId: null as string | null,
  boardingEndsAt: 0,
  transitReadyAt: 0,
  toiletReadyAt: 0,
  toiletEjectAt: 0,
  myHiddenInToiletId: '',
  lastTransitArrival: null as (TransitArrivalPayload & { seq: number }) | null,
};

const DEFAULT_BOITHOK_STATE = {
  meetingCallerId: '',
  meetingReason: '' as 'bell' | 'body' | '',
  meetingVictimName: '',
  meetingZoneId: '' as ZoneId | '',
  meetingReporterName: '',
  votingOpenAt: 0,
  boithokReadyAt: 0,
  boithokChat: [] as BoithokChatMessage[],
  ejectionResult: null as EjectionResultPayload | null,
  myVoteTarget: null as string | null,
  myHasVoted: false,
};

const DEFAULT_HUD_STATE = {
  civicStability: 0,
  returnPanic: 15,
  inflation: 1.25,
  descoPower: 100,
  currentZone: 'shahbagh' as ZoneId,
  walletTk: 500,
  nearbyInteractable: null as InteractableDef | null,
  nearbyBody: null as NearbyBodyInfo | null,
  nearbyKillTarget: null as NearbyKillTargetInfo | null,
  nearbyObrodhSlip: null as NearbyObrodhSlipInfo | null,
  isMapOpen: false,
  isCctvOpen: false,
  cctvViewerCount: 0,
  isRadarOpen: false,
  radarViewerCount: 0,
  radarSnapshot: null as RadarSnapshotPayload | null,
  transitLogs: [] as TransitLogSummary[],
  shahbaghMurals: [] as PublishedShahbaghMural[],
  lastShahbaghMuralPosted: null as (ShahbaghMuralPostedPayload & { seq: number }) | null,
  audioTapes: [] as AudioTapeSummary[],
  stampedEvidence: [] as StampedEvidenceItem[],
  toastMessage: null as string | null,
  toastTone: 'info' as ActionToastTone,
};

export const useGameStore = create<GameStoreState>((set, get) => {
  const attachRoom = (
    room: Room<unknown, WardRoomState>,
    fallbackRoomCode: string,
    playerName: string,
    preserveMatchState: boolean,
  ) => {
    runCleanups();
    if (!preserveMatchState) {
      clearToastTimer();
    }

    const resolvedRoomCode = room.state?.roomCode || fallbackRoomCode;
    saveReconnectSession(room.reconnectionToken, resolvedRoomCode, playerName);

    room.reconnection.minUptime = 0;
    room.reconnection.maxDelay = 3000;
    room.reconnection.maxRetries = 12;

    const callbacks = Callbacks.get(room);
    const cleanups: Array<() => void> = [];

    const syncRoster = () => {
      const roster = snapshotRoster(room);
      set({ roster, playerCount: roster.length });
    };

    cleanups.push(
      callbacks.listen('phase', (nextPhase: GamePhase) => {
        if (nextPhase === 'lobby') {
          set({
            phase: nextPhase,
            myRole: null,
            roleRevealPayload: null,
            killCutscene: null,
            teammates: [],
            impostorCount: 0,
            muscleCount: 0,
            matchResult: null,
            hideRoleBadge: false,
            isMapOpen: false,
            isCctvOpen: false,
            cctvViewerCount: 0,
            isRadarOpen: false,
            radarViewerCount: 0,
            radarSnapshot: null,
            transitLogs: [],
            shahbaghMurals: [],
            lastShahbaghMuralPosted: null,
            audioTapes: [],
            stampedEvidence: [],
            isKilled: false,
            nearbyBody: null,
            nearbyKillTarget: null,
            nearbyObrodhSlip: null,
            ...DEFAULT_MECHANICS_STATE,
            ...DEFAULT_BOITHOK_STATE,
          });
        } else if (
          nextPhase === 'role_reveal' ||
          nextPhase === 'boithok' ||
          nextPhase === 'ejection' ||
          nextPhase === 'ended'
        ) {
          set({
            phase: nextPhase,
            ...(nextPhase !== 'role_reveal' ? { roleRevealPayload: null } : {}),
            ...(nextPhase === 'boithok' ||
            nextPhase === 'ejection' ||
            nextPhase === 'ended'
              ? { killCutscene: null }
              : {}),
            isMapOpen: false,
            isCctvOpen: false,
            isRadarOpen: false,
            ventPickerOriginId: null,
            activeModal: null,
            incomingBribeOffer: null,
          });
        } else {
          set({
            phase: nextPhase,
            roleRevealPayload: null,
            myVoteTarget: null,
            myHasVoted: false,
            ejectionResult: null,
          });
        }
      }),
      callbacks.listen('phaseEndsAt', (endsAt: number) =>
        set({ phaseEndsAt: endsAt }),
      ),
      callbacks.listen('civicStability', (v: number) =>
        set({ civicStability: v }),
      ),
      callbacks.listen('returnPanic', (v: number) => set({ returnPanic: v })),
      callbacks.listen('inflation', (v: number) => set({ inflation: v })),
      callbacks.listen('descoPower', (v: number) => set({ descoPower: v })),
      callbacks.listen('cctvViewerCount', (v: number) =>
        set({ cctvViewerCount: v }),
      ),
      callbacks.listen('radarViewerCount', (v: number) =>
        set({ radarViewerCount: v }),
      ),
      callbacks.listen('rooppurLeftLatchUntilMs', (ts: number) =>
        set({ rooppurLeftLatchUntilMs: ts }),
      ),
      callbacks.listen('rooppurRightLatchUntilMs', (ts: number) =>
        set({ rooppurRightLatchUntilMs: ts }),
      ),
      callbacks.listen('rallyZoneId', (z: ZoneId | '') =>
        set({ rallyZoneId: z }),
      ),
      callbacks.listen('rallyEndsAt', (ts: number) =>
        set({ rallyEndsAt: ts }),
      ),
      callbacks.listen('patrolActive', (active: boolean) => {
        const prev = get().patrolActive;
        set({ patrolActive: active });
        if (!prev && active && get().phase === 'street') {
          playPatrolSiren();
        }
      }),
      callbacks.listen('patrolX', (x: number) => set({ patrolX: x })),
      callbacks.listen('patrolY', (y: number) => set({ patrolY: y })),
      callbacks.listen('activeBazaarEvent', (kind: BazaarEventKind | '') =>
        set({ activeBazaarEvent: kind }),
      ),
      callbacks.listen('bazaarEventEndsAt', (ts: number) =>
        set({ bazaarEventEndsAt: ts }),
      ),
      callbacks.listen('activeSabotage', (sab: ActiveSabotage) => {
        const prev = get().activeSabotage;
        set({ activeSabotage: sab });
        if (prev === '' && sab !== '' && get().phase === 'street') {
          playSabotageAlarm();
        }
      }),
      callbacks.listen('sabotageEndsAt', (ts: number) =>
        set({ sabotageEndsAt: ts }),
      ),
      callbacks.listen('sabotageGraceUntilMs', (ts: number) =>
        set({ sabotageGraceUntilMs: ts }),
      ),
      callbacks.listen('cctvScrambledUntilMs', (ts: number) =>
        set({ cctvScrambledUntilMs: ts }),
      ),
      callbacks.listen('activeObrodhInteractableId', (id: string) =>
        set({ activeObrodhInteractableId: id }),
      ),
      callbacks.listen('obrodhExpiresAtMs', (ts: number) =>
        set({ obrodhExpiresAtMs: ts }),
      ),
      callbacks.listen('meetingReason', (reason: 'bell' | 'body' | '') =>
        set({ meetingReason: reason }),
      ),
      callbacks.listen('meetingVictimName', (name: string) =>
        set({ meetingVictimName: name }),
      ),
      callbacks.listen('meetingZoneId', (zoneId: ZoneId | '') =>
        set({ meetingZoneId: zoneId }),
      ),
      callbacks.listen('meetingReporterName', (name: string) =>
        set({ meetingReporterName: name }),
      ),
      callbacks.listen('preset', (preset: MatchPresetId) =>
        set((s) => ({
          matchSettings: { ...s.matchSettings, preset: preset || 'standard' },
        })),
      ),
      callbacks.listen('discussionSec', (discussionSec: number) =>
        set((s) => ({
          matchSettings: { ...s.matchSettings, discussionSec },
        })),
      ),
      callbacks.listen('votingSec', (votingSec: number) =>
        set((s) => ({
          matchSettings: { ...s.matchSettings, votingSec },
        })),
      ),
      callbacks.listen('sabotageCooldownSec', (sabotageCooldownSec: number) =>
        set((s) => ({
          matchSettings: { ...s.matchSettings, sabotageCooldownSec },
        })),
      ),
      callbacks.listen('patrolDeployPanic', (patrolDeployPanic: number) =>
        set((s) => ({
          matchSettings: { ...s.matchSettings, patrolDeployPanic },
        })),
      ),
      callbacks.listen('muscleWinTargetTk', (muscleWinTargetTk: number) =>
        set((s) => ({
          matchSettings: { ...s.matchSettings, muscleWinTargetTk },
        })),
      ),
      callbacks.listen('bazaarEventsEnabled', (bazaarEventsEnabled: boolean) =>
        set((s) => ({
          matchSettings: { ...s.matchSettings, bazaarEventsEnabled },
        })),
      ),
      callbacks.listen('meetingCallerId', (id: string) =>
        set({ meetingCallerId: id }),
      ),
      callbacks.listen('votingOpenAt', (ts: number) =>
        set({ votingOpenAt: ts }),
      ),
      callbacks.listen('boithokReadyAt', (ts: number) =>
        set({ boithokReadyAt: ts }),
      ),
    );

    cleanups.push(
      callbacks.onAdd(
        'players',
        (player: PlayerState, sessionId: string) => {
          syncRoster();
          cleanups.push(
            callbacks.listen(player, 'isHost', (isHost: boolean) => {
              syncRoster();
              if (sessionId === room.sessionId) set({ isHost });
            }),
            callbacks.listen(player, 'isDetained', (isDetained: boolean) => {
              syncRoster();
              if (sessionId === room.sessionId) set({ isDetained });
            }),
            callbacks.listen(player, 'isKilled', (isKilled: boolean) => {
              syncRoster();
              if (sessionId === room.sessionId) {
                set({
                  isKilled: Boolean(isKilled),
                  ...(isKilled
                    ? { activeModal: null, isCctvOpen: false, nearbyKillTarget: null }
                    : {}),
                });
              }
            }),
            callbacks.listen(player, 'slowUntilMs', (ts: number) => {
              if (sessionId === room.sessionId && ts > Date.now()) {
                set({ activeModal: null });
              }
            }),
            callbacks.listen(player, 'hasVoted', (hasVoted: boolean) => {
              syncRoster();
              if (sessionId === room.sessionId) set({ myHasVoted: hasVoted });
            }),
            callbacks.listen(player, 'isDisconnected', () => {
              syncRoster();
            }),
            callbacks.listen(player, 'walletTk', (tk: number) => {
              syncRoster();
              if (sessionId === room.sessionId) set({ walletTk: tk });
            }),
            callbacks.listen(player, 'color', (color: string) => {
              syncRoster();
              if (sessionId === room.sessionId) set({ myColor: color });
            }),
            callbacks.listen(player, 'hat', (hat: HatId) => {
              syncRoster();
              if (sessionId === room.sessionId) {
                set({ myHat: (hat || 'none') as HatId });
              }
            }),
            callbacks.listen(player, 'curfewFrozenUntil', (ts: number) => {
              if (sessionId === room.sessionId) {
                set({
                  curfewFrozenUntil: ts,
                  ...(ts > Date.now() ? { activeModal: null, isCctvOpen: false } : {}),
                });
              }
            }),
          );

          if (sessionId === room.sessionId) {
            cleanups.push(
              callbacks.listen(player, 'currentZone', (zone: ZoneId) => {
                set({ currentZone: zone });
              }),
              callbacks.listen(player, 'emergencyCallsLeft', (left: number) => {
                set({ emergencyCallsLeft: left });
              }),
              callbacks.listen(player, 'hiddenInToiletId', (toiletId: string) => {
                const prev = get().myHiddenInToiletId;
                const next = toiletId || '';
                if (prev !== next && (next !== '' || prev !== '')) {
                  playToiletDoorSound(next !== '');
                }
                set({
                  myHiddenInToiletId: next,
                  ...(next !== '' ? { activeModal: null, isMapOpen: false, isCctvOpen: false } : {}),
                });
              }),
            );
          }
        },
        true,
      ),
      callbacks.onRemove('players', () => {
        syncRoster();
      }),
    );

    const offRole = room.onMessage(
      SERVER_MESSAGES.ROLE_ASSIGNED,
      (payload: RoleAssignedPayload) => {
        set({
          myRole: payload.role,
          teammates: payload.teammates,
          impostorCount: payload.impostorCount,
          muscleCount: payload.muscleCount,
          matchResult: null,
          hideRoleBadge: false,
        });
      },
    );

    const offEnded = room.onMessage(
      SERVER_MESSAGES.MATCH_ENDED,
      (payload: MatchEndedPayload) => {
        const myRole = get().myRole;
        const myFaction = myRole ? ROLE_METADATA[myRole].faction : null;
        playVictoryFanfare(myFaction === payload.winnerFaction);
        set({
          matchResult: payload,
          isMapOpen: false,
          activeModal: null,
        });
      },
    );

    const offError = room.onMessage(
      SERVER_MESSAGES.MATCH_ERROR,
      (payload: MatchErrorPayload) => {
        get().showToast(payload.message, 'danger');
      },
    );

    const offTaskSync = room.onMessage(
      SERVER_MESSAGES.TASK_SYNC,
      (payload: TaskSyncPayload) => {
        set({
          assignedTasks: payload.assignedTasks,
          completedTasks: payload.completedTasks,
          taskSteps: payload.taskSteps ?? {},
        });
      },
    );

    const offChainStepAdvanced = room.onMessage(
      SERVER_MESSAGES.CHAIN_STEP_ADVANCED,
      (payload: ChainStepAdvancedPayload) => {
        const nextSteps = {
          ...get().taskSteps,
          [payload.taskId]: payload.nextStepIndex,
        };
        set({ taskSteps: nextSteps });
        const transitNote = payload.transitHintLabelBn
          ? ` (${payload.transitHintLabelBn})`
          : '';
        const prefix = payload.isFake
          ? `ফেক চেইন ধাপ ${payload.nextStepIndex}/3 সম্পন্ন!`
          : `ধাপ ${payload.nextStepIndex}/3 সম্পন্ন! (+৳100)`;
        get().showToast(
          `${prefix} পরবর্তী: ${payload.nextTitleBn}${transitNote}`,
          payload.isFake ? 'info' : 'success',
          4000,
        );
      },
    );

    const offTaskSessionReady = room.onMessage(
      SERVER_MESSAGES.TASK_SESSION_READY,
      (payload: TaskSessionReadyPayload) => {
        set({
          activeModal: payload.taskId,
          activeTaskToken: payload.token ?? null,
          isMapOpen: false,
          isCctvOpen: false,
        });
      },
    );

    const offCooldownSync = room.onMessage(
      SERVER_MESSAGES.COOLDOWN_SYNC,
      (payload: CooldownSyncPayload) => {
        set({
          sabotageReadyAt: payload.sabotageReadyAt,
          ventReadyAt: payload.ventReadyAt,
          chadaReadyAt: payload.chadaReadyAt,
        });
      },
    );

    const offKillCooldownSync = room.onMessage(
      SERVER_MESSAGES.KILL_COOLDOWN_SYNC,
      (payload: KillCooldownSyncPayload) => {
        set({
          killReadyAtMs: payload.killReadyAtMs,
          secondaryReadyAtMs: payload.secondaryReadyAtMs,
          secondaryUsesLeft: payload.secondaryUsesLeft,
        });
      },
    );

    const offRoleReveal = room.onMessage(
      SERVER_MESSAGES.ROLE_REVEAL_PAYLOAD,
      (payload: RoleRevealPayload) => {
        set({ roleRevealPayload: payload });
      },
    );

    const offYouWereKilled = room.onMessage(
      SERVER_MESSAGES.YOU_WERE_KILLED,
      (payload: YouWereKilledPayload) => {
        set({
          killCutscene: { ...payload, receivedAt: Date.now() },
          activeModal: null,
          isMapOpen: false,
          isCctvOpen: false,
          isRadarOpen: false,
          ventPickerOriginId: null,
        });
      },
    );

    const offKillCommotion = room.onMessage(
      SERVER_MESSAGES.KILL_COMMOTION,
      (payload: KillCommotionPayload) => {
        commotionSeq += 1;
        set({ lastKillCommotion: { ...payload, seq: commotionSeq } });
        // Sound is triggered spatially in CourtyardScene based on radiusPx
        void playKillCommotion;
      },
    );

    const offBreakingNews = room.onMessage(
      SERVER_MESSAGES.BREAKING_NEWS,
      (payload: BreakingNewsPayload) => {
        if (newsTimer !== null) {
          window.clearTimeout(newsTimer);
          newsTimer = null;
        }
        playBreakingNewsSting();
        set({ breakingNews: payload });
        const ms = Math.max(500, payload.endsAt - Date.now());
        newsTimer = window.setTimeout(() => {
          set({ breakingNews: null });
          newsTimer = null;
        }, ms);
      },
    );

    const offToast = room.onMessage(
      SERVER_MESSAGES.ACTION_TOAST,
      (payload: ActionToastPayload) => {
        get().showToast(payload.message, payload.tone);
      },
    );

    const offBoithokStarted = room.onMessage(
      SERVER_MESSAGES.BOITHOK_STARTED,
      (payload: BoithokStartedPayload) => {
        playBoithokBell();
        set({
          meetingCallerId: payload.callerId,
          meetingReason: payload.reason,
          meetingVictimName: payload.victimName ?? '',
          meetingZoneId: payload.zoneId ?? '',
          meetingReporterName: payload.callerName,
          votingOpenAt: payload.votingOpenAt,
          phaseEndsAt: payload.endsAt,
          boithokChat: [],
          myVoteTarget: null,
          ejectionResult: null,
          activeModal: null,
          isMapOpen: false,
        });
      },
    );

    const offBoithokChat = room.onMessage(
      SERVER_MESSAGES.BOITHOK_CHAT,
      (payload: BoithokChatMessage) => {
        set((state) => ({
          boithokChat: [...state.boithokChat.slice(-60), payload],
        }));
      },
    );

    const offEjection = room.onMessage(
      SERVER_MESSAGES.EJECTION_RESULT,
      (payload: EjectionResultPayload) => {
        playEjectionSiren();
        set({ ejectionResult: payload });
      },
    );

    const offCctvState = room.onMessage(
      SERVER_MESSAGES.CCTV_STATE,
      (payload: CctvStatePayload) => {
        set({
          isCctvOpen: payload.isOpen,
          ...(payload.isOpen ? { isMapOpen: false, activeModal: null } : {}),
        });
      },
    );

    const offAudioTapes = room.onMessage(
      SERVER_MESSAGES.AUDIO_TAPES_SYNC,
      (payload: AudioTapesSyncPayload) => {
        set({ audioTapes: payload.tapes });
      },
    );

    const offEvidenceLog = room.onMessage(
      SERVER_MESSAGES.EVIDENCE_LOG_SYNC,
      (payload: EvidenceLogSyncPayload) => {
        set({ stampedEvidence: payload.items });
      },
    );

    const offModiState = room.onMessage(
      SERVER_MESSAGES.HANDLER_STATE_SYNC,
      (payload: ModiStateSyncPayload) => {
        set({
          modiFunds: payload.offshoreTk,
          bribeReadyAt: payload.bribeReadyAt,
          pendingBribeTargetId: payload.pendingTargetId,
          fastTrackUsesLeft: payload.fastTrackUsesLeft,
        });
      },
    );

    const offBribeReceived = room.onMessage(
      SERVER_MESSAGES.BKASH_OFFER_RECEIVED,
      (payload: BkashOfferReceivedPayload) => {
        playBkashPing();
        set({ incomingBribeOffer: payload });
      },
    );

    const offBribeClosed = room.onMessage(
      SERVER_MESSAGES.BKASH_OFFER_CLOSED,
      (payload: BkashOfferClosedPayload) => {
        const current = get().incomingBribeOffer;
        if (current && current.offerId === payload.offerId) {
          set({ incomingBribeOffer: null });
        }
      },
    );

    const offAbilitySync = room.onMessage(
      SERVER_MESSAGES.ABILITY_SYNC,
      (payload: AbilitySyncPayload) => {
        set({
          abilityReadyAt: payload.readyAt,
          abilityUsesLeft: payload.usesLeft,
        });
      },
    );

    const syncTransitLogs = () => {
      const logs: TransitLogSummary[] = [];
      room.state?.transitLogs?.forEach((entry) => {
        if (!entry) return;
        logs.push({
          id: entry.id,
          network: entry.network,
          fromZoneId: entry.fromZoneId,
          toZoneId: entry.toZoneId,
          departedAtMs: entry.departedAtMs,
        });
      });
      set({ transitLogs: logs });
    };
    cleanups.push(
      callbacks.onAdd('transitLogs', syncTransitLogs),
      callbacks.onRemove('transitLogs', syncTransitLogs),
    );
    syncTransitLogs();

    const syncShahbaghMurals = () => {
      const murals: PublishedShahbaghMural[] = [];
      room.state?.shahbaghMurals?.forEach((m) => {
        if (!m) return;
        murals.push({
          id: m.id,
          slotIndex: m.slotIndex,
          artistSessionId: m.artistSessionId,
          artistName: m.artistName,
          artistColor: m.artistColor,
          createdAtMs: m.createdAtMs,
          artworkJson: m.artworkJson,
        });
      });
      set({ shahbaghMurals: murals });
    };
    cleanups.push(
      callbacks.onAdd('shahbaghMurals', syncShahbaghMurals),
      callbacks.onRemove('shahbaghMurals', syncShahbaghMurals),
    );
    syncShahbaghMurals();

    const offShahbaghMuralPosted = room.onMessage(
      SERVER_MESSAGES.SHAHBAGH_MURAL_POSTED,
      (payload: ShahbaghMuralPostedPayload) => {
        shahbaghMuralPostedSeq += 1;
        set({
          lastShahbaghMuralPosted: {
            ...payload,
            seq: shahbaghMuralPostedSeq,
          },
        });
        if (get().currentZone === 'shahbagh') {
          get().showToast(
            `🎨 ${payload.artistName} painted a mural in Shahbagh!`,
            'info',
          );
        }
      },
    );

    const offSabotageFixReady = room.onMessage(
      SERVER_MESSAGES.SABOTAGE_FIX_READY,
      (payload: SabotageFixReadyPayload) => {
        let modal: ActiveModal = null;
        if (payload.kind === 'desco_blackout') modal = 'desco_blackout_fix';
        else if (payload.kind === 'bus_arson') modal = 'defuse_arson';
        else if (payload.kind === 'wasa_flood') modal = 'wasa_flood_fix';
        else if (payload.kind === 'rooppur_grid_trip') {
          modal = payload.side === 'left' ? 'rooppur_left' : 'rooppur_right';
        }
        set({
          activeModal: modal,
          activeSabotageToken: payload.token ?? null,
          isMapOpen: false,
          isCctvOpen: false,
          isRadarOpen: false,
        });
      },
    );

    const offRadarState = room.onMessage(
      SERVER_MESSAGES.RADAR_STATE,
      (payload: RadarStatePayload) => {
        set({
          isRadarOpen: payload.isOpen,
          ...(payload.isOpen ? { isMapOpen: false, isCctvOpen: false, activeModal: null } : {}),
        });
        if (!payload.isOpen && payload.reason) {
          get().showToast(payload.reason, 'warning');
        }
      },
    );

    const offRadarSnapshot = room.onMessage(
      SERVER_MESSAGES.RADAR_SNAPSHOT,
      (payload: RadarSnapshotPayload) => {
        set({ radarSnapshot: payload });
      },
    );

    const offVentPuff = room.onMessage(
      SERVER_MESSAGES.VENT_PUFF,
      (payload: VentPuffPayload) => {
        ventPuffSeq += 1;
        set({ lastVentPuff: { ...payload, seq: ventPuffSeq } });
      },
    );

    const offCurfewStopped = room.onMessage(
      SERVER_MESSAGES.CURFEW_STOPPED,
      (payload: CurfewStoppedPayload) => {
        playPatrolSiren();
        set({ lastCurfewStoppedAt: Date.now() });
        if (payload.sessionId === room.sessionId) {
          set({
            curfewFrozenUntil: payload.releasedAt,
            activeModal: null,
            isCctvOpen: false,
            isRadarOpen: false,
            isMapOpen: false,
            ventPickerOriginId: null,
          });
        }
      },
    );

    const offBazaarSync = room.onMessage(
      SERVER_MESSAGES.BAZAAR_EVENT_SYNC,
      (payload: BazaarEventSyncPayload) => {
        set({
          activeBazaarEvent: (payload.kind ?? '') as BazaarEventKind | '',
          bazaarEventEndsAt: payload.endsAt,
        });
      },
    );

    const offTransitState = room.onMessage(
      SERVER_MESSAGES.TRANSIT_STATE,
      (payload: TransitAndToiletSyncPayload) => {
        const wasBoarding = get().boardingEndsAt > 0;
        const nowDone = payload.boardingEndsAt === 0;
        set({
          boardingStationId: payload.boardingStationId,
          boardingTargetStationId: payload.targetStationId,
          boardingEndsAt: payload.boardingEndsAt,
          transitReadyAt: payload.transitReadyAt,
          toiletReadyAt: payload.toiletReadyAt,
          toiletEjectAt: payload.toiletEjectAt,
          ...(wasBoarding && nowDone && get().activeModal === 'transit_picker'
            ? { activeModal: null, activeTransitStationId: null }
            : {}),
        });
      },
    );

    const offTransitArrival = room.onMessage(
      SERVER_MESSAGES.TRANSIT_ARRIVAL,
      (payload: TransitArrivalPayload) => {
        arrivalSeq += 1;
        set({ lastTransitArrival: { ...payload, seq: arrivalSeq } });
      },
    );

    cleanups.push(
      offRole,
      offRoleReveal,
      offYouWereKilled,
      offEnded,
      offError,
      offTaskSync,
      offTaskSessionReady,
      offChainStepAdvanced,
      offCooldownSync,
      offKillCooldownSync,
      offKillCommotion,
      offBreakingNews,
      offToast,
      offBoithokStarted,
      offBoithokChat,
      offEjection,
      offCctvState,
      offAudioTapes,
      offEvidenceLog,
      offModiState,
      offBribeReceived,
      offBribeClosed,
      offAbilitySync,
      offSabotageFixReady,
      offRadarState,
      offRadarSnapshot,
      offVentPuff,
      offShahbaghMuralPosted,
      offCurfewStopped,
      offBazaarSync,
      offTransitState,
      offTransitArrival,
    );

    room.onDrop(() => {
      if (get().room === room) {
        set({ isReconnecting: true });
      }
    });

    room.onReconnect(() => {
      if (get().room === room) {
        set({ isReconnecting: false });
        // Colyseus 0.18 rotates room.reconnectionToken in the finally block
        // immediately after onReconnect callbacks return.
        queueMicrotask(() => {
          if (get().room === room && room.reconnectionToken) {
            saveReconnectSession(
              room.reconnectionToken,
              get().roomCode,
              get().playerName,
            );
          }
        });
        get().showToast('Reconnected to Ward 10!', 'success');
      }
    });

    const onLeaveHandler = (code: number) => {
      if (get().room !== room) {
        return;
      }
      runCleanups();
      if (code === CloseCode.CONSENTED || !loadReconnectSession()) {
        clearToastTimer();
        set({
          status: 'idle',
          isReconnecting: false,
          room: null,
          mySessionId: null,
          playerCount: 0,
          roster: [],
          ...DEFAULT_MATCH_STATE,
          ...DEFAULT_MECHANICS_STATE,
          ...DEFAULT_BOITHOK_STATE,
          ...DEFAULT_HUD_STATE,
        });
        return;
      }

      if (code === CloseCode.FAILED_TO_RECONNECT) {
        clearReconnectSession();
        set({
          status: 'idle',
          isReconnecting: false,
          room: null,
          mySessionId: null,
          playerCount: 0,
          roster: [],
          ...DEFAULT_MATCH_STATE,
          ...DEFAULT_MECHANICS_STATE,
          ...DEFAULT_BOITHOK_STATE,
          ...DEFAULT_HUD_STATE,
        });
        get().showToast(
          'Connection lost — session expired. Please rejoin Ward 10.',
          'warning',
        );
        return;
      }

      set({
        status: 'idle',
        isReconnecting: false,
        room: null,
        mySessionId: null,
        playerCount: 0,
        roster: [],
      });
      void get().tryAutoReconnect();
    };

    const onErrorHandler = (_code: number, message?: string) => {
      if (get().room === room) {
        set({
          errorMessage: message || 'Connection error in Ward 10 room.',
        });
      }
    };

    room.onLeave(onLeaveHandler);
    room.onError(onErrorHandler);

    activeCleanups = cleanups;

    const myPlayer = room.state?.players?.get(room.sessionId);
    const roomSettings: MatchSettings = {
      preset: (room.state?.preset || MATCH_PRESETS.standard.preset) as MatchPresetId,
      discussionSec: room.state?.discussionSec ?? MATCH_PRESETS.standard.discussionSec,
      votingSec: room.state?.votingSec ?? MATCH_PRESETS.standard.votingSec,
      sabotageCooldownSec:
        room.state?.sabotageCooldownSec ??
        MATCH_PRESETS.standard.sabotageCooldownSec,
      patrolDeployPanic:
        room.state?.patrolDeployPanic ??
        MATCH_PRESETS.standard.patrolDeployPanic,
      muscleWinTargetTk:
        room.state?.muscleWinTargetTk ??
        MATCH_PRESETS.standard.muscleWinTargetTk,
      bazaarEventsEnabled:
        room.state?.bazaarEventsEnabled ??
        MATCH_PRESETS.standard.bazaarEventsEnabled,
    };

    const seedState = preserveMatchState
      ? {
          matchSettings: roomSettings,
          phase: room.state?.phase ?? 'lobby',
          phaseEndsAt: room.state?.phaseEndsAt ?? 0,
          civicStability: room.state?.civicStability ?? 0,
          returnPanic: room.state?.returnPanic ?? 15,
          inflation: room.state?.inflation ?? 1.25,
          descoPower: room.state?.descoPower ?? 100,
          cctvViewerCount: room.state?.cctvViewerCount ?? 0,
          rallyZoneId: (room.state?.rallyZoneId ?? '') as ZoneId | '',
          rallyEndsAt: room.state?.rallyEndsAt ?? 0,
          patrolActive: Boolean(room.state?.patrolActive),
          patrolX: room.state?.patrolX ?? PATROL_WAYPOINTS[0].x,
          patrolY: room.state?.patrolY ?? PATROL_WAYPOINTS[0].y,
          myHiddenInToiletId: myPlayer?.hiddenInToiletId ?? '',
          activeBazaarEvent: (room.state?.activeBazaarEvent ?? '') as BazaarEventKind | '',
          bazaarEventEndsAt: room.state?.bazaarEventEndsAt ?? 0,
          curfewFrozenUntil: myPlayer?.curfewFrozenUntil ?? 0,
          isCctvOpen: false,
          activeSabotage: (room.state?.activeSabotage ?? '') as ActiveSabotage,
          sabotageEndsAt: room.state?.sabotageEndsAt ?? 0,
          sabotageGraceUntilMs: room.state?.sabotageGraceUntilMs ?? 0,
          cctvScrambledUntilMs: room.state?.cctvScrambledUntilMs ?? 0,
          activeObrodhInteractableId: room.state?.activeObrodhInteractableId ?? '',
          obrodhExpiresAtMs: room.state?.obrodhExpiresAtMs ?? 0,
          meetingCallerId: room.state?.meetingCallerId ?? '',
          meetingReason: (room.state?.meetingReason ?? '') as 'bell' | 'body' | '',
          meetingVictimName: room.state?.meetingVictimName ?? '',
          meetingZoneId: (room.state?.meetingZoneId ?? '') as ZoneId | '',
          meetingReporterName: room.state?.meetingReporterName ?? '',
          votingOpenAt: room.state?.votingOpenAt ?? 0,
          boithokReadyAt: room.state?.boithokReadyAt ?? 0,
          isHost: myPlayer?.isHost ?? false,
          myColor: myPlayer?.color ?? '#3b82f6',
          myHat: ((myPlayer?.hat || 'none') as HatId),
          isDetained: myPlayer?.isDetained ?? false,
          isKilled: Boolean(myPlayer?.isKilled),
          emergencyCallsLeft: myPlayer?.emergencyCallsLeft ?? 1,
          currentZone: (myPlayer?.currentZone ?? 'shahbagh') as ZoneId,
          walletTk: myPlayer?.walletTk ?? 500,
          myHasVoted: myPlayer?.hasVoted ?? false,
        }
      : {
          matchSettings: roomSettings,
          ...DEFAULT_MATCH_STATE,
          ...DEFAULT_MECHANICS_STATE,
          ...DEFAULT_BOITHOK_STATE,
          ...DEFAULT_HUD_STATE,
        };

    set({
      status: 'connected',
      isReconnecting: false,
      room,
      roomCode: resolvedRoomCode,
      playerName,
      mySessionId: room.sessionId,
      playerCount: room.state?.players?.size ?? 1,
      roster: snapshotRoster(room),
      errorMessage: null,
      ...seedState,
    });
  };

  return {
    status: 'idle',
    isReconnecting: false,
    roomCode: '',
    playerName: '',
    mySessionId: null,
    playerCount: 0,
    roster: [],
    errorMessage: null,
    room: null,
    isSoundMuted: isMuted(),
    matchSettings: { ...MATCH_PRESETS.standard },
    ...DEFAULT_MATCH_STATE,
    ...DEFAULT_MECHANICS_STATE,
    ...DEFAULT_BOITHOK_STATE,
    ...DEFAULT_HUD_STATE,

    connectToRoom: async (name: string, rawRoomCode: string) => {
      const { status } = get();
      if (status === 'connecting' || status === 'connected') {
        return;
      }

      const roomCode = normalizeRoomCode(rawRoomCode);
      if (roomCode.length === 0) {
        set({
          status: 'error',
          errorMessage: 'Please enter a valid 1–6 character room code.',
        });
        return;
      }

      const trimmedName = name.trim();
      reconnectEpoch += 1;
      clearReconnectSession();
      set({
        status: 'connecting',
        isReconnecting: false,
        roomCode,
        playerName: trimmedName,
        errorMessage: null,
      });

      try {
        const room = await joinRoomWithWakeupRetry(roomCode, trimmedName);
        attachRoom(room, roomCode, trimmedName, false);
      } catch (err) {
        runCleanups();
        clearToastTimer();
        set({
          status: 'error',
          isReconnecting: false,
          room: null,
          mySessionId: null,
          playerCount: 0,
          roster: [],
          errorMessage: formatConnectionError(err),
          ...DEFAULT_MATCH_STATE,
          ...DEFAULT_MECHANICS_STATE,
          ...DEFAULT_BOITHOK_STATE,
          ...DEFAULT_HUD_STATE,
        });
      }
    },

    tryAutoReconnect: async () => {
      const { status, isReconnecting } = get();
      if (status === 'connected' || status === 'connecting' || isReconnecting) {
        return;
      }
      const saved = loadReconnectSession();
      if (!saved) {
        return;
      }

      reconnectEpoch += 1;
      const myEpoch = reconnectEpoch;
      set({
        isReconnecting: true,
        roomCode: saved.roomCode,
        playerName: saved.name,
        errorMessage: null,
      });

      let lastErr: unknown;
      for (let attempt = 1; attempt <= 2; attempt += 1) {
        try {
          const client = new Client(getWsServerUrl());
          const room = await client.reconnect<WardRoomState>(saved.token);
          if (myEpoch !== reconnectEpoch) {
            void room.leave(true).catch(() => {});
            return;
          }
          attachRoom(room, saved.roomCode, saved.name, true);
          get().showToast('Reconnected to Ward 10!', 'success');
          return;
        } catch (err) {
          lastErr = err;
          if (attempt < 2 && isTransientNetworkError(err) && myEpoch === reconnectEpoch) {
            await sleep(1200);
            continue;
          }
          break;
        }
      }

      if (myEpoch !== reconnectEpoch) {
        return;
      }
      clearReconnectSession();
      runCleanups();
      set({
        status: 'idle',
        isReconnecting: false,
        room: null,
        mySessionId: null,
        playerCount: 0,
        roster: [],
        ...DEFAULT_MATCH_STATE,
        ...DEFAULT_MECHANICS_STATE,
        ...DEFAULT_BOITHOK_STATE,
        ...DEFAULT_HUD_STATE,
      });
      if (lastErr) {
        get().showToast(
          'Previous Ward 10 session expired — enter room code to rejoin.',
          'warning',
        );
      }
    },

    cancelReconnect: async () => {
      reconnectEpoch += 1;
      clearReconnectSession();
      const room = get().room;
      runCleanups();
      clearToastTimer();
      set({
        status: 'idle',
        isReconnecting: false,
        room: null,
        mySessionId: null,
        playerCount: 0,
        roster: [],
        errorMessage: null,
        ...DEFAULT_MATCH_STATE,
        ...DEFAULT_MECHANICS_STATE,
        ...DEFAULT_BOITHOK_STATE,
        ...DEFAULT_HUD_STATE,
      });
      if (room) {
        try {
          await room.leave(true);
        } catch {
          // Ignore leave errors if socket already closed.
        }
      }
    },

    leaveRoom: async () => {
      await get().cancelReconnect();
    },

  clearError: () => {
    set((state) => ({
      errorMessage: null,
      status: state.status === 'error' ? 'idle' : state.status,
    }));
  },

  startMatch: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.START_MATCH);
    } catch {
      get().showToast('Could not send start match request.', 'danger');
    }
  },

  playAgain: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.PLAY_AGAIN);
    } catch {
      get().showToast('Could not return to lobby.', 'danger');
    }
  },

  toggleHideRoleBadge: () => {
    set((state) => ({ hideRoleBadge: !state.hideRoleBadge }));
  },

  toggleSoundMuted: () => {
    const next = toggleMute();
    set({ isSoundMuted: next });
  },

  setActiveModal: (modal) => {
    set({
      activeModal: modal,
      ...(modal === null ? { activeTaskToken: null } : {}),
      isMapOpen: modal ? false : get().isMapOpen,
      isCctvOpen: modal ? false : get().isCctvOpen,
    });
  },

  startTask: (taskId) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.START_TASK, { taskId });
    } catch {
      get().showToast('Failed to open task station.', 'danger');
    }
  },

  completeTask: (taskId, token, graffitiArtwork) => {
    const room = get().room;
    if (!room) return;
    try {
      const payload: {
        taskId: TaskId;
        token?: string;
        graffitiArtwork?: GraffitiArtworkPayload;
      } = { taskId };
      if (token !== undefined) payload.token = token;
      if (graffitiArtwork !== undefined) payload.graffitiArtwork = graffitiArtwork;
      room.send(CLIENT_MESSAGES.COMPLETE_TASK, payload);
    } catch {
      get().showToast('Failed to submit task.', 'danger');
    }
  },

  triggerSabotage: (kind) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.TRIGGER_SABOTAGE, { kind });
      set({ activeModal: null });
    } catch {
      get().showToast('Failed to trigger sabotage.', 'danger');
    }
  },

  startSabotageFix: (kind, side) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(
        CLIENT_MESSAGES.START_SABOTAGE_FIX,
        side ? { kind, side } : { kind },
      );
    } catch {
      get().showToast('Failed to open repair console.', 'danger');
    }
  },

  latchRooppurConsole: (side) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.ROOPPUR_LATCH_CONSOLE, { side });
    } catch {
      get().showToast('Failed to latch reactor console.', 'danger');
    }
  },

  resolveSabotage: (kind, token) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(
        CLIENT_MESSAGES.RESOLVE_SABOTAGE,
        token !== undefined ? { kind, token } : { kind },
      );
    } catch {
      get().showToast('Failed to resolve sabotage.', 'danger');
    }
  },

  useVent: (targetVentId) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.USE_VENT, { targetVentId });
      set({ ventPickerOriginId: null });
    } catch {
      get().showToast('Failed to enter Storm Vent.', 'danger');
    }
  },

  setVentPickerOriginId: (originVentId) => {
    set({ ventPickerOriginId: originVentId });
  },

  skimChada: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.SKIM_CHADA);
    } catch {
      get().showToast('Failed to skim Chada.', 'danger');
    }
  },

  killPlayer: (targetSessionId) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.KILL_PLAYER, { targetSessionId });
      localKillFlashCounter += 1;
      set({ localKillFlashSeq: localKillFlashCounter });
    } catch {
      get().showToast('Failed to eliminate target.', 'danger');
    }
  },

  clearKillCutscene: () => {
    set({ killCutscene: null });
  },

  setDevRoleRevealPreview: (payload) => {
    set({ roleRevealPayload: payload });
  },

  setDevKillCutscenePreview: (payload) => {
    set({
      killCutscene: payload ? { ...payload, receivedAt: Date.now() } : null,
    });
  },

  reportBody: (bodyId) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.REPORT_BODY, { bodyId });
    } catch {
      get().showToast('Failed to report body.', 'danger');
    }
  },

  useHasinaGaslight: (mode) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.USE_HASINA_GASLIGHT, { mode });
    } catch {
      get().showToast('Failed to use Gaslight Directive.', 'danger');
    }
  },

  useClObrodh: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.USE_CL_OBRODH);
    } catch {
      get().showToast('Failed to trigger Street Obrodh.', 'danger');
    }
  },

  inspectObrodhSlip: (slipId) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.INSPECT_OBRODH_SLIP, { slipId });
    } catch {
      get().showToast('Failed to inspect Obrodh slip.', 'danger');
    }
  },

  useModiLeverage: (mode) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.USE_MODI_LEVERAGE, { mode });
    } catch {
      get().showToast('Failed to use Diplomatic Leverage.', 'danger');
    }
  },

  callBoithok: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.CALL_BOITHOK);
    } catch {
      get().showToast('Failed to ring Boithok bell.', 'danger');
    }
  },

  castVote: (target) => {
    const room = get().room;
    if (!room) return;
    playVoteStamp();
    set({ myVoteTarget: target });
    try {
      room.send(CLIENT_MESSAGES.CAST_VOTE, { target });
    } catch {
      get().showToast('Failed to cast vote.', 'danger');
    }
  },

  sendBoithokChat: (text, isQuickChat = false, quickKey?: string) => {
    const room = get().room;
    if (!room) return;
    if (isQuickChat && quickKey) {
      playQuickChatTone(quickKey);
    }
    try {
      room.send(CLIENT_MESSAGES.SEND_BOITHOK_CHAT, { text, isQuickChat });
    } catch {
      get().showToast('Failed to send message.', 'danger');
    }
  },

  setNearbyInteractable: (item) => {
    const current = get().nearbyInteractable;
    if ((current?.id ?? null) === (item?.id ?? null)) {
      return;
    }
    set({ nearbyInteractable: item });
  },

  setNearbyBody: (body) => {
    const current = get().nearbyBody;
    if ((current?.bodyId ?? null) === (body?.bodyId ?? null)) {
      return;
    }
    set({ nearbyBody: body });
  },

  setNearbyKillTarget: (target) => {
    const current = get().nearbyKillTarget;
    if ((current?.sessionId ?? null) === (target?.sessionId ?? null)) {
      return;
    }
    set({ nearbyKillTarget: target });
  },

  setNearbyObrodhSlip: (slip) => {
    const current = get().nearbyObrodhSlip;
    if ((current?.slipId ?? null) === (slip?.slipId ?? null)) {
      return;
    }
    set({ nearbyObrodhSlip: slip });
  },

  toggleMap: () => {
    const { phase, activeModal, isCctvOpen } = get();
    if (
      activeModal !== null ||
      isCctvOpen ||
      (phase !== 'lobby' && phase !== 'street')
    ) {
      return;
    }
    set((state) => ({ isMapOpen: !state.isMapOpen }));
  },

  setMapOpen: (open) => {
    set({ isMapOpen: open });
  },

  openCctv: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.OPEN_CCTV);
    } catch {
      get().showToast('Failed to access Thana CCTV console.', 'danger');
    }
  },

  closeCctv: () => {
    set({ isCctvOpen: false });
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.CLOSE_CCTV);
    } catch {
      // Room may already be closing.
    }
  },

  openRadar: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.OPEN_RADAR);
    } catch {
      get().showToast('Failed to access Cantonment Radar.', 'danger');
    }
  },

  closeRadar: () => {
    set({ isRadarOpen: false });
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.CLOSE_RADAR);
    } catch {
      // Room may already be closing.
    }
  },

  verifyAudioTape: (tapeId, matchedFreqHz) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.VERIFY_AUDIO_TAPE, { tapeId, matchedFreqHz });
    } catch {
      get().showToast('Failed to analyze audio tape.', 'danger');
    }
  },

  stampEvidence: (tapeId) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.STAMP_EVIDENCE, { tapeId });
    } catch {
      get().showToast('Failed to stamp evidence.', 'danger');
    }
  },

  setCosmetics: (payload) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.SET_COSMETICS, payload);
    } catch {
      get().showToast('Failed to update wardrobe.', 'danger');
    }
  },

  sendBkashBribe: (targetSessionId) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.SEND_BKASH_BRIBE, { targetSessionId });
    } catch {
      get().showToast('Failed to send bKash transfer.', 'danger');
    }
  },

  respondBkashBribe: (offerId, accept) => {
    const room = get().room;
    set({ incomingBribeOffer: null });
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.RESPOND_BKASH_BRIBE, { offerId, accept });
    } catch {
      get().showToast('Failed to respond to bKash transfer.', 'danger');
    }
  },

  useFactCheck: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.USE_FACT_CHECK);
    } catch {
      get().showToast('Failed to publish Fact-Check.', 'danger');
    }
  },

  useCivicRally: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.USE_CIVIC_RALLY);
    } catch {
      get().showToast('Failed to launch Civic Rally.', 'danger');
    }
  },

  stabilizeBazaar: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.STABILIZE_BAZAAR);
    } catch {
      get().showToast('Failed to stabilize bazaar event.', 'danger');
    }
  },

  updateMatchSettings: (patch) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.UPDATE_MATCH_SETTINGS, patch);
    } catch {
      get().showToast('Failed to update match rules.', 'danger');
    }
  },

  openTransitPicker: (stationId) => {
    set({
      activeTransitStationId: stationId,
      activeModal: 'transit_picker',
      isMapOpen: false,
      isCctvOpen: false,
    });
  },

  boardTransit: (stationId, targetStationId) => {
    const room = get().room;
    if (!room) return;
    // Bug Fix #4: play chime matching actual transit network
    const network = getTransitStationById(stationId)?.network ?? 'mrt6';
    playTransitChime(network);
    try {
      room.send(CLIENT_MESSAGES.TRANSIT_BOARD, { stationId, targetStationId });
    } catch {
      get().showToast('Failed to board transit.', 'danger');
    }
  },

  toggleToilet: (toiletId) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.TOILET_TOGGLE, { toiletId });
    } catch {
      get().showToast('Failed to use public toilet.', 'danger');
    }
  },

  showToast: (message, tone = 'info', durationMs = 3000) => {
    clearToastTimer();
    set({ toastMessage: message, toastTone: tone });
    toastTimer = window.setTimeout(() => {
      set({ toastMessage: null });
      toastTimer = null;
    }, durationMs);
  },
};
});
