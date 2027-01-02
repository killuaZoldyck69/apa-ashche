import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COLLISION_RECTS,
  INTERACTABLES,
  OBSTACLE_RECTS,
  TASK_DEFINITIONS,
  getZoneMeta,
  resolveCircleWallCollisions,
} from '@apa-ashche/shared';
import {
  PAY_TRAY_RECT,
  RAID_DODGE_BONUS,
  RAID_MIN_PROGRESS,
  RAID_TRIGGER_PROGRESS,
  TEMPO_MAX,
  TEMPO_MIN,
  createInitialTongiRoomState,
  hitTestBanknote,
  releaseBanknote,
  stepTongiRoomSimulation,
} from './tongiRoomLogic.js';

const fixedRng = () => 0.4;

test('tongi_bosti_room is registered, inside zone, collision-free, and >= 95px from Tongi siblings', () => {
  const inter = INTERACTABLES.find((i) => i.id === 'tongi_bosti_room');
  assert.ok(inter, 'tongi_bosti_room missing from INTERACTABLES');
  assert.equal(inter.kind, 'task');
  assert.equal(inter.zoneId, 'tongi_mazar_bosti');
  assert.equal(inter.radius, 90);

  const def = TASK_DEFINITIONS.tongi_bosti_room;
  assert.ok(def, 'tongi_bosti_room missing from TASK_DEFINITIONS');
  assert.equal(def.zoneId, 'tongi_mazar_bosti');
  assert.equal(def.interactableId, 'tongi_bosti_room');
  assert.equal(def.tier, 'core');
  assert.equal(def.minDurationMs, 1_500);
  assert.equal(def.rewardTk, 200);
  assert.equal(def.inflationDelta, -0.04);

  const zone = getZoneMeta('tongi_mazar_bosti');
  assert.ok(
    inter.x >= zone.x + 22 &&
      inter.x <= zone.x + zone.w - 22 &&
      inter.y >= zone.y + 22 &&
      inter.y <= zone.y + zone.h - 22,
    'tongi_bosti_room outside tongi_mazar_bosti bounds',
  );

  const resolvedWall = resolveCircleWallCollisions(
    inter.x,
    inter.y,
    22,
    COLLISION_RECTS,
  );
  assert.ok(Math.hypot(resolvedWall.x - inter.x, resolvedWall.y - inter.y) < 1e-6);

  const resolvedObs = resolveCircleWallCollisions(
    inter.x,
    inter.y,
    22,
    OBSTACLE_RECTS,
  );
  assert.ok(Math.hypot(resolvedObs.x - inter.x, resolvedObs.y - inter.y) < 1e-6);

  for (const other of INTERACTABLES) {
    if (other.id === inter.id || other.zoneId !== 'tongi_mazar_bosti') continue;
    const dist = Math.hypot(other.x - inter.x, other.y - inter.y);
    assert.ok(
      dist >= 95,
      `tongi_bosti_room too close (${dist.toFixed(1)}px) to ${other.id}`,
    );
  }
});

test('pay_entry: dropping outside springs back; paying both 100 Tk notes transitions to rhythm_room', () => {
  let state = createInitialTongiRoomState(fixedRng);
  assert.equal(state.stage, 'pay_entry');

  const hitTop = hitTestBanknote(state, 136, 248);
  assert.equal(hitTop, 'note_2');

  // Drop outside tray -> springs back
  let res = releaseBanknote(state, 'note_2', 120, 120);
  state = res.state;
  assert.equal(state.stage, 'pay_entry');
  assert.equal(state.notes.find((n) => n.id === 'note_2')?.paid, false);
  assert.equal(state.notes.find((n) => n.id === 'note_2')?.x, 136);

  // Pay first note
  const tx = PAY_TRAY_RECT.x + PAY_TRAY_RECT.w / 2;
  const ty = PAY_TRAY_RECT.y + PAY_TRAY_RECT.h / 2;
  res = releaseBanknote(state, 'note_2', tx, ty);
  state = res.state;
  assert.equal(state.stage, 'pay_entry');
  assert.ok(res.events.some((e) => e.type === 'cash_paid' && e.paidCount === 1));

  // Pay second note -> door_latched + rhythm_room
  res = releaseBanknote(state, 'note_1', tx, ty);
  state = res.state;
  assert.equal(state.stage, 'rhythm_room');
  assert.ok(res.events.some((e) => e.type === 'cash_paid' && e.paidCount === 2));
  assert.ok(res.events.some((e) => e.type === 'door_latched'));
});

test('rhythm_room: sweet-spot vertical strokes and Space taps advance progress; raid dodge awards bonus and finishes', () => {
  let state = createInitialTongiRoomState(fixedRng);
  const tx = PAY_TRAY_RECT.x + 50;
  const ty = PAY_TRAY_RECT.y + 50;
  state = releaseBanknote(state, 'note_1', tx, ty).state;
  state = releaseBanknote(state, 'note_2', tx, ty).state;
  assert.equal(state.stage, 'rhythm_room');

  let sawWarning = false;
  let sawSweep = false;
  let sawDodged = false;
  let sawCompleted = false;
  let sawGwak = false;
  let sawSigh = false;

  // Rhythmically tap Space (~6 taps/sec) to hit RAID_TRIGGER_PROGRESS (~0.45)
  for (let i = 0; i < 120 && state.raidState === 'none'; i++) {
    const tap = i % 4 === 0;
    const res = stepTongiRoomSimulation(
      state,
      0.04,
      {
        pointerDown: false,
        pointerX: 220,
        pointerY: 165,
        pointerDy: 0,
        rhythmKeyTapped: tap,
      },
      fixedRng,
    );
    state = res.state;
    if (res.events.some((e) => e.type === 'stroke_gwak')) sawGwak = true;
    if (res.events.some((e) => e.type === 'seductive_sigh')) sawSigh = true;
    if (res.events.some((e) => e.type === 'raid_warning')) sawWarning = true;
  }
  assert.ok(sawGwak, 'Expected stroke_gwak event during rhythmic sweet-spot strokes');
  assert.ok(sawSigh, 'Expected seductive_sigh event during rhythmic sweet-spot strokes');
  assert.ok(sawWarning, 'Expected raid_warning at RAID_TRIGGER_PROGRESS');
  assert.ok(state.pleasureProgress >= RAID_TRIGGER_PROGRESS);

  // Freeze completely through warning + sweeping; zero gwak/sigh while sweeping
  let progressAtSweepStart = state.pleasureProgress;
  for (let i = 0; i < 80 && state.raidState !== 'resolved'; i++) {
    const res = stepTongiRoomSimulation(
      state,
      0.04,
      {
        pointerDown: false,
        pointerX: 220,
        pointerY: 165,
        pointerDy: 0,
        rhythmKeyTapped: false,
      },
      fixedRng,
    );
    if (state.raidState === 'sweeping' || res.state.raidState === 'sweeping') {
      assert.equal(
        res.events.some((e) => e.type === 'stroke_gwak'),
        false,
        'Must not emit stroke_gwak while sweeping & frozen',
      );
      assert.equal(
        res.events.some((e) => e.type === 'seductive_sigh'),
        false,
        'Must not emit seductive_sigh while sweeping & frozen',
      );
    }
    state = res.state;
    if (res.events.some((e) => e.type === 'raid_sweep_start')) {
      sawSweep = true;
      progressAtSweepStart = state.pleasureProgress;
    }
    if (res.events.some((e) => e.type === 'raid_dodged')) sawDodged = true;
  }
  assert.ok(sawSweep, 'Expected raid_sweep_start event');
  assert.ok(sawDodged, 'Expected raid_dodged event when frozen');
  assert.ok(
    Math.abs(state.pleasureProgress - (progressAtSweepStart + RAID_DODGE_BONUS)) < 1e-6,
    'Expected exact dodge relief bonus',
  );

  // Complete using vertical pointer strokes inside sweet spot
  let dir = 1;
  for (let i = 0; i < 200 && state.stage !== 'finished'; i++) {
    if (i % 6 === 0) dir = -dir;
    const res = stepTongiRoomSimulation(
      state,
      0.04,
      {
        pointerDown: true,
        pointerX: 220,
        pointerY: 165 + dir * 24,
        pointerDy: dir * 6,
        rhythmKeyTapped: false,
      },
      fixedRng,
    );
    state = res.state;
    if (res.events.some((e) => e.type === 'room_completed')) sawCompleted = true;
  }
  assert.ok(sawCompleted, 'Expected room_completed event');
  assert.equal(state.stage, 'finished');
  assert.equal(state.completed, true);
  assert.ok(TEMPO_MIN < TEMPO_MAX);
});

test('rhythm_room: moving during flashlight sweep triggers raid_caught_moving without soft-locking', () => {
  let state = createInitialTongiRoomState(fixedRng);
  const tx = PAY_TRAY_RECT.x + 50;
  const ty = PAY_TRAY_RECT.y + 50;
  state = releaseBanknote(state, 'note_1', tx, ty).state;
  state = releaseBanknote(state, 'note_2', tx, ty).state;

  // Reach warning phase
  for (let i = 0; i < 120 && state.raidState === 'none'; i++) {
    state = stepTongiRoomSimulation(
      state,
      0.04,
      {
        pointerDown: false,
        pointerX: 220,
        pointerY: 165,
        pointerDy: 0,
        rhythmKeyTapped: i % 4 === 0,
      },
      fixedRng,
    ).state;
  }

  // Advance into sweeping phase
  for (let i = 0; i < 30 && state.raidState !== 'sweeping'; i++) {
    state = stepTongiRoomSimulation(
      state,
      0.04,
      {
        pointerDown: false,
        pointerX: 220,
        pointerY: 165,
        pointerDy: 0,
        rhythmKeyTapped: false,
      },
      fixedRng,
    ).state;
  }
  assert.equal(state.raidState, 'sweeping');

  // Move loudly during sweep -> caught moving penalty
  const res = stepTongiRoomSimulation(
    state,
    0.04,
    {
      pointerDown: true,
      pointerX: 220,
      pointerY: 200,
      pointerDy: 30,
      rhythmKeyTapped: true,
    },
    fixedRng,
  );
  state = res.state;
  assert.ok(res.events.some((e) => e.type === 'raid_caught_moving'));
  assert.equal(state.raidPenalties, 1);
  assert.ok(state.pleasureProgress >= RAID_MIN_PROGRESS);
  assert.ok(state.caughtFreezeMs > 0);
});
