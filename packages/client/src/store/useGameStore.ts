import { Callbacks, Client, type Room } from '@colyseus/sdk';
import {
  normalizeRoomCode,
  type JoinRoomOptions,
} from '@apa-ashche/shared';
import { create } from 'zustand';
import type { WardRoomState } from '../../../server/src/rooms/WardRoom.js';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';

interface GameStoreState {
  status: ConnectionStatus;
  roomCode: string;
  playerName: string;
  mySessionId: string | null;
  playerCount: number;
  errorMessage: string | null;
  room: Room<unknown, WardRoomState> | null;
  connectToRoom: (name: string, rawRoomCode: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
  clearError: () => void;
}

const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || 'ws://localhost:2567';

let activeCleanups: Array<() => void> = [];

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

export const useGameStore = create<GameStoreState>((set, get) => ({
  status: 'idle',
  roomCode: '',
  playerName: '',
  mySessionId: null,
  playerCount: 0,
  errorMessage: null,
  room: null,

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

      const callbacks = Callbacks.get(room);
      const syncPlayerCount = () => {
        const count = room.state?.players?.size ?? 0;
        set({ playerCount: count });
      };

      const offAdd = callbacks.onAdd(
        'players',
        () => {
          syncPlayerCount();
        },
        true,
      );
      const offRemove = callbacks.onRemove('players', () => {
        syncPlayerCount();
      });

      const onLeaveHandler = () => {
        if (get().room === room) {
          runCleanups();
          set({
            status: 'idle',
            room: null,
            mySessionId: null,
            playerCount: 0,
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

      activeCleanups = [offAdd, offRemove];

      set({
        status: 'connected',
        room,
        roomCode: room.state?.roomCode || roomCode,
        mySessionId: room.sessionId,
        playerCount: room.state?.players?.size ?? 1,
        errorMessage: null,
      });
    } catch (err) {
      runCleanups();
      set({
        status: 'error',
        room: null,
        mySessionId: null,
        playerCount: 0,
        errorMessage: formatConnectionError(err),
      });
    }
  },

  leaveRoom: async () => {
    const room = get().room;
    runCleanups();
    set({
      status: 'idle',
      room: null,
      mySessionId: null,
      playerCount: 0,
      errorMessage: null,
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
}));
