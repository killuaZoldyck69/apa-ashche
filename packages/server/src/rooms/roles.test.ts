import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MUSCLE_WEALTH_TARGET_TK,
  assignMatchRoles,
  assignPhase1Roles,
  evaluateWinCondition,
  isCoalitionRole,
  type RoleId,
} from '@apa-ashche/shared';

function countRoles(roles: Map<string, RoleId>) {
  const counts = { citizen: 0, db_inspector: 0, sleeper: 0, muscle: 0 };
  roles.forEach((role) => {
    counts[role] += 1;
  });
  return counts;
}

function makeIds(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `p${i + 1}`);
}

test('assignPhase1Roles/assignMatchRoles returns expected counts for 2, 3, 4, 6, 7, and 10 players', () => {
  assert.equal(assignPhase1Roles, assignMatchRoles);
  assert.deepEqual(countRoles(assignPhase1Roles(makeIds(2), () => 0.42)), {
    sleeper: 1,
    db_inspector: 1,
    muscle: 0,
    citizen: 0,
  });
  assert.deepEqual(countRoles(assignPhase1Roles(makeIds(3), () => 0.42)), {
    sleeper: 1,
    db_inspector: 1,
    muscle: 1,
    citizen: 0,
  });
  assert.deepEqual(countRoles(assignPhase1Roles(makeIds(4), () => 0.42)), {
    sleeper: 1,
    db_inspector: 1,
    muscle: 1,
    citizen: 1,
  });
  assert.deepEqual(countRoles(assignPhase1Roles(makeIds(6), () => 0.42)), {
    sleeper: 1,
    db_inspector: 1,
    muscle: 1,
    citizen: 3,
  });
  assert.deepEqual(countRoles(assignPhase1Roles(makeIds(7), () => 0.42)), {
    sleeper: 2,
    db_inspector: 1,
    muscle: 1,
    citizen: 3,
  });
  assert.deepEqual(countRoles(assignPhase1Roles(makeIds(10), () => 0.42)), {
    sleeper: 2,
    db_inspector: 1,
    muscle: 1,
    citizen: 6,
  });
});

test('isCoalitionRole includes citizen and db_inspector only', () => {
  assert.equal(isCoalitionRole('citizen'), true);
  assert.equal(isCoalitionRole('db_inspector'), true);
  assert.equal(isCoalitionRole('sleeper'), false);
  assert.equal(isCoalitionRole('muscle'), false);
});

test('assignPhase1Roles shuffles deterministically with a seeded RNG', () => {
  const mkRng = (seed: number) => {
    let s = seed;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  };

  const r1 = assignPhase1Roles(makeIds(6), mkRng(123));
  const r2 = assignPhase1Roles(makeIds(6), mkRng(123));
  assert.deepEqual(Array.from(r1.entries()), Array.from(r2.entries()));
});

test('evaluateWinCondition handles all 4 win branches and active/inactive phases', () => {
  const basePlayers = [
    { role: 'citizen' as RoleId, isDetained: false, walletTk: 500 },
    { role: 'sleeper' as RoleId, isDetained: false, walletTk: 500 },
    { role: 'muscle' as RoleId, isDetained: false, walletTk: 1200 },
  ];

  // Ongoing match -> null
  assert.equal(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 60,
      returnPanic: 40,
      players: basePlayers,
    }),
    null,
  );

  // Inactive phases -> null
  assert.equal(
    evaluateWinCondition({
      phase: 'lobby',
      civicStability: 100,
      returnPanic: 100,
      players: basePlayers,
    }),
    null,
  );
  assert.equal(
    evaluateWinCondition({
      phase: 'ended',
      civicStability: 100,
      returnPanic: 0,
      players: basePlayers,
    }),
    null,
  );

  // Branch 1: civic_stability
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 100,
      returnPanic: 25,
      players: basePlayers,
    }),
    { winnerFaction: 'coalition', winReason: 'civic_stability' },
  );

  // Branch 2: return_panic
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 100,
      players: basePlayers,
    }),
    { winnerFaction: 'underground', winReason: 'return_panic' },
  );

  // Branch 3: sleepers_detained
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 40,
      players: [
        { role: 'citizen', isDetained: false, walletTk: 500 },
        { role: 'sleeper', isDetained: true, walletTk: 500 },
      ],
    }),
    { winnerFaction: 'coalition', winReason: 'sleepers_detained' },
  );

  // Branch 4: muscle_wealth
  assert.deepEqual(
    evaluateWinCondition({
      phase: 'street',
      civicStability: 30,
      returnPanic: 40,
      players: [
        { role: 'citizen', isDetained: false, walletTk: 500 },
        { role: 'sleeper', isDetained: false, walletTk: 500 },
        { role: 'muscle', isDetained: false, walletTk: MUSCLE_WEALTH_TARGET_TK },
      ],
    }),
    { winnerFaction: 'syndicate', winReason: 'muscle_wealth' },
  );
});
