import { schema, t, type SchemaType } from '@colyseus/schema';
import { Room, type Client } from 'colyseus';
import {
  ACTION_COOLDOWNS_MS,
  ALL_PHASE1_TASKS,
  BEAN_COLORS,
  CHADA_REWARDS,
  CLIENT_MESSAGES,
  PLAYER_CONFIG,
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
  type ActionToastPayload,
  type ActiveSabotage,
  type CompleteTaskPayload,
  type CooldownSyncPayload,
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

  // Strictly private server-only role/task/cooldown storage.
  private playerRoles = new Map<string, RoleId>();
  private matchRoster = new Map<string, MatchEndedPlayer>();
  private playerTasks = new Map<string, TaskId[]>();
  private completedTasks = new Map<string, Set<TaskId>>();
  private playerCooldowns = new Map<string, CooldownSyncPayload>();
  private inputMap = new Map<string, MoveInputPayload>();
  private phaseTimer: ReturnType<typeof this.clock.setTimeout> | null = null;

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
      if (!this.state.players.has(client.sessionId)) {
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

  private clearPhaseTimer(): void {
    if (this.phaseTimer) {
      this.phaseTimer.clear();
      this.phaseTimer = null;
    }
  }

  private resetMeters(): void {
    this.state.civicStability = 0;
    this.state.returnPanic = 15;
    this.state.inflation = 1.25;
    this.state.descoPower = 100;
    this.state.activeSabotage = '';
    this.state.sabotageEndsAt = 0;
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
    this.clearPhaseTimer();
    this.clearAllInputs();
    this.resetMeters();

    this.playerRoles.clear();
    this.matchRoster.clear();
    this.playerTasks.clear();
    this.completedTasks.clear();
    this.playerCooldowns.clear();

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
    if (!player || player.isDetained) {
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

    const role = this.playerRoles.get(client.sessionId);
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
    if (!player || player.isDetained) {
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
    if (!player || player.isDetained) {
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
    if (!player || player.isDetained) {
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
    if (!player || player.isDetained) {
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

    // Otherwise check nearby non-detained player to extort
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

    this.clearPhaseTimer();
    this.clearAllInputs();
    this.playerRoles.clear();
    this.matchRoster.clear();
    this.playerTasks.clear();
    this.completedTasks.clear();
    this.playerCooldowns.clear();
    this.resetMeters();

    this.state.players.forEach((player) => {
      const spawn = this.pickSafeShahbaghSpawn();
      player.x = spawn.x;
      player.y = spawn.y;
      player.facingLeft = false;
      player.currentZone = getZoneAtPosition(spawn.x, spawn.y);
      player.walletTk = 500;
      player.isDetained = false;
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
    this.clearPhaseTimer();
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

    this.broadcast(SERVER_MESSAGES.MATCH_ENDED, payload);
    console.log(
      `[WardRoom] Match ended in ${this.state.roomCode}: winner=${winnerFaction} reason=${winReason}`,
    );
  }

  private stepSimulation(deltaTime: number) {
    if (this.state.phase !== 'lobby' && this.state.phase !== 'street') {
      return;
    }

    // Check Bus Arson countdown expiry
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
      const input = this.inputMap.get(sessionId);
      if (!input || (input.dx === 0 && input.dy === 0)) {
        return;
      }

      const next = stepPlayerPosition(player.x, player.y, input, deltaTime, WALL_RECTS);
      player.x = next.x;
      player.y = next.y;
      player.currentZone = getZoneAtPosition(next.x, next.y);

      if (input.dx !== 0) {
        player.facingLeft = input.dx < 0;
      }
    });
  }

  override onLeave(client: Client, code?: number) {
    const leaving = this.state.players.get(client.sessionId);
    const wasHost = leaving?.isHost === true;
    const leavingRole = this.playerRoles.get(client.sessionId);

    const rosterEntry = this.matchRoster.get(client.sessionId);
    if (rosterEntry && leaving) {
      rosterEntry.walletTk = leaving.walletTk;
      rosterEntry.isDetained = true;
    }

    this.state.players.delete(client.sessionId);
    this.inputMap.delete(client.sessionId);
    this.playerRoles.delete(client.sessionId);
    this.playerTasks.delete(client.sessionId);
    this.completedTasks.delete(client.sessionId);
    this.playerCooldowns.delete(client.sessionId);

    if (wasHost && this.state.players.size > 0) {
      const nextHost = this.state.players.values().next().value;
      if (nextHost) {
        nextHost.isHost = true;
      }
    }

    if (this.state.phase === 'street' || this.state.phase === 'role_reveal') {
      if (leavingRole === 'citizen') {
        this.recalculateCivicStability();
      }
      this.checkAndHandleWin();
    }

    console.log(
      `[WardRoom] Left ${this.state.roomCode}: ${client.sessionId} (code=${code ?? 'unknown'})`,
    );
  }

  override onDispose() {
    this.clearPhaseTimer();
    this.inputMap.clear();
    this.playerRoles.clear();
    this.matchRoster.clear();
    this.playerTasks.clear();
    this.completedTasks.clear();
    this.playerCooldowns.clear();
    console.log(`[WardRoom] Disposed ${this.roomId} (roomCode=${this.state.roomCode})`);
  }
}
