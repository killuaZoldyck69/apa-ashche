import { schema, t, type SchemaType } from '@colyseus/schema';
import { CloseCode, Room, type Client } from 'colyseus';
import {
  ACTION_COOLDOWNS_MS,
  ALL_BAZAAR_EVENTS,
  ALL_PHASE1_TASKS,
  BAZAAR_CONFIG,
  BAZAAR_EVENTS,
  BEAN_COLORS,
  BOITHOK_CONFIG,
  CCTV_CONFIG,
  CHADA_REWARDS,
  CHHATRA_LEAGUE_CONFIG,
  CLIENT_MESSAGES,
  COALITION_ABILITY_CONFIG,
  COLLISION_RECTS,
  HASINA_CONFIG,
  INTERACTABLES,
  KILL_CONFIG,
  MATCH_PRESETS,
  MAX_ARTWORK_JSON_BYTES,
  PATROL_CONFIG,
  PATROL_WAYPOINTS,
  PLAYER_CONFIG,
  PM_MODI_CONFIG,
  RECONNECT_CONFIG,
  ROLE_REVEAL_DURATION_MS,
  ROOM_CONSTANTS,
  SABOTAGE_CONFIG,
  SABOTAGE_DEFINITIONS,
  SERVER_MESSAGES,
  SHAHBAGH_SPAWN,
  SHAHBAGH_SPAWN_POINTS,
  TASK_DEFINITIONS,
  TOILET_CONFIG,
  TRANSIT_CONFIG,
  VENT_ADJACENCY,
  assignMatchRoles,
  assignMatchTasks,
  buildRoleRevealPayload,
  buildSuspectVoiceprintPool,
  calculateCivicStability,
  computeStaggeredKillReadyAt,
  createFallbackGraffitiArtwork,
  evaluateWinCondition,
  generateRoomCode,
  getActiveTaskStep,
  getEffectivePlayerSpeed,
  getInflationPanicDriftPerSec,
  getInteractableById,
  getKillScaling,
  getRoleKillCooldownMs,
  getTaskTargetInteractableId,
  getTransitStationById,
  getZoneAtPosition,
  getZoneMeta,
  isAlive,
  isCoalitionRole,
  isFloodedZone,
  isFrequencyMatched,
  isGhost,
  isImpostorRole,
  isValidHatId,
  isWithinInteractRange,
  normalizeRoomCode,
  pickNextMuralSlot,
  resolveCircleWallCollisions,
  sanitizeGraffitiArtwork,
  sanitizeMatchSettings,
  shouldTriggerCurfewHold,
  stepDescoPower,
  stepPatrolAlongWaypoints,
  tallyBoithokVotes,
  type AbilitySyncPayload,
  type ActionToastPayload,
  type ActiveSabotage,
  type AudioTapeStatus,
  type AudioTapeSummary,
  type AudioTapesSyncPayload,
  type BazaarEventKind,
  type BazaarEventSyncPayload,
  type BkashOfferClosedPayload,
  type BkashOfferReceivedPayload,
  type BoithokChatMessage,
  type BoithokStartedPayload,
  type BreakingNewsPayload,
  type CastVotePayload,
  type CctvStatePayload,
  type ChainStepAdvancedPayload,
  type CompleteTaskPayload,
  type CooldownSyncPayload,
  type CurfewStoppedPayload,
  type EjectionResultPayload,
  type EvidenceLogSyncPayload,
  type FactionId,
  type GamePhase,
  type HatId,
  type ImpostorRoleId,
  type InspectObrodhSlipPayload,
  type JoinRoomOptions,
  type KillCommotionPayload,
  type KillCooldownSyncPayload,
  type KillPlayerPayload,
  type MatchEndedPayload,
  type MatchEndedPlayer,
  type MatchPresetId,
  type MatchSettings,
  type ModiStateSyncPayload,
  type MoveInputPayload,
  type RadarSnapshotPayload,
  type RadarStatePayload,
  type RadarZoneCount,
  type ReportBodyPayload,
  type ResolveSabotagePayload,
  type RespondBkashBribePayload,
  type RoleAssignedPayload,
  type RoleId,
  type RooppurLatchPayload,
  type SabotageFixReadyPayload,
  type SabotageKind,
  type SendBkashBribePayload,
  type SendBoithokChatPayload,
  type SetCosmeticsPayload,
  type ShahbaghMuralPostedPayload,
  type StampEvidencePayload,
  type StampedEvidenceItem,
  type StartSabotageFixPayload,
  type StartTaskPayload,
  type SuspectVoiceprint,
  type TapeEventKind,
  type TaskId,
  type TaskSessionReadyPayload,
  type TaskSyncPayload,
  type ToiletTogglePayload,
  type TransitAndToiletSyncPayload,
  type TransitArrivalPayload,
  type TransitBoardPayload,
  type TransitNetwork,
  type TriggerSabotagePayload,
  type UseHasinaGaslightPayload,
  type UseModiLeveragePayload,
  type UseVentPayload,
  type VentPuffPayload,
  type VerifyAudioTapePayload,
  type WinReason,
  type YouWereKilledPayload,
  type ZoneId,
} from '@apa-ashche/shared';
import {
  clampToMapBounds,
  normalizeMoveInput,
  pickAvailableBeanColor,
  sanitizePlayerName,
  stepPlayerPosition,
} from './movement.js';
import {
  canBoardTransit,
  canEnterToilet,
  hasExceededBoardingMoveLimit,
} from './transit.js';

export const DeadBodyState = schema(
  {
    bodyId: t.string().default(''),
    victimSessionId: t.string().default(''),
    victimName: t.string().default(''),
    color: t.string().default(BEAN_COLORS[0]),
    zoneId: t.string<ZoneId>().default('shahbagh'),
    x: t.number().default(0),
    y: t.number().default(0),
    createdAtMs: t.number().default(0),
  },
  'DeadBodyState',
);

export type DeadBodyState = SchemaType<typeof DeadBodyState>;

export const ObrodhSlipState = schema(
  {
    slipId: t.string().default(''),
    zoneId: t.string<ZoneId>().default('shahbagh'),
    x: t.number().default(0),
    y: t.number().default(0),
    expiresAtMs: t.number().default(0),
    inspected: t.boolean().default(false),
  },
  'ObrodhSlipState',
);

export type ObrodhSlipState = SchemaType<typeof ObrodhSlipState>;

export const TransitLogEntry = schema(
  {
    id: t.string().default(''),
    network: t.string<TransitNetwork>().default('mrt6'),
    fromZoneId: t.string<ZoneId>().default('shahbagh'),
    toZoneId: t.string<ZoneId>().default('high_court'),
    departedAtMs: t.number().default(0),
  },
  'TransitLogEntry',
);

export type TransitLogEntry = SchemaType<typeof TransitLogEntry>;

export const ShahbaghMuralSchema = schema(
  {
    id: t.string().default(''),
    slotIndex: t.number().default(0),
    artistSessionId: t.string().default(''),
    artistName: t.string().default(''),
    artistColor: t.string().default(BEAN_COLORS[0]),
    createdAtMs: t.number().default(0),
    artworkJson: t.string().default(''),
  },
  'ShahbaghMuralSchema',
);

export type ShahbaghMuralSchema = SchemaType<typeof ShahbaghMuralSchema>;

export const PlayerState = schema(
  {
    sessionId: t.string().default(''),
    name: t.string().default(''),
    x: t.number().default(SHAHBAGH_SPAWN.x),
    y: t.number().default(SHAHBAGH_SPAWN.y),
    color: t.string().default(BEAN_COLORS[0]),
    isHost: t.boolean().default(false),
    facingLeft: t.boolean().default(false),
    currentZone: t.string<ZoneId>().default('shahbagh'),
    walletTk: t.number().default(500),
    isDetained: t.boolean().default(false),
    isKilled: t.boolean().default(false),
    hasVoted: t.boolean().default(false),
    emergencyCallsLeft: t.number().default(BOITHOK_CONFIG.MAX_CALLS_PER_PLAYER),
    isDisconnected: t.boolean().default(false),
    isWatchingCctv: t.boolean().default(false),
    isWatchingRadar: t.boolean().default(false),
    hat: t.string<HatId>().default('none'),
    curfewFrozenUntil: t.number().default(0),
    hiddenInToiletId: t.string().default(''),
    slowUntilMs: t.number().default(0),
    adrenalineUntilMs: t.number().default(0),
    footprintTrailUntilMs: t.number().default(0),
  },
  'PlayerState',
);

export type PlayerState = SchemaType<typeof PlayerState>;

export const WardRoomState = schema(
  {
    roomCode: t.string().default(''),
    phase: t.string<GamePhase>().default('lobby'),
    phaseEndsAt: t.number().default(0),
    winnerFaction: t.string().default(''),
    winReason: t.string().default(''),
    civicStability: t.number().default(0),
    returnPanic: t.number().default(15),
    inflation: t.number().default(1.25),
    descoPower: t.number().default(100),
    cctvViewerCount: t.number().default(0),
    radarViewerCount: t.number().default(0),
    rallyZoneId: t.string<ZoneId | ''>().default(''),
    rallyEndsAt: t.number().default(0),
    patrolActive: t.boolean().default(false),
    patrolX: t.number().default(PATROL_WAYPOINTS[0].x),
    patrolY: t.number().default(PATROL_WAYPOINTS[0].y),
    patrolFacingLeft: t.boolean().default(false),
    activeBazaarEvent: t.string<BazaarEventKind | ''>().default(''),
    bazaarEventEndsAt: t.number().default(0),
    activeSabotage: t.string<ActiveSabotage>().default(''),
    sabotageEndsAt: t.number().default(0),
    sabotageGraceUntilMs: t.number().default(0),
    rooppurLeftLatchUntilMs: t.number().default(0),
    rooppurRightLatchUntilMs: t.number().default(0),
    cctvScrambledUntilMs: t.number().default(0),
    activeObrodhInteractableId: t.string().default(''),
    obrodhExpiresAtMs: t.number().default(0),
    meetingCallerId: t.string().default(''),
    meetingReason: t.string<'bell' | 'body' | ''>().default(''),
    meetingVictimName: t.string().default(''),
    meetingZoneId: t.string<ZoneId | ''>().default(''),
    meetingReporterName: t.string().default(''),
    votingOpenAt: t.number().default(0),
    boithokReadyAt: t.number().default(0),
    preset: t.string<MatchPresetId>().default(MATCH_PRESETS.standard.preset),
    discussionSec: t.number().default(MATCH_PRESETS.standard.discussionSec),
    votingSec: t.number().default(MATCH_PRESETS.standard.votingSec),
    sabotageCooldownSec: t.number().default(MATCH_PRESETS.standard.sabotageCooldownSec),
    patrolDeployPanic: t.number().default(MATCH_PRESETS.standard.patrolDeployPanic),
    muscleWinTargetTk: t.number().default(MATCH_PRESETS.standard.muscleWinTargetTk),
    bazaarEventsEnabled: t.boolean().default(MATCH_PRESETS.standard.bazaarEventsEnabled),
    players: t.map(PlayerState),
    bodies: t.map(DeadBodyState),
    obrodhSlips: t.map(ObrodhSlipState),
    transitLogs: t.array(TransitLogEntry),
    shahbaghMurals: t.array(ShahbaghMuralSchema),
  },
  'WardRoomState',
);

export type WardRoomState = SchemaType<typeof WardRoomState>;

interface InternalTapeRecord {
  id: string;
  code: string;
  capturedAt: number;
  zoneId: ZoneId;
  eventKind: TapeEventKind;
  eventHint: string;
  isAuthentic: boolean;
  culpritSessionId: string;
  culpritName: string;
  culpritColor: string;
  targetFreqHz: number;
  status: AudioTapeStatus;
  stamped: boolean;
  verifiedSummary?: string;
  suspectPool?: SuspectVoiceprint[];
}

const RUMOR_ZONES: readonly ZoneId[] = [
  'ward_office',
  'secretariat',
  'karwan_bazar',
  'bus_stand',
  'shahbagh',
];

const RUMOR_HINTS: readonly string[] = [
  'Whispered vent signal intercepted',
  'Suspicious toll demand recorded',
  'Coded sabotage chatter detected',
  'Unidentified radio burst logged',
];

interface InternalBribeOffer {
  offerId: string;
  senderSessionId: string;
  targetSessionId: string;
  amountTk: number;
  expiresAt: number;
  timer: ReturnType<WardRoom['clock']['setTimeout']> | null;
}

interface PendingKillTape {
  bodyId: string;
  killerSessionId: string;
  killerName: string;
  killerColor: string;
  zoneId: ZoneId;
  timer: ReturnType<WardRoom['clock']['setTimeout']>;
  fired: boolean;
}

interface ActiveTaskSession {
  taskId: TaskId;
  stepIndex: number;
  startedAtMs: number;
  token?: string;
}

export class WardRoom extends Room<{
  state: WardRoomState;
  metadata: { roomCode: string };
}> {
  override maxClients = ROOM_CONSTANTS.MAX_PLAYERS;
  override state = new WardRoomState();

  // Strictly private server-only role/task/cooldown/vote storage.
  private playerRoles = new Map<string, RoleId>();
  private matchRoster = new Map<string, MatchEndedPlayer>();
  private playerTasks = new Map<string, TaskId[]>();
  private playerTaskSteps = new Map<string, Map<TaskId, number>>();
  private completedTasks = new Map<string, Set<TaskId>>();
  private activeTaskSessions = new Map<string, ActiveTaskSession>();
  private activeSabotageSessions = new Map<
    string,
    { kind: SabotageKind; side?: 'left' | 'right'; startedAtMs: number; token?: string }
  >();
  private rooppurLeftLatchedBy = '';
  private rooppurRightLatchedBy = '';
  private lastRadarBroadcastAt = 0;
  private transitLogCounter = 0;
  private playerCooldowns = new Map<string, CooldownSyncPayload>();
  private boithokVotes = new Map<string, string>();
  private lastChatAt = new Map<string, number>();
  private inputMap = new Map<string, MoveInputPayload>();
  private phaseTimer: ReturnType<typeof this.clock.setTimeout> | null = null;
  private boithokTimer: ReturnType<typeof this.clock.setTimeout> | null = null;
  private ejectionTimer: ReturnType<typeof this.clock.setTimeout> | null = null;
  private earlyLockInScheduled = false;
  private chatCounter = 0;
  private isDisposing = false;
  private lastEjectionResult: EjectionResultPayload | null = null;
  private lastMatchEnded: MatchEndedPayload | null = null;
  private interceptedTapes: InternalTapeRecord[] = [];
  private stampedEvidence: StampedEvidenceItem[] = [];
  private tapeCounter = 0;
  private descoPowerExact = 100;
  private nextRumorAt = 0;
  private modiFunds = new Map<string, number>();
  private modiBribeReadyAt = new Map<string, number>();
  private modiFastTrackUsesLeft = new Map<string, number>();
  private activeBribeOffers = new Map<string, InternalBribeOffer>();
  private roleAbilityState = new Map<string, AbilitySyncPayload>();
  private playerKillReadyAt = new Map<string, number>();
  private toiletPausedKillRemainingMs = new Map<string, number>();
  private impostorSecondaryState = new Map<string, AbilitySyncPayload>();
  private pendingKillTapes = new Map<string, PendingKillTape>();
  private frameWarningTimers = new Set<ReturnType<WardRoom['clock']['setTimeout']>>();
  private matchPlayerCount = 0;
  private bodyCounter = 0;
  private slipCounter = 0;
  private bribeCounter = 0;
  // Strictly private curfew heat and immunity storage (never exposed on schema)
  private playerHeatUntil = new Map<string, number>();
  private patrolImmunityUntil = new Map<string, number>();
  private patrolTargetIdx = 1;
  private returnPanicExact = 15;
  private nextBazaarEventAt = 0;
  private lastBazaarEventKind: BazaarEventKind | null = null;
  // Server-authoritative Fast Transit & Public Toilet state
  private transitReadyAt = new Map<string, number>();
  private toiletReadyAt = new Map<string, number>();
  private pendingTransit = new Map<
    string,
    {
      stationId: string;
      targetStationId: string;
      network: TransitNetwork;
      originX: number;
      originY: number;
      endsAt: number;
      timer: ReturnType<WardRoom['clock']['setTimeout']>;
    }
  >();
  private toiletTimers = new Map<
    string,
    {
      toiletId: string;
      ejectAt: number;
      timer: ReturnType<WardRoom['clock']['setTimeout']>;
    }
  >();

  override async onCreate(options?: Partial<JoinRoomOptions>) {
    const normalized =
      typeof options?.roomCode === 'string'
        ? normalizeRoomCode(options.roomCode)
        : '';
    const roomCode = normalized.length > 0 ? normalized : generateRoomCode();

    this.state.roomCode = roomCode;
    this.state.phase = 'lobby';
    await this.setMetadata({ roomCode });

    this.onMessage(CLIENT_MESSAGES.MOVE_INPUT, (client, payload: unknown) => {
      const player = this.state.players.get(client.sessionId);
      if (
        !player ||
        player.isDisconnected ||
        player.isWatchingCctv ||
        player.isWatchingRadar ||
        player.hiddenInToiletId !== '' ||
        player.curfewFrozenUntil > Date.now()
      ) {
        return;
      }
      if (this.state.phase !== 'lobby' && this.state.phase !== 'street') {
        return;
      }
      this.inputMap.set(client.sessionId, normalizeMoveInput(payload));
    });

    this.onMessage(CLIENT_MESSAGES.START_MATCH, (client) => {
      void this.handleStartMatch(client);
    });

    this.onMessage(CLIENT_MESSAGES.PLAY_AGAIN, (client) => {
      void this.handlePlayAgain(client);
    });

    this.onMessage(CLIENT_MESSAGES.START_TASK, (client, payload: unknown) => {
      this.handleStartTask(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.COMPLETE_TASK, (client, payload: unknown) => {
      this.handleCompleteTask(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.TRIGGER_SABOTAGE, (client, payload: unknown) => {
      this.handleTriggerSabotage(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.START_SABOTAGE_FIX, (client, payload: unknown) => {
      this.handleStartSabotageFix(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.ROOPPUR_LATCH_CONSOLE, (client, payload: unknown) => {
      this.handleRooppurLatchConsole(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.RESOLVE_SABOTAGE, (client, payload: unknown) => {
      this.handleResolveSabotage(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.USE_VENT, (client, payload: unknown) => {
      this.handleUseVent(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.SKIM_CHADA, (client) => {
      this.handleSkimChada(client);
    });

    this.onMessage(CLIENT_MESSAGES.KILL_PLAYER, (client, payload: unknown) => {
      this.handleKillPlayer(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.REPORT_BODY, (client, payload: unknown) => {
      this.handleReportBody(client, payload);
    });

    this.onMessage(
      CLIENT_MESSAGES.USE_HASINA_GASLIGHT,
      (client, payload: unknown) => {
        this.handleUseHasinaGaslight(client, payload);
      },
    );

    this.onMessage(CLIENT_MESSAGES.USE_CL_OBRODH, (client) => {
      this.handleUseClObrodh(client);
    });

    this.onMessage(
      CLIENT_MESSAGES.INSPECT_OBRODH_SLIP,
      (client, payload: unknown) => {
        this.handleInspectObrodhSlip(client, payload);
      },
    );

    this.onMessage(
      CLIENT_MESSAGES.USE_MODI_LEVERAGE,
      (client, payload: unknown) => {
        this.handleUseModiLeverage(client, payload);
      },
    );

    this.onMessage(CLIENT_MESSAGES.CALL_BOITHOK, (client) => {
      this.handleCallBoithok(client);
    });

    this.onMessage(CLIENT_MESSAGES.CAST_VOTE, (client, payload: unknown) => {
      this.handleCastVote(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.SEND_BOITHOK_CHAT, (client, payload: unknown) => {
      this.handleSendBoithokChat(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.OPEN_CCTV, (client) => {
      this.handleOpenCctv(client);
    });

    this.onMessage(CLIENT_MESSAGES.CLOSE_CCTV, (client) => {
      this.handleCloseCctv(client);
    });

    this.onMessage(CLIENT_MESSAGES.OPEN_RADAR, (client) => {
      this.handleOpenRadar(client);
    });

    this.onMessage(CLIENT_MESSAGES.CLOSE_RADAR, (client) => {
      this.handleCloseRadar(client);
    });

    this.onMessage(CLIENT_MESSAGES.VERIFY_AUDIO_TAPE, (client, payload: unknown) => {
      this.handleVerifyAudioTape(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.STAMP_EVIDENCE, (client, payload: unknown) => {
      this.handleStampEvidence(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.SET_COSMETICS, (client, payload: unknown) => {
      this.handleSetCosmetics(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.SEND_BKASH_BRIBE, (client, payload: unknown) => {
      this.handleSendBkashBribe(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.RESPOND_BKASH_BRIBE, (client, payload: unknown) => {
      this.handleRespondBkashBribe(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.USE_FACT_CHECK, (client) => {
      this.handleUseFactCheck(client);
    });

    this.onMessage(CLIENT_MESSAGES.USE_CIVIC_RALLY, (client) => {
      this.handleUseCivicRally(client);
    });

    this.onMessage(CLIENT_MESSAGES.STABILIZE_BAZAAR, (client) => {
      this.handleStabilizeBazaar(client);
    });

    this.onMessage(
      CLIENT_MESSAGES.UPDATE_MATCH_SETTINGS,
      (client, payload: unknown) => {
        this.handleUpdateMatchSettings(client, payload);
      },
    );

    this.onMessage(CLIENT_MESSAGES.TRANSIT_BOARD, (client, payload: unknown) => {
      this.handleTransitBoard(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.TOILET_TOGGLE, (client, payload: unknown) => {
      this.handleToiletToggle(client, payload);
    });

    this.setSimulationInterval(
      (deltaTime) => this.stepSimulation(deltaTime),
      1000 / PLAYER_CONFIG.TICK_RATE,
    );

    console.log(`[WardRoom] Created ${this.roomId} (roomCode=${roomCode})`);
  }

  override onJoin(client: Client, options?: Partial<JoinRoomOptions>) {
    const usedColors = Array.from(this.state.players.values()).map((p) => p.color);
    const spawn = this.pickSafeShahbaghSpawn();

    const player = new PlayerState();
    player.sessionId = client.sessionId;
    player.name = sanitizePlayerName(options?.name, client.sessionId);
    player.x = spawn.x;
    player.y = spawn.y;
    player.color = pickAvailableBeanColor(usedColors);
    player.isHost = this.state.players.size === 0;
    player.facingLeft = false;
    player.currentZone = getZoneAtPosition(spawn.x, spawn.y);
    player.walletTk = 500;
    player.isDetained = false;
    player.isKilled = false;
    player.hasVoted = false;
    player.emergencyCallsLeft = BOITHOK_CONFIG.MAX_CALLS_PER_PLAYER;
    player.isDisconnected = false;
    player.isWatchingCctv = false;
    player.isWatchingRadar = false;
    player.hat = 'none';
    player.curfewFrozenUntil = 0;
    player.hiddenInToiletId = '';
    player.slowUntilMs = 0;
    player.adrenalineUntilMs = 0;
    player.footprintTrailUntilMs = 0;

    this.state.players.set(client.sessionId, player);
    this.inputMap.set(client.sessionId, { dx: 0, dy: 0 });

    console.log(
      `[WardRoom] Joined ${this.state.roomCode}: ${player.name} (${client.sessionId}) zone=${player.currentZone} host=${player.isHost}`,
    );
  }

  private pickSafeShahbaghSpawn(): { x: number; y: number } {
    const base =
      SHAHBAGH_SPAWN_POINTS[
        Math.floor(Math.random() * SHAHBAGH_SPAWN_POINTS.length)
      ] ?? SHAHBAGH_SPAWN;
    const jitterX = (Math.random() - 0.5) * 20;
    const jitterY = (Math.random() - 0.5) * 20;
    const resolved = resolveCircleWallCollisions(
      base.x + jitterX,
      base.y + jitterY,
      PLAYER_CONFIG.RADIUS,
      COLLISION_RECTS,
    );
    return clampToMapBounds(resolved.x, resolved.y);
  }

  private clearAllInputs(): void {
    this.inputMap.forEach((_val, sid) => {
      this.inputMap.set(sid, { dx: 0, dy: 0 });
    });
  }

  private clearAllTimers(): void {
    if (this.phaseTimer) {
      this.phaseTimer.clear();
      this.phaseTimer = null;
    }
    if (this.boithokTimer) {
      this.boithokTimer.clear();
      this.boithokTimer = null;
    }
    if (this.ejectionTimer) {
      this.ejectionTimer.clear();
      this.ejectionTimer = null;
    }
    this.frameWarningTimers.forEach((t) => t.clear());
    this.frameWarningTimers.clear();
    this.earlyLockInScheduled = false;
  }

  private clearPendingKillTapes(): void {
    this.pendingKillTapes.forEach((rec) => rec.timer.clear());
    this.pendingKillTapes.clear();
  }

  private flushPendingKillTape(bodyId: string): void {
    const rec = this.pendingKillTapes.get(bodyId);
    if (!rec || rec.fired) return;
    rec.fired = true;
    rec.timer.clear();
    this.pendingKillTapes.delete(bodyId);

    const targetFreqHz = Math.round(220 + Math.random() * 560);
    this.appendTape({
      capturedAt: Date.now(),
      zoneId: rec.zoneId,
      eventKind: 'kill_incident',
      eventHint: 'Violent struggle audio intercepted',
      isAuthentic: true,
      culpritSessionId: rec.killerSessionId,
      culpritName: rec.killerName,
      culpritColor: rec.killerColor,
      targetFreqHz,
    });
  }

  private clearBodiesAndObrodh(): void {
    this.clearPendingKillTapes();
    this.state.bodies.clear();
    this.state.obrodhSlips.clear();
    this.state.activeObrodhInteractableId = '';
    this.state.obrodhExpiresAtMs = 0;
  }

  private isObrodhBlocked(interactableId: string): boolean {
    if (this.state.activeObrodhInteractableId === '') return false;
    if (Date.now() >= this.state.obrodhExpiresAtMs) {
      this.state.activeObrodhInteractableId = '';
      this.state.obrodhExpiresAtMs = 0;
      return false;
    }
    return this.state.activeObrodhInteractableId === interactableId;
  }

  private isImpostorActive(role: RoleId): boolean {
    for (const [sid, r] of this.playerRoles.entries()) {
      if (r !== role) continue;
      const p = this.state.players.get(sid);
      if (p && isAlive(p) && !p.isDisconnected) {
        return true;
      }
    }
    return false;
  }

  private sendKillCooldownSync(sessionId: string): void {
    const role = this.playerRoles.get(sessionId);
    if (!role || !isImpostorRole(role)) return;
    const c = this.clients.find((cl) => cl.sessionId === sessionId);
    if (!c) return;
    const sec = this.impostorSecondaryState.get(sessionId);
    const payload: KillCooldownSyncPayload = {
      killReadyAtMs: this.playerKillReadyAt.get(sessionId) ?? 0,
      secondaryReadyAtMs: sec?.readyAt ?? 0,
      secondaryUsesLeft: sec?.usesLeft ?? 0,
    };
    c.send(SERVER_MESSAGES.KILL_COOLDOWN_SYNC, payload);
  }

  private broadcastBreakingNews(
    headline: string,
    banglaHeadline: string,
    tone: BreakingNewsPayload['tone'],
    durationMs: number = PM_MODI_CONFIG.CHYRON_MS,
  ): void {
    const payload: BreakingNewsPayload = {
      headline,
      banglaHeadline,
      tone,
      endsAt: Date.now() + durationMs,
    };
    this.broadcast(SERVER_MESSAGES.BREAKING_NEWS, payload);
  }

  private sendTransitState(sessionId: string): void {
    const c = this.clients.find((cl) => cl.sessionId === sessionId);
    if (!c) return;
    const pending = this.pendingTransit.get(sessionId);
    const toilet = this.toiletTimers.get(sessionId);
    const payload: TransitAndToiletSyncPayload = {
      boardingStationId: pending?.stationId ?? null,
      targetStationId: pending?.targetStationId ?? null,
      boardingEndsAt: pending?.endsAt ?? 0,
      transitReadyAt: this.transitReadyAt.get(sessionId) ?? 0,
      toiletReadyAt: this.toiletReadyAt.get(sessionId) ?? 0,
      toiletEjectAt: toilet?.ejectAt ?? 0,
    };
    c.send(SERVER_MESSAGES.TRANSIT_STATE, payload);
  }

  private cancelPendingTransit(sessionId: string, toastReason?: string): void {
    const pending = this.pendingTransit.get(sessionId);
    if (!pending) return;
    pending.timer.clear();
    this.pendingTransit.delete(sessionId);
    this.sendTransitState(sessionId);
    if (toastReason) {
      const c = this.clients.find((cl) => cl.sessionId === sessionId);
      if (c) this.sendToast(c, toastReason, 'warning');
    }
  }

  private ejectFromToilet(sessionId: string, wasAuto: boolean): void {
    const entry = this.toiletTimers.get(sessionId);
    if (entry) {
      entry.timer.clear();
      this.toiletTimers.delete(sessionId);
    }
    const player = this.state.players.get(sessionId);
    if (player && player.hiddenInToiletId !== '') {
      player.hiddenInToiletId = '';
      this.toiletReadyAt.set(sessionId, Date.now() + TOILET_CONFIG.COOLDOWN_MS);
      const pausedRemaining = this.toiletPausedKillRemainingMs.get(sessionId);
      if (pausedRemaining !== undefined) {
        this.toiletPausedKillRemainingMs.delete(sessionId);
        if (pausedRemaining > 0) {
          const cur = this.playerKillReadyAt.get(sessionId) ?? 0;
          this.playerKillReadyAt.set(
            sessionId,
            Math.max(cur, Date.now() + pausedRemaining),
          );
        }
        this.sendKillCooldownSync(sessionId);
      }
      this.sendTransitState(sessionId);
      const c = this.clients.find((cl) => cl.sessionId === sessionId);
      if (c) {
        this.sendToast(
          c,
          wasAuto
            ? 'Auto-exited সুলভ শৌচাগার (5s limit reached).'
            : 'Exited সুলভ শৌচাগার.',
          'info',
        );
      }
    }
  }

  private clearAllTransitAndToilets(): void {
    this.pendingTransit.forEach((p) => p.timer.clear());
    this.pendingTransit.clear();
    this.toiletTimers.forEach((t) => t.timer.clear());
    this.toiletTimers.clear();
    this.transitReadyAt.clear();
    this.toiletReadyAt.clear();
    this.toiletPausedKillRemainingMs.clear();
    this.state.players.forEach((p, sid) => {
      if (p.hiddenInToiletId !== '') {
        p.hiddenInToiletId = '';
      }
      this.sendTransitState(sid);
    });
  }

  private handleTransitBoard(client: Client, payload: unknown): void {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;
    const candidate = payload as Partial<TransitBoardPayload> | null;
    if (
      typeof candidate?.stationId !== 'string' ||
      typeof candidate?.targetStationId !== 'string'
    ) {
      return;
    }

    const now = Date.now();
    const check = canBoardTransit({
      phase: this.state.phase,
      isDetained: player.isDetained,
      isKilled: player.isKilled,
      isDisconnected: player.isDisconnected,
      isWatchingCctv: player.isWatchingCctv || player.isWatchingRadar,
      hiddenInToiletId: player.hiddenInToiletId,
      curfewFrozenUntil: player.curfewFrozenUntil,
      now,
      x: player.x,
      y: player.y,
      transitReadyAt: this.transitReadyAt.get(client.sessionId) ?? 0,
      activeSabotage: this.state.activeSabotage,
      stationId: candidate.stationId,
      targetStationId: candidate.targetStationId,
      hasPendingBoarding: this.pendingTransit.has(client.sessionId),
      obrodhBlocked: this.isObrodhBlocked(candidate.stationId),
    });

    if (!check.ok) {
      this.sendToast(client, check.reason, check.tone);
      return;
    }

    const { station, target } = check;
    const originX = player.x;
    const originY = player.y;
    const role = this.playerRoles.get(client.sessionId);
    const isVipModi =
      role === 'pm_modi' &&
      (PM_MODI_CONFIG.VIP_TRANSIT_ZONES as readonly string[]).includes(
        station.zoneId,
      );
    const castMs = isVipModi
      ? PM_MODI_CONFIG.VIP_TRANSIT_CAST_MS
      : TRANSIT_CONFIG.BOARD_CAST_MS;
    const endsAt = now + castMs;

    const timer = this.clock.setTimeout(() => {
      const pending = this.pendingTransit.get(client.sessionId);
      if (!pending) return;
      this.pendingTransit.delete(client.sessionId);

      const p = this.state.players.get(client.sessionId);
      if (
        !p ||
        (this.state.phase !== 'lobby' && this.state.phase !== 'street') ||
        isGhost(p) ||
        p.isDisconnected ||
        p.hiddenInToiletId !== '' ||
        p.curfewFrozenUntil > Date.now()
      ) {
        this.sendTransitState(client.sessionId);
        return;
      }

      if (
        station.disabledDuringBlackout &&
        this.state.activeSabotage === 'desco_blackout'
      ) {
        this.sendTransitState(client.sessionId);
        this.sendToast(
          client,
          '⚡ MRT-6 halted by DESCO Blackout!',
          'danger',
        );
        return;
      }

      const dest = getTransitStationById(target.id);
      if (!dest) {
        this.sendTransitState(client.sessionId);
        return;
      }

      p.x = dest.x;
      p.y = dest.y;
      p.currentZone = dest.zoneId;
      this.inputMap.set(client.sessionId, { dx: 0, dy: 0 });
      this.transitReadyAt.set(
        client.sessionId,
        Date.now() + TRANSIT_CONFIG.COOLDOWN_MS,
      );
      this.sendTransitState(client.sessionId);
      this.sendToast(client, `Arrived at ${dest.label}!`, 'success');

      const arrival: TransitArrivalPayload = {
        stationId: dest.id,
        network: dest.network,
        color: p.color,
        x: dest.x,
        y: dest.y,
      };
      this.broadcast(SERVER_MESSAGES.TRANSIT_ARRIVAL, arrival);

      // Append strictly anonymous transit telemetry log entry (street phase only)
      if (this.state.phase === 'street') {
        this.transitLogCounter += 1;
        const entry = new TransitLogEntry();
        entry.id = `tr-${this.transitLogCounter}`;
        entry.network = dest.network;
        entry.fromZoneId = station.zoneId;
        entry.toZoneId = dest.zoneId;
        entry.departedAtMs = Date.now();
        this.state.transitLogs.push(entry);
        while (this.state.transitLogs.length > CCTV_CONFIG.MAX_TRANSIT_LOGS) {
          this.state.transitLogs.shift();
        }
      }
    }, castMs);

    this.pendingTransit.set(client.sessionId, {
      stationId: station.id,
      targetStationId: target.id,
      network: station.network,
      originX,
      originY,
      endsAt,
      timer,
    });
    this.activeTaskSessions.delete(client.sessionId);
    this.sendTransitState(client.sessionId);
  }

  private handleToiletToggle(client: Client, payload: unknown): void {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;

    // Pressing again while inside exits immediately.
    if (player.hiddenInToiletId !== '') {
      this.ejectFromToilet(client.sessionId, false);
      return;
    }

    const toiletId = (payload as Partial<ToiletTogglePayload> | null)?.toiletId;
    if (typeof toiletId !== 'string') return;

    let isOccupied = false;
    this.state.players.forEach((other, sid) => {
      if (sid !== client.sessionId && other.hiddenInToiletId === toiletId) {
        isOccupied = true;
      }
    });

    const now = Date.now();
    const check = canEnterToilet({
      phase: this.state.phase,
      isDetained: player.isDetained,
      isKilled: player.isKilled,
      isDisconnected: player.isDisconnected,
      isWatchingCctv: player.isWatchingCctv || player.isWatchingRadar,
      hiddenInToiletId: player.hiddenInToiletId,
      curfewFrozenUntil: player.curfewFrozenUntil,
      hasPendingBoarding: this.pendingTransit.has(client.sessionId),
      now,
      x: player.x,
      y: player.y,
      toiletReadyAt: this.toiletReadyAt.get(client.sessionId) ?? 0,
      toiletId,
      isOccupied,
    });

    if (!check.ok) {
      this.sendToast(client, check.reason, check.tone);
      return;
    }

    player.x = check.toilet.x;
    player.y = check.toilet.y;
    player.currentZone = check.toilet.zoneId;
    player.hiddenInToiletId = check.toilet.id;
    this.activeTaskSessions.delete(client.sessionId);
    this.inputMap.set(client.sessionId, { dx: 0, dy: 0 });

    const role = this.playerRoles.get(client.sessionId);
    if (role && isImpostorRole(role)) {
      const remaining = Math.max(
        0,
        (this.playerKillReadyAt.get(client.sessionId) ?? 0) - now,
      );
      this.toiletPausedKillRemainingMs.set(client.sessionId, remaining);
    }

    const ejectAt = now + TOILET_CONFIG.MAX_HIDE_MS;
    const timer = this.clock.setTimeout(() => {
      this.ejectFromToilet(client.sessionId, true);
    }, TOILET_CONFIG.MAX_HIDE_MS);

    this.toiletTimers.set(client.sessionId, {
      toiletId: check.toilet.id,
      ejectAt,
      timer,
    });
    this.sendTransitState(client.sessionId);
    this.sendToast(
      client,
      'Hidden inside সুলভ শৌচাগার (auto-exit in 5s).',
      'info',
    );
  }

  private setReturnPanic(value: number): void {
    const clamped = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
    this.returnPanicExact = clamped;
    this.state.returnPanic = Math.round(clamped);
  }

  private adjustReturnPanic(delta: number): void {
    this.setReturnPanic(this.returnPanicExact + delta);
  }

  private markCurfewHeat(sessionId: string): void {
    this.playerHeatUntil.set(sessionId, Date.now() + PATROL_CONFIG.HEAT_WINDOW_MS);
  }

  private isCurfewFrozen(client: Client, player: PlayerState): boolean {
    if (player.curfewFrozenUntil > Date.now()) {
      this.sendToast(client, '🚔 You are in Curfew Hold!', 'warning');
      return true;
    }
    return false;
  }

  private broadcastBazaarEventSync(): void {
    const payload: BazaarEventSyncPayload = {
      kind: this.state.activeBazaarEvent === '' ? null : this.state.activeBazaarEvent,
      endsAt: this.state.bazaarEventEndsAt,
    };
    this.broadcast(SERVER_MESSAGES.BAZAAR_EVENT_SYNC, payload);
  }

  private sendBazaarEventSyncToClient(client: Client): void {
    const payload: BazaarEventSyncPayload = {
      kind: this.state.activeBazaarEvent === '' ? null : this.state.activeBazaarEvent,
      endsAt: this.state.bazaarEventEndsAt,
    };
    client.send(SERVER_MESSAGES.BAZAAR_EVENT_SYNC, payload);
  }

  private clearPatrolAndBazaarState(): void {
    this.state.patrolActive = false;
    this.state.patrolX = PATROL_WAYPOINTS[0].x;
    this.state.patrolY = PATROL_WAYPOINTS[0].y;
    this.state.patrolFacingLeft = false;
    this.patrolTargetIdx = 1;
    this.state.activeBazaarEvent = '';
    this.state.bazaarEventEndsAt = 0;
    this.nextBazaarEventAt = 0;
    this.lastBazaarEventKind = null;
    this.playerHeatUntil.clear();
    this.patrolImmunityUntil.clear();
    this.state.players.forEach((p) => {
      p.curfewFrozenUntil = 0;
    });
  }

  private resetMeters(): void {
    this.state.civicStability = 0;
    this.setReturnPanic(15);
    this.state.inflation = 1.25;
    this.descoPowerExact = 100;
    this.state.descoPower = 100;
    this.state.cctvViewerCount = 0;
    this.state.rallyZoneId = '';
    this.state.rallyEndsAt = 0;
    this.state.activeSabotage = '';
    this.state.sabotageEndsAt = 0;
    this.state.sabotageGraceUntilMs = 0;
    this.state.cctvScrambledUntilMs = 0;
    this.state.meetingCallerId = '';
    this.state.meetingReason = '';
    this.state.meetingVictimName = '';
    this.state.meetingZoneId = '';
    this.state.meetingReporterName = '';
    this.state.votingOpenAt = 0;
    this.state.boithokReadyAt = 0;
    this.state.winnerFaction = '';
    this.state.winReason = '';
    this.state.phaseEndsAt = 0;
    this.clearBodiesAndObrodh();
    this.clearPatrolAndBazaarState();
  }

  private sendToast(
    client: Client,
    message: string,
    tone: ActionToastPayload['tone'],
  ): void {
    const payload: ActionToastPayload = { message, tone };
    client.send(SERVER_MESSAGES.ACTION_TOAST, payload);
  }

  private broadcastToast(
    message: string,
    tone: ActionToastPayload['tone'],
  ): void {
    const payload: ActionToastPayload = { message, tone };
    this.broadcast(SERVER_MESSAGES.ACTION_TOAST, payload);
  }

  private getPlayerTaskStep(sessionId: string, taskId: TaskId): number {
    return this.playerTaskSteps.get(sessionId)?.get(taskId) ?? 0;
  }

  private setPlayerTaskStep(sessionId: string, taskId: TaskId, stepIndex: number): void {
    let steps = this.playerTaskSteps.get(sessionId);
    if (!steps) {
      steps = new Map<TaskId, number>();
      this.playerTaskSteps.set(sessionId, steps);
    }
    steps.set(taskId, stepIndex);
  }

  private sendTaskSync(client: Client): void {
    const assignedTasks = this.playerTasks.get(client.sessionId) ?? [];
    const completed = this.completedTasks.get(client.sessionId);
    const stepMap = this.playerTaskSteps.get(client.sessionId);
    const taskSteps: Partial<Record<TaskId, number>> = {};
    if (stepMap) {
      stepMap.forEach((stepIdx, tid) => {
        if (assignedTasks.includes(tid)) {
          taskSteps[tid] = stepIdx;
        }
      });
    }
    const payload: TaskSyncPayload = {
      assignedTasks: [...assignedTasks],
      completedTasks: completed ? Array.from(completed) : [],
      taskSteps,
    };
    client.send(SERVER_MESSAGES.TASK_SYNC, payload);
  }

  private getCooldowns(sessionId: string): CooldownSyncPayload {
    let entry = this.playerCooldowns.get(sessionId);
    if (!entry) {
      entry = { sabotageReadyAt: 0, ventReadyAt: 0, chadaReadyAt: 0 };
      this.playerCooldowns.set(sessionId, entry);
    }
    return entry;
  }

  private sendCooldownSync(client: Client): void {
    client.send(SERVER_MESSAGES.COOLDOWN_SYNC, {
      ...this.getCooldowns(client.sessionId),
    });
  }

  private recalculateCivicStability(): void {
    let totalCitizenTasks = 0;
    let completedCitizenTasks = 0;

    this.state.players.forEach((_player, sid) => {
      const role = this.playerRoles.get(sid);
      if (!role || !isCoalitionRole(role)) {
        return;
      }
      const assigned = this.playerTasks.get(sid) ?? [];
      const done = this.completedTasks.get(sid);
      totalCitizenTasks += assigned.length;
      if (done) {
        completedCitizenTasks += done.size;
      }
    });

    this.state.civicStability = calculateCivicStability(
      completedCitizenTasks,
      totalCitizenTasks,
    );
  }

  private recountCctvViewers(): void {
    let viewers = 0;
    this.state.players.forEach((p) => {
      if (p.isWatchingCctv && isAlive(p) && !p.isDisconnected) {
        viewers += 1;
      }
    });
    this.state.cctvViewerCount = viewers;
  }

  private closeCctvForAll(reason?: string): void {
    const affected: string[] = [];
    this.state.players.forEach((p, sid) => {
      if (p.isWatchingCctv) {
        p.isWatchingCctv = false;
        affected.push(sid);
      }
    });
    this.state.cctvViewerCount = 0;
    const payload: CctvStatePayload = reason ? { isOpen: false, reason } : { isOpen: false };
    for (const sid of affected) {
      const c = this.clients.find((cl) => cl.sessionId === sid);
      c?.send(SERVER_MESSAGES.CCTV_STATE, payload);
    }
  }

  private recountRadarViewers(): void {
    let viewers = 0;
    this.state.players.forEach((p) => {
      if (p.isWatchingRadar && isAlive(p) && !p.isDisconnected) {
        viewers += 1;
      }
    });
    this.state.radarViewerCount = viewers;
  }

  private closeRadarForAll(reason?: string): void {
    const affected: string[] = [];
    this.state.players.forEach((p, sid) => {
      if (p.isWatchingRadar) {
        p.isWatchingRadar = false;
        affected.push(sid);
      }
    });
    this.state.radarViewerCount = 0;
    const payload: RadarStatePayload = reason ? { isOpen: false, reason } : { isOpen: false };
    for (const sid of affected) {
      const c = this.clients.find((cl) => cl.sessionId === sid);
      c?.send(SERVER_MESSAGES.RADAR_STATE, payload);
    }
  }

  private pushRadarSnapshots(nowMs: number): void {
    if (this.state.radarViewerCount <= 0) {
      return;
    }
    const scrambled = this.state.cctvScrambledUntilMs > nowMs;
    const payload: RadarSnapshotPayload = scrambled
      ? { zones: [], scrambled: true }
      : (() => {
          const counts = new Map<ZoneId, number>();
          this.state.players.forEach((p) => {
            if (!isAlive(p) || p.isDisconnected || p.hiddenInToiletId !== '') {
              return;
            }
            counts.set(p.currentZone, (counts.get(p.currentZone) ?? 0) + 1);
          });
          const zones: RadarZoneCount[] = [];
          counts.forEach((count, zoneId) => {
            if (count > 0) zones.push({ zoneId, count });
          });
          return { zones, scrambled: false };
        })();

    this.state.players.forEach((p, sid) => {
      if (p.isWatchingRadar && isAlive(p) && !p.isDisconnected) {
        const c = this.clients.find((cl) => cl.sessionId === sid);
        c?.send(SERVER_MESSAGES.RADAR_SNAPSHOT, payload);
      }
    });
  }

  private handleOpenRadar(client: Client): void {
    if (this.state.phase !== 'street') return;
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected) return;
    if (this.isCurfewFrozen(client, player)) return;

    const station = getInteractableById('cant_admin_radar');
    if (
      !station ||
      !isWithinInteractRange(player.x, player.y, station.x, station.y, station.radius)
    ) {
      this.sendToast(client, 'Move closer to the Cantonment Zone Radar.', 'warning');
      return;
    }
    if (this.state.activeSabotage === 'desco_blackout') {
      this.sendToast(client, 'DESCO Blackout active — Radar offline!', 'danger');
      return;
    }
    if (this.descoPowerExact < CCTV_CONFIG.MIN_POWER_TO_OPEN) {
      this.sendToast(
        client,
        `DESCO Power too low (<${CCTV_CONFIG.MIN_POWER_TO_OPEN}%) to open Radar.`,
        'warning',
      );
      return;
    }

    player.isWatchingRadar = true;
    this.activeTaskSessions.delete(client.sessionId);
    this.activeSabotageSessions.delete(client.sessionId);
    this.inputMap.set(client.sessionId, { dx: 0, dy: 0 });
    this.recountRadarViewers();
    const openPayload: RadarStatePayload = { isOpen: true };
    client.send(SERVER_MESSAGES.RADAR_STATE, openPayload);
    this.pushRadarSnapshots(Date.now());
  }

  private handleCloseRadar(client: Client): void {
    const player = this.state.players.get(client.sessionId);
    if (!player) return;
    if (player.isWatchingRadar) {
      player.isWatchingRadar = false;
      this.recountRadarViewers();
    }
    const closePayload: RadarStatePayload = { isOpen: false };
    client.send(SERVER_MESSAGES.RADAR_STATE, closePayload);
  }

  private clearRooppurLatches(): void {
    this.rooppurLeftLatchedBy = '';
    this.rooppurRightLatchedBy = '';
    this.state.rooppurLeftLatchUntilMs = 0;
    this.state.rooppurRightLatchUntilMs = 0;
  }

  private sanitizeTape(tape: InternalTapeRecord): AudioTapeSummary {
    const summary: AudioTapeSummary = {
      id: tape.id,
      code: tape.code,
      capturedAt: tape.capturedAt,
      zoneId: tape.zoneId,
      eventHint: tape.eventHint,
      status: tape.status,
      targetFreqHz: tape.targetFreqHz,
      stamped: tape.stamped,
    };
    if (tape.status !== 'unverified') {
      summary.verifiedSummary = tape.verifiedSummary;
      if (tape.status === 'authentic' && tape.suspectPool) {
        summary.suspectPool = tape.suspectPool.map((s) => ({ ...s }));
      }
    }
    return summary;
  }

  private sendAudioTapesToInspectors(): void {
    const payload: AudioTapesSyncPayload = {
      tapes: this.interceptedTapes.map((t) => this.sanitizeTape(t)),
    };
    for (const c of this.clients) {
      if (this.playerRoles.get(c.sessionId) === 'db_inspector') {
        c.send(SERVER_MESSAGES.AUDIO_TAPES_SYNC, payload);
      }
    }
  }

  private sendAudioTapesToClient(client: Client): void {
    if (this.playerRoles.get(client.sessionId) !== 'db_inspector') {
      return;
    }
    const payload: AudioTapesSyncPayload = {
      tapes: this.interceptedTapes.map((t) => this.sanitizeTape(t)),
    };
    client.send(SERVER_MESSAGES.AUDIO_TAPES_SYNC, payload);
  }

  private broadcastEvidenceLog(): void {
    const payload: EvidenceLogSyncPayload = {
      items: this.stampedEvidence.map((item) => ({
        ...item,
        suspectPool: item.suspectPool.map((s) => ({ ...s })),
      })),
    };
    this.broadcast(SERVER_MESSAGES.EVIDENCE_LOG_SYNC, payload);
  }

  private sendEvidenceLogToClient(client: Client): void {
    const payload: EvidenceLogSyncPayload = {
      items: this.stampedEvidence.map((item) => ({
        ...item,
        suspectPool: item.suspectPool.map((s) => ({ ...s })),
      })),
    };
    client.send(SERVER_MESSAGES.EVIDENCE_LOG_SYNC, payload);
  }

  private appendTape(record: Omit<InternalTapeRecord, 'id' | 'code' | 'status' | 'stamped'>): void {
    if (this.interceptedTapes.length >= CCTV_CONFIG.MAX_INTERCEPTED_TAPES) {
      const oldestUnverified = this.interceptedTapes.findIndex(
        (t) => t.status === 'unverified',
      );
      if (oldestUnverified !== -1) {
        this.interceptedTapes.splice(oldestUnverified, 1);
      } else {
        const oldestUnstamped = this.interceptedTapes.findIndex((t) => !t.stamped);
        this.interceptedTapes.splice(oldestUnstamped !== -1 ? oldestUnstamped : 0, 1);
      }
    }

    this.tapeCounter += 1;
    const codeNum = String(this.tapeCounter).padStart(2, '0');
    this.interceptedTapes.push({
      ...record,
      id: `tape-${this.tapeCounter}`,
      code: `TAPE #${codeNum}`,
      status: 'unverified',
      stamped: false,
    });
    this.sendAudioTapesToInspectors();
  }

  private recordAuthenticTape(
    culprit: PlayerState,
    eventKind: TapeEventKind,
    zoneId: ZoneId,
    eventHint: string,
  ): void {
    const targetFreqHz = Math.round(220 + Math.random() * 560);
    this.appendTape({
      capturedAt: Date.now(),
      zoneId,
      eventKind,
      eventHint,
      isAuthentic: true,
      culpritSessionId: culprit.sessionId,
      culpritName: culprit.name,
      culpritColor: culprit.color,
      targetFreqHz,
    });
  }

  private recordDeepfakeRumorTape(): void {
    const zoneId = RUMOR_ZONES[Math.floor(Math.random() * RUMOR_ZONES.length)];
    const eventHint = RUMOR_HINTS[Math.floor(Math.random() * RUMOR_HINTS.length)];
    const targetFreqHz = Math.round(220 + Math.random() * 560);
    this.appendTape({
      capturedAt: Date.now(),
      zoneId,
      eventKind: 'deepfake_rumor',
      eventHint,
      isAuthentic: false,
      culpritSessionId: '',
      culpritName: '',
      culpritColor: '#94a3b8',
      targetFreqHz,
    });
  }

  private handleOpenCctv(client: Client): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected) {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }
    const station = getInteractableById('thana_cctv');
    if (
      !station ||
      !isWithinInteractRange(player.x, player.y, station.x, station.y, station.radius)
    ) {
      this.sendToast(client, 'Move closer to the Local Thana CCTV desk.', 'warning');
      return;
    }
    if (this.state.activeSabotage === 'desco_blackout') {
      this.sendToast(client, 'DESCO Blackout active — Thana CCTV offline!', 'danger');
      return;
    }
    if (this.descoPowerExact < CCTV_CONFIG.MIN_POWER_TO_OPEN) {
      this.sendToast(
        client,
        `DESCO Power too low (<${CCTV_CONFIG.MIN_POWER_TO_OPEN}%) to open CCTV.`,
        'warning',
      );
      return;
    }

    player.isWatchingCctv = true;
    this.inputMap.set(client.sessionId, { dx: 0, dy: 0 });
    this.recountCctvViewers();
    const openPayload: CctvStatePayload = { isOpen: true };
    client.send(SERVER_MESSAGES.CCTV_STATE, openPayload);
    this.sendAudioTapesToClient(client);
  }

  private handleCloseCctv(client: Client): void {
    const player = this.state.players.get(client.sessionId);
    if (!player) {
      return;
    }
    if (player.isWatchingCctv) {
      player.isWatchingCctv = false;
      this.recountCctvViewers();
    }
    const closePayload: CctvStatePayload = { isOpen: false };
    client.send(SERVER_MESSAGES.CCTV_STATE, closePayload);
  }

  private handleVerifyAudioTape(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (
      !player ||
      isGhost(player) ||
      player.isDisconnected ||
      !player.isWatchingCctv
    ) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'db_inspector') {
      this.sendToast(client, 'DB Inspector clearance required.', 'warning');
      return;
    }

    const candidate = payload as Partial<VerifyAudioTapePayload> | null;
    if (
      typeof candidate?.tapeId !== 'string' ||
      typeof candidate?.matchedFreqHz !== 'number' ||
      !Number.isFinite(candidate.matchedFreqHz)
    ) {
      return;
    }

    const tape = this.interceptedTapes.find((t) => t.id === candidate.tapeId);
    if (!tape || tape.status !== 'unverified') {
      return;
    }

    if (!isFrequencyMatched(tape.targetFreqHz, candidate.matchedFreqHz)) {
      this.sendToast(
        client,
        'Waveform misaligned! Match the cyan frequency before analyzing.',
        'warning',
      );
      return;
    }

    if (tape.isAuthentic) {
      const alivePlayers: Array<{ sessionId: string; name: string; color: string }> = [];
      this.state.players.forEach((p, sid) => {
        if (isAlive(p)) {
          alivePlayers.push({ sessionId: sid, name: p.name, color: p.color });
        }
      });
      tape.suspectPool = buildSuspectVoiceprintPool(
        {
          sessionId: tape.culpritSessionId,
          name: tape.culpritName,
          color: tape.culpritColor,
        },
        alivePlayers,
      );
      tape.status = 'authentic';
      const zoneLabel = getZoneMeta(tape.zoneId).label.split(' & ')[0];
      const eventLabel =
        tape.eventKind === 'desco_blackout'
          ? 'DESCO Blackout trigger'
          : tape.eventKind === 'bus_arson'
            ? 'Bus Stand Arson trigger'
            : tape.eventKind === 'vent_activity'
              ? 'Storm Vent activity'
              : tape.eventKind === 'bkash_bribe'
                ? 'Backchannel bKash wire'
                : tape.eventKind === 'kill_incident'
                  ? 'Elimination incident'
                  : 'Chada extortion';
      tape.verifiedSummary = `CONFIRMED LEAK: ${eventLabel} in ${zoneLabel}`;
      this.sendToast(client, `${tape.code} verified AUTHENTIC!`, 'success');
    } else {
      tape.status = 'deepfake';
      tape.verifiedSummary = 'AI DEEPFAKE RUMOR — Discard! Do not cite in Boithok.';
      this.sendToast(client, `${tape.code} flagged as AI DEEPFAKE.`, 'warning');
    }

    this.sendAudioTapesToInspectors();
  }

  private handleStampEvidence(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (
      !player ||
      isGhost(player) ||
      player.isDisconnected ||
      !player.isWatchingCctv
    ) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'db_inspector') {
      this.sendToast(client, 'DB Inspector clearance required.', 'warning');
      return;
    }

    const tapeId = (payload as Partial<StampEvidencePayload> | null)?.tapeId;
    if (typeof tapeId !== 'string') {
      return;
    }
    const tape = this.interceptedTapes.find((t) => t.id === tapeId);
    if (!tape || tape.status !== 'authentic' || tape.stamped) {
      return;
    }
    if (this.stampedEvidence.length >= CCTV_CONFIG.MAX_STAMPED_EVIDENCE) {
      this.sendToast(
        client,
        `Evidence log full (max ${CCTV_CONFIG.MAX_STAMPED_EVIDENCE}).`,
        'warning',
      );
      return;
    }

    tape.stamped = true;
    const item: StampedEvidenceItem = {
      id: tape.id,
      code: tape.code,
      stampedBy: player.name,
      zoneId: tape.zoneId,
      summary: tape.verifiedSummary ?? tape.eventHint,
      suspectPool: (tape.suspectPool ?? []).map((s) => ({ ...s })),
      capturedAt: tape.capturedAt,
    };
    this.stampedEvidence.push(item);

    this.broadcastEvidenceLog();
    this.sendAudioTapesToInspectors();
    this.sendToast(
      client,
      'Evidence stamped to Gol-Table Boithok Log!',
      'success',
    );
  }

  private clearAllBribeOffers(notifyOutcome?: 'expired'): void {
    this.activeBribeOffers.forEach((offer) => {
      if (offer.timer) {
        offer.timer.clear();
        offer.timer = null;
      }
      if (notifyOutcome) {
        const targetClient = this.clients.find(
          (c) => c.sessionId === offer.targetSessionId,
        );
        const closed: BkashOfferClosedPayload = {
          offerId: offer.offerId,
          outcome: notifyOutcome,
        };
        targetClient?.send(SERVER_MESSAGES.BKASH_OFFER_CLOSED, closed);
      }
    });
    this.activeBribeOffers.clear();
  }

  private getPendingTargetForModi(modiSessionId: string): string | null {
    for (const offer of this.activeBribeOffers.values()) {
      if (offer.senderSessionId === modiSessionId) {
        return offer.targetSessionId;
      }
    }
    return null;
  }

  private sendModiStateSync(sessionId: string): void {
    if (this.playerRoles.get(sessionId) !== 'pm_modi') {
      return;
    }
    const c = this.clients.find((cl) => cl.sessionId === sessionId);
    if (!c) {
      return;
    }
    const payload: ModiStateSyncPayload = {
      offshoreTk: this.modiFunds.get(sessionId) ?? 0,
      bribeReadyAt: this.modiBribeReadyAt.get(sessionId) ?? 0,
      pendingTargetId: this.getPendingTargetForModi(sessionId),
      fastTrackUsesLeft: this.modiFastTrackUsesLeft.get(sessionId) ?? 0,
    };
    c.send(SERVER_MESSAGES.HANDLER_STATE_SYNC, payload);
  }

  private sendAbilitySync(sessionId: string): void {
    const entry = this.roleAbilityState.get(sessionId);
    if (!entry) {
      return;
    }
    const c = this.clients.find((cl) => cl.sessionId === sessionId);
    if (!c) {
      return;
    }
    c.send(SERVER_MESSAGES.ABILITY_SYNC, { ...entry });
  }

  private handleSetCosmetics(client: Client, payload: unknown): void {
    if (this.state.phase !== 'lobby') {
      this.sendToast(client, 'Cosmetics can only be changed in the lobby.', 'warning');
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || player.isDisconnected) {
      return;
    }
    const candidate = payload as Partial<SetCosmeticsPayload> | null;
    if (!candidate || typeof candidate !== 'object') {
      return;
    }

    if (candidate.hat !== undefined) {
      if (!isValidHatId(candidate.hat)) {
        return;
      }
      player.hat = candidate.hat;
    }

    if (candidate.color !== undefined) {
      if (
        typeof candidate.color !== 'string' ||
        !(BEAN_COLORS as readonly string[]).includes(candidate.color)
      ) {
        return;
      }
      let taken = false;
      this.state.players.forEach((other, sid) => {
        if (sid !== client.sessionId && other.color === candidate.color) {
          taken = true;
        }
      });
      if (taken) {
        this.sendToast(client, 'That bean color is already taken!', 'warning');
        return;
      }
      player.color = candidate.color;
    }
  }

  private handleSendBkashBribe(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const sender = this.state.players.get(client.sessionId);
    if (!sender || isGhost(sender) || sender.isDisconnected) {
      return;
    }
    if (this.isCurfewFrozen(client, sender)) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'pm_modi') {
      return;
    }
    const targetSessionId = (payload as Partial<SendBkashBribePayload> | null)
      ?.targetSessionId;
    if (typeof targetSessionId !== 'string' || targetSessionId === client.sessionId) {
      return;
    }
    const target = this.state.players.get(targetSessionId);
    if (
      !target ||
      isGhost(target) ||
      target.isDisconnected ||
      target.hiddenInToiletId !== ''
    ) {
      this.sendToast(client, 'Target is unavailable.', 'warning');
      return;
    }

    const now = Date.now();
    const readyAt = this.modiBribeReadyAt.get(client.sessionId) ?? 0;
    if (now < readyAt) {
      const waitSec = Math.ceil((readyAt - now) / 1000);
      this.sendToast(client, `Backchannel wire ready in ${waitSec}s.`, 'warning');
      return;
    }
    if (this.getPendingTargetForModi(client.sessionId) !== null) {
      this.sendToast(client, 'Wait for your pending bilateral grant to finish.', 'warning');
      return;
    }

    const offshore = this.modiFunds.get(client.sessionId) ?? 0;
    const targetRole = this.playerRoles.get(targetSessionId);

    // Branch A: Fast-Track alive Impostor teammate's sabotage cooldown (clamped >= grace)
    if (targetRole && isImpostorRole(targetRole)) {
      const fastTrackLeft = this.modiFastTrackUsesLeft.get(client.sessionId) ?? 0;
      if (fastTrackLeft <= 0) {
        this.sendToast(client, 'No Fast-Track Ally boosts left.', 'warning');
        return;
      }
      if (offshore < PM_MODI_CONFIG.FAST_TRACK_COST_TK) {
        this.sendToast(
          client,
          `Need ৳${PM_MODI_CONFIG.FAST_TRACK_COST_TK} offshore funds.`,
          'warning',
        );
        return;
      }
      this.modiFunds.set(
        client.sessionId,
        offshore - PM_MODI_CONFIG.FAST_TRACK_COST_TK,
      );
      this.modiFastTrackUsesLeft.set(client.sessionId, fastTrackLeft - 1);
      this.modiBribeReadyAt.set(
        client.sessionId,
        now + PM_MODI_CONFIG.BRIBE_COOLDOWN_MS,
      );
      this.markCurfewHeat(client.sessionId);
      const targetCooldowns = this.getCooldowns(targetSessionId);
      targetCooldowns.sabotageReadyAt = Math.max(0, this.state.sabotageGraceUntilMs);
      const targetClient = this.clients.find((c) => c.sessionId === targetSessionId);
      if (targetClient) {
        this.sendCooldownSync(targetClient);
        this.sendToast(
          targetClient,
          '📱 Backchannel Fast-Track received! Sabotage cooldown reset.',
          'warning',
        );
      }
      this.sendModiStateSync(client.sessionId);
      this.sendToast(
        client,
        `Fast-tracked ${target.name} (৳${PM_MODI_CONFIG.FAST_TRACK_COST_TK})!`,
        'success',
      );
      return;
    }

    // Branch B: Anonymous Bilateral Grant to non-Impostor player
    if (offshore < PM_MODI_CONFIG.BRIBE_AMOUNT_TK) {
      this.sendToast(
        client,
        `Need ৳${PM_MODI_CONFIG.BRIBE_AMOUNT_TK} offshore funds.`,
        'warning',
      );
      return;
    }
    for (const existing of this.activeBribeOffers.values()) {
      if (existing.targetSessionId === targetSessionId) {
        this.sendToast(client, 'Target already has an incoming transfer.', 'warning');
        return;
      }
    }

    this.bribeCounter += 1;
    const offerId = `bribe-${this.bribeCounter}`;
    const expiresAt = now + PM_MODI_CONFIG.OFFER_EXPIRES_MS;
    const timer = this.clock.setTimeout(() => {
      const active = this.activeBribeOffers.get(offerId);
      if (!active) return;
      this.activeBribeOffers.delete(offerId);
      this.modiBribeReadyAt.set(
        active.senderSessionId,
        Date.now() + PM_MODI_CONFIG.BRIBE_COOLDOWN_MS,
      );
      const targetClient = this.clients.find(
        (c) => c.sessionId === active.targetSessionId,
      );
      const closed: BkashOfferClosedPayload = { offerId, outcome: 'expired' };
      targetClient?.send(SERVER_MESSAGES.BKASH_OFFER_CLOSED, closed);
      const senderClient = this.clients.find(
        (c) => c.sessionId === active.senderSessionId,
      );
      if (senderClient) {
        this.sendToast(senderClient, 'Bilateral grant expired.', 'warning');
      }
      this.sendModiStateSync(active.senderSessionId);
    }, PM_MODI_CONFIG.OFFER_EXPIRES_MS);

    this.activeBribeOffers.set(offerId, {
      offerId,
      senderSessionId: client.sessionId,
      targetSessionId,
      amountTk: PM_MODI_CONFIG.BRIBE_AMOUNT_TK,
      expiresAt,
      timer,
    });

    const targetClient = this.clients.find((c) => c.sessionId === targetSessionId);
    const offerPayload: BkashOfferReceivedPayload = {
      offerId,
      amountTk: PM_MODI_CONFIG.BRIBE_AMOUNT_TK,
      expiresAt,
    };
    targetClient?.send(SERVER_MESSAGES.BKASH_OFFER_RECEIVED, offerPayload);
    this.markCurfewHeat(client.sessionId);
    this.sendModiStateSync(client.sessionId);
    this.sendToast(client, `Anonymous bilateral grant sent to ${target.name}.`, 'info');
  }

  private handleRespondBkashBribe(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const target = this.state.players.get(client.sessionId);
    if (!target || isGhost(target) || target.isDisconnected) {
      return;
    }
    const candidate = payload as Partial<RespondBkashBribePayload> | null;
    if (
      typeof candidate?.offerId !== 'string' ||
      typeof candidate?.accept !== 'boolean'
    ) {
      return;
    }
    const offer = this.activeBribeOffers.get(candidate.offerId);
    if (!offer || offer.targetSessionId !== client.sessionId) {
      return;
    }

    if (offer.timer) {
      offer.timer.clear();
      offer.timer = null;
    }
    this.activeBribeOffers.delete(offer.offerId);

    const senderPlayer = this.state.players.get(offer.senderSessionId);
    const senderClient = this.clients.find(
      (c) => c.sessionId === offer.senderSessionId,
    );
    const currentOffshore = this.modiFunds.get(offer.senderSessionId) ?? 0;
    this.modiBribeReadyAt.set(
      offer.senderSessionId,
      Date.now() + PM_MODI_CONFIG.BRIBE_COOLDOWN_MS,
    );

    if (candidate.accept) {
      this.modiFunds.set(
        offer.senderSessionId,
        Math.max(0, currentOffshore - PM_MODI_CONFIG.BRIBE_AMOUNT_TK),
      );
      target.walletTk += offer.amountTk;
      this.adjustReturnPanic(PM_MODI_CONFIG.BRIBE_PANIC_DELTA);

      if (senderPlayer) {
        this.recordAuthenticTape(
          senderPlayer,
          'bkash_bribe',
          senderPlayer.currentZone,
          'Backchannel bKash wire intercepted',
        );
      }

      const closed: BkashOfferClosedPayload = {
        offerId: offer.offerId,
        outcome: 'accepted',
      };
      client.send(SERVER_MESSAGES.BKASH_OFFER_CLOSED, closed);
      this.sendToast(
        client,
        `Accepted +৳${offer.amountTk} (+${PM_MODI_CONFIG.BRIBE_PANIC_DELTA}% Return Panic!)`,
        'warning',
      );
      if (senderClient) {
        this.sendToast(
          senderClient,
          `Bilateral grant accepted! Return Panic +${PM_MODI_CONFIG.BRIBE_PANIC_DELTA}%.`,
          'success',
        );
      }
      this.sendModiStateSync(offer.senderSessionId);
      this.checkAndHandleWin();
    } else {
      this.modiFunds.set(
        offer.senderSessionId,
        Math.max(0, currentOffshore - PM_MODI_CONFIG.DECLINE_FEE_TK),
      );
      const closed: BkashOfferClosedPayload = {
        offerId: offer.offerId,
        outcome: 'declined',
      };
      client.send(SERVER_MESSAGES.BKASH_OFFER_CLOSED, closed);
      this.sendToast(client, 'Declined anonymous bKash grant.', 'info');
      if (senderClient) {
        this.sendToast(
          senderClient,
          `Grant declined (-৳${PM_MODI_CONFIG.DECLINE_FEE_TK} transfer fee)`,
          'danger',
        );
      }
      this.sendModiStateSync(offer.senderSessionId);
    }
  }

  private handleUseFactCheck(client: Client): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (
      !player ||
      isGhost(player) ||
      player.isDisconnected ||
      player.isWatchingCctv ||
      player.isWatchingRadar
    ) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'journalist') {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }
    const ability = this.roleAbilityState.get(client.sessionId);
    const now = Date.now();
    if (!ability || ability.usesLeft <= 0) {
      this.sendToast(client, 'No Fact-Checks remaining.', 'warning');
      return;
    }
    if (now < ability.readyAt) {
      const waitSec = Math.ceil((ability.readyAt - now) / 1000);
      this.sendToast(client, `Fact-Check ready in ${waitSec}s.`, 'warning');
      return;
    }

    ability.usesLeft -= 1;
    ability.readyAt = now + COALITION_ABILITY_CONFIG.FACT_CHECK_COOLDOWN_MS;
    this.adjustReturnPanic(COALITION_ABILITY_CONFIG.FACT_CHECK_PANIC_DELTA);
    this.sendAbilitySync(client.sessionId);
    this.broadcastToast(
      `📰 PRESS FACT-CHECK: Verified news calmed Ward 10 (${COALITION_ABILITY_CONFIG.FACT_CHECK_PANIC_DELTA}% Return Panic)!`,
      'success',
    );
  }

  private handleUseCivicRally(client: Client): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (
      !player ||
      isGhost(player) ||
      player.isDisconnected ||
      player.isWatchingCctv ||
      player.isWatchingRadar
    ) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'student_lead') {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }
    const ability = this.roleAbilityState.get(client.sessionId);
    const now = Date.now();
    if (!ability || ability.usesLeft <= 0) {
      this.sendToast(client, 'No Civic Rallies remaining.', 'warning');
      return;
    }
    if (now < ability.readyAt) {
      const waitSec = Math.ceil((ability.readyAt - now) / 1000);
      this.sendToast(client, `Civic Rally ready in ${waitSec}s.`, 'warning');
      return;
    }
    if (this.state.rallyZoneId !== '') {
      this.sendToast(client, 'A Civic Rally is already active!', 'warning');
      return;
    }

    ability.usesLeft -= 1;
    ability.readyAt = now + COALITION_ABILITY_CONFIG.RALLY_COOLDOWN_MS;
    this.state.rallyZoneId = player.currentZone;
    this.state.rallyEndsAt = now + COALITION_ABILITY_CONFIG.RALLY_DURATION_MS;
    this.state.inflation = Math.max(
      1.0,
      Number(
        (this.state.inflation + COALITION_ABILITY_CONFIG.RALLY_INFLATION_DELTA).toFixed(2),
      ),
    );
    // Clear active Curfew Heat for players inside the rally zone
    this.state.players.forEach((p, sid) => {
      if (p.currentZone === this.state.rallyZoneId) {
        this.playerHeatUntil.delete(sid);
      }
    });
    this.sendAbilitySync(client.sessionId);
    const zoneLabel = getZoneMeta(player.currentZone).label.split(' & ')[0];
    this.broadcastToast(
      `📣 CIVIC RALLY at ${zoneLabel}! Chada & Heat blocked for 12s.`,
      'success',
    );
  }

  private handleStabilizeBazaar(client: Client): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected) {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }
    const kind = this.state.activeBazaarEvent;
    if (kind === '') {
      return;
    }
    const meta = BAZAAR_EVENTS[kind];
    const station = getInteractableById(meta.interactableId);
    if (
      !station ||
      !isWithinInteractRange(player.x, player.y, station.x, station.y, station.radius)
    ) {
      this.sendToast(client, `Move closer to ${station?.label ?? meta.zoneId}.`, 'warning');
      return;
    }

    this.state.inflation = Math.min(
      2.5,
      Math.max(1.0, Number((this.state.inflation + meta.stabilizeInflationDelta).toFixed(2))),
    );
    if (meta.stabilizePanicDelta !== 0) {
      this.adjustReturnPanic(meta.stabilizePanicDelta);
    }
    player.walletTk += meta.rewardTk;
    this.state.activeBazaarEvent = '';
    this.state.bazaarEventEndsAt = 0;
    this.nextBazaarEventAt = Date.now() + BAZAAR_CONFIG.INTERVAL_MS;
    this.broadcastBazaarEventSync();
    this.broadcastToast(
      `✅ ${player.name} resolved ${meta.label}! (+৳${meta.rewardTk})`,
      'success',
    );
    this.checkAndHandleWin();
  }

  private async handleStartMatch(client: Client): Promise<void> {
    const sender = this.state.players.get(client.sessionId);
    if (!sender || !sender.isHost) {
      client.send(SERVER_MESSAGES.MATCH_ERROR, {
        message: 'Only the host can start the match.',
      });
      return;
    }
    if (this.state.phase !== 'lobby') {
      client.send(SERVER_MESSAGES.MATCH_ERROR, {
        message: 'A match is already in progress.',
      });
      return;
    }
    if (this.state.players.size < ROOM_CONSTANTS.MIN_PLAYERS) {
      client.send(SERVER_MESSAGES.MATCH_ERROR, {
        message: `Need at least ${ROOM_CONSTANTS.MIN_PLAYERS} players to start.`,
      });
      return;
    }

    await this.lock();
    this.clearAllTimers();
    this.clearAllInputs();
    this.clearAllTransitAndToilets();
    this.resetMeters();

    this.playerRoles.clear();
    this.matchRoster.clear();
    this.playerTasks.clear();
    this.playerTaskSteps.clear();
    this.completedTasks.clear();
    this.activeTaskSessions.clear();
    this.activeSabotageSessions.clear();
    this.clearRooppurLatches();
    this.state.transitLogs.clear();
    this.state.shahbaghMurals.clear();
    this.transitLogCounter = 0;
    this.playerCooldowns.clear();
    this.playerKillReadyAt.clear();
    this.toiletPausedKillRemainingMs.clear();
    this.impostorSecondaryState.clear();
    this.boithokVotes.clear();
    this.lastChatAt.clear();
    this.lastEjectionResult = null;
    this.lastMatchEnded = null;
    this.interceptedTapes = [];
    this.stampedEvidence = [];
    this.tapeCounter = 0;
    this.nextRumorAt = 0;
    this.clearAllBribeOffers();
    this.modiFunds.clear();
    this.modiBribeReadyAt.clear();
    this.modiFastTrackUsesLeft.clear();
    this.roleAbilityState.clear();

    const sessionIds: string[] = [];
    this.state.players.forEach((player, sessionId) => {
      sessionIds.push(sessionId);
      const spawn = this.pickSafeShahbaghSpawn();
      player.x = spawn.x;
      player.y = spawn.y;
      player.facingLeft = false;
      player.currentZone = getZoneAtPosition(spawn.x, spawn.y);
      player.walletTk = 500;
      player.isDetained = false;
      player.isKilled = false;
      player.hasVoted = false;
      player.emergencyCallsLeft = BOITHOK_CONFIG.MAX_CALLS_PER_PLAYER;
      player.isDisconnected = false;
      player.isWatchingCctv = false;
      player.isWatchingRadar = false;
      player.slowUntilMs = 0;
      player.adrenalineUntilMs = 0;
      player.footprintTrailUntilMs = 0;
      this.completedTasks.set(sessionId, new Set<TaskId>());
      this.playerCooldowns.set(sessionId, {
        sabotageReadyAt: 0,
        ventReadyAt: 0,
        chadaReadyAt: 0,
      });
    });

    this.matchPlayerCount = sessionIds.length;
    const assignedTasksMap = assignMatchTasks(sessionIds, sessionIds.length);
    for (const sid of sessionIds) {
      this.playerTasks.set(sid, assignedTasksMap.get(sid) ?? []);
    }
    const assigned = assignMatchRoles(sessionIds);
    let impostorCount = 0;
    let muscleCount = 0;
    const undergroundEntries: Array<{ sessionId: string; name: string }> = [];

    assigned.forEach((role, sid) => {
      this.playerRoles.set(sid, role);
      const p = this.state.players.get(sid);
      if (!p) {
        return;
      }
      if (isImpostorRole(role)) {
        impostorCount += 1;
        undergroundEntries.push({ sessionId: sid, name: p.name });
        this.playerKillReadyAt.set(sid, 0);
        if (role === 'sheikh_hasina') {
          this.impostorSecondaryState.set(sid, {
            readyAt: 0,
            usesLeft: HASINA_CONFIG.GASLIGHT_MAX_USES,
          });
        } else if (role === 'chhatra_league') {
          this.impostorSecondaryState.set(sid, {
            readyAt: 0,
            usesLeft: 999,
          });
        } else if (role === 'pm_modi') {
          this.impostorSecondaryState.set(sid, {
            readyAt: 0,
            usesLeft: PM_MODI_CONFIG.LEVERAGE_MAX_USES,
          });
          this.modiFunds.set(sid, PM_MODI_CONFIG.STARTING_OFFSHORE_TK);
          this.modiBribeReadyAt.set(sid, 0);
          this.modiFastTrackUsesLeft.set(sid, PM_MODI_CONFIG.FAST_TRACK_MAX_USES);
        }
      } else if (role === 'muscle') {
        muscleCount += 1;
      }
      if (role === 'journalist') {
        this.roleAbilityState.set(sid, {
          readyAt: 0,
          usesLeft: COALITION_ABILITY_CONFIG.FACT_CHECK_MAX_USES,
        });
      } else if (role === 'student_lead') {
        this.roleAbilityState.set(sid, {
          readyAt: 0,
          usesLeft: COALITION_ABILITY_CONFIG.RALLY_MAX_USES,
        });
      }
      this.matchRoster.set(sid, {
        sessionId: sid,
        name: p.name,
        color: p.color,
        hat: p.hat,
        role,
        walletTk: p.walletTk,
        isDetained: p.isDetained,
        isKilled: p.isKilled,
      });
    });

    this.state.phase = 'role_reveal';
    this.state.phaseEndsAt = Date.now() + ROLE_REVEAL_DURATION_MS;
    const revealRoster = this.buildMatchRevealRoster();

    for (const c of this.clients) {
      const role = this.playerRoles.get(c.sessionId);
      if (!role) {
        continue;
      }
      const teammates = isImpostorRole(role)
        ? undergroundEntries.filter((e) => e.sessionId !== c.sessionId)
        : [];
      const payload: RoleAssignedPayload = {
        role,
        teammates,
        impostorCount,
        muscleCount,
      };
      c.send(SERVER_MESSAGES.ROLE_ASSIGNED, payload);
      c.send(
        SERVER_MESSAGES.ROLE_REVEAL_PAYLOAD,
        buildRoleRevealPayload(c.sessionId, revealRoster, ROLE_REVEAL_DURATION_MS),
      );
      this.sendTaskSync(c);
      this.sendCooldownSync(c);
      this.sendEvidenceLogToClient(c);
      if (role === 'db_inspector') {
        this.sendAudioTapesToClient(c);
      } else if (role === 'pm_modi') {
        this.sendModiStateSync(c.sessionId);
      }
      if (isImpostorRole(role)) {
        this.sendKillCooldownSync(c.sessionId);
      } else if (role === 'journalist' || role === 'student_lead') {
        this.sendAbilitySync(c.sessionId);
      }
    }

    this.phaseTimer = this.clock.setTimeout(() => {
      this.phaseTimer = null;
      if (this.state.phase === 'role_reveal') {
        const now = Date.now();
        const scaling = getKillScaling(this.matchPlayerCount);
        this.state.phase = 'street';
        this.state.phaseEndsAt = 0;
        this.nextRumorAt = now + CCTV_CONFIG.RUMOR_INTERVAL_MS;
        this.nextBazaarEventAt = now + BAZAAR_CONFIG.FIRST_EVENT_DELAY_MS;
        this.playerRoles.forEach((role, sid) => {
          if (isImpostorRole(role)) {
            this.playerKillReadyAt.set(sid, now + scaling.startLockMs);
            this.sendKillCooldownSync(sid);
          }
        });
        this.clearAllInputs();
      }
    }, ROLE_REVEAL_DURATION_MS);

    console.log(
      `[WardRoom] Match started in ${this.state.roomCode} (${sessionIds.length} players, impostors=${impostorCount}, muscle=${muscleCount})`,
    );
  }

  private handleStartTask(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (
      !player ||
      player.isDisconnected ||
      player.isWatchingCctv ||
      player.isWatchingRadar ||
      player.hiddenInToiletId !== '' ||
      this.pendingTransit.has(client.sessionId)
    ) {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }
    const role = this.playerRoles.get(client.sessionId);
    if (isGhost(player) && (!role || !isCoalitionRole(role))) {
      return;
    }

    const taskId = (payload as Partial<StartTaskPayload> | null)?.taskId;
    if (!taskId || !(taskId in TASK_DEFINITIONS)) {
      return;
    }

    const assigned = this.playerTasks.get(client.sessionId);
    const done = this.completedTasks.get(client.sessionId);
    if (!assigned || !done || !assigned.includes(taskId) || done.has(taskId)) {
      return;
    }

    const def = TASK_DEFINITIONS[taskId];
    const currentStep = def.isChain
      ? this.getPlayerTaskStep(client.sessionId, taskId)
      : 0;
    const activeStep = getActiveTaskStep(def, currentStep);
    const targetInteractableId = getTaskTargetInteractableId(def, currentStep);
    const stepLabel = activeStep ? activeStep.titleEn : def.label;

    if (isAlive(player) && this.isObrodhBlocked(targetInteractableId)) {
      this.sendToast(
        client,
        '🚧 Blocked by Street Obrodh barricade!',
        'danger',
      );
      return;
    }
    const station = getInteractableById(targetInteractableId);
    if (
      !station ||
      !isWithinInteractRange(player.x, player.y, station.x, station.y, station.radius)
    ) {
      this.sendToast(client, `Move closer to ${stepLabel}.`, 'warning');
      return;
    }

    const token =
      taskId === 'desco_recharge'
        ? String(Math.floor(100000 + Math.random() * 900000))
        : undefined;
    this.activeTaskSessions.set(client.sessionId, {
      taskId,
      stepIndex: currentStep,
      startedAtMs: Date.now(),
      token,
    });

    const readyPayload: TaskSessionReadyPayload = token ? { taskId, token } : { taskId };
    client.send(SERVER_MESSAGES.TASK_SESSION_READY, readyPayload);
  }

  private handleCompleteTask(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (
      !player ||
      player.isDisconnected ||
      player.isWatchingCctv ||
      player.isWatchingRadar ||
      player.hiddenInToiletId !== ''
    ) {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }
    const role = this.playerRoles.get(client.sessionId);
    // OSD Ghosts can finish tasks ONLY if they are Coalition.
    if (isGhost(player) && (!role || !isCoalitionRole(role))) {
      return;
    }

    const candidate = payload as Partial<CompleteTaskPayload> | null;
    const taskId = candidate?.taskId;
    if (!taskId || !(taskId in TASK_DEFINITIONS)) {
      return;
    }

    const assigned = this.playerTasks.get(client.sessionId);
    const done = this.completedTasks.get(client.sessionId);
    if (!assigned || !done || !assigned.includes(taskId) || done.has(taskId)) {
      return;
    }

    const def = TASK_DEFINITIONS[taskId];
    const currentStep = def.isChain
      ? this.getPlayerTaskStep(client.sessionId, taskId)
      : 0;
    const activeStep = getActiveTaskStep(def, currentStep);
    const targetInteractableId = getTaskTargetInteractableId(def, currentStep);
    const stepLabel = activeStep ? activeStep.titleEn : def.label;
    const requiredDurationMs = activeStep ? activeStep.minDurationMs : def.minDurationMs;

    const session = this.activeTaskSessions.get(client.sessionId);
    if (!session || session.taskId !== taskId || session.stepIndex !== currentStep) {
      this.sendToast(client, 'Open the task station first!', 'warning');
      return;
    }

    if (Date.now() - session.startedAtMs < requiredDurationMs) {
      this.sendToast(client, 'Finish the mini-game properly first!', 'warning');
      return;
    }

    if (isAlive(player) && this.isObrodhBlocked(targetInteractableId)) {
      this.activeTaskSessions.delete(client.sessionId);
      this.sendToast(
        client,
        '🚧 Blocked by Street Obrodh barricade!',
        'danger',
      );
      return;
    }
    const station = getInteractableById(targetInteractableId);
    if (
      !station ||
      !isWithinInteractRange(player.x, player.y, station.x, station.y, station.radius)
    ) {
      this.activeTaskSessions.delete(client.sessionId);
      this.sendToast(client, `Move closer to ${stepLabel}.`, 'warning');
      return;
    }

    if (
      taskId === 'desco_recharge' &&
      (typeof candidate?.token !== 'string' || candidate.token !== session.token)
    ) {
      this.sendToast(client, 'Invalid DESCO meter token!', 'danger');
      return;
    }

    this.activeTaskSessions.delete(client.sessionId);

    const isCoalition = Boolean(role && isCoalitionRole(role));
    if (def.isChain && def.steps && currentStep < def.steps.length - 1) {
      const nextStepIndex = currentStep + 1;
      const nextStep = getActiveTaskStep(def, nextStepIndex)!;
      this.setPlayerTaskStep(client.sessionId, taskId, nextStepIndex);
      if (isCoalition && activeStep && activeStep.stepRewardTk > 0) {
        player.walletTk += activeStep.stepRewardTk;
      }
      this.sendTaskSync(client);
      const advancePayload: ChainStepAdvancedPayload = {
        taskId,
        nextStepIndex,
        nextZoneId: nextStep.zoneId,
        nextTitleEn: nextStep.titleEn,
        nextTitleBn: nextStep.titleBn,
        transitHint: nextStep.transitHint,
        transitHintLabelBn: nextStep.transitHintLabelBn,
        isFake: !isCoalition,
      };
      client.send(SERVER_MESSAGES.CHAIN_STEP_ADVANCED, advancePayload);
      return;
    }

    done.add(taskId);
    this.sendTaskSync(client);

    if (taskId === 'shahbagh_graffiti') {
      const sanitized = sanitizeGraffitiArtwork(candidate?.graffitiArtwork);
      let artwork = sanitized ?? createFallbackGraffitiArtwork(0);
      let artworkJson = JSON.stringify(artwork);
      if (Buffer.byteLength(artworkJson, 'utf8') > MAX_ARTWORK_JSON_BYTES) {
        artwork = createFallbackGraffitiArtwork(0);
        artworkJson = JSON.stringify(artwork);
      }

      const existing = Array.from(this.state.shahbaghMurals).map((m) => ({
        slotIndex: m.slotIndex,
        createdAtMs: m.createdAtMs,
      }));
      const slotIndex = pickNextMuralSlot(existing);
      for (let i = this.state.shahbaghMurals.length - 1; i >= 0; i--) {
        if (this.state.shahbaghMurals[i].slotIndex === slotIndex) {
          this.state.shahbaghMurals.splice(i, 1);
        }
      }

      const mural = new ShahbaghMuralSchema();
      mural.id = `mural_${slotIndex}_${Date.now()}`;
      mural.slotIndex = slotIndex;
      mural.artistSessionId = client.sessionId;
      mural.artistName = player.name;
      mural.artistColor = player.color;
      mural.createdAtMs = Date.now();
      mural.artworkJson = artworkJson;
      this.state.shahbaghMurals.push(mural);

      const postedPayload: ShahbaghMuralPostedPayload = {
        slotIndex,
        artistName: player.name,
      };
      this.broadcast(SERVER_MESSAGES.SHAHBAGH_MURAL_POSTED, postedPayload);
    }

    if (isCoalition) {
      player.walletTk += def.rewardTk;
      this.state.inflation = Math.max(
        1.0,
        Number((this.state.inflation + def.inflationDelta).toFixed(2)),
      );
      if (
        typeof def.descoPowerDelta === 'number' &&
        def.descoPowerDelta > 0 &&
        this.state.activeSabotage !== 'desco_blackout'
      ) {
        this.descoPowerExact = Math.min(
          100,
          this.descoPowerExact + def.descoPowerDelta,
        );
        this.state.descoPower = Math.round(this.descoPowerExact);
      }
      this.recalculateCivicStability();
      this.sendToast(
        client,
        def.isChain
          ? `Chain complete! ${def.label} (+৳${def.rewardTk})`
          : `Completed ${def.label} (+৳${def.rewardTk})`,
        'success',
      );
      this.checkAndHandleWin();
    } else {
      this.sendToast(
        client,
        def.isChain
          ? 'Fake chain completed (cover maintained)'
          : 'Fake task completed (cover maintained)',
        'info',
      );
    }
  }

  private handleUpdateMatchSettings(client: Client, payload: unknown): void {
    if (this.state.phase !== 'lobby') {
      this.sendToast(
        client,
        'Match rules can only be changed in the lobby.',
        'warning',
      );
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || !player.isHost) {
      this.sendToast(client, 'Only the Host can update match rules.', 'warning');
      return;
    }
    const current: MatchSettings = {
      preset: this.state.preset,
      discussionSec: this.state.discussionSec,
      votingSec: this.state.votingSec,
      sabotageCooldownSec: this.state.sabotageCooldownSec,
      patrolDeployPanic: this.state.patrolDeployPanic,
      muscleWinTargetTk: this.state.muscleWinTargetTk,
      bazaarEventsEnabled: this.state.bazaarEventsEnabled,
    };
    const next = sanitizeMatchSettings(
      (payload as Partial<MatchSettings> | null) ?? {},
      current,
    );
    this.state.preset = next.preset;
    this.state.discussionSec = next.discussionSec;
    this.state.votingSec = next.votingSec;
    this.state.sabotageCooldownSec = next.sabotageCooldownSec;
    this.state.patrolDeployPanic = next.patrolDeployPanic;
    this.state.muscleWinTargetTk = next.muscleWinTargetTk;
    this.state.bazaarEventsEnabled = next.bazaarEventsEnabled;
    this.broadcastToast(
      `Host updated match rules (${next.preset.toUpperCase()})`,
      'info',
    );
  }

  private handleTriggerSabotage(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected) {
      return;
    }
    const role = this.playerRoles.get(client.sessionId);
    if (!role || !isImpostorRole(role)) {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }

    const kind = (payload as Partial<TriggerSabotagePayload> | null)?.kind;
    if (
      kind !== 'desco_blackout' &&
      kind !== 'bus_arson' &&
      kind !== 'rooppur_grid_trip' &&
      kind !== 'wasa_flood'
    ) {
      return;
    }

    const def = SABOTAGE_DEFINITIONS[kind];
    const hasinaAlive = this.isImpostorActive('sheikh_hasina');
    const clAlive = this.isImpostorActive('chhatra_league');
    if (role === 'chhatra_league' && !def.isStreetSabotage && hasinaAlive) {
      this.sendToast(
        client,
        'Only Sheikh Hasina can trigger grid sabotages while active.',
        'warning',
      );
      return;
    }
    if (role === 'pm_modi' && (hasinaAlive || clAlive)) {
      this.sendToast(
        client,
        'Sabotage unlocks only if Hasina & Chhatra League are eliminated.',
        'warning',
      );
      return;
    }

    if (this.state.activeSabotage !== '') {
      this.sendToast(client, 'A sabotage is already active!', 'warning');
      return;
    }

    const now = Date.now();
    if (now < this.state.sabotageGraceUntilMs) {
      const waitSec = Math.ceil((this.state.sabotageGraceUntilMs - now) / 1000);
      this.sendToast(client, `Post-sabotage grace: ${waitSec}s left.`, 'warning');
      return;
    }

    const cooldowns = this.getCooldowns(client.sessionId);
    if (now < cooldowns.sabotageReadyAt) {
      const waitSec = Math.ceil((cooldowns.sabotageReadyAt - now) / 1000);
      this.sendToast(client, `Sabotage ready in ${waitSec}s.`, 'warning');
      return;
    }

    cooldowns.sabotageReadyAt = now + this.state.sabotageCooldownSec * 1000;
    this.sendCooldownSync(client);
    this.activeSabotageSessions.clear();
    this.clearRooppurLatches();

    // Clear Obrodh barricade if it sits on any fix console for this sabotage
    if (def.fixInteractableIds.includes(this.state.activeObrodhInteractableId)) {
      this.state.activeObrodhInteractableId = '';
      this.state.obrodhExpiresAtMs = 0;
    }

    const durationMs =
      this.state.preset === 'turbo' ? def.turboDurationMs : def.durationMs;

    if (kind === 'desco_blackout') {
      this.state.activeSabotage = 'desco_blackout';
      this.state.sabotageEndsAt = 0;
      this.descoPowerExact = 0;
      this.state.descoPower = 0;
      this.adjustReturnPanic(def.triggerPanicDelta);
      this.markCurfewHeat(client.sessionId);
      this.closeCctvForAll('DESCO Blackout active');
      this.closeRadarForAll('DESCO Blackout active');
      this.recordAuthenticTape(
        player,
        'desco_blackout',
        player.currentZone,
        'DESCO HQ master breaker tripped — voice intercepted',
      );
      this.broadcastToast(
        '⚡ DESCO Blackout! Reset Master Breaker at DESCO HQ!',
        'danger',
      );
      this.checkAndHandleWin();
    } else if (kind === 'bus_arson') {
      this.state.activeSabotage = 'bus_arson';
      this.state.sabotageEndsAt = now + durationMs;
      this.markCurfewHeat(client.sessionId);
      this.recordAuthenticTape(
        player,
        'bus_arson',
        'bus_stand',
        'Cocktail ignition order intercepted',
      );
      this.broadcastToast(
        `🔥 Bus Stand Cocktail Arson! Defuse at Bus Stand in ${Math.round(durationMs / 1000)}s!`,
        'danger',
      );
    } else if (kind === 'rooppur_grid_trip') {
      this.state.activeSabotage = 'rooppur_grid_trip';
      this.state.sabotageEndsAt = now + durationMs;
      this.markCurfewHeat(client.sessionId);
      this.recordAuthenticTape(
        player,
        'rooppur_grid_trip',
        'rooppur_atomic',
        'Rooppur reactor scram signal intercepted',
      );
      this.broadcastToast(
        `☢️ Rooppur Grid Trip! 2 players must latch BOTH Reactor Consoles in ${Math.round(durationMs / 1000)}s!`,
        'danger',
      );
    } else {
      this.state.activeSabotage = 'wasa_flood';
      this.state.sabotageEndsAt = 0;
      this.adjustReturnPanic(def.triggerPanicDelta);
      this.markCurfewHeat(client.sessionId);
      this.recordAuthenticTape(
        player,
        'wasa_flood',
        'wasa_hq',
        'WASA relief sluice jammed — drain flood alert',
      );
      this.broadcastToast(
        '🌊 WASA Waterlogging Flood! Drain main valve at WASA HQ! Storm Vents flooded!',
        'danger',
      );
      this.checkAndHandleWin();
    }
  }

  private handleStartSabotageFix(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') return;
    const player = this.state.players.get(client.sessionId);
    if (
      !player ||
      isGhost(player) ||
      player.isDisconnected ||
      player.isWatchingCctv ||
      player.isWatchingRadar ||
      player.hiddenInToiletId !== '' ||
      this.pendingTransit.has(client.sessionId)
    ) {
      return;
    }
    if (this.isCurfewFrozen(client, player)) return;

    const candidate = payload as Partial<StartSabotageFixPayload> | null;
    const kind = candidate?.kind;
    if (!kind || kind !== this.state.activeSabotage) return;

    let side: 'left' | 'right' | undefined;
    let targetId = '';
    if (kind === 'desco_blackout') {
      targetId = 'desco_master_breaker';
    } else if (kind === 'bus_arson') {
      targetId = 'bus_arson_spot';
    } else if (kind === 'wasa_flood') {
      targetId = 'wasa_pressure_valve';
    } else if (kind === 'rooppur_grid_trip') {
      side = candidate?.side;
      if (side !== 'left' && side !== 'right') return;
      targetId = side === 'left' ? 'rooppur_console_left' : 'rooppur_console_right';
    } else {
      return;
    }

    const station = getInteractableById(targetId);
    if (
      !station ||
      !isWithinInteractRange(player.x, player.y, station.x, station.y, station.radius)
    ) {
      this.sendToast(client, 'Move closer to the crisis console!', 'warning');
      return;
    }

    const token =
      kind === 'desco_blackout'
        ? String(Math.floor(100000 + Math.random() * 900000))
        : undefined;
    this.activeTaskSessions.delete(client.sessionId);
    this.activeSabotageSessions.set(client.sessionId, {
      kind,
      side,
      startedAtMs: Date.now(),
      token,
    });
    const ready: SabotageFixReadyPayload = {
      kind,
      ...(token ? { token } : {}),
      ...(side ? { side } : {}),
    };
    client.send(SERVER_MESSAGES.SABOTAGE_FIX_READY, ready);
  }

  private handleRooppurLatchConsole(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') return;
    if (this.state.activeSabotage !== 'rooppur_grid_trip') return;
    const player = this.state.players.get(client.sessionId);
    if (
      !player ||
      isGhost(player) ||
      player.isDisconnected ||
      player.isWatchingCctv ||
      player.isWatchingRadar ||
      player.hiddenInToiletId !== ''
    ) {
      return;
    }
    if (this.isCurfewFrozen(client, player)) return;

    const side = (payload as Partial<RooppurLatchPayload> | null)?.side;
    if (side !== 'left' && side !== 'right') return;

    const session = this.activeSabotageSessions.get(client.sessionId);
    if (
      !session ||
      session.kind !== 'rooppur_grid_trip' ||
      session.side !== side
    ) {
      this.sendToast(client, 'Open the reactor console first!', 'warning');
      return;
    }

    const now = Date.now();
    if (now - session.startedAtMs < SABOTAGE_CONFIG.ROOPPUR_LATCH_MIN_MS) {
      this.sendToast(client, 'Hold the breaker firmly to latch!', 'warning');
      return;
    }

    const targetId = side === 'left' ? 'rooppur_console_left' : 'rooppur_console_right';
    const station = getInteractableById(targetId);
    if (
      !station ||
      !isWithinInteractRange(player.x, player.y, station.x, station.y, station.radius)
    ) {
      this.activeSabotageSessions.delete(client.sessionId);
      this.sendToast(client, 'Move closer to the reactor console!', 'warning');
      return;
    }

    this.activeSabotageSessions.delete(client.sessionId);
    const latchUntil = now + SABOTAGE_CONFIG.ROOPPUR_LATCH_HOLD_MS;
    if (side === 'left') {
      this.rooppurLeftLatchedBy = client.sessionId;
      this.state.rooppurLeftLatchUntilMs = latchUntil;
    } else {
      this.rooppurRightLatchedBy = client.sessionId;
      this.state.rooppurRightLatchUntilMs = latchUntil;
    }

    const leftPlayer = this.rooppurLeftLatchedBy
      ? this.state.players.get(this.rooppurLeftLatchedBy)
      : undefined;
    const rightPlayer = this.rooppurRightLatchedBy
      ? this.state.players.get(this.rooppurRightLatchedBy)
      : undefined;
    const bothActive =
      this.state.rooppurLeftLatchUntilMs > now &&
      this.state.rooppurRightLatchUntilMs > now &&
      this.rooppurLeftLatchedBy !== '' &&
      this.rooppurRightLatchedBy !== '' &&
      this.rooppurLeftLatchedBy !== this.rooppurRightLatchedBy &&
      Boolean(leftPlayer && isAlive(leftPlayer) && !leftPlayer.isDisconnected) &&
      Boolean(rightPlayer && isAlive(rightPlayer) && !rightPlayer.isDisconnected);

    if (bothActive) {
      this.state.activeSabotage = '';
      this.state.sabotageEndsAt = 0;
      this.state.sabotageGraceUntilMs = now + KILL_CONFIG.POST_SABOTAGE_GRACE_MS;
      this.activeSabotageSessions.clear();
      this.clearRooppurLatches();
      this.broadcastToast(
        '☢️ Rooppur Dual-Console Synchronized — Grid Stabilized!',
        'success',
      );
    } else {
      this.broadcastToast(
        `☢️ Rooppur ${side.toUpperCase()} console latched (8s) — latch the opposite console!`,
        'warning',
      );
    }
  }

  private handleResolveSabotage(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected) {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }

    const candidate = payload as Partial<ResolveSabotagePayload> | null;
    const kind = candidate?.kind as SabotageKind | undefined;
    if (!kind || kind !== this.state.activeSabotage || kind === 'rooppur_grid_trip') {
      return;
    }

    const session = this.activeSabotageSessions.get(client.sessionId);
    if (!session || session.kind !== kind) {
      this.sendToast(client, 'Open the repair console first!', 'warning');
      return;
    }

    const minMs =
      kind === 'desco_blackout'
        ? SABOTAGE_CONFIG.DESCO_BLACKOUT_MIN_FIX_MS
        : kind === 'bus_arson'
          ? SABOTAGE_CONFIG.BUS_ARSON_MIN_FIX_MS
          : SABOTAGE_CONFIG.WASA_FLOOD_MIN_FIX_MS;
    const now = Date.now();
    if (now - session.startedAtMs < minMs) {
      this.sendToast(client, 'Complete the repair procedure properly!', 'warning');
      return;
    }

    const targetId =
      kind === 'desco_blackout'
        ? 'desco_master_breaker'
        : kind === 'bus_arson'
          ? 'bus_arson_spot'
          : 'wasa_pressure_valve';
    const station = getInteractableById(targetId);
    if (
      !station ||
      !isWithinInteractRange(player.x, player.y, station.x, station.y, station.radius)
    ) {
      this.activeSabotageSessions.delete(client.sessionId);
      this.sendToast(client, 'Move closer to fix this sabotage!', 'warning');
      return;
    }

    if (
      kind === 'desco_blackout' &&
      (typeof candidate?.token !== 'string' || candidate.token !== session.token)
    ) {
      this.sendToast(client, 'Invalid DESCO breaker code!', 'danger');
      return;
    }

    this.activeSabotageSessions.clear();
    this.state.activeSabotage = '';
    this.state.sabotageEndsAt = 0;
    this.state.sabotageGraceUntilMs = now + KILL_CONFIG.POST_SABOTAGE_GRACE_MS;
    if (kind === 'desco_blackout') {
      this.descoPowerExact = 100;
      this.state.descoPower = 100;
      this.broadcastToast('⚡ DESCO Master Breaker Reset — Power Restored!', 'success');
    } else if (kind === 'bus_arson') {
      this.broadcastToast('🧯 Bus Arson Defused!', 'success');
    } else {
      this.broadcastToast('🌊 WASA Relief Valve Opened — Flood Drained!', 'success');
    }
  }

  private handleUseVent(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected) {
      return;
    }
    const role = this.playerRoles.get(client.sessionId);
    if (!role || !isImpostorRole(role)) {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }
    if (this.state.activeSabotage === 'wasa_flood') {
      this.sendToast(client, 'ড্রেন পানিতে ডুবে গেছে — ভেন্ট বন্ধ!', 'danger');
      return;
    }

    const now = Date.now();
    const cooldowns = this.getCooldowns(client.sessionId);
    if (now < cooldowns.ventReadyAt) {
      const waitSec = Math.ceil((cooldowns.ventReadyAt - now) / 1000);
      this.sendToast(client, `Vent ready in ${waitSec}s.`, 'warning');
      return;
    }

    const targetVentId = (payload as Partial<UseVentPayload> | null)?.targetVentId;
    if (typeof targetVentId !== 'string' || !(targetVentId in VENT_ADJACENCY)) {
      return;
    }

    const originVent = INTERACTABLES.find(
      (i) =>
        i.kind === 'vent' &&
        isWithinInteractRange(player.x, player.y, i.x, i.y, i.radius),
    );
    if (!originVent) {
      this.sendToast(client, 'Move closer to a Storm Vent.', 'warning');
      return;
    }

    const connected = VENT_ADJACENCY[originVent.id] ?? [];
    if (!connected.includes(targetVentId)) {
      this.sendToast(client, 'That vent is on a different drainage line!', 'warning');
      return;
    }

    const targetVent = getInteractableById(targetVentId);
    if (!targetVent || targetVent.kind !== 'vent') {
      return;
    }

    const fromZone = getZoneAtPosition(player.x, player.y);
    const puff: VentPuffPayload = {
      fromX: originVent.x,
      fromY: originVent.y,
      toX: targetVent.x,
      toY: targetVent.y,
    };
    player.x = targetVent.x;
    player.y = targetVent.y;
    player.currentZone = getZoneAtPosition(player.x, player.y);
    player.footprintTrailUntilMs = now + KILL_CONFIG.FOOTPRINT_DURATION_MS;
    cooldowns.ventReadyAt = now + ACTION_COOLDOWNS_MS.VENT;
    this.markCurfewHeat(client.sessionId);
    this.recordAuthenticTape(
      player,
      'vent_activity',
      fromZone,
      'Storm Vent grate clatter intercepted',
    );
    this.broadcast(SERVER_MESSAGES.VENT_PUFF, puff);
    this.sendCooldownSync(client);
    this.sendToast(client, `Vented to ${targetVent.label}`, 'info');
  }

  private handleKillPlayer(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const killer = this.state.players.get(client.sessionId);
    if (
      !killer ||
      isGhost(killer) ||
      killer.isDisconnected ||
      killer.isWatchingCctv ||
      killer.isWatchingRadar ||
      killer.hiddenInToiletId !== '' ||
      this.pendingTransit.has(client.sessionId)
    ) {
      return;
    }
    if (this.isCurfewFrozen(client, killer)) {
      return;
    }
    const killerRole = this.playerRoles.get(client.sessionId);
    if (!killerRole || !isImpostorRole(killerRole)) {
      return;
    }

    const now = Date.now();
    const readyAt = this.playerKillReadyAt.get(client.sessionId) ?? 0;
    if (now < readyAt) {
      const waitSec = Math.ceil((readyAt - now) / 1000);
      this.sendToast(client, `Kill ready in ${waitSec}s.`, 'warning');
      return;
    }

    const targetSessionId = (payload as Partial<KillPlayerPayload> | null)
      ?.targetSessionId;
    if (typeof targetSessionId !== 'string' || targetSessionId === client.sessionId) {
      return;
    }
    const target = this.state.players.get(targetSessionId);
    if (
      !target ||
      isGhost(target) ||
      target.isDisconnected ||
      target.hiddenInToiletId !== ''
    ) {
      return;
    }
    const targetRole = this.playerRoles.get(targetSessionId);
    if (!targetRole || isImpostorRole(targetRole)) {
      return;
    }
    if (
      !isWithinInteractRange(
        killer.x,
        killer.y,
        target.x,
        target.y,
        KILL_CONFIG.KILL_RADIUS_PX,
      )
    ) {
      this.sendToast(client, 'Target out of range.', 'warning');
      return;
    }

    // Eliminate target in place (do NOT teleport killer)
    target.isKilled = true;
    this.activeTaskSessions.delete(targetSessionId);
    this.inputMap.set(targetSessionId, { dx: 0, dy: 0 });
    this.cancelPendingTransit(targetSessionId);
    if (target.isWatchingCctv) {
      target.isWatchingCctv = false;
      this.recountCctvViewers();
      const targetClient = this.clients.find((c) => c.sessionId === targetSessionId);
      targetClient?.send(SERVER_MESSAGES.CCTV_STATE, {
        isOpen: false,
        reason: 'Eliminated!',
      });
    }
    if (target.isWatchingRadar) {
      target.isWatchingRadar = false;
      this.recountRadarViewers();
      const targetClient = this.clients.find((c) => c.sessionId === targetSessionId);
      targetClient?.send(SERVER_MESSAGES.RADAR_STATE, {
        isOpen: false,
        reason: 'Eliminated!',
      });
    }
    this.activeSabotageSessions.delete(targetSessionId);
    // Expire any pending bribe offers targeting the victim
    this.activeBribeOffers.forEach((offer, oid) => {
      if (offer.targetSessionId === targetSessionId) {
        if (offer.timer) offer.timer.clear();
        this.activeBribeOffers.delete(oid);
        const senderCl = this.clients.find((c) => c.sessionId === offer.senderSessionId);
        if (senderCl) this.sendModiStateSync(offer.senderSessionId);
      }
    });

    this.bodyCounter += 1;
    const bodyId = `body-${this.bodyCounter}`;
    const body = new DeadBodyState();
    body.bodyId = bodyId;
    body.victimSessionId = targetSessionId;
    body.victimName = target.name;
    body.color = target.color;
    body.zoneId = target.currentZone;
    body.x = target.x;
    body.y = target.y;
    body.createdAtMs = now;
    this.state.bodies.set(bodyId, body);

    // Strictly private victim-only kill cutscene payload (never broadcast killer info)
    const killedVictimClient = this.clients.find((c) => c.sessionId === targetSessionId);
    if (killedVictimClient) {
      const killedPayload: YouWereKilledPayload = {
        killerName: killer.name,
        killerColor: killer.color,
        killerRole: killerRole as ImpostorRoleId,
        victimName: target.name,
        victimColor: target.color,
        zoneId: target.currentZone,
      };
      killedVictimClient.send(SERVER_MESSAGES.YOU_WERE_KILLED, killedPayload);
    }

    const scaling = getKillScaling(this.matchPlayerCount);
    this.playerKillReadyAt.set(
      client.sessionId,
      now + getRoleKillCooldownMs(killerRole, this.matchPlayerCount),
    );
    this.sendKillCooldownSync(client.sessionId);

    // Apply team stagger floor to all other alive Impostors
    if (scaling.teamStaggerMs > 0) {
      this.playerRoles.forEach((r, sid) => {
        if (sid === client.sessionId || !isImpostorRole(r)) return;
        const other = this.state.players.get(sid);
        if (!other || isGhost(other)) return;
        const bumped = computeStaggeredKillReadyAt(
          this.playerKillReadyAt.get(sid) ?? 0,
          now,
          scaling.teamStaggerMs,
        );
        this.playerKillReadyAt.set(sid, bumped);
        const paused = this.toiletPausedKillRemainingMs.get(sid);
        if (paused !== undefined) {
          this.toiletPausedKillRemainingMs.set(
            sid,
            Math.max(paused, scaling.teamStaggerMs),
          );
        }
        this.sendKillCooldownSync(sid);
      });
    }

    const isCL = killerRole === 'chhatra_league';
    const heatMs = isCL
      ? CHHATRA_LEAGUE_CONFIG.KILL_HEAT_MS
      : PATROL_CONFIG.HEAT_WINDOW_MS;
    this.playerHeatUntil.set(client.sessionId, now + heatMs);
    killer.footprintTrailUntilMs = now + KILL_CONFIG.FOOTPRINT_DURATION_MS;
    if (isCL) {
      killer.adrenalineUntilMs = now + CHHATRA_LEAGUE_CONFIG.ADRENALINE_AFTER_KILL_MS;
    }

    const commotion: KillCommotionPayload = {
      x: target.x,
      y: target.y,
      radiusPx: isCL
        ? KILL_CONFIG.COMMOTION_RADIUS_CL_PX
        : KILL_CONFIG.COMMOTION_RADIUS_DEFAULT_PX,
      loud: isCL,
    };
    this.broadcast(SERVER_MESSAGES.KILL_COMMOTION, commotion);

    // Schedule delayed authentic DB Inspector audio tape
    const tapeTimer = this.clock.setTimeout(() => {
      this.flushPendingKillTape(bodyId);
    }, KILL_CONFIG.DELAYED_KILL_TAPE_MS);
    this.pendingKillTapes.set(bodyId, {
      bodyId,
      killerSessionId: killer.sessionId,
      killerName: killer.name,
      killerColor: killer.color,
      zoneId: target.currentZone,
      timer: tapeTimer,
      fired: false,
    });

    const victimClient = this.clients.find((c) => c.sessionId === targetSessionId);
    if (victimClient) {
      this.sendToast(
        victimClient,
        'You were eliminated! Finish Coalition tasks as an OSD Ghost.',
        'danger',
      );
    }

    this.checkAndHandleWin();
  }

  private handleReportBody(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const reporter = this.state.players.get(client.sessionId);
    if (
      !reporter ||
      isGhost(reporter) ||
      reporter.isDisconnected ||
      reporter.isWatchingCctv ||
      reporter.isWatchingRadar ||
      reporter.hiddenInToiletId !== ''
    ) {
      return;
    }
    if (this.isCurfewFrozen(client, reporter)) {
      return;
    }

    const bodyId = (payload as Partial<ReportBodyPayload> | null)?.bodyId;
    if (typeof bodyId !== 'string') {
      return;
    }
    const body = this.state.bodies.get(bodyId);
    if (!body) {
      return;
    }
    if (
      !isWithinInteractRange(
        reporter.x,
        reporter.y,
        body.x,
        body.y,
        KILL_CONFIG.REPORT_RADIUS_PX,
      )
    ) {
      this.sendToast(client, 'Move closer to the body to report.', 'warning');
      return;
    }

    // Flush this body's pending DB kill tape immediately
    this.flushPendingKillTape(bodyId);

    const victimName = body.victimName;
    const victimZone = body.zoneId;

    this.adjustReturnPanic(KILL_CONFIG.PANIC_ON_BODY_REPORT);
    this.checkAndHandleWin();
    if (this.state.phase !== 'street') {
      return;
    }

    // Clear all bodies & active sabotage, then start Boithok
    this.clearBodiesAndObrodh();
    if (this.state.activeSabotage !== '') {
      this.state.activeSabotage = '';
      this.state.sabotageEndsAt = 0;
      this.descoPowerExact = Math.max(this.descoPowerExact, 50);
      this.state.descoPower = Math.round(this.descoPowerExact);
    }

    this.startBoithok(client.sessionId, reporter.name, 'body', victimName, victimZone);
  }

  private handleUseHasinaGaslight(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') return;
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected || player.isWatchingCctv || player.isWatchingRadar) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'sheikh_hasina') return;
    if (this.isCurfewFrozen(client, player)) return;

    const mode = (payload as Partial<UseHasinaGaslightPayload> | null)?.mode;
    if (mode !== 'broadcast' && mode !== 'frame_job') return;

    const sec = this.impostorSecondaryState.get(client.sessionId);
    const now = Date.now();
    if (!sec || sec.usesLeft <= 0) {
      this.sendToast(client, 'No Gaslight Directives remaining.', 'warning');
      return;
    }
    if (now < sec.readyAt) {
      const waitSec = Math.ceil((sec.readyAt - now) / 1000);
      this.sendToast(client, `Gaslight ready in ${waitSec}s.`, 'warning');
      return;
    }

    if (mode === 'broadcast') {
      sec.usesLeft -= 1;
      sec.readyAt = now + HASINA_CONFIG.GASLIGHT_COOLDOWN_MS;
      this.state.cctvScrambledUntilMs = now + HASINA_CONFIG.BROADCAST_CCTV_SCRAMBLE_MS;
      for (let i = 0; i < HASINA_CONFIG.BROADCAST_DEEPFAKE_COUNT; i += 1) {
        this.recordDeepfakeRumorTape();
      }
      this.adjustReturnPanic(HASINA_CONFIG.BROADCAST_PANIC_DELTA);
      this.sendKillCooldownSync(client.sessionId);
      this.broadcastBreakingNews(
        'TV UNNOYON BROADCAST: "Everything is 100% under control!" (+10% Panic)',
        'লাইভ ভাষণ: সবকিছু নিয়ন্ত্রণে আছে! সিসিটিভি সংকেত বিঘ্নিত!',
        'danger',
        HASINA_CONFIG.BROADCAST_CHYRON_MS,
      );
      this.checkAndHandleWin();
      return;
    }

    // mode === 'frame_job': find closest alive non-Impostor within 160+24px
    const rallyActive =
      this.state.rallyZoneId !== '' && now < this.state.rallyEndsAt;
    let closest: PlayerState | null = null;
    let closestDistSq = Infinity;
    this.state.players.forEach((other, sid) => {
      if (sid === client.sessionId || isGhost(other) || other.isDisconnected) return;
      if (other.hiddenInToiletId !== '') return;
      const otherRole = this.playerRoles.get(sid);
      if (!otherRole || isImpostorRole(otherRole)) return;
      if (rallyActive && other.currentZone === this.state.rallyZoneId) return;
      if (
        !isWithinInteractRange(
          player.x,
          player.y,
          other.x,
          other.y,
          HASINA_CONFIG.FRAME_JOB_RADIUS_PX,
        )
      ) {
        return;
      }
      const d2 = (player.x - other.x) ** 2 + (player.y - other.y) ** 2;
      if (d2 < closestDistSq) {
        closest = other;
        closestDistSq = d2;
      }
    });

    if (!closest) {
      this.sendToast(
        client,
        'No eligible target within range for False Case.',
        'warning',
      );
      return;
    }

    const victim = closest as PlayerState;
    sec.usesLeft -= 1;
    sec.readyAt = now + HASINA_CONFIG.GASLIGHT_COOLDOWN_MS;
    this.playerHeatUntil.set(victim.sessionId, now + HASINA_CONFIG.FRAME_JOB_HEAT_MS);
    this.sendKillCooldownSync(client.sessionId);
    this.sendToast(
      client,
      `False GD planted on ${victim.name}! (18s Curfew Heat)`,
      'success',
    );

    const warnTimer = this.clock.setTimeout(() => {
      this.frameWarningTimers.delete(warnTimer);
      const targetCl = this.clients.find((c) => c.sessionId === victim.sessionId);
      if (targetCl && this.state.phase === 'street') {
        this.sendToast(
          targetCl,
          'আপনার নামে মিথ্যা জিডি হয়েছে... সতর্ক থাকুন!',
          'danger',
        );
      }
    }, HASINA_CONFIG.FRAME_JOB_WARNING_DELAY_MS);
    this.frameWarningTimers.add(warnTimer);
  }

  private handleUseClObrodh(client: Client): void {
    if (this.state.phase !== 'street') return;
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected || player.isWatchingCctv || player.isWatchingRadar) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'chhatra_league') return;
    if (this.isCurfewFrozen(client, player)) return;

    const sec = this.impostorSecondaryState.get(client.sessionId);
    const now = Date.now();
    if (!sec || now < sec.readyAt) {
      const waitSec = Math.ceil(((sec?.readyAt ?? 0) - now) / 1000);
      this.sendToast(client, `Street Obrodh ready in ${waitSec}s.`, 'warning');
      return;
    }

    const def = this.state.activeSabotage
      ? SABOTAGE_DEFINITIONS[this.state.activeSabotage]
      : undefined;
    const activeFixIds = def ? def.fixInteractableIds : [];

    // Priority 1: barricade nearest eligible interactable (task, transit, or boithok_bell)
    let bestInter: { id: string; label: string; x: number; y: number } | null = null;
    let bestInterDistSq = Infinity;
    for (const item of INTERACTABLES) {
      if (
        item.kind !== 'task' &&
        item.kind !== 'transit' &&
        item.kind !== 'bell'
      ) {
        continue;
      }
      if (activeFixIds.includes(item.id)) continue;
      if (
        !isWithinInteractRange(
          player.x,
          player.y,
          item.x,
          item.y,
          CHHATRA_LEAGUE_CONFIG.OBRODH_RADIUS_PX,
        )
      ) {
        continue;
      }
      const d2 = (player.x - item.x) ** 2 + (player.y - item.y) ** 2;
      if (d2 < bestInterDistSq) {
        bestInter = item;
        bestInterDistSq = d2;
      }
    }

    const rallyActive =
      this.state.rallyZoneId !== '' && now < this.state.rallyEndsAt;

    if (bestInter) {
      sec.readyAt = now + CHHATRA_LEAGUE_CONFIG.OBRODH_COOLDOWN_MS;
      this.state.activeObrodhInteractableId = bestInter.id;
      this.state.obrodhExpiresAtMs = now + CHHATRA_LEAGUE_CONFIG.OBRODH_BARRICADE_MS;
      this.playerHeatUntil.set(
        client.sessionId,
        now + CHHATRA_LEAGUE_CONFIG.OBRODH_HEAT_MS,
      );
      this.spawnObrodhSlip(player.currentZone, bestInter.x, bestInter.y);
      this.sendKillCooldownSync(client.sessionId);
      this.sendToast(
        client,
        `Barricaded ${bestInter.label} for 14s!`,
        'success',
      );
      return;
    }

    // Priority 2: shove nearest alive non-Impostor (not hidden, not rally-protected)
    let closest: PlayerState | null = null;
    let closestDistSq = Infinity;
    this.state.players.forEach((other, sid) => {
      if (sid === client.sessionId || isGhost(other) || other.isDisconnected) return;
      if (other.hiddenInToiletId !== '') return;
      const otherRole = this.playerRoles.get(sid);
      if (!otherRole || isImpostorRole(otherRole)) return;
      if (rallyActive && other.currentZone === this.state.rallyZoneId) return;
      if (
        !isWithinInteractRange(
          player.x,
          player.y,
          other.x,
          other.y,
          CHHATRA_LEAGUE_CONFIG.OBRODH_RADIUS_PX,
        )
      ) {
        return;
      }
      const d2 = (player.x - other.x) ** 2 + (player.y - other.y) ** 2;
      if (d2 < closestDistSq) {
        closest = other;
        closestDistSq = d2;
      }
    });

    if (!closest) {
      this.sendToast(
        client,
        'Move near a station or rival player to launch Obrodh.',
        'warning',
      );
      return;
    }

    const victim = closest as PlayerState;
    sec.readyAt = now + CHHATRA_LEAGUE_CONFIG.OBRODH_COOLDOWN_MS;
    this.cancelPendingTransit(victim.sessionId, 'Interrupted by Street Obrodh!');
    victim.slowUntilMs = now + CHHATRA_LEAGUE_CONFIG.OBRODH_SHOVE_SLOW_MS;
    const stolen = Math.min(
      CHHATRA_LEAGUE_CONFIG.OBRODH_SHOVE_STEAL_TK,
      Math.max(0, victim.walletTk),
    );
    victim.walletTk = Math.max(0, victim.walletTk - stolen);
    player.walletTk += stolen;
    this.playerHeatUntil.set(
      client.sessionId,
      now + CHHATRA_LEAGUE_CONFIG.OBRODH_HEAT_MS,
    );
    this.spawnObrodhSlip(player.currentZone, victim.x, victim.y);
    this.sendKillCooldownSync(client.sessionId);
    this.sendToast(
      client,
      `Shoved ${victim.name}! Slowed 3.5s & took ৳${stolen}.`,
      'success',
    );
    const victimCl = this.clients.find((c) => c.sessionId === victim.sessionId);
    if (victimCl) {
      this.sendToast(
        victimCl,
        `Shoved by Obrodh mob! (-৳${stolen}, slowed 3.5s)`,
        'danger',
      );
    }
  }

  private spawnObrodhSlip(zoneId: ZoneId, x: number, y: number): void {
    this.slipCounter += 1;
    const slipId = `slip-${this.slipCounter}`;
    const slip = new ObrodhSlipState();
    slip.slipId = slipId;
    slip.zoneId = zoneId;
    slip.x = x;
    slip.y = y;
    slip.expiresAtMs = Date.now() + CHHATRA_LEAGUE_CONFIG.OBRODH_SLIP_DURATION_MS;
    slip.inspected = false;
    this.state.obrodhSlips.set(slipId, slip);
  }

  private handleInspectObrodhSlip(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') return;
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected) return;
    const role = this.playerRoles.get(client.sessionId);
    if (!role || !isCoalitionRole(role)) return;
    if (this.isCurfewFrozen(client, player)) return;

    const slipId = (payload as Partial<InspectObrodhSlipPayload> | null)?.slipId;
    if (typeof slipId !== 'string') return;
    const slip = this.state.obrodhSlips.get(slipId);
    if (!slip || slip.inspected || Date.now() >= slip.expiresAtMs) return;
    if (!isWithinInteractRange(player.x, player.y, slip.x, slip.y, 90)) return;

    slip.inspected = true;
    this.state.obrodhSlips.delete(slipId);

    const zoneLabel = getZoneMeta(slip.zoneId).label.split(' & ')[0];
    const item: StampedEvidenceItem = {
      id: slipId,
      code: 'SLIP',
      stampedBy: player.name,
      zoneId: slip.zoneId,
      summary: `Obrodh slip recovered in ${zoneLabel}`,
      suspectPool: [],
      capturedAt: Date.now(),
    };
    if (this.stampedEvidence.length >= CCTV_CONFIG.MAX_STAMPED_EVIDENCE) {
      this.stampedEvidence.shift();
    }
    this.stampedEvidence.push(item);
    this.broadcastEvidenceLog();
    this.broadcastToast(
      `📝 ${player.name} logged an Obrodh Slip from ${zoneLabel}!`,
      'info',
    );
  }

  private handleUseModiLeverage(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') return;
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected || player.isWatchingCctv || player.isWatchingRadar) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'pm_modi') return;
    if (this.isCurfewFrozen(client, player)) return;

    const mode = (payload as Partial<UseModiLeveragePayload> | null)?.mode;
    if (mode !== 'supply_squeeze' && mode !== 'grid_hold') return;

    const sec = this.impostorSecondaryState.get(client.sessionId);
    const now = Date.now();
    if (!sec || sec.usesLeft <= 0) {
      this.sendToast(client, 'No Diplomatic Leverage remaining.', 'warning');
      return;
    }
    if (now < sec.readyAt) {
      const waitSec = Math.ceil((sec.readyAt - now) / 1000);
      this.sendToast(client, `Leverage ready in ${waitSec}s.`, 'warning');
      return;
    }

    sec.usesLeft -= 1;
    sec.readyAt = now + PM_MODI_CONFIG.LEVERAGE_COOLDOWN_MS;
    this.sendKillCooldownSync(client.sessionId);

    if (mode === 'supply_squeeze') {
      this.state.inflation = Math.min(
        2.5,
        Number(
          (this.state.inflation + PM_MODI_CONFIG.SUPPLY_SQUEEZE_INFLATION_DELTA).toFixed(2),
        ),
      );
      this.broadcastBreakingNews(
        'DIPLOMATIC SUPPLY SQUEEZE: Onion & fuel imports stalled (+0.25x Inflation)!',
        'সীমান্তে পণ্য আটকে গেছে! বাজারে মূল্যবৃদ্ধি +0.25x!',
        'warning',
        PM_MODI_CONFIG.CHYRON_MS,
      );
    } else {
      this.descoPowerExact = Math.max(
        0,
        this.descoPowerExact + PM_MODI_CONFIG.GRID_HOLD_POWER_DELTA,
      );
      this.state.descoPower = Math.round(this.descoPowerExact);
      if (this.descoPowerExact <= 0) {
        this.closeCctvForAll('Cross-Border Grid Hold depleted DESCO Power');
        this.closeRadarForAll('Cross-Border Grid Hold depleted DESCO Power');
      }
      this.broadcastBreakingNews(
        'CROSS-BORDER GRID HOLD: Power import throttled (-30% DESCO Grid)!',
        'আন্তঃসীমান্ত বিদ্যুৎ সরবরাহ কমছে (-৩০% ডেসকো গ্রিড)!',
        'danger',
        PM_MODI_CONFIG.CHYRON_MS,
      );
    }
  }

  private handleSkimChada(client: Client): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'muscle') {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }

    const now = Date.now();
    const cooldowns = this.getCooldowns(client.sessionId);
    if (now < cooldowns.chadaReadyAt) {
      const waitSec = Math.ceil((cooldowns.chadaReadyAt - now) / 1000);
      this.sendToast(client, `Chada ready in ${waitSec}s.`, 'warning');
      return;
    }

    const booth = getInteractableById('bus_chada_booth');
    const rallyActive =
      this.state.rallyZoneId !== '' && now < this.state.rallyEndsAt;

    if (
      booth &&
      isWithinInteractRange(player.x, player.y, booth.x, booth.y, booth.radius)
    ) {
      if (
        rallyActive &&
        (player.currentZone === this.state.rallyZoneId ||
          booth.zoneId === this.state.rallyZoneId)
      ) {
        this.sendToast(
          client,
          'Blocked by an active Student Civic Rally in this zone!',
          'warning',
        );
        return;
      }
      const fuelBonus =
        this.state.activeBazaarEvent === 'fuel_hike'
          ? BAZAAR_CONFIG.FUEL_HIKE_MUSCLE_BONUS_TK
          : 0;
      const totalSkim = CHADA_REWARDS.BOOTH_SKIM + fuelBonus;
      player.walletTk += totalSkim;
      this.state.inflation = Math.min(2.5, Number((this.state.inflation + 0.08).toFixed(2)));
      this.adjustReturnPanic(5);
      cooldowns.chadaReadyAt = now + ACTION_COOLDOWNS_MS.CHADA;
      this.markCurfewHeat(client.sessionId);
      this.recordAuthenticTape(
        player,
        'chada_extortion',
        player.currentZone,
        'Chada toll demand intercepted at Bus Stand',
      );
      this.sendCooldownSync(client);
      this.sendToast(
        client,
        fuelBonus > 0
          ? `Skimmed ৳${totalSkim} (incl. +৳${fuelBonus} Fuel Hike bonus)!`
          : `Skimmed ৳${CHADA_REWARDS.BOOTH_SKIM} from Chada Booth!`,
        'warning',
      );
      this.checkAndHandleWin();
      return;
    }

    let closestTarget: PlayerState | null = null;
    let closestDistSq = Infinity;
    this.state.players.forEach((other, sid) => {
      if (sid === client.sessionId || isGhost(other) || other.hiddenInToiletId !== '') {
        return;
      }
      if (
        !isWithinInteractRange(
          player.x,
          player.y,
          other.x,
          other.y,
          CHADA_REWARDS.PLAYER_RANGE,
        )
      ) {
        return;
      }
      const dx = player.x - other.x;
      const dy = player.y - other.y;
      const distSq = dx * dx + dy * dy;
      if (distSq < closestDistSq) {
        closestTarget = other;
        closestDistSq = distSq;
      }
    });

    if (closestTarget) {
      const target = closestTarget as PlayerState;
      if (
        rallyActive &&
        (player.currentZone === this.state.rallyZoneId ||
          target.currentZone === this.state.rallyZoneId)
      ) {
        this.sendToast(
          client,
          'Blocked by an active Student Civic Rally in this zone!',
          'warning',
        );
        return;
      }
      const stolen = Math.min(
        CHADA_REWARDS.PLAYER_EXTORT,
        Math.max(0, target.walletTk),
      );
      target.walletTk = Math.max(0, target.walletTk - stolen);
      player.walletTk += stolen;
      cooldowns.chadaReadyAt = now + ACTION_COOLDOWNS_MS.CHADA;
      this.markCurfewHeat(client.sessionId);
      this.recordAuthenticTape(
        player,
        'chada_extortion',
        player.currentZone,
        'Street extortion voiceprint intercepted',
      );
      this.sendCooldownSync(client);
      this.sendToast(
        client,
        `Skimmed ৳${stolen} Chada from ${target.name}!`,
        'success',
      );
      const targetClient = this.clients.find(
        (c) => c.sessionId === target.sessionId,
      );
      if (targetClient) {
        this.sendToast(
          targetClient,
          'Someone just skimmed Chada from your pocket!',
          'danger',
        );
      }
      this.checkAndHandleWin();
      return;
    }

    this.sendToast(
      client,
      'Move near the Bus Stand Chada Booth or another player.',
      'warning',
    );
  }

  private startBoithok(
    callerId: string,
    callerName: string,
    reason: 'bell' | 'body',
    victimName?: string,
    zoneId?: ZoneId,
  ): void {
    const now = Date.now();
    this.closeCctvForAll('Gol-Table Boithok called');
    this.closeRadarForAll('Gol-Table Boithok called');
    this.clearAllBribeOffers('expired');
    this.clearAllTransitAndToilets();
    this.clearBodiesAndObrodh();
    this.activeTaskSessions.clear();
    this.activeSabotageSessions.clear();
    this.clearRooppurLatches();
    this.state.rallyZoneId = '';
    this.state.rallyEndsAt = 0;
    this.clearPatrolAndBazaarState();
    this.boithokVotes.clear();
    this.earlyLockInScheduled = false;
    this.clearAllInputs();
    this.state.players.forEach((p) => {
      p.hasVoted = false;
      p.slowUntilMs = 0;
      p.adrenalineUntilMs = 0;
      p.footprintTrailUntilMs = 0;
    });

    const discussionMs = this.state.discussionSec * 1000;
    const votingMs = this.state.votingSec * 1000;
    const votingOpenAt = now + discussionMs;
    const endsAt = votingOpenAt + votingMs;

    this.state.phase = 'boithok';
    this.state.meetingCallerId = callerId;
    this.state.meetingReason = reason;
    this.state.meetingVictimName = victimName ?? '';
    this.state.meetingZoneId = zoneId ?? '';
    this.state.meetingReporterName = callerName;
    this.state.votingOpenAt = votingOpenAt;
    this.state.phaseEndsAt = endsAt;

    const payload: BoithokStartedPayload = {
      callerId,
      callerName,
      reason,
      victimName,
      zoneId,
      votingOpenAt,
      endsAt,
    };
    this.broadcast(SERVER_MESSAGES.BOITHOK_STARTED, payload);
    this.broadcastEvidenceLog();

    if (this.boithokTimer) {
      this.boithokTimer.clear();
    }
    this.boithokTimer = this.clock.setTimeout(() => {
      this.boithokTimer = null;
      this.resolveBoithok();
    }, discussionMs + votingMs);

    console.log(
      `[WardRoom] Boithok (${reason}) called in ${this.state.roomCode} by ${callerName}`,
    );
  }

  private handleCallBoithok(client: Client): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || player.isDisconnected) {
      return;
    }
    if (isGhost(player)) {
      this.sendToast(client, 'OSD Ghosts cannot call a Boithok.', 'warning');
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }
    if (player.emergencyCallsLeft <= 0) {
      this.sendToast(client, 'No emergency Boithok calls remaining.', 'warning');
      return;
    }
    const now = Date.now();
    if (now < this.state.boithokReadyAt) {
      const waitSec = Math.ceil((this.state.boithokReadyAt - now) / 1000);
      this.sendToast(client, `Boithok bell ready in ${waitSec}s.`, 'warning');
      return;
    }
    if (this.state.activeSabotage !== '') {
      this.sendToast(
        client,
        'Fix active sabotage before ringing the Boithok bell!',
        'danger',
      );
      return;
    }
    if (this.isObrodhBlocked('boithok_bell')) {
      this.sendToast(
        client,
        '🚧 Boithok Bell blocked by Street Obrodh barricade!',
        'danger',
      );
      return;
    }
    const bell = getInteractableById('boithok_bell');
    if (
      !bell ||
      !isWithinInteractRange(player.x, player.y, bell.x, bell.y, bell.radius)
    ) {
      this.sendToast(
        client,
        'Go to the Secretariat Gol-Table Bell to call a Boithok!',
        'warning',
      );
      return;
    }

    player.emergencyCallsLeft -= 1;
    this.startBoithok(client.sessionId, player.name, 'bell');
  }

  private handleSendBoithokChat(client: Client, payload: unknown): void {
    if (this.state.phase !== 'boithok') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected) {
      return;
    }

    const now = Date.now();
    const lastAt = this.lastChatAt.get(client.sessionId) ?? 0;
    if (now - lastAt < BOITHOK_CONFIG.CHAT_RATE_LIMIT_MS) {
      return;
    }

    const candidate = payload as Partial<SendBoithokChatPayload> | null;
    if (typeof candidate?.text !== 'string') {
      return;
    }
    const text = candidate.text
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim()
      .slice(0, BOITHOK_CONFIG.CHAT_MAX_LENGTH);
    if (text.length === 0) {
      return;
    }

    this.lastChatAt.set(client.sessionId, now);
    this.chatCounter += 1;

    const message: BoithokChatMessage = {
      id: `chat-${this.chatCounter}`,
      senderId: player.sessionId,
      senderName: player.name,
      senderColor: player.color,
      text,
      isQuickChat: Boolean(candidate.isQuickChat),
      timestamp: now,
    };
    this.broadcast(SERVER_MESSAGES.BOITHOK_CHAT, message);
  }

  private handleCastVote(client: Client, payload: unknown): void {
    if (this.state.phase !== 'boithok') {
      return;
    }
    if (Date.now() < this.state.votingOpenAt) {
      this.sendToast(client, 'Discussion period active — voting opens soon.', 'info');
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || isGhost(player) || player.isDisconnected || player.hasVoted) {
      return;
    }

    const target = (payload as Partial<CastVotePayload> | null)?.target;
    if (typeof target !== 'string') {
      return;
    }
    if (target !== 'skip') {
      const targetPlayer = this.state.players.get(target);
      if (!targetPlayer || isGhost(targetPlayer)) {
        return;
      }
    }

    this.boithokVotes.set(client.sessionId, target);
    player.hasVoted = true;

    this.checkAllAliveVoted();
  }

  private checkAllAliveVoted(): void {
    if (this.state.phase !== 'boithok' || this.earlyLockInScheduled) {
      return;
    }
    let aliveCount = 0;
    let votedCount = 0;
    this.state.players.forEach((p) => {
      // Bug Fix #1: exclude disconnected players so they don't stall Boithok lock-in
      if (isAlive(p) && !p.isDisconnected) {
        aliveCount += 1;
        if (p.hasVoted) {
          votedCount += 1;
        }
      }
    });

    if (aliveCount > 0 && votedCount >= aliveCount) {
      this.earlyLockInScheduled = true;
      if (this.boithokTimer) {
        this.boithokTimer.clear();
      }
      this.boithokTimer = this.clock.setTimeout(() => {
        this.boithokTimer = null;
        this.resolveBoithok();
      }, BOITHOK_CONFIG.EARLY_LOCKIN_DELAY_MS);
    }
  }

  private resolveBoithok(): void {
    if (this.state.phase !== 'boithok') {
      return;
    }
    if (this.boithokTimer) {
      this.boithokTimer.clear();
      this.boithokTimer = null;
    }
    this.earlyLockInScheduled = false;

    const aliveIds: string[] = [];
    this.state.players.forEach((p, sid) => {
      if (isAlive(p)) {
        aliveIds.push(sid);
      }
    });

    const result = tallyBoithokVotes(this.boithokVotes, aliveIds);
    const panicBefore = this.state.returnPanic;
    let qualityArrestTriggered = false;
    let wasImpostor: boolean | undefined;
    let targetName: string | undefined;
    let targetColor: string | undefined;
    let targetHat: HatId | undefined;

    if (result.outcome === 'detained' && result.targetSessionId) {
      const targetPlayer = this.state.players.get(result.targetSessionId);
      if (targetPlayer) {
        targetPlayer.isDetained = true;
        targetName = targetPlayer.name;
        targetColor = targetPlayer.color;
        targetHat = targetPlayer.hat;
        const role = this.playerRoles.get(result.targetSessionId);
        wasImpostor = role ? isImpostorRole(role) : false;

        if (role && isCoalitionRole(role)) {
          this.adjustReturnPanic(BOITHOK_CONFIG.QUALITY_ARREST_PANIC_PENALTY);
          qualityArrestTriggered = true;
        }
      }
    }

    let remainingImpostors = 0;
    this.state.players.forEach((p, sid) => {
      const r = this.playerRoles.get(sid);
      if (isAlive(p) && r && isImpostorRole(r)) {
        remainingImpostors += 1;
      }
    });

    this.state.phase = 'ejection';
    this.state.phaseEndsAt = Date.now() + BOITHOK_CONFIG.EJECTION_MS;

    const payload: EjectionResultPayload = {
      outcome: result.outcome,
      targetSessionId: result.targetSessionId,
      targetName,
      targetColor,
      targetHat,
      wasImpostor,
      remainingImpostors,
      qualityArrestTriggered,
      panicBefore,
      panicAfter: this.state.returnPanic,
      tally: result.tally,
    };
    this.lastEjectionResult = payload;
    this.broadcast(SERVER_MESSAGES.EJECTION_RESULT, payload);

    if (this.ejectionTimer) {
      this.ejectionTimer.clear();
    }
    this.ejectionTimer = this.clock.setTimeout(() => {
      this.ejectionTimer = null;
      if (this.state.phase !== 'ejection') {
        return;
      }
      this.checkAndHandleWin();
      if (this.state.phase !== 'ejection') {
        return;
      }

      // Return to street phase
      const now = Date.now();
      const scaling = getKillScaling(this.matchPlayerCount);
      this.lastEjectionResult = null;
      this.boithokVotes.clear();
      this.state.meetingCallerId = '';
      this.state.meetingReason = '';
      this.state.meetingVictimName = '';
      this.state.meetingZoneId = '';
      this.state.meetingReporterName = '';
      this.state.votingOpenAt = 0;
      this.state.boithokReadyAt = now + BOITHOK_CONFIG.CALL_COOLDOWN_MS;
      this.state.phaseEndsAt = 0;
      this.nextRumorAt = now + CCTV_CONFIG.RUMOR_INTERVAL_MS;
      this.nextBazaarEventAt = now + BAZAAR_CONFIG.INTERVAL_MS;
      this.clearAllInputs();

      this.state.players.forEach((p) => {
        p.hasVoted = false;
        const spawn = this.pickSafeShahbaghSpawn();
        p.x = spawn.x;
        p.y = spawn.y;
        p.currentZone = getZoneAtPosition(spawn.x, spawn.y);
      });

      this.playerRoles.forEach((role, sid) => {
        if (isImpostorRole(role)) {
          this.playerKillReadyAt.set(sid, now + scaling.postBoithokLockMs);
          this.toiletPausedKillRemainingMs.delete(sid);
          this.sendKillCooldownSync(sid);
        }
      });

      this.state.phase = 'street';
    }, BOITHOK_CONFIG.EJECTION_MS);

    console.log(
      `[WardRoom] Boithok resolved in ${this.state.roomCode}: outcome=${result.outcome} target=${targetName ?? 'none'} qualityArrest=${qualityArrestTriggered}`,
    );
  }

  private async handlePlayAgain(client: Client): Promise<void> {
    const sender = this.state.players.get(client.sessionId);
    if (!sender || !sender.isHost) {
      client.send(SERVER_MESSAGES.MATCH_ERROR, {
        message: 'Only the host can return the room to lobby.',
      });
      return;
    }
    if (this.state.phase !== 'ended') {
      return;
    }

    this.clearAllTimers();
    this.clearAllInputs();
    this.clearAllTransitAndToilets();
    this.playerRoles.clear();
    this.matchRoster.clear();
    this.playerTasks.clear();
    this.playerTaskSteps.clear();
    this.completedTasks.clear();
    this.activeTaskSessions.clear();
    this.activeSabotageSessions.clear();
    this.clearRooppurLatches();
    this.state.transitLogs.clear();
    this.state.shahbaghMurals.clear();
    this.transitLogCounter = 0;
    this.playerCooldowns.clear();
    this.playerKillReadyAt.clear();
    this.toiletPausedKillRemainingMs.clear();
    this.impostorSecondaryState.clear();
    this.boithokVotes.clear();
    this.lastChatAt.clear();
    this.lastEjectionResult = null;
    this.lastMatchEnded = null;
    this.resetMeters();

    this.state.players.forEach((player) => {
      const spawn = this.pickSafeShahbaghSpawn();
      player.x = spawn.x;
      player.y = spawn.y;
      player.facingLeft = false;
      player.currentZone = getZoneAtPosition(spawn.x, spawn.y);
      player.walletTk = 500;
      player.isDetained = false;
      player.isKilled = false;
      player.hasVoted = false;
      player.emergencyCallsLeft = BOITHOK_CONFIG.MAX_CALLS_PER_PLAYER;
      player.isDisconnected = false;
      player.isWatchingCctv = false;
      player.isWatchingRadar = false;
      player.slowUntilMs = 0;
      player.adrenalineUntilMs = 0;
      player.footprintTrailUntilMs = 0;
    });

    this.interceptedTapes = [];
    this.stampedEvidence = [];
    this.tapeCounter = 0;
    this.nextRumorAt = 0;
    this.clearAllBribeOffers();
    this.modiFunds.clear();
    this.modiBribeReadyAt.clear();
    this.modiFastTrackUsesLeft.clear();
    this.roleAbilityState.clear();

    this.state.phase = 'lobby';
    await this.unlock();
    console.log(`[WardRoom] Returned ${this.state.roomCode} to lobby`);
  }

  private checkAndHandleWin(): void {
    const activePlayers: Array<{
      role: RoleId;
      isDetained: boolean;
      isKilled: boolean;
      walletTk: number;
    }> = [];

    this.state.players.forEach((player, sessionId) => {
      const role = this.playerRoles.get(sessionId);
      if (!role) {
        return;
      }
      activePlayers.push({
        role,
        isDetained: player.isDetained,
        isKilled: player.isKilled,
        walletTk: player.walletTk,
      });
    });

    const result = evaluateWinCondition({
      phase: this.state.phase,
      civicStability: this.state.civicStability,
      returnPanic: this.state.returnPanic,
      players: activePlayers,
      muscleWinTargetTk: this.state.muscleWinTargetTk,
    });

    if (result) {
      this.endMatch(result.winnerFaction, result.winReason);
    }
  }

  private endMatch(winnerFaction: FactionId, winReason: WinReason): void {
    this.clearAllTimers();
    this.clearAllInputs();
    this.closeCctvForAll('Match ended');
    this.closeRadarForAll('Match ended');
    this.clearAllBribeOffers('expired');
    this.clearAllTransitAndToilets();
    this.clearBodiesAndObrodh();
    this.activeTaskSessions.clear();
    this.activeSabotageSessions.clear();
    this.clearRooppurLatches();
    this.state.rallyZoneId = '';
    this.state.rallyEndsAt = 0;
    this.clearPatrolAndBazaarState();

    this.state.players.forEach((player, sessionId) => {
      const existing = this.matchRoster.get(sessionId);
      if (existing) {
        existing.walletTk = player.walletTk;
        existing.isDetained = player.isDetained;
        existing.isKilled = player.isKilled;
      }
    });

    this.state.phase = 'ended';
    this.state.phaseEndsAt = 0;
    this.state.activeSabotage = '';
    this.state.sabotageEndsAt = 0;
    this.state.meetingCallerId = '';
    this.state.votingOpenAt = 0;
    this.state.winnerFaction = winnerFaction;
    this.state.winReason = winReason;

    const payload: MatchEndedPayload = {
      winnerFaction,
      winReason,
      preset: this.state.preset,
      players: Array.from(this.matchRoster.values()),
      stats: {
        civicStability: this.state.civicStability,
        returnPanic: this.state.returnPanic,
        inflation: this.state.inflation,
      },
    };

    this.lastMatchEnded = payload;
    this.broadcast(SERVER_MESSAGES.MATCH_ENDED, payload);
    console.log(
      `[WardRoom] Match ended in ${this.state.roomCode}: winner=${winnerFaction} reason=${winReason}`,
    );
  }

  private stepSimulation(deltaTime: number) {
    if (this.state.phase !== 'lobby' && this.state.phase !== 'street') {
      return;
    }

    if (this.state.phase === 'street') {
      const now = Date.now();
      const dtSec = Math.min(0.25, Math.max(0, deltaTime / 1000));

      // Clear expired curfew holds, slows, adrenaline, footprints, obrodh barricade & slips
      this.state.players.forEach((p) => {
        if (p.curfewFrozenUntil > 0 && now >= p.curfewFrozenUntil) {
          p.curfewFrozenUntil = 0;
        }
        if (p.slowUntilMs > 0 && now >= p.slowUntilMs) {
          p.slowUntilMs = 0;
        }
        if (p.adrenalineUntilMs > 0 && now >= p.adrenalineUntilMs) {
          p.adrenalineUntilMs = 0;
        }
        if (p.footprintTrailUntilMs > 0 && now >= p.footprintTrailUntilMs) {
          p.footprintTrailUntilMs = 0;
        }
      });

      if (
        this.state.activeObrodhInteractableId !== '' &&
        now >= this.state.obrodhExpiresAtMs
      ) {
        this.state.activeObrodhInteractableId = '';
        this.state.obrodhExpiresAtMs = 0;
      }
      const expiredSlips: string[] = [];
      this.state.obrodhSlips.forEach((slip, sid) => {
        if (slip.inspected || now >= slip.expiresAtMs) {
          expiredSlips.push(sid);
        }
      });
      for (const sid of expiredSlips) {
        this.state.obrodhSlips.delete(sid);
      }

      const blackoutActive = this.state.activeSabotage === 'desco_blackout';
      this.descoPowerExact = stepDescoPower(
        this.descoPowerExact,
        this.state.cctvViewerCount,
        blackoutActive,
        dtSec,
        this.state.radarViewerCount,
      );
      this.state.descoPower = Math.round(this.descoPowerExact);

      if (
        !blackoutActive &&
        this.descoPowerExact <= 0 &&
        (this.state.cctvViewerCount > 0 || this.state.radarViewerCount > 0)
      ) {
        this.state.players.forEach((p, sid) => {
          if (p.isWatchingCctv || p.isWatchingRadar) {
            const c = this.clients.find((cl) => cl.sessionId === sid);
            if (c) {
              this.sendToast(
                c,
                'DESCO Grid depleted! Surveillance offline.',
                'danger',
              );
            }
          }
        });
        this.closeCctvForAll('DESCO Grid depleted');
        this.closeRadarForAll('DESCO Grid depleted');
      }

      if (
        this.state.radarViewerCount > 0 &&
        now - this.lastRadarBroadcastAt >= CCTV_CONFIG.RADAR_SNAPSHOT_INTERVAL_MS
      ) {
        this.lastRadarBroadcastAt = now;
        this.pushRadarSnapshots(now);
      }

      // Expire Rooppur console latches after 8s
      if (this.state.rooppurLeftLatchUntilMs > 0 && now >= this.state.rooppurLeftLatchUntilMs) {
        this.rooppurLeftLatchedBy = '';
        this.state.rooppurLeftLatchUntilMs = 0;
      }
      if (this.state.rooppurRightLatchUntilMs > 0 && now >= this.state.rooppurRightLatchUntilMs) {
        this.rooppurRightLatchedBy = '';
        this.state.rooppurRightLatchUntilMs = 0;
      }

      if (this.nextRumorAt > 0 && now >= this.nextRumorAt) {
        this.nextRumorAt = now + CCTV_CONFIG.RUMOR_INTERVAL_MS;
        if (this.interceptedTapes.length < CCTV_CONFIG.MAX_INTERCEPTED_TAPES) {
          this.recordDeepfakeRumorTape();
        }
      }

      if (
        this.state.rallyZoneId !== '' &&
        this.state.rallyEndsAt > 0 &&
        now >= this.state.rallyEndsAt
      ) {
        this.state.rallyZoneId = '';
        this.state.rallyEndsAt = 0;
      } else if (this.state.rallyZoneId !== '') {
        // Keep Curfew Heat cleared for players inside an active Student Rally zone
        this.state.players.forEach((p, sid) => {
          if (p.currentZone === this.state.rallyZoneId) {
            this.playerHeatUntil.delete(sid);
          }
        });
      }

      // Passive Panic creep when inflation stays >= 1.75x
      const driftPerSec = getInflationPanicDriftPerSec(this.state.inflation);
      if (driftPerSec > 0) {
        this.adjustReturnPanic(driftPerSec * dtSec);
        this.checkAndHandleWin();
        if (this.state.phase !== 'street') {
          return;
        }
      }

      // Dynamic Bazaar Inflation Events
      if (this.state.activeBazaarEvent === '') {
        if (
          this.state.bazaarEventsEnabled &&
          this.nextBazaarEventAt > 0 &&
          now >= this.nextBazaarEventAt
        ) {
          const candidates = ALL_BAZAAR_EVENTS.filter(
            (k) => k !== this.lastBazaarEventKind,
          );
          const pick =
            candidates[Math.floor(Math.random() * candidates.length)] ??
            ALL_BAZAAR_EVENTS[0];
          const meta = BAZAAR_EVENTS[pick];
          this.lastBazaarEventKind = pick;
          this.state.activeBazaarEvent = pick;
          this.state.bazaarEventEndsAt = now + BAZAAR_CONFIG.DURATION_MS;
          if (meta.initialInflationDelta !== 0) {
            this.state.inflation = Math.min(
              2.5,
              Math.max(
                1.0,
                Number((this.state.inflation + meta.initialInflationDelta).toFixed(2)),
              ),
            );
          }
          this.broadcastBazaarEventSync();
          const zoneLabel = getZoneMeta(meta.zoneId).label.split(' & ')[0];
          this.broadcastToast(
            `🛒 ${meta.label} (${zoneLabel}) — ${meta.actionLabel}!`,
            pick === 'tcb_subsidy_drop' ? 'success' : 'warning',
          );
        }
      } else if (now >= this.state.bazaarEventEndsAt) {
        const meta = BAZAAR_EVENTS[this.state.activeBazaarEvent];
        this.state.activeBazaarEvent = '';
        this.state.bazaarEventEndsAt = 0;
        this.nextBazaarEventAt = now + BAZAAR_CONFIG.INTERVAL_MS;
        this.broadcastBazaarEventSync();
        if (meta.expirePanicDelta > 0) {
          this.adjustReturnPanic(meta.expirePanicDelta);
          this.broadcastToast(
            `⚠️ ${meta.label} went unresolved (+${meta.expirePanicDelta}% Return Panic)!`,
            'danger',
          );
          this.checkAndHandleWin();
          if (this.state.phase !== 'street') {
            return;
          }
        }
      }

      // AI Army Patrol Jeep deployment, movement, and curfew sweep
      const deployThreshold = this.state.patrolDeployPanic;
      const withdrawThreshold = Math.max(20, deployThreshold - 10);
      const shouldDeploy =
        this.state.returnPanic >= deployThreshold ||
        this.state.activeSabotage === 'bus_arson';
      const shouldWithdraw =
        this.state.returnPanic < withdrawThreshold &&
        this.state.activeSabotage !== 'bus_arson';

      if (!this.state.patrolActive && shouldDeploy) {
        this.state.patrolActive = true;
        this.state.patrolX = PATROL_WAYPOINTS[0].x;
        this.state.patrolY = PATROL_WAYPOINTS[0].y;
        this.state.patrolFacingLeft = false;
        this.patrolTargetIdx = 1;
        this.broadcastToast(
          '🚔 CURFEW ALERT: Army Patrol Jeep deployed to Dhaka Ward 10!',
          'warning',
        );
      } else if (this.state.patrolActive && shouldWithdraw) {
        this.state.patrolActive = false;
        this.broadcastToast(
          '🚔 Return Panic eased — Army Patrol standing down.',
          'info',
        );
      }

      if (this.state.patrolActive) {
        const step = stepPatrolAlongWaypoints(
          this.state.patrolX,
          this.state.patrolY,
          this.patrolTargetIdx,
          PATROL_WAYPOINTS,
          PATROL_CONFIG.SPEED,
          dtSec,
          this.state.patrolFacingLeft,
        );
        this.state.patrolX = step.x;
        this.state.patrolY = step.y;
        this.patrolTargetIdx = step.targetIdx;
        this.state.patrolFacingLeft = step.facingLeft;

        this.state.players.forEach((p, sid) => {
          if (p.isDisconnected || p.hiddenInToiletId !== '') {
            return;
          }
          const dist = Math.hypot(p.x - this.state.patrolX, p.y - this.state.patrolY);
          const hasHeat = (this.playerHeatUntil.get(sid) ?? 0) > now;
          const hasImmunity = (this.patrolImmunityUntil.get(sid) ?? 0) > now;
          if (
            shouldTriggerCurfewHold({
              dist,
              sweepRadius: PATROL_CONFIG.SWEEP_RADIUS,
              hasHeat,
              isDetained: isGhost(p),
              isFrozen: p.curfewFrozenUntil > now,
              hasImmunity,
            })
          ) {
            const releasedAt = now + PATROL_CONFIG.HOLD_DURATION_MS;
            p.curfewFrozenUntil = releasedAt;
            this.activeTaskSessions.delete(sid);
            this.patrolImmunityUntil.set(
              sid,
              releasedAt + PATROL_CONFIG.IMMUNITY_AFTER_RELEASE_MS,
            );
            this.inputMap.set(sid, { dx: 0, dy: 0 });
            if (p.isWatchingCctv) {
              p.isWatchingCctv = false;
              this.recountCctvViewers();
              const cl = this.clients.find((c) => c.sessionId === sid);
              cl?.send(SERVER_MESSAGES.CCTV_STATE, {
                isOpen: false,
                reason: 'Stopped by Army Patrol',
              });
            }
            if (p.isWatchingRadar) {
              p.isWatchingRadar = false;
              this.recountRadarViewers();
              const cl = this.clients.find((c) => c.sessionId === sid);
              cl?.send(SERVER_MESSAGES.RADAR_STATE, {
                isOpen: false,
                reason: 'Stopped by Army Patrol',
              });
            }
            this.activeSabotageSessions.delete(sid);
            const stoppedPayload: CurfewStoppedPayload = {
              sessionId: sid,
              playerName: p.name,
              zoneId: p.currentZone,
              releasedAt,
            };
            this.broadcast(SERVER_MESSAGES.CURFEW_STOPPED, stoppedPayload);
            const zoneLabel = getZoneMeta(p.currentZone).label.split(' & ')[0];
            this.broadcastToast(
              `🚔 CHECKPOINT HOLD: Army Patrol stopped ${p.name} for suspicious activity in ${zoneLabel}!`,
              'danger',
            );
          }
        });
      }
    }

    if (
      this.state.phase === 'street' &&
      this.state.activeSabotage === 'bus_arson' &&
      this.state.sabotageEndsAt > 0 &&
      Date.now() >= this.state.sabotageEndsAt
    ) {
      this.adjustReturnPanic(SABOTAGE_DEFINITIONS.bus_arson.expirePanicDelta);
      this.state.activeSabotage = '';
      this.state.sabotageEndsAt = 0;
      this.activeSabotageSessions.clear();
      this.state.sabotageGraceUntilMs =
        Date.now() + KILL_CONFIG.POST_SABOTAGE_GRACE_MS;
      this.broadcastToast(
        '🔥 Bus Arson exploded! Return Panic +30%!',
        'danger',
      );
      this.checkAndHandleWin();
      if (this.state.phase !== 'street') {
        return;
      }
    }

    if (
      this.state.phase === 'street' &&
      this.state.activeSabotage === 'rooppur_grid_trip' &&
      this.state.sabotageEndsAt > 0 &&
      Date.now() >= this.state.sabotageEndsAt
    ) {
      this.adjustReturnPanic(SABOTAGE_DEFINITIONS.rooppur_grid_trip.expirePanicDelta);
      this.descoPowerExact = 0;
      this.state.descoPower = 0;
      this.state.activeSabotage = '';
      this.state.sabotageEndsAt = 0;
      this.activeSabotageSessions.clear();
      this.clearRooppurLatches();
      this.state.sabotageGraceUntilMs =
        Date.now() + KILL_CONFIG.POST_SABOTAGE_GRACE_MS;
      this.closeCctvForAll('Rooppur Grid Trip meltdown');
      this.closeRadarForAll('Rooppur Grid Trip meltdown');
      this.broadcastToast(
        '☢️ Rooppur Grid Trip meltdown! Return Panic +35% & DESCO Power 0%!',
        'danger',
      );
      this.checkAndHandleWin();
      if (this.state.phase !== 'street') {
        return;
      }
    }

    const simNow = Date.now();
    this.state.players.forEach((player, sessionId) => {
      if (
        player.isDisconnected ||
        player.isWatchingCctv ||
        player.isWatchingRadar ||
        player.hiddenInToiletId !== '' ||
        player.curfewFrozenUntil > simNow
      ) {
        return;
      }
      const input = this.inputMap.get(sessionId);
      if (!input || (input.dx === 0 && input.dy === 0)) {
        return;
      }

      const role = this.playerRoles.get(sessionId);
      const isAdrenaline =
        this.state.phase === 'street' &&
        role === 'chhatra_league' &&
        (player.adrenalineUntilMs > simNow || this.state.activeSabotage !== '');
      const isSlowed =
        this.state.phase === 'street' && player.slowUntilMs > simNow;
      const isFlooded =
        this.state.phase === 'street' &&
        this.state.activeSabotage === 'wasa_flood' &&
        isFloodedZone(player.currentZone);
      const effectiveSpeed = getEffectivePlayerSpeed(
        PLAYER_CONFIG.SPEED,
        this.state.activeBazaarEvent,
        { isAdrenaline, isSlowed, isFlooded },
      );

      // OSD Ghosts pass through interior walls & obstacles while staying clamped to MAP_BOUNDS
      const walls =
        this.state.phase === 'street' && isGhost(player)
          ? []
          : COLLISION_RECTS;
      const next = stepPlayerPosition(
        player.x,
        player.y,
        input,
        deltaTime,
        walls,
        effectiveSpeed,
      );
      player.x = next.x;
      player.y = next.y;
      player.currentZone = getZoneAtPosition(next.x, next.y);

      if (
        this.state.phase === 'street' &&
        this.state.activeSabotage === 'wasa_flood' &&
        isFloodedZone(player.currentZone) &&
        isAlive(player)
      ) {
        player.footprintTrailUntilMs = Math.max(
          player.footprintTrailUntilMs,
          simNow + SABOTAGE_CONFIG.WASA_FLOOD_FOOTPRINT_MS,
        );
      }

      if (input.dx !== 0) {
        player.facingLeft = input.dx < 0;
      }
    });

    // Cancel any Fast Transit boarding cast if player walks >28px, gets detained/killed/frozen, or blackout hits MRT-6
    const boardingCheckIds = Array.from(this.pendingTransit.keys());
    for (const sid of boardingCheckIds) {
      const pending = this.pendingTransit.get(sid);
      const p = this.state.players.get(sid);
      if (!pending || !p) continue;
      if (isGhost(p) || p.isDisconnected || p.hiddenInToiletId !== '' || p.curfewFrozenUntil > simNow) {
        this.cancelPendingTransit(sid, 'Boarding canceled.');
      } else if (
        pending.network === 'mrt6' &&
        this.state.activeSabotage === 'desco_blackout'
      ) {
        this.cancelPendingTransit(sid, '⚡ MRT-6 halted by DESCO Blackout!');
      } else if (
        hasExceededBoardingMoveLimit(pending.originX, pending.originY, p.x, p.y)
      ) {
        this.cancelPendingTransit(sid, 'Boarding canceled (moved too far).');
      }
    }
  }

  private buildMatchRevealRoster(): Array<{
    sessionId: string;
    name: string;
    color: string;
    hatId?: string;
    role: RoleId;
  }> {
    const list: Array<{
      sessionId: string;
      name: string;
      color: string;
      hatId?: string;
      role: RoleId;
    }> = [];
    this.playerRoles.forEach((role, sid) => {
      const p = this.state.players.get(sid);
      const rosterEntry = this.matchRoster.get(sid);
      const name = p?.name ?? rosterEntry?.name;
      if (!name) return;
      list.push({
        sessionId: sid,
        name,
        color: p?.color ?? rosterEntry?.color ?? BEAN_COLORS[0],
        hatId: p?.hat ?? rosterEntry?.hat ?? 'none',
        role,
      });
    });
    return list;
  }

  private resyncPrivateState(client: Client): void {
    const phase = this.state.phase;
    if (
      phase === 'role_reveal' ||
      phase === 'street' ||
      phase === 'boithok' ||
      phase === 'ejection'
    ) {
      const role = this.playerRoles.get(client.sessionId);
      if (role) {
        let impostorCount = 0;
        let muscleCount = 0;
        const undergroundEntries: Array<{ sessionId: string; name: string }> = [];

        this.playerRoles.forEach((r, sid) => {
          if (isImpostorRole(r)) {
            impostorCount += 1;
            const pName =
              this.state.players.get(sid)?.name ??
              this.matchRoster.get(sid)?.name ??
              'Ward Member';
            undergroundEntries.push({ sessionId: sid, name: pName });
          } else if (r === 'muscle') {
            muscleCount += 1;
          }
        });

        const payload: RoleAssignedPayload = {
          role,
          teammates: isImpostorRole(role)
            ? undergroundEntries.filter((e) => e.sessionId !== client.sessionId)
            : [],
          impostorCount,
          muscleCount,
        };
        client.send(SERVER_MESSAGES.ROLE_ASSIGNED, payload);
        if (phase === 'role_reveal') {
          client.send(
            SERVER_MESSAGES.ROLE_REVEAL_PAYLOAD,
            buildRoleRevealPayload(
              client.sessionId,
              this.buildMatchRevealRoster(),
              ROLE_REVEAL_DURATION_MS,
            ),
          );
        }
      }

      this.sendTaskSync(client);
      this.sendCooldownSync(client);
      this.sendKillCooldownSync(client.sessionId);
      this.sendEvidenceLogToClient(client);
      this.sendAudioTapesToClient(client);
      this.sendModiStateSync(client.sessionId);
      this.sendAbilitySync(client.sessionId);
      this.sendBazaarEventSyncToClient(client);
      this.sendTransitState(client.sessionId);
      for (const offer of this.activeBribeOffers.values()) {
        if (offer.targetSessionId === client.sessionId && Date.now() < offer.expiresAt) {
          const offerPayload: BkashOfferReceivedPayload = {
            offerId: offer.offerId,
            amountTk: offer.amountTk,
            expiresAt: offer.expiresAt,
          };
          client.send(SERVER_MESSAGES.BKASH_OFFER_RECEIVED, offerPayload);
        }
      }
      const closeCctv: CctvStatePayload = { isOpen: false };
      client.send(SERVER_MESSAGES.CCTV_STATE, closeCctv);
    }

    if (phase === 'boithok') {
      const callerName =
        this.state.players.get(this.state.meetingCallerId)?.name ??
        this.matchRoster.get(this.state.meetingCallerId)?.name ??
        'Ward Member';
      const payload: BoithokStartedPayload = {
        callerId: this.state.meetingCallerId,
        callerName,
        reason: this.state.meetingReason === 'body' ? 'body' : 'bell',
        victimName: this.state.meetingVictimName || undefined,
        zoneId: this.state.meetingZoneId || undefined,
        votingOpenAt: this.state.votingOpenAt,
        endsAt: this.state.phaseEndsAt,
      };
      client.send(SERVER_MESSAGES.BOITHOK_STARTED, payload);
    } else if (phase === 'ejection' && this.lastEjectionResult) {
      client.send(SERVER_MESSAGES.EJECTION_RESULT, this.lastEjectionResult);
    } else if (phase === 'ended' && this.lastMatchEnded) {
      client.send(SERVER_MESSAGES.MATCH_ENDED, this.lastMatchEnded);
    }
  }

  private removePlayerPermanently(sessionId: string, code?: number): void {
    const leaving = this.state.players.get(sessionId);
    if (!leaving) {
      return;
    }

    const wasHost = leaving.isHost === true;
    const leavingRole = this.playerRoles.get(sessionId);

    const rosterEntry = this.matchRoster.get(sessionId);
    if (rosterEntry) {
      rosterEntry.walletTk = leaving.walletTk;
      rosterEntry.isDetained = true;
    }

    this.state.players.delete(sessionId);
    this.inputMap.delete(sessionId);
    this.playerRoles.delete(sessionId);
    this.playerTasks.delete(sessionId);
    this.playerTaskSteps.delete(sessionId);
    this.completedTasks.delete(sessionId);
    this.activeTaskSessions.delete(sessionId);
    this.activeSabotageSessions.delete(sessionId);
    if (this.rooppurLeftLatchedBy === sessionId) {
      this.rooppurLeftLatchedBy = '';
      this.state.rooppurLeftLatchUntilMs = 0;
    }
    if (this.rooppurRightLatchedBy === sessionId) {
      this.rooppurRightLatchedBy = '';
      this.state.rooppurRightLatchUntilMs = 0;
    }
    this.playerCooldowns.delete(sessionId);
    this.playerKillReadyAt.delete(sessionId);
    this.toiletPausedKillRemainingMs.delete(sessionId);
    this.impostorSecondaryState.delete(sessionId);
    this.boithokVotes.delete(sessionId);
    this.lastChatAt.delete(sessionId);
    this.modiFunds.delete(sessionId);
    this.modiBribeReadyAt.delete(sessionId);
    this.modiFastTrackUsesLeft.delete(sessionId);
    this.roleAbilityState.delete(sessionId);
    this.playerHeatUntil.delete(sessionId);
    this.patrolImmunityUntil.delete(sessionId);
    this.cancelPendingTransit(sessionId);
    this.ejectFromToilet(sessionId, false);
    this.transitReadyAt.delete(sessionId);
    this.toiletReadyAt.delete(sessionId);

    // Clean up any pending bribe offers involving the leaving player
    const offersToCancel: InternalBribeOffer[] = [];
    this.activeBribeOffers.forEach((offer) => {
      if (offer.senderSessionId === sessionId || offer.targetSessionId === sessionId) {
        offersToCancel.push(offer);
      }
    });
    for (const offer of offersToCancel) {
      if (offer.timer) {
        offer.timer.clear();
        offer.timer = null;
      }
      this.activeBribeOffers.delete(offer.offerId);
      if (offer.targetSessionId !== sessionId) {
        const targetClient = this.clients.find(
          (c) => c.sessionId === offer.targetSessionId,
        );
        targetClient?.send(SERVER_MESSAGES.BKASH_OFFER_CLOSED, {
          offerId: offer.offerId,
          outcome: 'expired',
        });
      }
      if (offer.senderSessionId !== sessionId) {
        this.sendModiStateSync(offer.senderSessionId);
      }
    }

    this.recountCctvViewers();
    this.recountRadarViewers();

    if (wasHost && this.state.players.size > 0) {
      let nextHost: PlayerState | undefined;
      for (const candidate of this.state.players.values()) {
        if (!candidate.isDisconnected) {
          nextHost = candidate;
          break;
        }
      }
      if (!nextHost) {
        nextHost = this.state.players.values().next().value;
      }
      if (nextHost) {
        nextHost.isHost = true;
      }
    }

    if (
      this.state.phase === 'street' ||
      this.state.phase === 'role_reveal' ||
      this.state.phase === 'boithok' ||
      this.state.phase === 'ejection'
    ) {
      if (leavingRole && isCoalitionRole(leavingRole)) {
        this.recalculateCivicStability();
      }
      this.checkAndHandleWin();
      if (this.state.phase === 'boithok') {
        this.checkAllAliveVoted();
      }
    }

    console.log(
      `[WardRoom] Left ${this.state.roomCode}: ${sessionId} (code=${code ?? 'unknown'})`,
    );
  }

  override async onLeave(client: Client, code?: number) {
    const consented = code === CloseCode.CONSENTED;
    const leaving = this.state.players.get(client.sessionId);

    if (!consented && !this.isDisposing && leaving) {
      leaving.isDisconnected = true;
      leaving.isWatchingCctv = false;
      leaving.isWatchingRadar = false;
      this.activeTaskSessions.delete(client.sessionId);
      this.activeSabotageSessions.delete(client.sessionId);
      this.cancelPendingTransit(client.sessionId);
      this.ejectFromToilet(client.sessionId, false);
      this.recountCctvViewers();
      this.recountRadarViewers();
      this.inputMap.set(client.sessionId, { dx: 0, dy: 0 });
      console.log(
        `[WardRoom] Disconnected ${this.state.roomCode}: ${client.sessionId} (code=${code ?? 'unknown'}), awaiting reconnect for ${RECONNECT_CONFIG.GRACE_SECONDS}s`,
      );

      try {
        const reconnectedClient = await this.allowReconnection(
          client,
          RECONNECT_CONFIG.GRACE_SECONDS,
        );
        const player = this.state.players.get(reconnectedClient.sessionId);
        if (player) {
          player.isDisconnected = false;
          this.inputMap.set(reconnectedClient.sessionId, { dx: 0, dy: 0 });
          this.resyncPrivateState(reconnectedClient);
          console.log(
            `[WardRoom] Reconnected ${this.state.roomCode}: ${reconnectedClient.sessionId}`,
          );
        }
      } catch {
        this.removePlayerPermanently(client.sessionId, code);
      }
      return;
    }

    this.removePlayerPermanently(client.sessionId, code);
  }

  override onDispose() {
    this.isDisposing = true;
    this.clearAllTimers();
    this.inputMap.clear();
    this.playerRoles.clear();
    this.matchRoster.clear();
    this.playerTasks.clear();
    this.playerTaskSteps.clear();
    this.completedTasks.clear();
    this.activeTaskSessions.clear();
    this.activeSabotageSessions.clear();
    this.clearRooppurLatches();
    this.state.transitLogs.clear();
    this.state.shahbaghMurals.clear();
    this.playerCooldowns.clear();
    this.playerKillReadyAt.clear();
    this.toiletPausedKillRemainingMs.clear();
    this.impostorSecondaryState.clear();
    this.clearBodiesAndObrodh();
    this.boithokVotes.clear();
    this.lastChatAt.clear();
    this.lastEjectionResult = null;
    this.lastMatchEnded = null;
    this.interceptedTapes = [];
    this.stampedEvidence = [];
    this.tapeCounter = 0;
    this.nextRumorAt = 0;
    this.clearAllBribeOffers();
    this.modiFunds.clear();
    this.modiBribeReadyAt.clear();
    this.modiFastTrackUsesLeft.clear();
    this.roleAbilityState.clear();
    this.playerHeatUntil.clear();
    this.patrolImmunityUntil.clear();
    this.clearAllTransitAndToilets();
    console.log(`[WardRoom] Disposed ${this.roomId} (roomCode=${this.state.roomCode})`);
  }
}
