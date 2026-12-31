import type { HatId } from './cosmetics.js';

export const PM_MODI_CONFIG = {
  STARTING_OFFSHORE_TK: 2700,
  BRIBE_AMOUNT_TK: 800,
  DECLINE_FEE_TK: 300,
  FAST_TRACK_COST_TK: 900,
  FAST_TRACK_MAX_USES: 2,
  BRIBE_PANIC_DELTA: 12,
  BRIBE_COOLDOWN_MS: 35_000,
  OFFER_EXPIRES_MS: 12_000,
  VIP_TRANSIT_CAST_MS: 700,
  VIP_TRANSIT_ZONES: ['hsia_airport', 'rooppur_atomic', 'desco_hq'] as const,
  LEVERAGE_MAX_USES: 2,
  LEVERAGE_COOLDOWN_MS: 55_000,
  SUPPLY_SQUEEZE_INFLATION_DELTA: 0.25,
  GRID_HOLD_POWER_DELTA: -30,
  CHYRON_MS: 5_000,
} as const;

export const HASINA_CONFIG = {
  GASLIGHT_MAX_USES: 2,
  GASLIGHT_COOLDOWN_MS: 55_000,
  BROADCAST_PANIC_DELTA: 10,
  BROADCAST_CCTV_SCRAMBLE_MS: 10_000,
  BROADCAST_DEEPFAKE_COUNT: 2,
  BROADCAST_CHYRON_MS: 5_000,
  FRAME_JOB_RADIUS_PX: 160,
  FRAME_JOB_HEAT_MS: 18_000,
  FRAME_JOB_WARNING_DELAY_MS: 5_000,
} as const;

export const CHHATRA_LEAGUE_CONFIG = {
  ADRENALINE_SPEED_PX: 269,
  ADRENALINE_SPEED_MULT: 269 / 240,
  ADRENALINE_AFTER_KILL_MS: 4_000,
  KILL_HEAT_MS: 14_000,
  OBRODH_RADIUS_PX: 130,
  OBRODH_COOLDOWN_MS: 35_000,
  OBRODH_BARRICADE_MS: 14_000,
  OBRODH_SHOVE_SLOW_MS: 3_500,
  OBRODH_SHOVE_SLOW_MULT: 0.6,
  OBRODH_SHOVE_STEAL_TK: 350,
  OBRODH_HEAT_MS: 10_000,
  OBRODH_SLIP_DURATION_MS: 20_000,
} as const;

export const COALITION_ABILITY_CONFIG = {
  FACT_CHECK_PANIC_DELTA: -8,
  FACT_CHECK_COOLDOWN_MS: 40_000,
  FACT_CHECK_MAX_USES: 2,
  RALLY_DURATION_MS: 12_000,
  RALLY_INFLATION_DELTA: -0.08,
  RALLY_COOLDOWN_MS: 45_000,
  RALLY_MAX_USES: 2,
} as const;

export type BribeOutcome = 'accepted' | 'declined' | 'expired';

export interface SetCosmeticsPayload {
  color?: string;
  hat?: HatId;
}

export interface SendBkashBribePayload {
  targetSessionId: string;
}

export interface RespondBkashBribePayload {
  offerId: string;
  accept: boolean;
}

export interface ModiStateSyncPayload {
  offshoreTk: number;
  bribeReadyAt: number;
  pendingTargetId: string | null;
  fastTrackUsesLeft: number;
}

export interface BkashOfferReceivedPayload {
  offerId: string;
  amountTk: number;
  expiresAt: number;
}

export interface BkashOfferClosedPayload {
  offerId: string;
  outcome: BribeOutcome;
}

export interface AbilitySyncPayload {
  readyAt: number;
  usesLeft: number;
}
