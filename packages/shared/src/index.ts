export type RoleId =
  | 'citizen'
  | 'db_inspector'
  | 'journalist'
  | 'student_lead'
  | 'sheikh_hasina'
  | 'chhatra_league'
  | 'pm_modi'
  | 'muscle';

export {
  COLLISION_RECTS,
  CONNECTORS,
  CORE_OFFSET_X,
  CORE_OFFSET_Y,
  INTERACTABLES,
  MAP_BOUNDS,
  OBSTACLE_RECTS,
  PUBLIC_TOILETS,
  SHAHBAGH_SPAWN,
  SHAHBAGH_SPAWN_POINTS,
  TOILET_CONFIG,
  TRANSIT_CONFIG,
  TRANSIT_NETWORK_META,
  TRANSIT_STATIONS,
  WALL_RECTS,
  WALL_THICKNESS,
  ZONE_RECTS,
  buildPerimeterWalls,
  getPublicToiletById,
  getTransitStationById,
  getTransitStationsByNetwork,
  getZoneAtPosition,
  getZoneMeta,
  resolveCircleWallCollisions,
  type ConnectorStyle,
  type InteractableDef,
  type InteractableKind,
  type MapConnector,
  type ObstacleRect,
  type PublicToiletDef,
  type TransitNetwork,
  type TransitStationDef,
  type WallRect,
  type ZoneId,
  type ZoneRect,
} from './map.js';

export {
  MUSCLE_WEALTH_TARGET_TK,
  ROLE_METADATA,
  ROLE_REVEAL_DURATION_MS,
  assignMatchRoles,
  assignPhase1Roles,
  buildRoleRevealPayload,
  evaluateWinCondition,
  isAlive,
  isCoalitionRole,
  isGhost,
  isImpostorRole,
  isUndergroundRole,
  type FactionId,
  type ImpostorRoleId,
  type MatchEndedPayload,
  type MatchEndedPlayer,
  type MatchErrorPayload,
  type RoleAssignedPayload,
  type RoleMeta,
  type RoleRevealLineupMember,
  type RoleRevealPayload,
  type WinCheckInput,
  type WinCheckPlayer,
  type WinReason,
  type WinResult,
  type YouWereKilledPayload,
} from './roles.js';

export {
  ACTION_COOLDOWNS_MS,
  ALL_PHASE1_TASKS,
  ALL_TASKS,
  CHADA_REWARDS,
  CHAIN_TASK_IDS,
  INTERACT_GRACE_PX,
  KILL_CONFIG,
  SABOTAGE_CONFIG,
  SABOTAGE_DEFINITIONS,
  TASK_DEFINITIONS,
  VENT_ADJACENCY,
  VENT_CYCLE,
  VENT_NETWORKS,
  assignMatchTasks,
  calculateCivicStability,
  computeStaggeredKillReadyAt,
  findAssignedTaskAtInteractable,
  getActiveTaskStep,
  getConnectedVents,
  getInteractableById,
  getKillScaling,
  getNextVentId,
  getRoleKillCooldownMs,
  getTaskByInteractableId,
  getTaskTargetInteractableId,
  getTaskTargetZoneId,
  getVentNetworkId,
  isFloodedZone,
  isWithinInteractRange,
  type ActionToastPayload,
  type ActionToastTone,
  type ActiveSabotage,
  type ChainStepAdvancedPayload,
  type CompleteTaskPayload,
  type CooldownSyncPayload,
  type KillCooldownSyncPayload,
  type KillScalingTier,
  type ResolveSabotagePayload,
  type RooppurLatchPayload,
  type SabotageDef,
  type SabotageFixReadyPayload,
  type SabotageKind,
  type StartSabotageFixPayload,
  type StartTaskPayload,
  type TaskChainStep,
  type TaskDefinition,
  type TaskId,
  type TaskSessionReadyPayload,
  type TaskSyncPayload,
  type TaskTemplateKind,
  type TaskTier,
  type TransitNetworkHint,
  type TriggerSabotagePayload,
  type UseVentPayload,
  type VentNetworkDef,
  type VentNetworkId,
  type VentPuffPayload,
} from './mechanics.js';

export {
  CCTV_CAMERAS,
  CCTV_CONFIG,
  buildSuspectVoiceprintPool,
  isFrequencyMatched,
  stepDescoPower,
  type AudioTapeStatus,
  type AudioTapeSummary,
  type AudioTapesSyncPayload,
  type CctvCameraDef,
  type CctvStatePayload,
  type EvidenceLogSyncPayload,
  type RadarSnapshotPayload,
  type RadarStatePayload,
  type RadarZoneCount,
  type StampEvidencePayload,
  type StampedEvidenceItem,
  type SuspectVoiceprint,
  type TapeEventKind,
  type TransitLogSummary,
  type VerifyAudioTapePayload,
} from './cctv.js';

export {
  HAT_OPTIONS,
  isValidHatId,
  type HatId,
  type HatOption,
} from './cosmetics.js';

export {
  CHHATRA_LEAGUE_CONFIG,
  COALITION_ABILITY_CONFIG,
  HASINA_CONFIG,
  PM_MODI_CONFIG,
  type AbilitySyncPayload,
  type BkashOfferClosedPayload,
  type BkashOfferReceivedPayload,
  type BribeOutcome,
  type ModiStateSyncPayload,
  type RespondBkashBribePayload,
  type SendBkashBribePayload,
  type SetCosmeticsPayload,
} from './abilities.js';

export {
  ALL_BAZAAR_EVENTS,
  BAZAAR_CONFIG,
  BAZAAR_EVENTS,
  PATROL_CONFIG,
  PATROL_WAYPOINTS,
  getEffectivePlayerSpeed,
  getInflationPanicDriftPerSec,
  shouldTriggerCurfewHold,
  stepPatrolAlongWaypoints,
  type BazaarEventKind,
  type BazaarEventMeta,
  type BazaarEventSyncPayload,
  type CurfewStoppedPayload,
  type PatrolStepResult,
  type PatrolWaypoint,
} from './patrolAndEvents.js';

export {
  JOYSTICK_CONFIG,
  RECONNECT_CONFIG,
  computeJoystickVector,
} from './mobile.js';

export {
  MATCH_PRESETS,
  MATCH_SETTING_BOUNDS,
  isValidMatchPreset,
  sanitizeMatchSettings,
  type MatchPresetId,
  type MatchSettings,
} from './settings.js';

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

export {
  GRAFFITI_PALETTE,
  GRAFFITI_STAMP_IDS,
  MAX_ARTWORK_JSON_BYTES,
  MAX_GRAFFITI_STAMPS,
  MAX_GRAFFITI_STROKES,
  MAX_POINTS_PER_STROKE,
  MAX_SHAHBAGH_MURALS,
  computeArtworkEffortRatio,
  createFallbackGraffitiArtwork,
  pickNextMuralSlot,
  sanitizeGraffitiArtwork,
  type GraffitiArtworkPayload,
  type GraffitiStampId,
  type GraffitiStampPlacement,
  type GraffitiStroke,
  type PublishedShahbaghMural,
  type ShahbaghMuralPostedPayload,
} from './graffitiArt.js';

export type GamePhase =
  | 'lobby'
  | 'role_reveal'
  | 'street'
  | 'boithok'
  | 'ejection'
  | 'ended';

export const ROOM_CONSTANTS = {
  MIN_PLAYERS: 5,
  MAX_PLAYERS: 12,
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
  '#14b8a6', // Teal
  '#92400e', // Brown
] as const;

export const CLIENT_MESSAGES = {
  MOVE_INPUT: 'move_input',
  START_MATCH: 'start_match',
  PLAY_AGAIN: 'play_again',
  START_TASK: 'start_task',
  COMPLETE_TASK: 'complete_task',
  TRIGGER_SABOTAGE: 'trigger_sabotage',
  START_SABOTAGE_FIX: 'start_sabotage_fix',
  ROOPPUR_LATCH_CONSOLE: 'rooppur_latch_console',
  RESOLVE_SABOTAGE: 'resolve_sabotage',
  USE_VENT: 'use_vent',
  SKIM_CHADA: 'skim_chada',
  KILL_PLAYER: 'kill_player',
  REPORT_BODY: 'report_body',
  CALL_BOITHOK: 'call_boithok',
  CAST_VOTE: 'cast_vote',
  SEND_BOITHOK_CHAT: 'send_boithok_chat',
  OPEN_CCTV: 'open_cctv',
  CLOSE_CCTV: 'close_cctv',
  OPEN_RADAR: 'open_radar',
  CLOSE_RADAR: 'close_radar',
  VERIFY_AUDIO_TAPE: 'verify_audio_tape',
  STAMP_EVIDENCE: 'stamp_evidence',
  SET_COSMETICS: 'set_cosmetics',
  SEND_BKASH_BRIBE: 'send_bkash_bribe',
  RESPOND_BKASH_BRIBE: 'respond_bkash_bribe',
  USE_HASINA_GASLIGHT: 'use_hasina_gaslight',
  USE_CL_OBRODH: 'use_cl_obrodh',
  INSPECT_OBRODH_SLIP: 'inspect_obrodh_slip',
  USE_MODI_LEVERAGE: 'use_modi_leverage',
  USE_FACT_CHECK: 'use_fact_check',
  USE_CIVIC_RALLY: 'use_civic_rally',
  STABILIZE_BAZAAR: 'stabilize_bazaar',
  UPDATE_MATCH_SETTINGS: 'update_match_settings',
  TRANSIT_BOARD: 'transit_board',
  TOILET_TOGGLE: 'toilet_toggle',
} as const;

export const SERVER_MESSAGES = {
  ROLE_ASSIGNED: 'role_assigned',
  ROLE_REVEAL_PAYLOAD: 'ROLE_REVEAL_PAYLOAD',
  YOU_WERE_KILLED: 'YOU_WERE_KILLED',
  MATCH_ENDED: 'match_ended',
  MATCH_ERROR: 'match_error',
  TASK_SYNC: 'task_sync',
  TASK_SESSION_READY: 'task_session_ready',
  SABOTAGE_FIX_READY: 'sabotage_fix_ready',
  CHAIN_STEP_ADVANCED: 'chain_step_advanced',
  VENT_PUFF: 'vent_puff',
  RADAR_STATE: 'radar_state',
  RADAR_SNAPSHOT: 'radar_snapshot',
  ACTION_TOAST: 'action_toast',
  COOLDOWN_SYNC: 'cooldown_sync',
  KILL_COOLDOWN_SYNC: 'kill_cooldown_sync',
  KILL_COMMOTION: 'kill_commotion',
  BREAKING_NEWS: 'breaking_news',
  BOITHOK_STARTED: 'boithok_started',
  BOITHOK_CHAT: 'boithok_chat',
  EJECTION_RESULT: 'ejection_result',
  CCTV_STATE: 'cctv_state',
  AUDIO_TAPES_SYNC: 'audio_tapes_sync',
  EVIDENCE_LOG_SYNC: 'evidence_log_sync',
  HANDLER_STATE_SYNC: 'handler_state_sync',
  BKASH_OFFER_RECEIVED: 'bkash_offer_received',
  BKASH_OFFER_CLOSED: 'bkash_offer_closed',
  ABILITY_SYNC: 'ability_sync',
  CURFEW_STOPPED: 'curfew_stopped',
  BAZAAR_EVENT_SYNC: 'bazaar_event_sync',
  TRANSIT_ARRIVAL: 'transit_arrival',
  TRANSIT_STATE: 'transit_state',
  SHAHBAGH_MURAL_POSTED: 'shahbagh_mural_posted',
} as const;

export interface KillPlayerPayload {
  targetSessionId: string;
}

export interface ReportBodyPayload {
  bodyId: string;
}

export interface KillCommotionPayload {
  x: number;
  y: number;
  radiusPx: number;
  loud: boolean;
}

export interface BreakingNewsPayload {
  headline: string;
  banglaHeadline: string;
  tone: 'danger' | 'warning' | 'info';
  endsAt: number;
}

export interface UseHasinaGaslightPayload {
  mode: 'broadcast' | 'frame_job';
}

export interface InspectObrodhSlipPayload {
  slipId: string;
}

export interface UseModiLeveragePayload {
  mode: 'supply_squeeze' | 'grid_hold';
}

export interface TransitBoardPayload {
  stationId: string;
  targetStationId: string;
}

export interface TransitArrivalPayload {
  stationId: string;
  network: import('./map.js').TransitNetwork;
  color: string;
  x: number;
  y: number;
}

export interface ToiletTogglePayload {
  toiletId: string;
}

export interface TransitAndToiletSyncPayload {
  boardingStationId: string | null;
  targetStationId: string | null;
  boardingEndsAt: number;
  transitReadyAt: number;
  toiletReadyAt: number;
  toiletEjectAt: number;
}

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
