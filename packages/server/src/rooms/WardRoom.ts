import { schema, t, type SchemaType } from '@colyseus/schema';
import { CloseCode, Room, type Client } from 'colyseus';
import {
  ACTION_COOLDOWNS_MS,
  ALL_PHASE1_TASKS,
  BEAN_COLORS,
  BOITHOK_CONFIG,
  CHADA_REWARDS,
  CLIENT_MESSAGES,
  PLAYER_CONFIG,
  RECONNECT_CONFIG,
  ROLE_REVEAL_DURATION_MS,
  ROOM_CONSTANTS,
  SERVER_MESSAGES,
  SHAHBAGH_SPAWN,
  TASK_DEFINITIONS,
  VENT_CYCLE,
  WALL_RECTS,
  assignPhase1Roles,
  calculateCivicStability,
  evaluateWinCondition,
  generateRoomCode,
  getInteractableById,
  getNextVentId,
  getZoneAtPosition,
  isWithinInteractRange,
  normalizeRoomCode,
  resolveCircleWallCollisions,
  tallyBoithokVotes,
  type ActionToastPayload,
  type ActiveSabotage,
  type BoithokChatMessage,
  type BoithokStartedPayload,
  type CastVotePayload,
  type CompleteTaskPayload,
  type CooldownSyncPayload,
  type EjectionResultPayload,
  type FactionId,
  type GamePhase,
  type JoinRoomOptions,
  type MatchEndedPayload,
  type MatchEndedPlayer,
  type MoveInputPayload,
  type ResolveSabotagePayload,
  type RoleAssignedPayload,
  type RoleId,
  type SabotageKind,
  type SendBoithokChatPayload,
  type TaskId,
  type TaskSyncPayload,
  type TriggerSabotagePayload,
  type UseVentPayload,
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
    activeSabotage: t.string<ActiveSabotage>().default(''),
    sabotageEndsAt: t.number().default(0),
    meetingCallerId: t.string().default(''),
    votingOpenAt: t.number().default(0),
    boithokReadyAt: t.number().default(0),
    players: t.map(PlayerState),
  },
  'WardRoomState',
);

export type WardRoomState = SchemaType<typeof WardRoomState>;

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
      if (!player || player.isDisconnected) {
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

    this.state.players.set(client.sessionId, player);
    this.inputMap.set(client.sessionId, { dx: 0, dy: 0 });

    console.log(
      `[WardRoom] Joined ${this.state.roomCode}: ${player.name} (${client.sessionId}) zone=${player.currentZone} host=${player.isHost}`,
    );
  }

  private pickSafeShahbaghSpawn(): { x: number; y: number } {
    const jitterX = (Math.random() - 0.5) * 140;
    const jitterY = (Math.random() - 0.5) * 100;
    const resolved = resolveCircleWallCollisions(
      SHAHBAGH_SPAWN.x + jitterX,
      SHAHBAGH_SPAWN.y + jitterY,
      PLAYER_CONFIG.RADIUS,
      WALL_RECTS,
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

  private resetMeters(): void {
    this.state.civicStability = 0;
    this.state.returnPanic = 15;
    this.state.inflation = 1.25;
    this.state.descoPower = 100;
    this.state.activeSabotage = '';
    this.state.sabotageEndsAt = 0;
    this.state.meetingCallerId = '';
    this.state.votingOpenAt = 0;
    this.state.boithokReadyAt = 0;
    this.state.winnerFaction = '';
    this.state.winReason = '';
    this.state.phaseEndsAt = 0;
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
      if (this.playerRoles.get(sid) !== 'citizen') {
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
      this.playerTasks.set(sessionId, [...ALL_PHASE1_TASKS]);
      this.completedTasks.set(sessionId, new Set<TaskId>());
      this.playerCooldowns.set(sessionId, {
        sabotageReadyAt: 0,
        ventReadyAt: 0,
        chadaReadyAt: 0,
      });
    });

    const assigned = assignPhase1Roles(sessionIds);
    let sleeperCount = 0;
    let muscleCount = 0;
    const sleeperEntries: Array<{ sessionId: string; name: string }> = [];

    assigned.forEach((role, sid) => {
      this.playerRoles.set(sid, role);
      const p = this.state.players.get(sid);
      if (!p) {
        return;
      }
      if (role === 'sleeper') {
        sleeperCount += 1;
        sleeperEntries.push({ sessionId: sid, name: p.name });
      } else if (role === 'muscle') {
        muscleCount += 1;
      }
      this.matchRoster.set(sid, {
        sessionId: sid,
        name: p.name,
        color: p.color,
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
      const teammates =
        role === 'sleeper'
          ? sleeperEntries.filter((e) => e.sessionId !== c.sessionId)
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
    }

    this.phaseTimer = this.clock.setTimeout(() => {
      this.phaseTimer = null;
      if (this.state.phase === 'role_reveal') {
        this.state.phase = 'street';
        this.state.phaseEndsAt = 0;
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
    const role = this.playerRoles.get(client.sessionId);
    // OSD Ghosts can finish tasks ONLY if they are Citizens.
    if (player.isDetained && role !== 'citizen') {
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

    if (role === 'citizen') {
      player.walletTk += def.rewardTk;
      this.state.inflation = Math.max(
        1.0,
        Number((this.state.inflation + def.inflationDelta).toFixed(2)),
      );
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

    cooldowns.sabotageReadyAt = now + ACTION_COOLDOWNS_MS.SABOTAGE;
    this.sendCooldownSync(client);

    if (kind === 'desco_blackout') {
      this.state.activeSabotage = 'desco_blackout';
      this.state.sabotageEndsAt = 0;
      this.state.descoPower = 0;
      this.state.returnPanic = Math.min(100, this.state.returnPanic + 8);
      this.broadcastToast(
        '⚡ DESCO Blackout! Recharge the meter at Karwan Bazar!',
        'danger',
      );
      this.checkAndHandleWin();
    } else {
      this.state.activeSabotage = 'bus_arson';
      this.state.sabotageEndsAt = now + ACTION_COOLDOWNS_MS.BUS_ARSON_DURATION;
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

    const targetId = kind === 'desco_blackout' ? 'desco_meter' : 'bus_chada_booth';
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

    player.x = nextVent.x;
    player.y = nextVent.y;
    player.currentZone = getZoneAtPosition(player.x, player.y);
    cooldowns.ventReadyAt = now + ACTION_COOLDOWNS_MS.VENT;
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

    const now = Date.now();
    const cooldowns = this.getCooldowns(client.sessionId);
    if (now < cooldowns.chadaReadyAt) {
      const waitSec = Math.ceil((cooldowns.chadaReadyAt - now) / 1000);
      this.sendToast(client, `Chada ready in ${waitSec}s.`, 'warning');
      return;
    }

    const booth = getInteractableById('bus_chada_booth');
    if (
      booth &&
      isWithinInteractRange(player.x, player.y, booth.x, booth.y, booth.radius)
    ) {
      player.walletTk += CHADA_REWARDS.BOOTH_SKIM;
      this.state.inflation = Number((this.state.inflation + 0.08).toFixed(2));
      this.state.returnPanic = Math.min(100, this.state.returnPanic + 5);
      cooldowns.chadaReadyAt = now + ACTION_COOLDOWNS_MS.CHADA;
      this.sendCooldownSync(client);
      this.sendToast(
        client,
        `Skimmed ৳${CHADA_REWARDS.BOOTH_SKIM} from Chada Booth!`,
        'warning',
      );
      this.checkAndHandleWin();
      return;
    }

    let closestTarget: PlayerState | null = null;
    let closestDistSq = Infinity;
    this.state.players.forEach((other, sid) => {
      if (sid === client.sessionId || other.isDetained) {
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
      const stolen = Math.min(
        CHADA_REWARDS.PLAYER_EXTORT,
        Math.max(0, target.walletTk),
      );
      target.walletTk = Math.max(0, target.walletTk - stolen);
      player.walletTk += stolen;
      cooldowns.chadaReadyAt = now + ACTION_COOLDOWNS_MS.CHADA;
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
    this.boithokVotes.clear();
    this.earlyLockInScheduled = false;
    this.clearAllInputs();
    this.state.players.forEach((p) => {
      p.hasVoted = false;
    });

    const votingOpenAt = now + BOITHOK_CONFIG.DISCUSSION_MS;
    const endsAt = votingOpenAt + BOITHOK_CONFIG.VOTING_MS;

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

    if (this.boithokTimer) {
      this.boithokTimer.clear();
    }
    this.boithokTimer = this.clock.setTimeout(() => {
      this.boithokTimer = null;
      this.resolveBoithok();
    }, BOITHOK_CONFIG.DISCUSSION_MS + BOITHOK_CONFIG.VOTING_MS);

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

    if (result.outcome === 'detained' && result.targetSessionId) {
      const targetPlayer = this.state.players.get(result.targetSessionId);
      if (targetPlayer) {
        targetPlayer.isDetained = true;
        targetName = targetPlayer.name;
        targetColor = targetPlayer.color;
        const role = this.playerRoles.get(result.targetSessionId);
        wasSleeper = role === 'sleeper';

        if (role === 'citizen') {
          this.state.returnPanic = Math.min(
            100,
            this.state.returnPanic + BOITHOK_CONFIG.QUALITY_ARREST_PANIC_PENALTY,
          );
          qualityArrestTriggered = true;
        }
      }
    }

    let remainingSleepers = 0;
    this.state.players.forEach((p, sid) => {
      if (!p.isDetained && this.playerRoles.get(sid) === 'sleeper') {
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
    });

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
    });

    if (result) {
      this.endMatch(result.winnerFaction, result.winReason);
    }
  }

  private endMatch(winnerFaction: FactionId, winReason: WinReason): void {
    this.clearAllTimers();
    this.clearAllInputs();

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

    if (
      this.state.phase === 'street' &&
      this.state.activeSabotage === 'bus_arson' &&
      this.state.sabotageEndsAt > 0 &&
      Date.now() >= this.state.sabotageEndsAt
    ) {
      this.state.returnPanic = Math.min(100, this.state.returnPanic + 30);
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

    this.state.players.forEach((player, sessionId) => {
      if (player.isDisconnected) {
        return;
      }
      const input = this.inputMap.get(sessionId);
      if (!input || (input.dx === 0 && input.dy === 0)) {
        return;
      }

      // OSD Ghosts pass through interior walls while staying clamped to MAP_BOUNDS
      const walls =
        this.state.phase === 'street' && player.isDetained ? [] : WALL_RECTS;
      const next = stepPlayerPosition(player.x, player.y, input, deltaTime, walls);
      player.x = next.x;
      player.y = next.y;
      player.currentZone = getZoneAtPosition(next.x, next.y);

      if (input.dx !== 0) {
        player.facingLeft = input.dx < 0;
      }
    });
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
        const sleeperEntries: Array<{ sessionId: string; name: string }> = [];

        this.playerRoles.forEach((r, sid) => {
          if (r === 'sleeper') {
            sleeperCount += 1;
            const pName =
              this.state.players.get(sid)?.name ??
              this.matchRoster.get(sid)?.name ??
              'Ward Member';
            sleeperEntries.push({ sessionId: sid, name: pName });
          } else if (r === 'muscle') {
            muscleCount += 1;
          }
        });

        const payload: RoleAssignedPayload = {
          role,
          teammates:
            role === 'sleeper'
              ? sleeperEntries.filter((e) => e.sessionId !== client.sessionId)
              : [],
          sleeperCount,
          muscleCount,
        };
        client.send(SERVER_MESSAGES.ROLE_ASSIGNED, payload);
      }

      this.sendTaskSync(client);
      this.sendCooldownSync(client);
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
      if (leavingRole === 'citizen') {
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
    console.log(`[WardRoom] Disposed ${this.roomId} (roomCode=${this.state.roomCode})`);
  }
}
