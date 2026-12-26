import { schema, t, type SchemaType } from '@colyseus/schema';
import { Room, type Client } from 'colyseus';
import {
  BEAN_COLORS,
  CLIENT_MESSAGES,
  PLAYER_CONFIG,
  ROOM_CONSTANTS,
  SHAHBAGH_SPAWN,
  WALL_RECTS,
  generateRoomCode,
  getZoneAtPosition,
  normalizeRoomCode,
  resolveCircleWallCollisions,
  type GamePhase,
  type JoinRoomOptions,
  type MoveInputPayload,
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
  },
  'PlayerState',
);

export type PlayerState = SchemaType<typeof PlayerState>;

export const WardRoomState = schema(
  {
    roomCode: t.string().default(''),
    phase: t.string<GamePhase>().default('lobby'),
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

  private inputMap = new Map<string, MoveInputPayload>();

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
      this.inputMap.set(client.sessionId, normalizeMoveInput(payload));
    });

    this.setSimulationInterval(
      (deltaTime) => this.stepSimulation(deltaTime),
      1000 / PLAYER_CONFIG.TICK_RATE,
    );

    console.log(`[WardRoom] Created ${this.roomId} (roomCode=${roomCode})`);
  }

  override onJoin(client: Client, options?: Partial<JoinRoomOptions>) {
    const usedColors = Array.from(this.state.players.values()).map((p) => p.color);
    const jitterX = (Math.random() - 0.5) * 140;
    const jitterY = (Math.random() - 0.5) * 100;
    const resolved = resolveCircleWallCollisions(
      SHAHBAGH_SPAWN.x + jitterX,
      SHAHBAGH_SPAWN.y + jitterY,
      PLAYER_CONFIG.RADIUS,
      WALL_RECTS,
    );
    const spawn = clampToMapBounds(resolved.x, resolved.y);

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

    this.state.players.set(client.sessionId, player);
    this.inputMap.set(client.sessionId, { dx: 0, dy: 0 });

    console.log(
      `[WardRoom] Joined ${this.state.roomCode}: ${player.name} (${client.sessionId}) zone=${player.currentZone} host=${player.isHost}`,
    );
  }

  private stepSimulation(deltaTime: number) {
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

    this.state.players.delete(client.sessionId);
    this.inputMap.delete(client.sessionId);

    if (wasHost && this.state.players.size > 0) {
      const nextHost = this.state.players.values().next().value;
      if (nextHost) {
        nextHost.isHost = true;
      }
    }

    console.log(
      `[WardRoom] Left ${this.state.roomCode}: ${client.sessionId} (code=${code ?? 'unknown'})`,
    );
  }

  override onDispose() {
    this.inputMap.clear();
    console.log(`[WardRoom] Disposed ${this.roomId} (roomCode=${this.state.roomCode})`);
  }
}
