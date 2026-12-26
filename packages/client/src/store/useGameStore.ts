import { Callbacks, Client, type Room } from '@colyseus/sdk';
import {
  normalizeRoomCode,
  type InteractableDef,
  type JoinRoomOptions,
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
    return 'That ward room is full (10/10 players). Try another code.';
  }
  return raw || 'Could not join the ward room. Please try again.';
}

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
        callbacks.listen('civicStability', (v: number) => set({ civicStability: v })),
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

      const onLeaveHandler = () => {
        if (get().room === room) {
          runCleanups();
          clearToastTimer();
          set({
            status: 'idle',
            room: null,
            mySessionId: null,
            playerCount: 0,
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

  setNearbyInteractable: (item) => {
    const current = get().nearbyInteractable;
    if ((current?.id ?? null) === (item?.id ?? null)) {
      return;
    }
    set({ nearbyInteractable: item });
  },

  toggleMap: () => {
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
