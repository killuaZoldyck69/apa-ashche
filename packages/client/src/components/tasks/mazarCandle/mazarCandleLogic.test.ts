import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BLOWOUT_RELOAD_MS,
  BURNOUT_RELOAD_MS,
  MATCH_BURN_DURATION_SEC,
  STRIKE_STRIP_RECT,
  WICK_IGNITE_DURATION_SEC,
  beginMatchGrab,
  createInitialMazarState,
  stepMazarSimulation,
} from './mazarCandleLogic.js';

function makeRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

test('Slow drag across STRIKE_STRIP_RECT emits weak_scrape and leaves match unlit', () => {
  const s = createInitialMazarState();
  assert.equal(beginMatchGrab(s, STRIKE_STRIP_RECT.x + 10, STRIKE_STRIP_RECT.y + 10), true);

  let sawWeak = false;
  // Drag slowly (4px per 33ms ~= 121 px/s < 285 px/s) across strip and exit
  for (let i = 1; i <= 16; i++) {
    const x = STRIKE_STRIP_RECT.x + 10 + i * 4;
    const y = i <= 12 ? STRIKE_STRIP_RECT.y + 10 : STRIKE_STRIP_RECT.y - 30;
    const evs = stepMazarSimulation(s, 0.033, { active: true, x, y }, makeRng(i));
    if (evs.some((e) => e.type === 'weak_scrape')) sawWeak = true;
  }

  assert.equal(s.matchStatus, 'unlit_held');
  assert.equal(sawWeak, true);
});

test('Brisk swipe across STRIKE_STRIP_RECT ignites match cleanly', () => {
  const s = createInitialMazarState();
  beginMatchGrab(s, STRIKE_STRIP_RECT.x + 10, STRIKE_STRIP_RECT.y + 10);

  let ignited = false;
  // Brisk swipe (18px per 30ms = 600 px/s >= 285 px/s)
  for (let i = 1; i <= 6; i++) {
    const evs = stepMazarSimulation(
      s,
      0.03,
      { active: true, x: STRIKE_STRIP_RECT.x + 10 + i * 18, y: STRIKE_STRIP_RECT.y + 10 },
      makeRng(i + 2),
    );
    if (evs.some((e) => e.type === 'match_ignited')) ignited = true;
  }

  assert.equal(ignited, true);
  assert.equal(s.matchStatus, 'lit_held');
});

test('Steady glide stays lit; rapid whip blows out and auto-reloads while preserving lit candles', () => {
  const s = createInitialMazarState();
  s.matchStatus = 'lit_held';
  s.tipX = 200;
  s.tipY = 180;
  s.candles[0].lit = true;

  // Steady glide (~120 px/s <= 265 px/s)
  for (let i = 1; i <= 10; i++) {
    stepMazarSimulation(s, 0.03, { active: true, x: 200 + i * 3.6, y: 180 }, makeRng(i));
  }
  assert.equal(s.matchStatus, 'lit_held');
  assert.equal(s.blowoutStress, 0);

  // Extreme sudden whip triggers blowout
  let blown = false;
  for (let i = 0; i < 6; i++) {
    const evs = stepMazarSimulation(
      s,
      0.03,
      { active: true, x: i % 2 === 0 ? 480 : 120, y: 100 },
      makeRng(i + 5),
    );
    if (evs.some((e) => e.type === 'flame_blown_out')) blown = true;
  }
  assert.equal(blown, true);
  assert.equal(s.matchStatus, 'blown_out');
  assert.equal(s.candles[0].lit, true, 'Previously lit candle must remain lit');

  // Advance reload timer
  for (let i = 0; i < Math.ceil(BLOWOUT_RELOAD_MS / 30) + 2; i++) {
    stepMazarSimulation(s, 0.03, { active: false, x: 0, y: 0 }, makeRng(i));
  }
  assert.equal(s.matchStatus, 'ready_in_box');
  assert.equal(s.candles[0].lit, true);
});

test('Holding lit match near all 3 wicks lights them and emits all_candles_lit', () => {
  const s = createInitialMazarState();
  let allLit = false;

  for (const c of s.candles) {
    s.matchStatus = 'lit_held';
    s.tipX = c.wickX;
    s.tipY = c.wickY;
    s.vx = 0;
    s.vy = 0;
    s.burnLife = 1.0;

    for (let i = 0; i < Math.ceil(WICK_IGNITE_DURATION_SEC / 0.03) + 3; i++) {
      const evs = stepMazarSimulation(
        s,
        0.03,
        { active: true, x: c.wickX, y: c.wickY },
        makeRng(i + 9),
      );
      if (evs.some((e) => e.type === 'all_candles_lit')) allLit = true;
    }
    assert.equal(c.lit, true, `Candle ${c.id} should be lit`);
  }

  assert.equal(s.completed, true);
  assert.equal(allLit, true);
});

test('Match burn-down emits match_burned_out and reloads cleanly', () => {
  const s = createInitialMazarState();
  s.matchStatus = 'lit_held';
  s.tipX = 200;
  s.tipY = 180;
  s.burnLife = 0.01;

  let burned = false;
  for (let i = 0; i < Math.ceil((MATCH_BURN_DURATION_SEC * 0.02) / 0.03) + 4; i++) {
    const evs = stepMazarSimulation(s, 0.03, { active: true, x: 200, y: 180 }, makeRng(i));
    if (evs.some((e) => e.type === 'match_burned_out')) burned = true;
  }
  assert.equal(burned, true);
  assert.equal(s.matchStatus, 'burned_out');

  for (let i = 0; i < Math.ceil(BURNOUT_RELOAD_MS / 30) + 2; i++) {
    stepMazarSimulation(s, 0.03, { active: false, x: 0, y: 0 }, makeRng(i));
  }
  assert.equal(s.matchStatus, 'ready_in_box');
});
