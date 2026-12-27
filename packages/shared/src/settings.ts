export type MatchPresetId = 'standard' | 'turbo' | 'chaos';

export interface MatchSettings {
  preset: MatchPresetId;
  discussionSec: number;
  votingSec: number;
  sabotageCooldownSec: number;
  patrolDeployPanic: number;
  muscleWinTargetTk: number;
  bazaarEventsEnabled: boolean;
}

export const MATCH_SETTING_BOUNDS = {
  discussionSec: { min: 5, max: 25 },
  votingSec: { min: 20, max: 75 },
  sabotageCooldownSec: { min: 15, max: 60 },
  patrolDeployPanic: { min: 30, max: 80 },
  muscleWinTargetTk: { min: 3000, max: 7500 },
} as const;

export const MATCH_PRESETS: Record<MatchPresetId, MatchSettings> = {
  standard: {
    preset: 'standard',
    discussionSec: 10,
    votingSec: 45,
    sabotageCooldownSec: 30,
    patrolDeployPanic: 50,
    muscleWinTargetTk: 5000,
    bazaarEventsEnabled: true,
  },
  turbo: {
    preset: 'turbo',
    discussionSec: 8,
    votingSec: 30,
    sabotageCooldownSec: 20,
    patrolDeployPanic: 45,
    muscleWinTargetTk: 3500,
    bazaarEventsEnabled: true,
  },
  chaos: {
    preset: 'chaos',
    discussionSec: 10,
    votingSec: 35,
    sabotageCooldownSec: 18,
    patrolDeployPanic: 35,
    muscleWinTargetTk: 4000,
    bazaarEventsEnabled: true,
  },
};

export function isValidMatchPreset(val: unknown): val is MatchPresetId {
  return val === 'standard' || val === 'turbo' || val === 'chaos';
}

function clampInt(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.round(value)));
}

/**
 * Applies preset defaults first if `input.preset` switches to a different valid
 * preset, then safely clamps every numeric field into its allowed bounds.
 */
export function sanitizeMatchSettings(
  input: Partial<MatchSettings> | null | undefined,
  current?: MatchSettings,
): MatchSettings {
  const safeInput = input ?? {};
  let base: MatchSettings = current
    ? { ...current }
    : { ...MATCH_PRESETS.standard };

  if (
    safeInput.preset !== undefined &&
    isValidMatchPreset(safeInput.preset) &&
    safeInput.preset !== base.preset
  ) {
    base = { ...MATCH_PRESETS[safeInput.preset] };
  }

  return {
    preset: base.preset,
    discussionSec: clampInt(
      safeInput.discussionSec,
      base.discussionSec,
      MATCH_SETTING_BOUNDS.discussionSec.min,
      MATCH_SETTING_BOUNDS.discussionSec.max,
    ),
    votingSec: clampInt(
      safeInput.votingSec,
      base.votingSec,
      MATCH_SETTING_BOUNDS.votingSec.min,
      MATCH_SETTING_BOUNDS.votingSec.max,
    ),
    sabotageCooldownSec: clampInt(
      safeInput.sabotageCooldownSec,
      base.sabotageCooldownSec,
      MATCH_SETTING_BOUNDS.sabotageCooldownSec.min,
      MATCH_SETTING_BOUNDS.sabotageCooldownSec.max,
    ),
    patrolDeployPanic: clampInt(
      safeInput.patrolDeployPanic,
      base.patrolDeployPanic,
      MATCH_SETTING_BOUNDS.patrolDeployPanic.min,
      MATCH_SETTING_BOUNDS.patrolDeployPanic.max,
    ),
    muscleWinTargetTk: clampInt(
      safeInput.muscleWinTargetTk,
      base.muscleWinTargetTk,
      MATCH_SETTING_BOUNDS.muscleWinTargetTk.min,
      MATCH_SETTING_BOUNDS.muscleWinTargetTk.max,
    ),
    bazaarEventsEnabled:
      typeof safeInput.bazaarEventsEnabled === 'boolean'
        ? safeInput.bazaarEventsEnabled
        : base.bazaarEventsEnabled,
  };
}
