import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DESTRUCTION_BITE_THRESHOLD,
  JAM_COOLDOWN_MS,
  SAFE_RELEASE_Y,
  SHREDDER_SLOT_Y,
  createInitialShredderState,
  hitTestSheet,
  stepShredderSimulation,
  triggerMotorJam,
} from './shredderRescueLogic.js';

function makeRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('createInitialShredderState spawns initial audit sheet inside feed area with valid bounds', () => {
  const state = createInitialShredderState(makeRng(7));
  assert.equal(state.sheets.length, 1);
  const first = state.sheets[0];
  assert.equal(first.kind, 'audit');
  assert.equal(first.status, 'feeding');
  assert.ok(first.x >= 128 && first.x <= 392);
  assert.equal(hitTestSheet(state.sheets, first.x, first.y + 40), first.id);
});

test('Tug-of-war applies downward motorResistance when biting and softens when motor is jammed', () => {
  const rng = makeRng(11);
  const running = createInitialShredderState(rng);
  const jammed = createInitialShredderState(rng);

  const sRun = running.sheets[0];
  const sJam = jammed.sheets[0];
  sRun.y = SHREDDER_SLOT_Y - sRun.h * 0.5;
  sJam.y = sRun.y;
  sRun.status = 'grabbed';
  sJam.status = 'grabbed';

  assert.equal(triggerMotorJam(jammed, 1_000), true);
  // Attempting jam again inside cooldown fails cleanly
  assert.equal(triggerMotorJam(jammed, 1_000 + JAM_COOLDOWN_MS - 100), false);

  stepShredderSimulation(running, 0.05, 1_050, { sheetId: sRun.id, x: 260, y: sRun.y - 40 }, rng);
  stepShredderSimulation(jammed, 0.05, 1_050, { sheetId: sJam.id, x: 260, y: sJam.y - 40 }, rng);

  assert.ok(
    sJam.y < sRun.y,
    `Jammed shredder should pull up much more easily (jammed y=${sJam.y.toFixed(1)} vs running y=${sRun.y.toFixed(1)})`,
  );
  assert.ok(sRun.tension > 0, 'Running teeth tug should produce positive tension');
});

test('Pulling audit above SAFE_RELEASE_Y rescues it and preserves maxShredFraction; junk emits junk_rejected', () => {
  const state = createInitialShredderState(makeRng(3));
  const audit = state.sheets[0];
  audit.maxShredFraction = 0.42;
  audit.status = 'grabbed';
  audit.y = SAFE_RELEASE_Y + 4;

  const evs = stepShredderSimulation(state, 0.05, 200, { sheetId: audit.id, x: 260, y: 20 });
  const rescueEv = evs.find((e) => e.type === 'audit_rescued');
  assert.ok(rescueEv, 'Expected audit_rescued event');
  assert.equal(rescueEv.closeCall, true);
  assert.equal(state.rescuedCount, 1);
  assert.equal(audit.maxShredFraction, 0.42);

  // Junk memo pulled into tray bounces back with zero rescuedCount gain
  const junkState = createInitialShredderState(makeRng(4));
  const junk = junkState.sheets[0];
  junk.kind = 'junk';
  junk.status = 'grabbed';
  junk.y = SAFE_RELEASE_Y + 4;
  const junkEvs = stepShredderSimulation(junkState, 0.05, 200, { sheetId: junk.id, x: 260, y: 20 });
  assert.ok(junkEvs.some((e) => e.type === 'junk_rejected'));
  assert.equal(junkState.rescuedCount, 0);
});

test('Audit sheet reaching DESTRUCTION_BITE_THRESHOLD shreds, spawns confetti, and enqueues replacement audit', () => {
  const state = createInitialShredderState(makeRng(21));
  const sh = state.sheets[0];
  sh.y = SHREDDER_SLOT_Y - sh.h * (1 - DESTRUCTION_BITE_THRESHOLD) + 2;
  const auditCountBefore = state.deck.filter((t) => t.kind === 'audit').length;

  const evs = stepShredderSimulation(state, 0.05, 500, null, makeRng(22));
  assert.ok(evs.some((e) => e.type === 'audit_shredded'));
  assert.equal(state.shreddedAuditCount, 1);
  assert.ok(state.confettiStrips.length >= 14, 'Expected confetti strips in bin window');
  assert.equal(
    state.deck.filter((t) => t.kind === 'audit').length,
    auditCountBefore + 1,
    'Replacement audit file must be enqueued to prevent soft-lock',
  );
});
