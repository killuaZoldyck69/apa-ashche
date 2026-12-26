import { Callbacks, Client, type Room } from '@colyseus/sdk';
import {
  CLIENT_MESSAGES,
  SERVER_MESSAGES,
  normalizeRoomCode,
  type ActionToastPayload,
  type ActionToastTone,
  type ActiveSabotage,
  type CooldownSyncPayload,
  type GamePhase,
  type InteractableDef,
  type JoinRoomOptions,
  type MatchEndedPayload,
  type MatchErrorPayload,
  type RoleAssignedPayload,
  type RoleId,
  type SabotageKind,
  type TaskId,
  type TaskSyncPayload,
  type ZoneId,
} from '@apa-ashche/shared';
import { create } from 'zustand';
import type {
  PlayerState,
  WardRoomState,
} from '../../../server/src/rooms/WardRoom.js';

export type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';
export type ActiveModal = null | TaskId | 'defuse_arson' | 'sabotage_menu';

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

  // Street mechanics state
  activeSabotage: ActiveSabotage;
  sabotageEndsAt: number;
  assignedTasks: TaskId[];
  completedTasks: TaskId[];
  sabotageReadyAt: number;
  ventReadyAt: number;
  chadaReadyAt: number;
  activeModal: ActiveModal;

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
  toastTone: ActionToastTone;

  connectToRoom: (name: string, rawRoomCode: string) => Promise<void>;
  leaveRoom: () => Promise<void>;
  clearError: () => void;
  startMatch: () => void;
  playAgain: () => void;
  toggleHideRoleBadge: () => void;
  setActiveModal: (modal: ActiveModal) => void;
  completeTask: (taskId: TaskId) => void;
  triggerSabotage: (kind: SabotageKind) => void;
  resolveSabotage: (kind: SabotageKind) => void;
  useVent: (fromVentId: string) => void;
  skimChada: () => void;
  setNearbyInteractable: (item: InteractableDef | null) => void;
  toggleMap: () => void;
  setMapOpen: (open: boolean) => void;
  showToast: (message: string, tone?: ActionToastTone) => void;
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

const DEFAULT_MECHANICS_STATE = {
  activeSabotage: '' as ActiveSabotage,
  sabotageEndsAt: 0,
  assignedTasks: [] as TaskId[],
  completedTasks: [] as TaskId[],
  sabotageReadyAt: 0,
  ventReadyAt: 0,
  chadaReadyAt: 0,
  activeModal: null as ActiveModal,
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
  toastTone: 'info' as ActionToastTone,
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
  ...DEFAULT_MECHANICS_STATE,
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
              ...DEFAULT_MECHANICS_STATE,
            });
          } else if (nextPhase === 'role_reveal' || nextPhase === 'ended') {
            set({ phase: nextPhase, isMapOpen: false, activeModal: null });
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
        callbacks.listen('activeSabotage', (sab: ActiveSabotage) =>
          set({ activeSabotage: sab }),
        ),
        callbacks.listen('sabotageEndsAt', (ts: number) =>
          set({ sabotageEndsAt: ts }),
        ),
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
            activeModal: null,
          });
        },
      );

      const offError = room.onMessage(
        SERVER_MESSAGES.MATCH_ERROR,
        (payload: MatchErrorPayload) => {
          get().showToast(payload.message, 'danger');
        },
      );

      const offTaskSync = room.onMessage(
        SERVER_MESSAGES.TASK_SYNC,
        (payload: TaskSyncPayload) => {
          set({
            assignedTasks: payload.assignedTasks,
            completedTasks: payload.completedTasks,
          });
        },
      );

      const offCooldownSync = room.onMessage(
        SERVER_MESSAGES.COOLDOWN_SYNC,
        (payload: CooldownSyncPayload) => {
          set({
            sabotageReadyAt: payload.sabotageReadyAt,
            ventReadyAt: payload.ventReadyAt,
            chadaReadyAt: payload.chadaReadyAt,
          });
        },
      );

      const offToast = room.onMessage(
        SERVER_MESSAGES.ACTION_TOAST,
        (payload: ActionToastPayload) => {
          get().showToast(payload.message, payload.tone);
        },
      );

      cleanups.push(
        offRole,
        offEnded,
        offError,
        offTaskSync,
        offCooldownSync,
        offToast,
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
            ...DEFAULT_MATCH_STATE,
            ...DEFAULT_MECHANICS_STATE,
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
        ...DEFAULT_MECHANICS_STATE,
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
        ...DEFAULT_MECHANICS_STATE,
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
      ...DEFAULT_MECHANICS_STATE,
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
      get().showToast('Could not send start match request.', 'danger');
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
      get().showToast('Could not return to lobby.', 'danger');
    }
  },

  toggleHideRoleBadge: () => {
    set((state) => ({ hideRoleBadge: !state.hideRoleBadge }));
  },

  setActiveModal: (modal) => {
    set({ activeModal: modal, isMapOpen: modal ? false : get().isMapOpen });
  },

  completeTask: (taskId) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.COMPLETE_TASK, { taskId });
    } catch {
      get().showToast('Failed to submit task.', 'danger');
    }
  },

  triggerSabotage: (kind) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.TRIGGER_SABOTAGE, { kind });
      set({ activeModal: null });
    } catch {
      get().showToast('Failed to trigger sabotage.', 'danger');
    }
  },

  resolveSabotage: (kind) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.RESOLVE_SABOTAGE, { kind });
    } catch {
      get().showToast('Failed to resolve sabotage.', 'danger');
    }
  },

  useVent: (fromVentId) => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.USE_VENT, { fromVentId });
    } catch {
      get().showToast('Failed to enter Storm Vent.', 'danger');
    }
  },

  skimChada: () => {
    const room = get().room;
    if (!room) return;
    try {
      room.send(CLIENT_MESSAGES.SKIM_CHADA);
    } catch {
      get().showToast('Failed to skim Chada.', 'danger');
    }
  },

  setNearbyInteractable: (item) => {
    const current = get().nearbyInteractable;
    if ((current?.id ?? null) === (item?.id ?? null)) {
      return;
    }
    set({ nearbyInteractable: item });
  },

  toggleMap: () => {
    const { phase, activeModal } = get();
    if (activeModal !== null || (phase !== 'lobby' && phase !== 'street')) {
      return;
    }
    set((state) => ({ isMapOpen: !state.isMapOpen }));
  },

  setMapOpen: (open) => {
    set({ isMapOpen: open });
  },

  showToast: (message, tone = 'info') => {
    clearToastTimer();
    set({ toastMessage: message, toastTone: tone });
    toastTimer = window.setTimeout(() => {
      set({ toastMessage: null });
      toastTimer = null;
    }, 3000);
  },
}));
