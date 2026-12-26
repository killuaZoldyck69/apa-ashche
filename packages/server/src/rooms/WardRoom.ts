import { schema, t, type SchemaType } from '@colyseus/schema';
import { Room, type Client } from 'colyseus';
import {
  BEAN_COLORS,
  CLIENT_MESSAGES,
  PLAYER_CONFIG,
  ROLE_REVEAL_DURATION_MS,
  ROOM_CONSTANTS,
  SERVER_MESSAGES,
  SHAHBAGH_SPAWN,
  WALL_RECTS,
  assignPhase1Roles,
  evaluateWinCondition,
  generateRoomCode,
  getZoneAtPosition,
  normalizeRoomCode,
  resolveCircleWallCollisions,
  type FactionId,
  type GamePhase,
  type JoinRoomOptions,
  type MatchEndedPayload,
  type MatchEndedPlayer,
  type MoveInputPayload,
  type RoleAssignedPayload,
  type RoleId,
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

  // Strictly private server-only role storage (NEVER exposed on public Schema state).
  private playerRoles = new Map<string, RoleId>();
  private matchRoster = new Map<string, MatchEndedPlayer>();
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
    this.state.winnerFaction = '';
    this.state.winReason = '';
    this.state.phaseEndsAt = 0;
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

    // Update latest stats for still-connected players
    this.state.players.forEach((player, sessionId) => {
      const existing = this.matchRoster.get(sessionId);
      if (existing) {
        existing.walletTk = player.walletTk;
        existing.isDetained = player.isDetained;
      }
    });

    this.state.phase = 'ended';
    this.state.phaseEndsAt = 0;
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

    const rosterEntry = this.matchRoster.get(client.sessionId);
    if (rosterEntry && leaving) {
      rosterEntry.walletTk = leaving.walletTk;
      rosterEntry.isDetained = true;
    }

    this.state.players.delete(client.sessionId);
    this.inputMap.delete(client.sessionId);
    this.playerRoles.delete(client.sessionId);

    if (wasHost && this.state.players.size > 0) {
      const nextHost = this.state.players.values().next().value;
      if (nextHost) {
        nextHost.isHost = true;
      }
    }

    if (this.state.phase === 'street' || this.state.phase === 'role_reveal') {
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
    console.log(`[WardRoom] Disposed ${this.roomId} (roomCode=${this.state.roomCode})`);
  }
}
