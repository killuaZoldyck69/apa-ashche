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
  CLIENT_MESSAGES,
  COALITION_ABILITY_CONFIG,
  COLLISION_RECTS,
  HANDLER_CONFIG,
  MATCH_PRESETS,
  PATROL_CONFIG,
  PATROL_WAYPOINTS,
  PLAYER_CONFIG,
  RECONNECT_CONFIG,
  ROLE_REVEAL_DURATION_MS,
  ROOM_CONSTANTS,
  SERVER_MESSAGES,
  SHAHBAGH_SPAWN,
  SHAHBAGH_SPAWN_POINTS,
  TASK_DEFINITIONS,
  TOILET_CONFIG,
  TRANSIT_CONFIG,
  VENT_CYCLE,
  assignMatchRoles,
  buildSuspectVoiceprintPool,
  calculateCivicStability,
  evaluateWinCondition,
  generateRoomCode,
  getEffectivePlayerSpeed,
  getInflationPanicDriftPerSec,
  getInteractableById,
  getNextVentId,
  getTransitStationById,
  getZoneAtPosition,
  getZoneMeta,
  isCoalitionRole,
  isFrequencyMatched,
  isUndergroundRole,
  isValidHatId,
  isWithinInteractRange,
  normalizeRoomCode,
  resolveCircleWallCollisions,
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
  type CastVotePayload,
  type CctvStatePayload,
  type CompleteTaskPayload,
  type CooldownSyncPayload,
  type CurfewStoppedPayload,
  type EjectionResultPayload,
  type EvidenceLogSyncPayload,
  type FactionId,
  type GamePhase,
  type HandlerStateSyncPayload,
  type HatId,
  type JoinRoomOptions,
  type MatchEndedPayload,
  type MatchEndedPlayer,
  type MatchPresetId,
  type MatchSettings,
  type MoveInputPayload,
  type ResolveSabotagePayload,
  type RespondBkashBribePayload,
  type RoleAssignedPayload,
  type RoleId,
  type SabotageKind,
  type SendBkashBribePayload,
  type SendBoithokChatPayload,
  type SetCosmeticsPayload,
  type StampEvidencePayload,
  type StampedEvidenceItem,
  type SuspectVoiceprint,
  type TapeEventKind,
  type TaskId,
  type TaskSyncPayload,
  type ToiletTogglePayload,
  type TransitAndToiletSyncPayload,
  type TransitArrivalPayload,
  type TransitBoardPayload,
  type TransitNetwork,
  type TriggerSabotagePayload,
  type UseVentPayload,
  type VerifyAudioTapePayload,
  type WinReason,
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
    hasVoted: t.boolean().default(false),
    emergencyCallsLeft: t.number().default(BOITHOK_CONFIG.MAX_CALLS_PER_PLAYER),
    isDisconnected: t.boolean().default(false),
    isWatchingCctv: t.boolean().default(false),
    hat: t.string<HatId>().default('none'),
    curfewFrozenUntil: t.number().default(0),
    hiddenInToiletId: t.string().default(''),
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
    meetingCallerId: t.string().default(''),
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
  handlerSessionId: string;
  targetSessionId: string;
  amountTk: number;
  expiresAt: number;
  timer: ReturnType<WardRoom['clock']['setTimeout']> | null;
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
  private completedTasks = new Map<string, Set<TaskId>>();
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
  private handlerFunds = new Map<string, number>();
  private handlerBribeReadyAt = new Map<string, number>();
  private activeBribeOffers = new Map<string, InternalBribeOffer>();
  private roleAbilityState = new Map<string, AbilitySyncPayload>();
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

    this.onMessage(CLIENT_MESSAGES.COMPLETE_TASK, (client, payload: unknown) => {
      this.handleCompleteTask(client, payload);
    });

    this.onMessage(CLIENT_MESSAGES.TRIGGER_SABOTAGE, (client, payload: unknown) => {
      this.handleTriggerSabotage(client, payload);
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
    player.hasVoted = false;
    player.emergencyCallsLeft = BOITHOK_CONFIG.MAX_CALLS_PER_PLAYER;
    player.isDisconnected = false;
    player.isWatchingCctv = false;
    player.hat = 'none';
    player.curfewFrozenUntil = 0;
    player.hiddenInToiletId = '';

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
    this.earlyLockInScheduled = false;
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
      isDisconnected: player.isDisconnected,
      isWatchingCctv: player.isWatchingCctv,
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
    });

    if (!check.ok) {
      this.sendToast(client, check.reason, check.tone);
      return;
    }

    const { station, target } = check;
    const originX = player.x;
    const originY = player.y;
    const endsAt = now + TRANSIT_CONFIG.BOARD_CAST_MS;

    const timer = this.clock.setTimeout(() => {
      const pending = this.pendingTransit.get(client.sessionId);
      if (!pending) return;
      this.pendingTransit.delete(client.sessionId);

      const p = this.state.players.get(client.sessionId);
      if (
        !p ||
        (this.state.phase !== 'lobby' && this.state.phase !== 'street') ||
        p.isDetained ||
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
    }, TRANSIT_CONFIG.BOARD_CAST_MS);

    this.pendingTransit.set(client.sessionId, {
      stationId: station.id,
      targetStationId: target.id,
      network: station.network,
      originX,
      originY,
      endsAt,
      timer,
    });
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
      isDisconnected: player.isDisconnected,
      isWatchingCctv: player.isWatchingCctv,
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
    this.inputMap.set(client.sessionId, { dx: 0, dy: 0 });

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
    this.state.meetingCallerId = '';
    this.state.votingOpenAt = 0;
    this.state.boithokReadyAt = 0;
    this.state.winnerFaction = '';
    this.state.winReason = '';
    this.state.phaseEndsAt = 0;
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

  private sendTaskSync(client: Client): void {
    const assignedTasks = this.playerTasks.get(client.sessionId) ?? [];
    const completed = this.completedTasks.get(client.sessionId);
    const payload: TaskSyncPayload = {
      assignedTasks: [...assignedTasks],
      completedTasks: completed ? Array.from(completed) : [],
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
      if (p.isWatchingCctv && !p.isDetained && !p.isDisconnected) {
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
    if (!player || player.isDetained || player.isDisconnected) {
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
      player.isDetained ||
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
        if (!p.isDetained) {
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
                ? 'Offshore bKash bribe transfer'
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
      player.isDetained ||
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

  private getPendingTargetForHandler(handlerSessionId: string): string | null {
    for (const offer of this.activeBribeOffers.values()) {
      if (offer.handlerSessionId === handlerSessionId) {
        return offer.targetSessionId;
      }
    }
    return null;
  }

  private sendHandlerStateSync(sessionId: string): void {
    if (this.playerRoles.get(sessionId) !== 'handler') {
      return;
    }
    const c = this.clients.find((cl) => cl.sessionId === sessionId);
    if (!c) {
      return;
    }
    const payload: HandlerStateSyncPayload = {
      offshoreTk: this.handlerFunds.get(sessionId) ?? 0,
      bribeReadyAt: this.handlerBribeReadyAt.get(sessionId) ?? 0,
      pendingTargetId: this.getPendingTargetForHandler(sessionId),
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
    if (!sender || sender.isDetained || sender.isDisconnected) {
      return;
    }
    if (this.isCurfewFrozen(client, sender)) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'handler') {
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
      target.isDetained ||
      target.isDisconnected ||
      target.hiddenInToiletId !== ''
    ) {
      this.sendToast(client, 'Target is unavailable.', 'warning');
      return;
    }

    const now = Date.now();
    const readyAt = this.handlerBribeReadyAt.get(client.sessionId) ?? 0;
    if (now < readyAt) {
      const waitSec = Math.ceil((readyAt - now) / 1000);
      this.sendToast(client, `bKash transfer ready in ${waitSec}s.`, 'warning');
      return;
    }
    if (this.getPendingTargetForHandler(client.sessionId) !== null) {
      this.sendToast(client, 'Wait for your pending bKash offer to finish.', 'warning');
      return;
    }

    const offshore = this.handlerFunds.get(client.sessionId) ?? 0;
    const targetRole = this.playerRoles.get(targetSessionId);

    // Branch A: Underground Sleeper fast-track wire
    if (targetRole === 'sleeper') {
      if (offshore < HANDLER_CONFIG.SLEEPER_BOOST_COST_TK) {
        this.sendToast(
          client,
          `Need ৳${HANDLER_CONFIG.SLEEPER_BOOST_COST_TK} offshore funds.`,
          'warning',
        );
        return;
      }
      this.handlerFunds.set(
        client.sessionId,
        offshore - HANDLER_CONFIG.SLEEPER_BOOST_COST_TK,
      );
      this.handlerBribeReadyAt.set(
        client.sessionId,
        now + HANDLER_CONFIG.BRIBE_COOLDOWN_MS,
      );
      this.markCurfewHeat(client.sessionId);
      const targetCooldowns = this.getCooldowns(targetSessionId);
      targetCooldowns.sabotageReadyAt = 0;
      const targetClient = this.clients.find((c) => c.sessionId === targetSessionId);
      if (targetClient) {
        this.sendCooldownSync(targetClient);
        this.sendToast(
          targetClient,
          '📱 Offshore bKash Fast-Track received! Sabotage cooldown reset.',
          'warning',
        );
      }
      this.sendHandlerStateSync(client.sessionId);
      this.sendToast(
        client,
        `Sent ৳${HANDLER_CONFIG.SLEEPER_BOOST_COST_TK} fast-track wire to ${target.name}!`,
        'success',
      );
      return;
    }

    // Branch B: Anonymous bribe to non-Underground player
    if (offshore < HANDLER_CONFIG.BRIBE_AMOUNT_TK) {
      this.sendToast(
        client,
        `Need ৳${HANDLER_CONFIG.BRIBE_AMOUNT_TK} offshore funds.`,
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
    const expiresAt = now + HANDLER_CONFIG.OFFER_EXPIRES_MS;
    const timer = this.clock.setTimeout(() => {
      const active = this.activeBribeOffers.get(offerId);
      if (!active) return;
      this.activeBribeOffers.delete(offerId);
      this.handlerBribeReadyAt.set(
        active.handlerSessionId,
        Date.now() + HANDLER_CONFIG.BRIBE_COOLDOWN_MS,
      );
      const targetClient = this.clients.find(
        (c) => c.sessionId === active.targetSessionId,
      );
      const closed: BkashOfferClosedPayload = { offerId, outcome: 'expired' };
      targetClient?.send(SERVER_MESSAGES.BKASH_OFFER_CLOSED, closed);
      const handlerClient = this.clients.find(
        (c) => c.sessionId === active.handlerSessionId,
      );
      if (handlerClient) {
        this.sendToast(handlerClient, 'bKash bribe offer expired.', 'warning');
      }
      this.sendHandlerStateSync(active.handlerSessionId);
    }, HANDLER_CONFIG.OFFER_EXPIRES_MS);

    this.activeBribeOffers.set(offerId, {
      offerId,
      handlerSessionId: client.sessionId,
      targetSessionId,
      amountTk: HANDLER_CONFIG.BRIBE_AMOUNT_TK,
      expiresAt,
      timer,
    });

    const targetClient = this.clients.find((c) => c.sessionId === targetSessionId);
    const offerPayload: BkashOfferReceivedPayload = {
      offerId,
      amountTk: HANDLER_CONFIG.BRIBE_AMOUNT_TK,
      expiresAt,
    };
    targetClient?.send(SERVER_MESSAGES.BKASH_OFFER_RECEIVED, offerPayload);
    this.markCurfewHeat(client.sessionId);
    this.sendHandlerStateSync(client.sessionId);
    this.sendToast(client, `Anonymous bKash offer sent to ${target.name}.`, 'info');
  }

  private handleRespondBkashBribe(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const target = this.state.players.get(client.sessionId);
    if (!target || target.isDetained || target.isDisconnected) {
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

    const handlerPlayer = this.state.players.get(offer.handlerSessionId);
    const handlerClient = this.clients.find(
      (c) => c.sessionId === offer.handlerSessionId,
    );
    const currentOffshore = this.handlerFunds.get(offer.handlerSessionId) ?? 0;
    this.handlerBribeReadyAt.set(
      offer.handlerSessionId,
      Date.now() + HANDLER_CONFIG.BRIBE_COOLDOWN_MS,
    );

    if (candidate.accept) {
      this.handlerFunds.set(
        offer.handlerSessionId,
        Math.max(0, currentOffshore - HANDLER_CONFIG.BRIBE_AMOUNT_TK),
      );
      target.walletTk += offer.amountTk;
      this.adjustReturnPanic(HANDLER_CONFIG.BRIBE_PANIC_DELTA);

      if (handlerPlayer) {
        this.recordAuthenticTape(
          handlerPlayer,
          'bkash_bribe',
          handlerPlayer.currentZone,
          'Offshore bKash bribe transfer intercepted',
        );
      }

      const closed: BkashOfferClosedPayload = {
        offerId: offer.offerId,
        outcome: 'accepted',
      };
      client.send(SERVER_MESSAGES.BKASH_OFFER_CLOSED, closed);
      this.sendToast(
        client,
        `Accepted +৳${offer.amountTk} (+${HANDLER_CONFIG.BRIBE_PANIC_DELTA}% Return Panic!)`,
        'warning',
      );
      if (handlerClient) {
        this.sendToast(
          handlerClient,
          `bKash bribe accepted! Return Panic +${HANDLER_CONFIG.BRIBE_PANIC_DELTA}%.`,
          'success',
        );
      }
      this.sendHandlerStateSync(offer.handlerSessionId);
      this.checkAndHandleWin();
    } else {
      this.handlerFunds.set(
        offer.handlerSessionId,
        Math.max(0, currentOffshore - HANDLER_CONFIG.DECLINE_FEE_TK),
      );
      const closed: BkashOfferClosedPayload = {
        offerId: offer.offerId,
        outcome: 'declined',
      };
      client.send(SERVER_MESSAGES.BKASH_OFFER_CLOSED, closed);
      this.sendToast(client, 'Declined anonymous bKash bribe.', 'info');
      if (handlerClient) {
        this.sendToast(
          handlerClient,
          `Bribe declined (-৳${HANDLER_CONFIG.DECLINE_FEE_TK} transfer fee)`,
          'danger',
        );
      }
      this.sendHandlerStateSync(offer.handlerSessionId);
    }
  }

  private handleUseFactCheck(client: Client): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (
      !player ||
      player.isDetained ||
      player.isDisconnected ||
      player.isWatchingCctv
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
      player.isDetained ||
      player.isDisconnected ||
      player.isWatchingCctv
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
    this.sendAbilitySync(client.sessionId);
    const zoneLabel = getZoneMeta(player.currentZone).label.split(' & ')[0];
    this.broadcastToast(
      `📣 CIVIC RALLY at ${zoneLabel}! Chada blocked for 12s & Inflation lowered.`,
      'success',
    );
  }

  private handleStabilizeBazaar(client: Client): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || player.isDetained || player.isDisconnected) {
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
    if (this.state.players.size < 2) {
      client.send(SERVER_MESSAGES.MATCH_ERROR, {
        message: 'Need at least 2 players to start (4–10 recommended).',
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
    this.completedTasks.clear();
    this.playerCooldowns.clear();
    this.boithokVotes.clear();
    this.lastChatAt.clear();
    this.lastEjectionResult = null;
    this.lastMatchEnded = null;
    this.interceptedTapes = [];
    this.stampedEvidence = [];
    this.tapeCounter = 0;
    this.nextRumorAt = 0;
    this.clearAllBribeOffers();
    this.handlerFunds.clear();
    this.handlerBribeReadyAt.clear();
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
      player.hasVoted = false;
      player.emergencyCallsLeft = BOITHOK_CONFIG.MAX_CALLS_PER_PLAYER;
      player.isDisconnected = false;
      player.isWatchingCctv = false;
      this.playerTasks.set(sessionId, [...ALL_PHASE1_TASKS]);
      this.completedTasks.set(sessionId, new Set<TaskId>());
      this.playerCooldowns.set(sessionId, {
        sabotageReadyAt: 0,
        ventReadyAt: 0,
        chadaReadyAt: 0,
      });
    });

    const assigned = assignMatchRoles(sessionIds);
    let sleeperCount = 0;
    let muscleCount = 0;
    const undergroundEntries: Array<{ sessionId: string; name: string }> = [];

    assigned.forEach((role, sid) => {
      this.playerRoles.set(sid, role);
      const p = this.state.players.get(sid);
      if (!p) {
        return;
      }
      if (isUndergroundRole(role)) {
        sleeperCount += 1;
        undergroundEntries.push({ sessionId: sid, name: p.name });
      } else if (role === 'muscle') {
        muscleCount += 1;
      }
      if (role === 'handler') {
        this.handlerFunds.set(sid, HANDLER_CONFIG.STARTING_OFFSHORE_TK);
        this.handlerBribeReadyAt.set(sid, 0);
      } else if (role === 'journalist') {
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
      });
    });

    this.state.phase = 'role_reveal';
    this.state.phaseEndsAt = Date.now() + ROLE_REVEAL_DURATION_MS;

    for (const c of this.clients) {
      const role = this.playerRoles.get(c.sessionId);
      if (!role) {
        continue;
      }
      const teammates = isUndergroundRole(role)
        ? undergroundEntries.filter((e) => e.sessionId !== c.sessionId)
        : [];
      const payload: RoleAssignedPayload = {
        role,
        teammates,
        sleeperCount,
        muscleCount,
      };
      c.send(SERVER_MESSAGES.ROLE_ASSIGNED, payload);
      this.sendTaskSync(c);
      this.sendCooldownSync(c);
      this.sendEvidenceLogToClient(c);
      if (role === 'db_inspector') {
        this.sendAudioTapesToClient(c);
      } else if (role === 'handler') {
        this.sendHandlerStateSync(c.sessionId);
      } else if (role === 'journalist' || role === 'student_lead') {
        this.sendAbilitySync(c.sessionId);
      }
    }

    this.phaseTimer = this.clock.setTimeout(() => {
      this.phaseTimer = null;
      if (this.state.phase === 'role_reveal') {
        this.state.phase = 'street';
        this.state.phaseEndsAt = 0;
        this.nextRumorAt = Date.now() + CCTV_CONFIG.RUMOR_INTERVAL_MS;
        this.nextBazaarEventAt = Date.now() + BAZAAR_CONFIG.FIRST_EVENT_DELAY_MS;
        this.clearAllInputs();
      }
    }, ROLE_REVEAL_DURATION_MS);

    console.log(
      `[WardRoom] Match started in ${this.state.roomCode} (${sessionIds.length} players, sleepers=${sleeperCount}, muscle=${muscleCount})`,
    );
  }

  private handleCompleteTask(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || player.isDisconnected) {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }
    const role = this.playerRoles.get(client.sessionId);
    // OSD Ghosts can finish tasks ONLY if they are Coalition (Citizen or DB Inspector).
    if (player.isDetained && (!role || !isCoalitionRole(role))) {
      return;
    }

    const taskId = (payload as Partial<CompleteTaskPayload> | null)?.taskId;
    if (!taskId || !(taskId in TASK_DEFINITIONS)) {
      return;
    }

    const assigned = this.playerTasks.get(client.sessionId);
    const done = this.completedTasks.get(client.sessionId);
    if (!assigned || !done || !assigned.includes(taskId) || done.has(taskId)) {
      return;
    }

    const def = TASK_DEFINITIONS[taskId];
    const station = getInteractableById(def.interactableId);
    if (
      !station ||
      !isWithinInteractRange(player.x, player.y, station.x, station.y, station.radius)
    ) {
      this.sendToast(client, `Move closer to ${def.label}.`, 'warning');
      return;
    }

    done.add(taskId);
    this.sendTaskSync(client);

    if (role && isCoalitionRole(role)) {
      player.walletTk += def.rewardTk;
      this.state.inflation = Math.max(
        1.0,
        Number((this.state.inflation + def.inflationDelta).toFixed(2)),
      );
      if (taskId === 'desco_recharge') {
        this.descoPowerExact = 100;
        this.state.descoPower = 100;
      }
      this.recalculateCivicStability();
      this.sendToast(
        client,
        `Completed ${def.label} (+৳${def.rewardTk})`,
        'success',
      );
      this.checkAndHandleWin();
    } else {
      this.sendToast(
        client,
        'Fake task completed (cover maintained)',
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
    if (!player || player.isDetained || player.isDisconnected) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'sleeper') {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }

    const kind = (payload as Partial<TriggerSabotagePayload> | null)?.kind;
    if (kind !== 'desco_blackout' && kind !== 'bus_arson') {
      return;
    }

    if (this.state.activeSabotage !== '') {
      this.sendToast(client, 'A sabotage is already active!', 'warning');
      return;
    }

    const now = Date.now();
    const cooldowns = this.getCooldowns(client.sessionId);
    if (now < cooldowns.sabotageReadyAt) {
      const waitSec = Math.ceil((cooldowns.sabotageReadyAt - now) / 1000);
      this.sendToast(client, `Sabotage ready in ${waitSec}s.`, 'warning');
      return;
    }

    cooldowns.sabotageReadyAt = now + this.state.sabotageCooldownSec * 1000;
    this.sendCooldownSync(client);

    if (kind === 'desco_blackout') {
      this.state.activeSabotage = 'desco_blackout';
      this.state.sabotageEndsAt = 0;
      this.descoPowerExact = 0;
      this.state.descoPower = 0;
      this.adjustReturnPanic(8);
      this.markCurfewHeat(client.sessionId);
      this.closeCctvForAll('DESCO Blackout active');
      this.recordAuthenticTape(
        player,
        'desco_blackout',
        player.currentZone,
        'Power grid breaker tripped — voice intercepted',
      );
      this.broadcastToast(
        '⚡ DESCO Blackout! Recharge the meter at Karwan Bazar!',
        'danger',
      );
      this.checkAndHandleWin();
    } else {
      this.state.activeSabotage = 'bus_arson';
      this.state.sabotageEndsAt = now + ACTION_COOLDOWNS_MS.BUS_ARSON_DURATION;
      this.markCurfewHeat(client.sessionId);
      this.recordAuthenticTape(
        player,
        'bus_arson',
        'bus_stand',
        'Cocktail ignition order intercepted',
      );
      this.broadcastToast(
        '🔥 Bus Stand Cocktail Arson! Defuse at Bus Stand in 35s!',
        'danger',
      );
    }
  }

  private handleResolveSabotage(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || player.isDetained || player.isDisconnected) {
      return;
    }

    const kind = (payload as Partial<ResolveSabotagePayload> | null)?.kind as
      | SabotageKind
      | undefined;
    if (!kind || kind !== this.state.activeSabotage) {
      return;
    }

    const targetId = kind === 'desco_blackout' ? 'desco_meter' : 'bus_arson_spot';
    const station = getInteractableById(targetId);
    if (
      !station ||
      !isWithinInteractRange(player.x, player.y, station.x, station.y, station.radius)
    ) {
      this.sendToast(client, 'Move closer to fix this sabotage!', 'warning');
      return;
    }

    this.state.activeSabotage = '';
    this.state.sabotageEndsAt = 0;
    if (kind === 'desco_blackout') {
      this.descoPowerExact = 100;
      this.state.descoPower = 100;
      this.broadcastToast('⚡ DESCO Power Restored!', 'success');
    } else {
      this.broadcastToast('🧯 Bus Arson Defused!', 'success');
    }
  }

  private handleUseVent(client: Client, payload: unknown): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || player.isDetained || player.isDisconnected) {
      return;
    }
    if (this.playerRoles.get(client.sessionId) !== 'sleeper') {
      return;
    }
    if (this.isCurfewFrozen(client, player)) {
      return;
    }

    const now = Date.now();
    const cooldowns = this.getCooldowns(client.sessionId);
    if (now < cooldowns.ventReadyAt) {
      const waitSec = Math.ceil((cooldowns.ventReadyAt - now) / 1000);
      this.sendToast(client, `Vent ready in ${waitSec}s.`, 'warning');
      return;
    }

    const fromVentId = (payload as Partial<UseVentPayload> | null)?.fromVentId;
    if (
      typeof fromVentId !== 'string' ||
      !VENT_CYCLE.includes(fromVentId as (typeof VENT_CYCLE)[number])
    ) {
      return;
    }

    const fromVent = getInteractableById(fromVentId);
    if (
      !fromVent ||
      !isWithinInteractRange(
        player.x,
        player.y,
        fromVent.x,
        fromVent.y,
        fromVent.radius,
      )
    ) {
      this.sendToast(client, 'Move closer to a Storm Vent.', 'warning');
      return;
    }

    const nextVentId = getNextVentId(fromVentId);
    const nextVent = nextVentId ? getInteractableById(nextVentId) : undefined;
    if (!nextVent) {
      return;
    }

    const fromZone = getZoneAtPosition(player.x, player.y);
    player.x = nextVent.x;
    player.y = nextVent.y;
    player.currentZone = getZoneAtPosition(player.x, player.y);
    cooldowns.ventReadyAt = now + ACTION_COOLDOWNS_MS.VENT;
    this.markCurfewHeat(client.sessionId);
    this.recordAuthenticTape(
      player,
      'vent_activity',
      fromZone,
      'Storm Vent grate clatter intercepted',
    );
    this.sendCooldownSync(client);
    this.sendToast(client, `Vented to ${nextVent.label}`, 'info');
  }

  private handleSkimChada(client: Client): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || player.isDetained || player.isDisconnected) {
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
      if (sid === client.sessionId || other.isDetained || other.hiddenInToiletId !== '') {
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

  private handleCallBoithok(client: Client): void {
    if (this.state.phase !== 'street') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || player.isDisconnected) {
      return;
    }
    if (player.isDetained) {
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
    this.closeCctvForAll('Gol-Table Boithok called');
    this.clearAllBribeOffers('expired');
    this.clearAllTransitAndToilets();
    this.state.rallyZoneId = '';
    this.state.rallyEndsAt = 0;
    this.clearPatrolAndBazaarState();
    this.boithokVotes.clear();
    this.earlyLockInScheduled = false;
    this.clearAllInputs();
    this.state.players.forEach((p) => {
      p.hasVoted = false;
    });

    const discussionMs = this.state.discussionSec * 1000;
    const votingMs = this.state.votingSec * 1000;
    const votingOpenAt = now + discussionMs;
    const endsAt = votingOpenAt + votingMs;

    this.state.phase = 'boithok';
    this.state.meetingCallerId = client.sessionId;
    this.state.votingOpenAt = votingOpenAt;
    this.state.phaseEndsAt = endsAt;

    const payload: BoithokStartedPayload = {
      callerId: client.sessionId,
      callerName: player.name,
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
      `[WardRoom] Boithok called in ${this.state.roomCode} by ${player.name}`,
    );
  }

  private handleSendBoithokChat(client: Client, payload: unknown): void {
    if (this.state.phase !== 'boithok') {
      return;
    }
    const player = this.state.players.get(client.sessionId);
    if (!player || player.isDetained || player.isDisconnected) {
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
    if (!player || player.isDetained || player.isDisconnected || player.hasVoted) {
      return;
    }

    const target = (payload as Partial<CastVotePayload> | null)?.target;
    if (typeof target !== 'string') {
      return;
    }
    if (target !== 'skip') {
      const targetPlayer = this.state.players.get(target);
      if (!targetPlayer || targetPlayer.isDetained) {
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
      if (!p.isDetained) {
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
      if (!p.isDetained) {
        aliveIds.push(sid);
      }
    });

    const result = tallyBoithokVotes(this.boithokVotes, aliveIds);
    const panicBefore = this.state.returnPanic;
    let qualityArrestTriggered = false;
    let wasSleeper: boolean | undefined;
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
        wasSleeper = role ? isUndergroundRole(role) : false;

        if (role && isCoalitionRole(role)) {
          this.adjustReturnPanic(BOITHOK_CONFIG.QUALITY_ARREST_PANIC_PENALTY);
          qualityArrestTriggered = true;
        }
      }
    }

    let remainingSleepers = 0;
    this.state.players.forEach((p, sid) => {
      const r = this.playerRoles.get(sid);
      if (!p.isDetained && r && isUndergroundRole(r)) {
        remainingSleepers += 1;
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
      wasSleeper,
      remainingSleepers,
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
      this.lastEjectionResult = null;
      this.boithokVotes.clear();
      this.state.meetingCallerId = '';
      this.state.votingOpenAt = 0;
      this.state.boithokReadyAt = Date.now() + BOITHOK_CONFIG.CALL_COOLDOWN_MS;
      this.state.phaseEndsAt = 0;
      this.nextRumorAt = Date.now() + CCTV_CONFIG.RUMOR_INTERVAL_MS;
      this.nextBazaarEventAt = Date.now() + BAZAAR_CONFIG.INTERVAL_MS;
      this.clearAllInputs();

      this.state.players.forEach((p) => {
        p.hasVoted = false;
        const spawn = this.pickSafeShahbaghSpawn();
        p.x = spawn.x;
        p.y = spawn.y;
        p.currentZone = getZoneAtPosition(spawn.x, spawn.y);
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
    this.completedTasks.clear();
    this.playerCooldowns.clear();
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
      player.hasVoted = false;
      player.emergencyCallsLeft = BOITHOK_CONFIG.MAX_CALLS_PER_PLAYER;
      player.isDisconnected = false;
      player.isWatchingCctv = false;
    });

    this.interceptedTapes = [];
    this.stampedEvidence = [];
    this.tapeCounter = 0;
    this.nextRumorAt = 0;
    this.clearAllBribeOffers();
    this.handlerFunds.clear();
    this.handlerBribeReadyAt.clear();
    this.roleAbilityState.clear();

    this.state.phase = 'lobby';
    await this.unlock();
    console.log(`[WardRoom] Returned ${this.state.roomCode} to lobby`);
  }

  private checkAndHandleWin(): void {
    const activePlayers: Array<{
      role: RoleId;
      isDetained: boolean;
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
    this.clearAllBribeOffers('expired');
    this.clearAllTransitAndToilets();
    this.state.rallyZoneId = '';
    this.state.rallyEndsAt = 0;
    this.clearPatrolAndBazaarState();

    this.state.players.forEach((player, sessionId) => {
      const existing = this.matchRoster.get(sessionId);
      if (existing) {
        existing.walletTk = player.walletTk;
        existing.isDetained = player.isDetained;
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

      // Clear expired curfew holds
      this.state.players.forEach((p) => {
        if (p.curfewFrozenUntil > 0 && now >= p.curfewFrozenUntil) {
          p.curfewFrozenUntil = 0;
        }
      });

      const blackoutActive = this.state.activeSabotage === 'desco_blackout';
      this.descoPowerExact = stepDescoPower(
        this.descoPowerExact,
        this.state.cctvViewerCount,
        blackoutActive,
        dtSec,
      );
      this.state.descoPower = Math.round(this.descoPowerExact);

      if (
        !blackoutActive &&
        this.descoPowerExact <= 0 &&
        this.state.cctvViewerCount > 0
      ) {
        this.state.players.forEach((p, sid) => {
          if (p.isWatchingCctv) {
            const c = this.clients.find((cl) => cl.sessionId === sid);
            if (c) {
              this.sendToast(
                c,
                'DESCO Grid depleted! Thana CCTV offline.',
                'danger',
              );
            }
          }
        });
        this.closeCctvForAll('DESCO Grid depleted');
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
              isDetained: p.isDetained,
              isFrozen: p.curfewFrozenUntil > now,
              hasImmunity,
            })
          ) {
            const releasedAt = now + PATROL_CONFIG.HOLD_DURATION_MS;
            p.curfewFrozenUntil = releasedAt;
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
      this.adjustReturnPanic(30);
      this.state.activeSabotage = '';
      this.state.sabotageEndsAt = 0;
      this.broadcastToast(
        '🔥 Bus Arson exploded! Return Panic +30%!',
        'danger',
      );
      this.checkAndHandleWin();
      if (this.state.phase !== 'street') {
        return;
      }
    }

    const effectiveSpeed = getEffectivePlayerSpeed(
      PLAYER_CONFIG.SPEED,
      this.state.activeBazaarEvent,
    );
    const simNow = Date.now();
    this.state.players.forEach((player, sessionId) => {
      if (
        player.isDisconnected ||
        player.isWatchingCctv ||
        player.hiddenInToiletId !== '' ||
        player.curfewFrozenUntil > simNow
      ) {
        return;
      }
      const input = this.inputMap.get(sessionId);
      if (!input || (input.dx === 0 && input.dy === 0)) {
        return;
      }

      // OSD Ghosts pass through interior walls & obstacles while staying clamped to MAP_BOUNDS
      const walls =
        this.state.phase === 'street' && player.isDetained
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

      if (input.dx !== 0) {
        player.facingLeft = input.dx < 0;
      }
    });

    // Cancel any Fast Transit boarding cast if player walks >28px, gets detained/frozen, or blackout hits MRT-6
    const boardingCheckIds = Array.from(this.pendingTransit.keys());
    for (const sid of boardingCheckIds) {
      const pending = this.pendingTransit.get(sid);
      const p = this.state.players.get(sid);
      if (!pending || !p) continue;
      if (p.isDetained || p.isDisconnected || p.hiddenInToiletId !== '' || p.curfewFrozenUntil > simNow) {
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
        let sleeperCount = 0;
        let muscleCount = 0;
        const undergroundEntries: Array<{ sessionId: string; name: string }> = [];

        this.playerRoles.forEach((r, sid) => {
          if (isUndergroundRole(r)) {
            sleeperCount += 1;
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
          teammates: isUndergroundRole(role)
            ? undergroundEntries.filter((e) => e.sessionId !== client.sessionId)
            : [],
          sleeperCount,
          muscleCount,
        };
        client.send(SERVER_MESSAGES.ROLE_ASSIGNED, payload);
      }

      this.sendTaskSync(client);
      this.sendCooldownSync(client);
      this.sendEvidenceLogToClient(client);
      this.sendAudioTapesToClient(client);
      this.sendHandlerStateSync(client.sessionId);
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
    this.completedTasks.delete(sessionId);
    this.playerCooldowns.delete(sessionId);
    this.boithokVotes.delete(sessionId);
    this.lastChatAt.delete(sessionId);
    this.handlerFunds.delete(sessionId);
    this.handlerBribeReadyAt.delete(sessionId);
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
      if (offer.handlerSessionId === sessionId || offer.targetSessionId === sessionId) {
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
      if (offer.handlerSessionId !== sessionId) {
        this.sendHandlerStateSync(offer.handlerSessionId);
      }
    }

    this.recountCctvViewers();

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
      this.cancelPendingTransit(client.sessionId);
      this.ejectFromToilet(client.sessionId, false);
      this.recountCctvViewers();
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
    this.completedTasks.clear();
    this.playerCooldowns.clear();
    this.boithokVotes.clear();
    this.lastChatAt.clear();
    this.lastEjectionResult = null;
    this.lastMatchEnded = null;
    this.interceptedTapes = [];
    this.stampedEvidence = [];
    this.tapeCounter = 0;
    this.nextRumorAt = 0;
    this.clearAllBribeOffers();
    this.handlerFunds.clear();
    this.handlerBribeReadyAt.clear();
    this.roleAbilityState.clear();
    this.playerHeatUntil.clear();
    this.patrolImmunityUntil.clear();
    this.clearAllTransitAndToilets();
    console.log(`[WardRoom] Disposed ${this.roomId} (roomCode=${this.state.roomCode})`);
  }
}
