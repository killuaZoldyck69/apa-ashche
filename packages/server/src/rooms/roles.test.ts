import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BEAN_COLORS,
  HAT_OPTIONS,
  KILL_CONFIG,
  MUSCLE_WEALTH_TARGET_TK,
  ROLE_REVEAL_DURATION_MS,
  ROOM_CONSTANTS,
  assignMatchRoles,
  assignPhase1Roles,
  buildRoleRevealPayload,
  computeStaggeredKillReadyAt,
  evaluateWinCondition,
  getEffectivePlayerSpeed,
  getKillScaling,
  getRoleKillCooldownMs,
  isAlive,
  isCoalitionRole,
  isGhost,
  isImpostorRole,
  isUndergroundRole,
  isValidHatId,
  type RoleId,
} from '@apa-ashche/shared';

function countRoles(roles: Map<string, RoleId>) {
  const counts: Record<RoleId, number> = {
    citizen: 0,
    db_inspector: 0,
    journalist: 0,
    student_lead: 0,
    sheikh_hasina: 0,
    chhatra_league: 0,
    pm_modi: 0,
    muscle: 0,
  };
  roles.forEach((role) => {
    counts[role] += 1;
  });
  return counts;
}

function makeIds(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `p${i + 1}`);
}

test('ROOM_CONSTANTS and BEAN_COLORS support strict 5–12 player lobbies', () => {
  assert.equal(ROOM_CONSTANTS.MIN_PLAYERS, 5);
  assert.equal(ROOM_CONSTANTS.MAX_PLAYERS, 12);
  assert.equal(BEAN_COLORS.length, 12);
  assert.equal(new Set(BEAN_COLORS).size, 12);
});

test('assignMatchRoles rejects < 5 and > 12 players', () => {
  for (const n of [0, 1, 2, 3, 4, 13, 20]) {
    assert.throws(() => assignMatchRoles(makeIds(n), () => 0.42), RangeError);
  }
});

test('assignMatchRoles returns exact counts for 5–12 players (1/2/3 impostors)', () => {
  assert.equal(assignPhase1Roles, assignMatchRoles);
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(5), () => 0.42)), {
    sheikh_hasina: 1,
    chhatra_league: 0,
    pm_modi: 0,
    db_inspector: 1,
    journalist: 1,
    student_lead: 1,
    muscle: 0,
    citizen: 1,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(6), () => 0.42)), {
    sheikh_hasina: 1,
    chhatra_league: 0,
    pm_modi: 0,
    db_inspector: 1,
    journalist: 1,
    student_lead: 1,
    muscle: 1,
    citizen: 1,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(7), () => 0.42)), {
    sheikh_hasina: 1,
    chhatra_league: 1,
    pm_modi: 0,
    db_inspector: 1,
    journalist: 1,
    student_lead: 1,
    muscle: 1,
    citizen: 1,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(9), () => 0.42)), {
    sheikh_hasina: 1,
    chhatra_league: 1,
    pm_modi: 0,
    db_inspector: 1,
    journalist: 1,
    student_lead: 1,
    muscle: 1,
    citizen: 3,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(10), () => 0.42)), {
    sheikh_hasina: 1,
    chhatra_league: 1,
    pm_modi: 1,
    db_inspector: 1,
    journalist: 1,
    student_lead: 1,
    muscle: 1,
    citizen: 3,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(12), () => 0.42)), {
    sheikh_hasina: 1,
    chhatra_league: 1,
    pm_modi: 1,
    db_inspector: 1,
    journalist: 1,
    student_lead: 1,
    muscle: 1,
    citizen: 5,
  });
});

test('faction and ghost helpers classify all 8 roles and killed/detained accurately', () => {
  assert.equal(isImpostorRole, isUndergroundRole);
  for (const r of ['citizen', 'db_inspector', 'journalist', 'student_lead'] as RoleId[]) {
    assert.equal(isCoalitionRole(r), true, `${r} should be coalition`);
    assert.equal(isImpostorRole(r), false, `${r} should not be impostor`);
  }
  for (const r of ['sheikh_hasina', 'chhatra_league', 'pm_modi'] as RoleId[]) {
    assert.equal(isImpostorRole(r), true, `${r} should be impostor`);
    assert.equal(isCoalitionRole(r), false, `${r} should not be coalition`);
  }
  assert.equal(isCoalitionRole('muscle'), false);
  assert.equal(isImpostorRole('muscle'), false);

  assert.equal(isAlive({ isDetained: false, isKilled: false }), true);
  assert.equal(isGhost({ isDetained: false, isKilled: false }), false);
  assert.equal(isGhost({ isDetained: true, isKilled: false }), true);
  assert.equal(isGhost({ isDetained: false, isKilled: true }), true);
  assert.equal(isAlive({ isDetained: false, isKilled: true }), false);
});

test('cosmetic hat validation accepts only the 6 defined hats', () => {
  assert.equal(HAT_OPTIONS.length, 6);
  for (const opt of HAT_OPTIONS) {
    assert.equal(isValidHatId(opt.id), true);
  }
  assert.equal(isValidHatId('crown'), false);
  assert.equal(isValidHatId(123), false);
});

test('assignMatchRoles shuffles deterministically with a seeded RNG', () => {
  const mkRng = (seed: number) => {
    let s = seed;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  };

  const r1 = assignMatchRoles(makeIds(10), mkRng(123));
  const r2 = assignMatchRoles(makeIds(10), mkRng(123));
  assert.deepEqual(Array.from(r1.entries()), Array.from(r2.entries()));
});

test('evaluateWinCondition enforces strict priority including impostor_parity and impostors_detained', () => {
  // 1. Civic stability wins over everything else
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 100,
      returnPanic: 100,
      players: [{ role: 'sheikh_hasina', isDetained: false, walletTk: 500 }],
    }),
    { winnerFaction: 'coalition', winReason: 'civic_stability' },
  );

  // 2. Return panic beats impostors_detained / parity
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 40,
      returnPanic: 100,
      players: [
        { role: 'sheikh_hasina', isDetained: true, walletTk: 500 },
        { role: 'citizen', isDetained: false, walletTk: 500 },
      ],
    }),
    { winnerFaction: 'underground', winReason: 'return_panic' },
  );

  // 3. Partial elimination -> match continues (2 citizens vs 1 active impostor)
  assert.equal(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 40,
      players: [
        { role: 'citizen', isDetained: false, walletTk: 500 },
        { role: 'db_inspector', isDetained: false, walletTk: 500 },
        { role: 'sheikh_hasina', isDetained: true, walletTk: 500 },
        { role: 'pm_modi', isDetained: false, walletTk: 500 },
      ],
    }),
    null,
  );

  // 4. All impostors detained/killed -> coalition wins
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 40,
      players: [
        { role: 'citizen', isDetained: false, walletTk: 500 },
        { role: 'sheikh_hasina', isDetained: true, walletTk: 500 },
        { role: 'chhatra_league', isDetained: false, isKilled: true, walletTk: 500 },
      ],
    }),
    { winnerFaction: 'coalition', winReason: 'impostors_detained' },
  );

  // 5. Parity wins (1 imp vs 1 non-imp) even if muscle hit wealth target
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 40,
      players: [
        { role: 'sheikh_hasina', isDetained: false, walletTk: 500 },
        { role: 'muscle', isDetained: false, walletTk: MUSCLE_WEALTH_TARGET_TK },
      ],
    }),
    { winnerFaction: 'underground', winReason: 'impostor_parity' },
  );

  // 6. Muscle wealth wins when no parity
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 40,
      players: [
        { role: 'sheikh_hasina', isDetained: false, walletTk: 500 },
        { role: 'citizen', isDetained: false, walletTk: 500 },
        { role: 'muscle', isDetained: false, walletTk: MUSCLE_WEALTH_TARGET_TK },
      ],
    }),
    { winnerFaction: 'syndicate', winReason: 'muscle_wealth' },
  );

  // Inactive phases -> null
  assert.equal(
    evaluateWinCondition({
      phase: 'lobby',
      civicStability: 100,
      returnPanic: 100,
      players: [{ role: 'pm_modi', isDetained: false, walletTk: 500 }],
    }),
    null,
  );
});

test('KILL_CONFIG lobby scaling, cooldowns, stagger floor, and speed modifiers', () => {
  assert.equal(KILL_CONFIG.KILL_RADIUS_PX, 110);
  assert.equal(KILL_CONFIG.REPORT_RADIUS_PX, 130);
  assert.equal(KILL_CONFIG.PANIC_ON_BODY_REPORT, 5);
  assert.equal(KILL_CONFIG.POST_SABOTAGE_GRACE_MS, 15_000);

  assert.equal(getKillScaling(5).startLockMs, 18_000);
  assert.equal(getKillScaling(6).teamStaggerMs, 0);
  assert.equal(getKillScaling(7).startLockMs, 22_000);
  assert.equal(getKillScaling(9).teamStaggerMs, 8_000);
  assert.equal(getKillScaling(10).startLockMs, 25_000);
  assert.equal(getKillScaling(12).teamStaggerMs, 10_000);

  assert.equal(getRoleKillCooldownMs('sheikh_hasina', 5), 28_000);
  assert.equal(getRoleKillCooldownMs('chhatra_league', 8), 30_000);
  assert.equal(getRoleKillCooldownMs('pm_modi', 12), 42_000);

  assert.equal(computeStaggeredKillReadyAt(1_000, 10_000, 8_000), 18_000);
  assert.equal(computeStaggeredKillReadyAt(25_000, 10_000, 8_000), 25_000);

  // Speed modifiers stack multiplicatively
  assert.ok(Math.abs(getEffectivePlayerSpeed(240, '', { isAdrenaline: true }) - 269) < 1e-6);
  assert.ok(Math.abs(getEffectivePlayerSpeed(240, '', { isSlowed: true }) - 144) < 1e-6);
  assert.ok(
    Math.abs(
      getEffectivePlayerSpeed(240, 'fuel_hike', { isAdrenaline: true }) - 269 * 0.88,
    ) < 1e-6,
  );
});

test('ROLE_REVEAL_DURATION_MS is 5500ms and buildRoleRevealPayload never leaks hidden roles', () => {
  assert.equal(ROLE_REVEAL_DURATION_MS, 5_500);

  const roster = [
    { sessionId: 'c1', name: 'Rahim', color: '#3b82f6', hatId: 'police_cap', role: 'db_inspector' as RoleId },
    { sessionId: 'c2', name: 'Karim', color: '#22c55e', hatId: 'none', role: 'citizen' as RoleId },
    { sessionId: 'i1', name: 'Apa', color: '#ef4444', hatId: 'neta_shades', role: 'sheikh_hasina' as RoleId },
    { sessionId: 'i2', name: 'BCL', color: '#f97316', hatId: 'none', role: 'chhatra_league' as RoleId },
    { sessionId: 'm1', name: 'Mastan', color: '#eab308', hatId: 'none', role: 'muscle' as RoleId },
  ];

  // Coalition viewer: all 5 players, viewer first, ZERO role properties on any entry
  const coalPayload = buildRoleRevealPayload('c1', roster);
  assert.equal(coalPayload.myRole, 'db_inspector');
  assert.equal(coalPayload.myFaction, 'coalition');
  assert.equal(coalPayload.impostorCount, 2);
  assert.equal(coalPayload.durationMs, 5_500);
  assert.equal(coalPayload.lineup.length, 5);
  assert.equal(coalPayload.lineup[0].sessionId, 'c1');
  for (const m of coalPayload.lineup) {
    assert.equal('role' in m, false, `Coalition payload leaked role on ${m.sessionId}`);
  }

  // Syndicate (muscle) viewer: ONLY self, ZERO role properties
  const synPayload = buildRoleRevealPayload('m1', roster);
  assert.equal(synPayload.myRole, 'muscle');
  assert.equal(synPayload.myFaction, 'syndicate');
  assert.equal(synPayload.impostorCount, 2);
  assert.equal(synPayload.lineup.length, 1);
  assert.equal(synPayload.lineup[0].sessionId, 'm1');
  assert.equal('role' in synPayload.lineup[0], false);

  // Impostor viewer: ONLY Impostors, viewer first, teammate roles populated
  const impPayload = buildRoleRevealPayload('i2', roster);
  assert.equal(impPayload.myRole, 'chhatra_league');
  assert.equal(impPayload.myFaction, 'underground');
  assert.equal(impPayload.impostorCount, 2);
  assert.equal(impPayload.lineup.length, 2);
  assert.equal(impPayload.lineup[0].sessionId, 'i2');
  assert.equal(impPayload.lineup[0].role, 'chhatra_league');
  assert.equal(impPayload.lineup[1].sessionId, 'i1');
  assert.equal(impPayload.lineup[1].role, 'sheikh_hasina');
});
