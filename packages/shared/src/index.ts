export type RoleId = 'citizen' | 'sleeper' | 'muscle';

export {
  INTERACTABLES,
  MAP_BOUNDS,
  SHAHBAGH_SPAWN,
  WALL_RECTS,
  ZONE_RECTS,
  getZoneAtPosition,
  getZoneMeta,
  resolveCircleWallCollisions,
  type InteractableDef,
  type InteractableKind,
  type WallRect,
  type ZoneId,
  type ZoneRect,
} from './map.js';

export {
  MUSCLE_WEALTH_TARGET_TK,
  ROLE_METADATA,
  ROLE_REVEAL_DURATION_MS,
  assignPhase1Roles,
  evaluateWinCondition,
  type FactionId,
  type MatchEndedPayload,
  type MatchEndedPlayer,
  type MatchErrorPayload,
  type RoleAssignedPayload,
  type RoleMeta,
  type WinCheckInput,
  type WinCheckPlayer,
  type WinReason,
  type WinResult,
} from './roles.js';

export {
  ACTION_COOLDOWNS_MS,
  ALL_PHASE1_TASKS,
  CHADA_REWARDS,
  INTERACT_GRACE_PX,
  TASK_DEFINITIONS,
  VENT_CYCLE,
  calculateCivicStability,
  getInteractableById,
  getNextVentId,
  getTaskByInteractableId,
  isWithinInteractRange,
  type ActionToastPayload,
  type ActionToastTone,
  type ActiveSabotage,
  type CompleteTaskPayload,
  type CooldownSyncPayload,
  type ResolveSabotagePayload,
  type SabotageKind,
  type TaskDefinition,
  type TaskId,
  type TaskSyncPayload,
  type TriggerSabotagePayload,
  type UseVentPayload,
} from './mechanics.js';

export {
  JOYSTICK_CONFIG,
  RECONNECT_CONFIG,
  computeJoystickVector,
} from './mobile.js';

export {
  BOITHOK_CONFIG,
  QUICK_CHAT_LINES,
  tallyBoithokVotes,
  type BoithokChatMessage,
  type BoithokStartedPayload,
  type CastVotePayload,
  type EjectionOutcome,
  type EjectionResultPayload,
  type QuickChatTone,
  type SendBoithokChatPayload,
  type VoteTallyResult,
} from './boithok.js';

export type GamePhase =
  | 'lobby'
  | 'role_reveal'
  | 'street'
  | 'boithok'
  | 'ejection'
  | 'ended';

export const ROOM_CONSTANTS = {
  MIN_PLAYERS: 4,
  MAX_PLAYERS: 10,
  DEFAULT_PORT: 2567,
} as const;

export const PLAYER_CONFIG = {
  SPEED: 240,
  TICK_RATE: 20,
  MAX_NAME_LENGTH: 16,
  RADIUS: 22,
} as const;

export const BEAN_COLORS = [
  '#3b82f6', // Blue
  '#ef4444', // Red
  '#22c55e', // Green
  '#ec4899', // Pink
  '#f97316', // Orange
  '#eab308', // Yellow
  '#a855f7', // Purple
  '#06b6d4', // Cyan
  '#84cc16', // Lime
  '#f8fafc', // White
] as const;

export const CLIENT_MESSAGES = {
  MOVE_INPUT: 'move_input',
  START_MATCH: 'start_match',
  PLAY_AGAIN: 'play_again',
  COMPLETE_TASK: 'complete_task',
  TRIGGER_SABOTAGE: 'trigger_sabotage',
  RESOLVE_SABOTAGE: 'resolve_sabotage',
  USE_VENT: 'use_vent',
  SKIM_CHADA: 'skim_chada',
  CALL_BOITHOK: 'call_boithok',
  CAST_VOTE: 'cast_vote',
  SEND_BOITHOK_CHAT: 'send_boithok_chat',
} as const;

export const SERVER_MESSAGES = {
  ROLE_ASSIGNED: 'role_assigned',
  MATCH_ENDED: 'match_ended',
  MATCH_ERROR: 'match_error',
  TASK_SYNC: 'task_sync',
  ACTION_TOAST: 'action_toast',
  COOLDOWN_SYNC: 'cooldown_sync',
  BOITHOK_STARTED: 'boithok_started',
  BOITHOK_CHAT: 'boithok_chat',
  EJECTION_RESULT: 'ejection_result',
} as const;

export interface MoveInputPayload {
  dx: number;
  dy: number;
}

export interface JoinRoomOptions {
  roomCode: string;
  name: string;
}

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += ROOM_CODE_ALPHABET[Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)];
  }
  return code;
}
