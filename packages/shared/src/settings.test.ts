import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateWinCondition } from './roles.js';
import {
  MATCH_PRESETS,
  MATCH_SETTING_BOUNDS,
  isValidMatchPreset,
  sanitizeMatchSettings,
  type MatchPresetId,
} from './settings.js';

test('MATCH_PRESETS expose exact standard, turbo, and chaos profiles', () => {
  assert.deepEqual(MATCH_PRESETS.standard, {
    preset: 'standard',
    discussionSec: 10,
    votingSec: 45,
    sabotageCooldownSec: 30,
    patrolDeployPanic: 50,
    muscleWinTargetTk: 5000,
    bazaarEventsEnabled: true,
  });

  assert.deepEqual(MATCH_PRESETS.turbo, {
    preset: 'turbo',
    discussionSec: 8,
    votingSec: 30,
    sabotageCooldownSec: 20,
    patrolDeployPanic: 45,
    muscleWinTargetTk: 3500,
    bazaarEventsEnabled: true,
  });

  assert.deepEqual(MATCH_PRESETS.chaos, {
    preset: 'chaos',
    discussionSec: 10,
    votingSec: 35,
    sabotageCooldownSec: 18,
    patrolDeployPanic: 35,
    muscleWinTargetTk: 4000,
    bazaarEventsEnabled: true,
  });
});

test('sanitizeMatchSettings clamps all numeric fields into valid bounds', () => {
  const low = sanitizeMatchSettings({
    discussionSec: -5,
    votingSec: 1,
    sabotageCooldownSec: 0,
    patrolDeployPanic: 5,
    muscleWinTargetTk: 500,
  });
  assert.equal(low.discussionSec, MATCH_SETTING_BOUNDS.discussionSec.min);
  assert.equal(low.votingSec, MATCH_SETTING_BOUNDS.votingSec.min);
  assert.equal(
    low.sabotageCooldownSec,
    MATCH_SETTING_BOUNDS.sabotageCooldownSec.min,
  );
  assert.equal(
    low.patrolDeployPanic,
    MATCH_SETTING_BOUNDS.patrolDeployPanic.min,
  );
  assert.equal(
    low.muscleWinTargetTk,
    MATCH_SETTING_BOUNDS.muscleWinTargetTk.min,
  );

  const high = sanitizeMatchSettings({
    discussionSec: 999,
    votingSec: 999,
    sabotageCooldownSec: 999,
    patrolDeployPanic: 999,
    muscleWinTargetTk: 99999,
  });
  assert.equal(high.discussionSec, MATCH_SETTING_BOUNDS.discussionSec.max);
  assert.equal(high.votingSec, MATCH_SETTING_BOUNDS.votingSec.max);
  assert.equal(
    high.sabotageCooldownSec,
    MATCH_SETTING_BOUNDS.sabotageCooldownSec.max,
  );
  assert.equal(
    high.patrolDeployPanic,
    MATCH_SETTING_BOUNDS.patrolDeployPanic.max,
  );
  assert.equal(
    high.muscleWinTargetTk,
    MATCH_SETTING_BOUNDS.muscleWinTargetTk.max,
  );
});

test('sanitizeMatchSettings handles NaN, Infinity, -Infinity, and invalid presets', () => {
  assert.equal(isValidMatchPreset('turbo'), true);
  assert.equal(isValidMatchPreset('extreme'), false);

  const result = sanitizeMatchSettings(
    {
      preset: 'invalid' as MatchPresetId,
      discussionSec: Number.NaN,
      votingSec: Number.POSITIVE_INFINITY,
      sabotageCooldownSec: Number.NEGATIVE_INFINITY,
      patrolDeployPanic: Number.NaN,
      muscleWinTargetTk: Number.POSITIVE_INFINITY,
    },
    MATCH_PRESETS.chaos,
  );

  assert.deepEqual(result, MATCH_PRESETS.chaos);
});

test('sanitizeMatchSettings applies preset defaults first, then explicit overrides', () => {
  const switched = sanitizeMatchSettings(
    { preset: 'turbo' },
    MATCH_PRESETS.standard,
  );
  assert.deepEqual(switched, MATCH_PRESETS.turbo);

  const overridden = sanitizeMatchSettings(
    { preset: 'chaos', votingSec: 60, bazaarEventsEnabled: false },
    MATCH_PRESETS.standard,
  );
  assert.equal(overridden.preset, 'chaos');
  assert.equal(overridden.discussionSec, MATCH_PRESETS.chaos.discussionSec);
  assert.equal(overridden.votingSec, 60);
  assert.equal(
    overridden.sabotageCooldownSec,
    MATCH_PRESETS.chaos.sabotageCooldownSec,
  );
  assert.equal(overridden.bazaarEventsEnabled, false);
});

test('evaluateWinCondition honors custom muscleWinTargetTk', () => {
  const players = [
    { role: 'pm_modi' as const, isDetained: false, walletTk: 0 },
    { role: 'citizen' as const, isDetained: false, walletTk: 500 },
    { role: 'muscle' as const, isDetained: false, walletTk: 3600 },
  ];

  assert.equal(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 20,
      returnPanic: 25,
      players,
    }),
    null,
  );

  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 20,
      returnPanic: 25,
      players,
      muscleWinTargetTk: MATCH_PRESETS.turbo.muscleWinTargetTk,
    }),
    { winnerFaction: 'syndicate', winReason: 'muscle_wealth' },
  );
});
