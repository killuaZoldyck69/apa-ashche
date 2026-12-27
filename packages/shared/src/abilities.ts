import type { HatId } from './cosmetics.js';

export const HANDLER_CONFIG = {
  STARTING_OFFSHORE_TK: 2400,
  BRIBE_AMOUNT_TK: 800,
  DECLINE_FEE_TK: 300,
  SLEEPER_BOOST_COST_TK: 600,
  BRIBE_PANIC_DELTA: 12,
  BRIBE_COOLDOWN_MS: 30_000,
  OFFER_EXPIRES_MS: 12_000,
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

export interface HandlerStateSyncPayload {
  offshoreTk: number;
  bribeReadyAt: number;
  pendingTargetId: string | null;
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
