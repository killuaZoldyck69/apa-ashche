import assert from 'node:assert/strict';
import test from 'node:test';
import {
  HAT_OPTIONS,
  MUSCLE_WEALTH_TARGET_TK,
  assignMatchRoles,
  assignPhase1Roles,
  evaluateWinCondition,
  isCoalitionRole,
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
    sleeper: 0,
    handler: 0,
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

test('assignMatchRoles returns exact counts for 2, 3, 4, 5, 6, 8, and 10 players', () => {
  assert.equal(assignPhase1Roles, assignMatchRoles);
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(2), () => 0.42)), {
    sleeper: 0,
    handler: 1,
    db_inspector: 1,
    journalist: 0,
    student_lead: 0,
    muscle: 0,
    citizen: 0,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(3), () => 0.42)), {
    sleeper: 0,
    handler: 1,
    db_inspector: 0,
    journalist: 1,
    student_lead: 0,
    muscle: 1,
    citizen: 0,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(4), () => 0.42)), {
    sleeper: 1,
    handler: 0,
    db_inspector: 1,
    journalist: 1,
    student_lead: 0,
    muscle: 1,
    citizen: 0,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(5), () => 0.42)), {
    sleeper: 1,
    handler: 1,
    db_inspector: 1,
    journalist: 1,
    student_lead: 1,
    muscle: 0,
    citizen: 0,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(6), () => 0.42)), {
    sleeper: 1,
    handler: 1,
    db_inspector: 1,
    journalist: 1,
    student_lead: 1,
    muscle: 1,
    citizen: 0,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(8), () => 0.42)), {
    sleeper: 1,
    handler: 1,
    db_inspector: 1,
    journalist: 1,
    student_lead: 1,
    muscle: 1,
    citizen: 2,
  });
  assert.deepEqual(countRoles(assignMatchRoles(makeIds(10), () => 0.42)), {
    sleeper: 2,
    handler: 1,
    db_inspector: 1,
    journalist: 1,
    student_lead: 1,
    muscle: 1,
    citizen: 3,
  });
});

test('faction helpers classify all 7 roles accurately', () => {
  for (const r of ['citizen', 'db_inspector', 'journalist', 'student_lead'] as RoleId[]) {
    assert.equal(isCoalitionRole(r), true, `${r} should be coalition`);
    assert.equal(isUndergroundRole(r), false, `${r} should not be underground`);
  }
  for (const r of ['sleeper', 'handler'] as RoleId[]) {
    assert.equal(isUndergroundRole(r), true, `${r} should be underground`);
    assert.equal(isCoalitionRole(r), false, `${r} should not be coalition`);
  }
  assert.equal(isCoalitionRole('muscle'), false);
  assert.equal(isUndergroundRole('muscle'), false);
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

  const r1 = assignMatchRoles(makeIds(6), mkRng(123));
  const r2 = assignMatchRoles(makeIds(6), mkRng(123));
  assert.deepEqual(Array.from(r1.entries()), Array.from(r2.entries()));
});

test('evaluateWinCondition requires ALL Underground agents (sleeper + handler) detained', () => {
  // Sleeper detained but Handler still active -> match continues
  assert.equal(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 40,
      players: [
        { role: 'citizen', isDetained: false, walletTk: 500 },
        { role: 'sleeper', isDetained: true, walletTk: 500 },
        { role: 'handler', isDetained: false, walletTk: 500 },
      ],
    }),
    null,
  );

  // Both Sleeper and Handler detained -> coalition wins
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 40,
      players: [
        { role: 'citizen', isDetained: false, walletTk: 500 },
        { role: 'sleeper', isDetained: true, walletTk: 500 },
        { role: 'handler', isDetained: true, walletTk: 500 },
      ],
    }),
    { winnerFaction: 'coalition', winReason: 'sleepers_detained' },
  );

  // Muscle wealth win
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 40,
      players: [
        { role: 'handler', isDetained: false, walletTk: 500 },
        { role: 'muscle', isDetained: false, walletTk: MUSCLE_WEALTH_TARGET_TK },
      ],
    }),
    { winnerFaction: 'syndicate', winReason: 'muscle_wealth' },
  );

  // Civic stability win & Return panic win
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 100,
      returnPanic: 25,
      players: [{ role: 'handler', isDetained: false, walletTk: 500 }],
    }),
    { winnerFaction: 'coalition', winReason: 'civic_stability' },
  );
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 100,
      players: [{ role: 'handler', isDetained: false, walletTk: 500 }],
    }),
    { winnerFaction: 'underground', winReason: 'return_panic' },
  );

  // Inactive phases -> null
  assert.equal(
    evaluateWinCondition({
      phase: 'lobby',
      civicStability: 100,
      returnPanic: 100,
      players: [{ role: 'handler', isDetained: false, walletTk: 500 }],
    }),
    null,
  );
});
