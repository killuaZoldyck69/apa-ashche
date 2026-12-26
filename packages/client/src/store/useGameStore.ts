import { Callbacks, Client, type Room } from '@colyseus/sdk';
import {
  CLIENT_MESSAGES,
  SERVER_MESSAGES,
  normalizeRoomCode,
  type GamePhase,
  type InteractableDef,
  type JoinRoomOptions,
  type MatchEndedPayload,
  type MatchErrorPayload,
  type RoleAssignedPayload,
  type RoleId,
  type ZoneId,
} from '@apa-ashche/shared';
import { create } from 'zustand';
import type {
  PlayerState,
  WardRoomState,
} from '../../../server/src/rooms/WardRoom.js';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';

interface GameStoreState {
  status: ConnectionStatus;
  roomCode: string;
  playerName: string;
  mySessionId: string | null;
  playerCount: number;
  errorMessage: string | null;
  room: Room<unknown, WardRoomState> | null;

  // Match lifecycle & secret role state
  phase: GamePhase;
  phaseEndsAt: number;
  isHost: boolean;
  myColor: string;
  myRole: RoleId | null;
  teammates: Array<{ sessionId: string; name: string }>;
  sleeperCount: number;
  muscleCount: number;
  matchResult: MatchEndedPayload | null;
  hideRoleBadge: boolean;

  // Authoritative telemetry & local player HUD state
  civicStability: number;
  returnPanic: number;
  inflation: number;
  descoPower: number;
  currentZone: ZoneId;
  walletTk: number;

  // Client UI bridge state
  nearbyInteractable: InteractableDef | null;
  isMapOpen: boolean;
  toastMessage: string | null;

  connectToRoom: (name: string, rawRoomCode: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
  clearError: () => void;
  startMatch: () => void;
  playAgain: () => void;
  toggleHideRoleBadge: () => void;
  setNearbyInteractable: (item: InteractableDef | null) => void;
  toggleMap: () => void;
  setMapOpen: (open: boolean) => void;
  showToast: (message: string) => void;
}

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || 'ws://localhost:2567';

let activeCleanups: Array<() => void> = [];
let toastTimer: number | null = null;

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
    return 'Cannot reach Ward 10 server. Make sure the server is running on port 2567.';
  }
  if (/locked|full|maxclients/i.test(raw)) {
    return 'That ward room is locked or full. Try another code.';
  }
  return raw || 'Could not join the ward room. Please try again.';
}

const DEFAULT_MATCH_STATE = {
  phase: 'lobby' as GamePhase,
  phaseEndsAt: 0,
  isHost: false,
  myColor: '#3b82f6',
  myRole: null as RoleId | null,
  teammates: [] as Array<{ sessionId: string; name: string }>,
  sleeperCount: 0,
  muscleCount: 0,
  matchResult: null as MatchEndedPayload | null,
  hideRoleBadge: false,
};

const DEFAULT_HUD_STATE = {
  civicStability: 0,
  returnPanic: 15,
  inflation: 1.25,
  descoPower: 100,
  currentZone: 'shahbagh' as ZoneId,
  walletTk: 500,
  nearbyInteractable: null as InteractableDef | null,
  isMapOpen: false,
  toastMessage: null as string | null,
};

export const useGameStore = create<GameStoreState>((set, get) => ({
  status: 'idle',
  roomCode: '',
  playerName: '',
  mySessionId: null,
  playerCount: 0,
  errorMessage: null,
  room: null,
  ...DEFAULT_MATCH_STATE,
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
    set({
      status: 'connecting',
      roomCode,
      playerName: trimmedName,
      errorMessage: null,
    });

    try {
      const client = new Client(SERVER_URL);
      const joinOptions: JoinRoomOptions = {
        roomCode,
        name: trimmedName,
      };
      const room = await client.joinOrCreate<WardRoomState>(
        'ward_room',
        joinOptions,
      );

      runCleanups();
      clearToastTimer();

      const callbacks = Callbacks.get(room);
      const cleanups: Array<() => void> = [];

      const syncPlayerCount = () => {
        const count = room.state?.players?.size ?? 0;
        set({ playerCount: count });
      };

      cleanups.push(
        callbacks.listen('phase', (nextPhase: GamePhase) => {
          if (nextPhase === 'lobby') {
            set({
              phase: nextPhase,
              myRole: null,
              teammates: [],
              sleeperCount: 0,
              muscleCount: 0,
              matchResult: null,
              hideRoleBadge: false,
              isMapOpen: false,
            });
          } else if (nextPhase === 'role_reveal' || nextPhase === 'ended') {
            set({ phase: nextPhase, isMapOpen: false });
          } else {
            set({ phase: nextPhase });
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
      );

      cleanups.push(
        callbacks.onAdd(
          'players',
          (player: PlayerState, sessionId: string) => {
            syncPlayerCount();
            if (sessionId === room.sessionId) {
              cleanups.push(
                callbacks.listen(player, 'isHost', (isHost: boolean) => {
                  set({ isHost });
                }),
                callbacks.listen(player, 'color', (color: string) => {
                  set({ myColor: color });
                }),
                callbacks.listen(player, 'currentZone', (zone: ZoneId) => {
                  set({ currentZone: zone });
                }),
                callbacks.listen(player, 'walletTk', (tk: number) => {
                  set({ walletTk: tk });
                }),
              );
            }
          },
          true,
        ),
        callbacks.onRemove('players', () => {
          syncPlayerCount();
        }),
      );

      const offRole = room.onMessage(
        SERVER_MESSAGES.ROLE_ASSIGNED,
        (payload: RoleAssignedPayload) => {
          set({
            myRole: payload.role,
            teammates: payload.teammates,
            sleeperCount: payload.sleeperCount,
            muscleCount: payload.muscleCount,
            matchResult: null,
            hideRoleBadge: false,
          });
        },
      );

      const offEnded = room.onMessage(
        SERVER_MESSAGES.MATCH_ENDED,
        (payload: MatchEndedPayload) => {
          set({
            matchResult: payload,
            isMapOpen: false,
          });
        },
      );

      const offError = room.onMessage(
        SERVER_MESSAGES.MATCH_ERROR,
        (payload: MatchErrorPayload) => {
          get().showToast(payload.message);
        },
      );

      cleanups.push(offRole, offEnded, offError);

      const onLeaveHandler = () => {
        if (get().room === room) {
          runCleanups();
          clearToastTimer();
          set({
            status: 'idle',
            room: null,
            mySessionId: null,
            playerCount: 0,
            ...DEFAULT_MATCH_STATE,
            ...DEFAULT_HUD_STATE,
          });
        }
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

      set({
        status: 'connected',
        room,
        roomCode: room.state?.roomCode || roomCode,
        mySessionId: room.sessionId,
        playerCount: room.state?.players?.size ?? 1,
        errorMessage: null,
        ...DEFAULT_MATCH_STATE,
        ...DEFAULT_HUD_STATE,
      });
    } catch (err) {
      runCleanups();
      clearToastTimer();
      set({
        status: 'error',
        room: null,
        mySessionId: null,
        playerCount: 0,
        errorMessage: formatConnectionError(err),
        ...DEFAULT_MATCH_STATE,
        ...DEFAULT_HUD_STATE,
      });
    }
  },

  leaveRoom: async () => {
    const room = get().room;
    runCleanups();
    clearToastTimer();
    set({
      status: 'idle',
      room: null,
      mySessionId: null,
      playerCount: 0,
      errorMessage: null,
      ...DEFAULT_MATCH_STATE,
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

  clearError: () => {
    set((state) => ({
      errorMessage: null,
      status: state.status === 'error' ? 'idle' : state.status,
    }));
  },

  startMatch: () => {
    const room = get().room;
    if (!room) {
      return;
    }
    try {
      room.send(CLIENT_MESSAGES.START_MATCH);
    } catch {
      get().showToast('Could not send start match request.');
    }
  },

  playAgain: () => {
    const room = get().room;
    if (!room) {
      return;
    }
    try {
      room.send(CLIENT_MESSAGES.PLAY_AGAIN);
    } catch {
      get().showToast('Could not return to lobby.');
    }
  },

  toggleHideRoleBadge: () => {
    set((state) => ({ hideRoleBadge: !state.hideRoleBadge }));
  },

  setNearbyInteractable: (item) => {
    const current = get().nearbyInteractable;
    if ((current?.id ?? null) === (item?.id ?? null)) {
      return;
    }
    set({ nearbyInteractable: item });
  },

  toggleMap: () => {
    const phase = get().phase;
    if (phase !== 'lobby' && phase !== 'street') {
      return;
    }
    set((state) => ({ isMapOpen: !state.isMapOpen }));
  },

  setMapOpen: (open) => {
    set({ isMapOpen: open });
  },

  showToast: (message) => {
    clearToastTimer();
    set({ toastMessage: message });
    toastTimer = window.setTimeout(() => {
      set({ toastMessage: null });
      toastTimer = null;
    }, 2600);
  },
}));
