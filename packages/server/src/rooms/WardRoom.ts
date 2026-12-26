import { schema, t, type SchemaType } from '@colyseus/schema';
import { Room, type Client } from 'colyseus';
import {
  BEAN_COLORS,
  CLIENT_MESSAGES,
  MAP_BOUNDS,
  PLAYER_CONFIG,
  ROOM_CONSTANTS,
  generateRoomCode,
  normalizeRoomCode,
  type GamePhase,
  type JoinRoomOptions,
  type MoveInputPayload,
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
    x: t.number().default(MAP_BOUNDS.WIDTH / 2),
    y: t.number().default(MAP_BOUNDS.HEIGHT / 2),
    color: t.string().default(BEAN_COLORS[0]),
    isHost: t.boolean().default(false),
    facingLeft: t.boolean().default(false),
  },
  'PlayerState',
);

export type PlayerState = SchemaType<typeof PlayerState>;

export const WardRoomState = schema(
  {
    roomCode: t.string().default(''),
    phase: t.string<GamePhase>().default('lobby'),
    civicStability: t.number().default(50),
    returnPanic: t.number().default(0),
    inflation: t.number().default(0),
    descoPower: t.boolean().default(true),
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
    const jitterX = (Math.random() - 0.5) * 160;
    const jitterY = (Math.random() - 0.5) * 120;
    const spawn = clampToMapBounds(
      MAP_BOUNDS.WIDTH / 2 + jitterX,
      MAP_BOUNDS.HEIGHT / 2 + jitterY,
    );

    const player = new PlayerState();
    player.sessionId = client.sessionId;
    player.name = sanitizePlayerName(options?.name, client.sessionId);
    player.x = spawn.x;
    player.y = spawn.y;
    player.color = pickAvailableBeanColor(usedColors);
    player.isHost = this.state.players.size === 0;
    player.facingLeft = false;

    this.state.players.set(client.sessionId, player);
    this.inputMap.set(client.sessionId, { dx: 0, dy: 0 });

    console.log(
      `[WardRoom] Joined ${this.state.roomCode}: ${player.name} (${client.sessionId}) host=${player.isHost}`,
    );
  }

  private stepSimulation(deltaTime: number) {
    this.state.players.forEach((player, sessionId) => {
      const input = this.inputMap.get(sessionId);
      if (!input || (input.dx === 0 && input.dy === 0)) {
        return;
      }

      const next = stepPlayerPosition(player.x, player.y, input, deltaTime);
      player.x = next.x;
      player.y = next.y;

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
