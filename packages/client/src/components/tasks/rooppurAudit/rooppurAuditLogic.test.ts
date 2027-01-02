import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INSPECT_FOCUS_SEC,
  LEDGER_RECT,
  ROW_COUNT,
  TARGET_STAMPS,
  attemptStampAt,
  createInitialAuditState,
  stepAuditSimulation,
} from './rooppurAuditLogic';

function makeSeededRng(seed = 42): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('createInitialAuditState builds 6 non-overlapping rows (3 scams + 3 legit) inside LEDGER_RECT', () => {
  const state = createInitialAuditState(makeSeededRng(101));
  assert.equal(state.rows.length, ROW_COUNT);
  assert.equal(state.rows.filter((r) => r.isScam).length, TARGET_STAMPS);
  assert.equal(state.rows.filter((r) => !r.isScam).length, ROW_COUNT - TARGET_STAMPS);

  for (const row of state.rows) {
    assert.ok(row.rect.x >= LEDGER_RECT.x);
    assert.ok(row.rect.y >= LEDGER_RECT.y);
    assert.ok(row.rect.x + row.rect.w <= LEDGER_RECT.x + LEDGER_RECT.w);
    assert.ok(row.rect.y + row.rect.h <= LEDGER_RECT.y + LEDGER_RECT.h);
  }

  for (let i = 0; i < state.rows.length; i++) {
    for (let j = i + 1; j < state.rows.length; j++) {
      const a = state.rows[i].rect;
      const b = state.rows[j].rect;
      const overlaps =
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y;
      assert.equal(overlaps, false, `Rows ${i} and ${j} overlap`);
    }
  }
});

test('holding lens over scam price zone reveals hidden price and emits scam_exposed', () => {
  const rng = makeSeededRng(202);
  const state = createInitialAuditState(rng);
  const scam = state.rows.find((r) => r.isScam)!;

  // Move lens straight onto the scam row's price center
  state.lensX = scam.priceCenterX;
  state.lensY = scam.priceCenterY;

  let exposed = false;
  const steps = Math.ceil(INSPECT_FOCUS_SEC / 0.025) + 4;
  for (let i = 0; i < steps; i++) {
    const evs = stepAuditSimulation(
      state,
      0.025,
      { x: scam.priceCenterX, y: scam.priceCenterY },
      rng,
    );
    if (evs.some((e) => e.type === 'scam_exposed' && e.row.id === scam.id)) {
      exposed = true;
    }
  }

  assert.equal(exposed, true);
  assert.equal(scam.revealed, true);
  // Adjacent scam rows inside the circular glass (R*0.92 = 51.5px > 35px row height) also focus cleanly
  assert.ok(state.revealedScamCount >= 1);
});

test('attemptStampAt refuses un-inspected rows and ignores legit rows without incrementing stampedCount', () => {
  const rng = makeSeededRng(303);
  const state = createInitialAuditState(rng);
  const scam = state.rows.find((r) => r.isScam)!;
  const legit = state.rows.find((r) => !r.isScam)!;

  // Un-inspected scam row -> need_inspection
  const evUninspected = attemptStampAt(state, scam.priceCenterX, scam.priceCenterY, rng);
  assert.equal(evUninspected.type, 'need_inspection');
  assert.equal(state.stampedCount, 0);
  assert.equal(scam.revealed, false);

  // Inspect legit row until revealed
  state.lensX = legit.priceCenterX;
  state.lensY = legit.priceCenterY;
  for (let i = 0; i < 20; i++) {
    stepAuditSimulation(state, 0.025, { x: legit.priceCenterX, y: legit.priceCenterY }, rng);
  }
  assert.equal(legit.revealed, true);

  // Stamping revealed legit row -> wrong_legit_stamp
  const evWrong = attemptStampAt(state, legit.priceCenterX, legit.priceCenterY, rng);
  assert.equal(evWrong.type, 'wrong_legit_stamp');
  assert.equal(state.stampedCount, 0);
  assert.equal(state.wrongStampCount, 1);
});

test('stamping all 3 revealed scams spawns inkSplatters, completes audit, and emits audit_completed', () => {
  const rng = makeSeededRng(404);
  const state = createInitialAuditState(rng);
  const scams = state.rows.filter((r) => r.isScam);
  assert.equal(scams.length, TARGET_STAMPS);

  let lastEventType = '';
  for (const scam of scams) {
    state.lensX = scam.priceCenterX;
    state.lensY = scam.priceCenterY;
    for (let i = 0; i < 16; i++) {
      stepAuditSimulation(state, 0.025, { x: scam.priceCenterX, y: scam.priceCenterY }, rng);
    }
    assert.equal(scam.revealed, true);
    const ev = attemptStampAt(state, scam.priceCenterX, scam.priceCenterY, rng);
    lastEventType = ev.type;
    assert.equal(scam.stamped, true);
    assert.ok(state.inkSplatters.length >= 10, 'Expected ink droplets after stamp');
  }

  assert.equal(state.stampedCount, TARGET_STAMPS);
  assert.equal(state.completed, true);
  assert.equal(lastEventType, 'audit_completed');
});
