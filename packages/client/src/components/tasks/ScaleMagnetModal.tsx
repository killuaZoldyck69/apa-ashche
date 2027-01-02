import type { TaskId } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeScaleMagnetAudio,
  playBinConfiscate,
  playMagnetBreakaway,
  playMagnetSnapBackClang,
  playTareVictory,
  startStrainHum,
  stopStrainHum,
  unlockScaleMagnetAudio,
  updateStrainHum,
} from './scaleMagnet/scaleMagnetAudio';
import {
  BREAKAWAY_DIST_PX,
  CHASSIS_RECT,
  PAN_LEFT_X,
  PAN_RIGHT_X,
  PAN_TOP_Y,
  PAN_UNDERSIDE_Y,
  SCENE_H,
  SCENE_W,
  TARE_BTN_RECT,
  TARGET_MAGNET_COUNT,
  TRASH_BIN_RECT,
  beginPryMagnet,
  createInitialScaleState,
  hitTestMagnet,
  hitTestTareButton,
  pressTareButton,
  releaseHeldMagnet,
  stepScaleSimulation,
  type ScaleMagnet,
  type ScaleMagnetState,
  type ScaleStage,
} from './scaleMagnet/scaleMagnetLogic';

const BANTER_START =
  'দোকানদার: আরে ভাই, পাল্লা একদম খাঁটি! নিচে তাকাবেন না — ওখানে কিছু নাই!';
const BANTER_PRYING = 'হ্যাঁ, আরেকটু জোরে টানুন — চুম্বকটা শক্ত করে লেগে আছে!';
const BANTER_BREAKAWAY =
  'খুলে গেছে! ছাড়বেন না — সোজা ডানের জব্দ বালতিতে ফেলুন!';
const BANTER_SNAP_BACK =
  'ঠাস! আরে, হাত ফসকে আবার পাল্লায় লেগে গেল! আরেকটু দূরে টানুন!';
const BANTER_READY_TARE =
  "সব চুম্বক জব্দ! এবার পাল্লার 'TARE' বাটনে চাপ দিয়ে ১.০০০ কেজি ঠিক করুন!";
const BANTER_WIN = 'খাঁটি ১.০০০ কেজি! কারওয়ান বাজারে ওজনে কারচুপি বন্ধ! ⚖️✅';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBazaarBackdrop(ctx: CanvasRenderingContext2D): void {
  // Warm daylight market wall gradient
  const wall = ctx.createLinearGradient(0, 0, 0, 302);
  wall.addColorStop(0, '#f5e6c8');
  wall.addColorStop(1, '#e4cba0');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, SCENE_W, 302);

  // Subtle red onion & potato crate silhouettes behind scale
  ctx.save();
  ctx.fillStyle = 'rgba(138, 90, 52, 0.22)';
  drawRoundedRect(ctx, 20, 210, 62, 92, 6);
  ctx.fill();
  drawRoundedRect(ctx, 304, 224, 70, 78, 6);
  ctx.fill();
  // Soft produce mounds
  ctx.fillStyle = 'rgba(180, 72, 90, 0.18)';
  ctx.beginPath();
  ctx.arc(51, 208, 22, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(196, 150, 82, 0.22)';
  ctx.beginPath();
  ctx.arc(338, 222, 26, Math.PI, 0);
  ctx.fill();
  ctx.restore();

  // Wooden Karwan Bazar stall counter top
  ctx.fillStyle = '#7c4f2b';
  ctx.fillRect(0, 302, SCENE_W, SCENE_H - 302);
  ctx.fillStyle = '#5c381d';
  ctx.fillRect(0, 302, SCENE_W, 4);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 302);
  ctx.lineTo(SCENE_W, 302);
  ctx.stroke();

  // Awning top accent stripe
  const stripeW = 36;
  for (let x = 0; x < SCENE_W; x += stripeW) {
    ctx.fillStyle = Math.floor(x / stripeW) % 2 === 0 ? '#c84b3b' : '#fff8e7';
    ctx.fillRect(x, 0, stripeW, 18);
  }
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.lineTo(SCENE_W, 18);
  ctx.stroke();
}

function drawOnionBag(ctx: CanvasRenderingContext2D, centerX: number, panTopY: number): void {
  ctx.save();
  ctx.translate(centerX, panTopY);

  // Two cute red onions peeking out top
  for (const [ox, oy] of [
    [-16, -64],
    [16, -61],
  ]) {
    ctx.fillStyle = '#b93860';
    ctx.beginPath();
    ctx.ellipse(ox, oy, 13, 11, ox < 0 ? -0.2 : 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Little sprout tip
    ctx.strokeStyle = '#9d2c50';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, oy - 10);
    ctx.lineTo(ox + (ox < 0 ? -3 : 3), oy - 16);
    ctx.stroke();
  }

  // Burlap sack body
  ctx.beginPath();
  ctx.moveTo(-48, -2);
  ctx.quadraticCurveTo(-56, -34, -36, -56);
  ctx.lineTo(36, -56);
  ctx.quadraticCurveTo(56, -34, 48, -2);
  ctx.closePath();
  ctx.fillStyle = '#d4b483';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Twine collar
  ctx.strokeStyle = '#7c4f2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-36, -54);
  ctx.quadraticCurveTo(0, -48, 36, -54);
  ctx.stroke();

  // Sack label patch
  drawRoundedRect(ctx, -38, -38, 76, 22, 4);
  ctx.fillStyle = '#fffbeb';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#090d16';
  ctx.font = '800 10.5px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('১ কেজি পেঁয়াজ', 0, -27);

  ctx.restore();
}

function drawMagneticFieldArcs(
  ctx: CanvasRenderingContext2D,
  m: ScaleMagnet,
  timeSec: number,
): void {
  const intensity = m.status === 'snapping_back' ? 0.95 : Math.max(0.25, m.strain);

  // Dashed breakaway threshold ring centered on anchor while prying
  if (m.status === 'prying') {
    ctx.save();
    ctx.strokeStyle =
      m.strain > 0.72
        ? 'rgba(34, 211, 238, 0.8)'
        : 'rgba(56, 189, 248, 0.38)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(m.anchorX, m.anchorY, BREAKAWAY_DIST_PX, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4 animated pulsing cyan/electric-blue Bezier flux lines
  const dx = m.x - m.anchorX;
  const dy = m.y - m.anchorY;
  const len = Math.hypot(dx, dy) || 1;
  const perpX = -dy / len;
  const perpY = dx / len;

  ctx.save();
  for (let i = 0; i < 4; i++) {
    const spread = (i - 1.5) * 10;
    const wave = Math.sin(timeSec * 18 + i * 1.7) * (5 + intensity * 6);
    const cpx = (m.anchorX + m.x) / 2 + perpX * (spread + wave);
    const cpy = (m.anchorY + m.y) / 2 + perpY * (spread + wave);

    ctx.strokeStyle =
      intensity > 0.72
        ? `rgba(224, 242, 254, ${(0.55 + intensity * 0.4).toFixed(2)})`
        : `rgba(34, 211, 238, ${(0.4 + intensity * 0.5).toFixed(2)})`;
    ctx.lineWidth = 1.5 + intensity * 1.8;
    ctx.beginPath();
    ctx.moveTo(m.anchorX + (i - 1.5) * 4, m.anchorY - 6);
    ctx.quadraticCurveTo(cpx, cpy, m.x, m.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMagnet(
  ctx: CanvasRenderingContext2D,
  m: ScaleMagnet,
  timeSec: number,
): void {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(m.angleRad);

  if (m.status === 'free_held' || m.status === 'prying') {
    ctx.scale(1.08, 1.08);
  }

  if (m.shape === 'horseshoe') {
    // Iconic crimson U-shaped magnet facing upward toward steel plate
    ctx.beginPath();
    ctx.arc(0, 6, 16, 0, Math.PI, false);
    ctx.lineTo(-16, -12);
    ctx.lineTo(-7, -12);
    ctx.lineTo(-7, 6);
    ctx.arc(0, 6, 7, Math.PI, 0, true);
    ctx.lineTo(7, -12);
    ctx.lineTo(16, -12);
    ctx.closePath();
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Silver metallic poles
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-15, -12, 7.5, 9);
    ctx.fillRect(7.5, -12, 7.5, 9);
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-15, -12, 7.5, 9);
    ctx.strokeRect(7.5, -12, 7.5, 9);
  } else if (m.shape === 'bar') {
    // Red-and-blue dual-pole industrial bar magnet
    drawRoundedRect(ctx, -20, -10, 40, 20, 4);
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, -12, 22, 24);
    ctx.restore();
    drawRoundedRect(ctx, -20, -10, 40, 20, 4);
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 8px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', -10, 0.5);
    ctx.fillText('S', 10, 0.5);
  } else {
    // Thick gleaming chrome-steel neodymium disc
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.ellipse(0, 4, 17, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.ellipse(0, -2, 17, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.ellipse(0, -2, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Weight cheat badge while visible on scale or held
  if (m.status !== 'confiscated') {
    ctx.fillStyle = '#fef08a';
    drawRoundedRect(ctx, -18, 16, 36, 12, 4);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#090d16';
    ctx.font = '700 8px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${m.cheatGrams}g`, 0, 22.5);
  }

  // Subtle red pulsing downward arrow cue when stuck under steel pan
  if (m.status === 'stuck') {
    const bob = Math.sin(timeSec * 6 + m.anchorX) * 3;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(0, 40 + bob);
    ctx.lineTo(-5, 32 + bob);
    ctx.lineTo(5, 32 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  ctx.restore();
}

function drawTrashBucket(
  ctx: CanvasRenderingContext2D,
  state: ScaleMagnetState,
): void {
  const { x, y, w, h } = TRASH_BIN_RECT;
  const anyFreeHeld = state.magnets.some((m) => m.status === 'free_held');

  // Subtle glowing open-top target cue when player holds a free magnet
  if (anyFreeHeld) {
    const pulse = 0.25 + Math.sin(state.elapsedSec * 9) * 0.14;
    ctx.save();
    drawRoundedRect(ctx, x - 10, y - 24, w + 20, h + 30, 14);
    ctx.fillStyle = `rgba(34, 197, 94, ${pulse.toFixed(2)})`;
    ctx.fill();
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#15803d';
    ctx.font = '800 11px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('এখানে ছাড়ুন ↓', x + w / 2, y - 10);
  }

  // Bucket back interior wall
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 8, w / 2 - 2, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Confiscated magnets resting inside the bucket
  for (const m of state.magnets) {
    if (m.status === 'confiscated') {
      drawMagnet(ctx, { ...m, y: y + 20 }, state.elapsedSec);
    }
  }

  // Slanted galvanized metal bucket body
  ctx.beginPath();
  ctx.moveTo(x + 2, y + 10);
  ctx.lineTo(x + w - 2, y + 10);
  ctx.lineTo(x + w - 12, y + h);
  ctx.lineTo(x + 12, y + h);
  ctx.closePath();
  const metal = ctx.createLinearGradient(x, y, x + w, y);
  metal.addColorStop(0, '#94a3b8');
  metal.addColorStop(0.35, '#cbd5e1');
  metal.addColorStop(1, '#64748b');
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Yellow-red BSTI stencil band
  ctx.fillStyle = '#facc15';
  ctx.fillRect(x + 12, y + 48, w - 24, 34);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 12, y + 48, w - 24, 34);

  ctx.fillStyle = '#b91c1c';
  ctx.font = '800 10px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('BSTI', x + w / 2, y + 61);
  ctx.fillStyle = '#090d16';
  ctx.font = '800 10.5px "Hind Siliguri", sans-serif';
  ctx.fillText('জব্দ বালতি', x + w / 2, y + 76);
}

function drawDigitalScale(
  ctx: CanvasRenderingContext2D,
  state: ScaleMagnetState,
): void {
  const bounce = state.panBounceY;

  // Exposed under-pan shadow recess (y: 148..212)
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  drawRoundedRect(ctx, 98, 148, 188, 66, 8);
  ctx.fill();
  ctx.restore();

  // Twin chrome load-cell posts connecting pan underside to chassis
  for (const px of [158, 228]) {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(px - 6, PAN_UNDERSIDE_Y + bounce, 12, 66 - bounce);
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.strokeRect(px - 6, PAN_UNDERSIDE_Y + bounce, 12, 66 - bounce);
  }

  // Brushed stainless-steel weighing pan
  drawRoundedRect(
    ctx,
    PAN_LEFT_X,
    PAN_TOP_Y + bounce,
    PAN_RIGHT_X - PAN_LEFT_X,
    PAN_UNDERSIDE_Y - PAN_TOP_Y,
    8,
  );
  const panGrad = ctx.createLinearGradient(0, PAN_TOP_Y + bounce, 0, PAN_UNDERSIDE_Y + bounce);
  panGrad.addColorStop(0, '#f8fafc');
  panGrad.addColorStop(0.55, '#cbd5e1');
  panGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = panGrad;
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Calibration 1kg onion burlap sack sitting on pan
  drawOnionBag(ctx, (PAN_LEFT_X + PAN_RIGHT_X) / 2, PAN_TOP_Y + bounce);

  // Classic green-enameled digital bazaar scale chassis
  const { x, y, w, h } = CHASSIS_RECT;
  drawRoundedRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = '#2e7d5b';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Top metallic trim bevel
  drawRoundedRect(ctx, x + 8, y + 6, w - 16, 12, 5);
  ctx.fillStyle = '#40916c';
  ctx.fill();

  // Dark glass LED recess
  drawRoundedRect(ctx, x + 12, y + 26, 108, 44, 7);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Glowing 7-segment style numeric weight readout
  const kgText = (state.displayedGrams / 1000).toFixed(3);
  const ledColor =
    state.stage === 'calibrated'
      ? '#4ade80'
      : state.stage === 'ready_to_tare'
        ? '#facc15'
        : '#f87171';
  ctx.fillStyle = ledColor;
  ctx.font = '700 22px "Space Mono", monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(kgText, x + 98, y + 48);
  ctx.font = '700 9.5px "Space Mono", monospace';
  ctx.fillText('kg', x + 115, y + 54);

  // Rubber leveling feet
  ctx.fillStyle = '#090d16';
  ctx.fillRect(x + 16, y + h - 4, 24, 6);
  ctx.fillRect(x + w - 40, y + h - 4, 24, 6);

  // Interactive TARE / জিরো Button
  const tareReady = state.stage === 'ready_to_tare';
  const tarePulse = tareReady ? 0.5 + Math.sin(state.elapsedSec * 9) * 0.5 : 0;
  drawRoundedRect(ctx, TARE_BTN_RECT.x, TARE_BTN_RECT.y, TARE_BTN_RECT.w, TARE_BTN_RECT.h, 8);
  ctx.fillStyle =
    state.stage === 'calibrated'
      ? '#22c55e'
      : tareReady
        ? tarePulse > 0.5
          ? '#fde047'
          : '#4ade80'
        : '#64748b';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = tareReady || state.stage === 'calibrated' ? '#090d16' : '#e2e8f0';
  ctx.font = '800 10px "Space Mono", monospace';
  ctx.fillText('TARE', TARE_BTN_RECT.x + TARE_BTN_RECT.w / 2, TARE_BTN_RECT.y + 13);
  ctx.font = '700 9px "Hind Siliguri", sans-serif';
  ctx.fillText('জিরো', TARE_BTN_RECT.x + TARE_BTN_RECT.w / 2, TARE_BTN_RECT.y + 26);

  // Bouncing prompt badge over TARE button when ready
  if (tareReady) {
    const bob = Math.sin(state.elapsedSec * 8) * 3;
    drawRoundedRect(ctx, TARE_BTN_RECT.x - 24, TARE_BTN_RECT.y - 26 + bob, 100, 19, 6);
    ctx.fillStyle = '#fef08a';
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#090d16';
    ctx.font = '800 9.5px "Hind Siliguri", sans-serif';
    ctx.fillText('চাপ দিন! (Space)', TARE_BTN_RECT.x + TARE_BTN_RECT.w / 2, TARE_BTN_RECT.y - 16 + bob);
  }

  // Victory emerald BSTI sticker on calibrated chassis
  if (state.stage === 'calibrated') {
    ctx.save();
    ctx.translate(x + w / 2, y + 18);
    ctx.rotate(-0.07);
    drawRoundedRect(ctx, -96, -15, 192, 30, 8);
    ctx.fillStyle = '#22c55e';
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = '#090d16';
    ctx.font = '800 11px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('বিএসটিআই অনুমোদিত · ১.০০০ কেজি ✓', 0, 1);
    ctx.restore();
  }
}

function drawScaleScene(
  ctx: CanvasRenderingContext2D,
  state: ScaleMagnetState,
): void {
  ctx.save();
  if (state.shakeMs > 0) {
    const amp = Math.min(5, (state.shakeMs / 170) * 5);
    ctx.translate(
      Math.sin(state.elapsedSec * 95) * amp,
      Math.cos(state.elapsedSec * 120) * amp,
    );
  }

  drawBazaarBackdrop(ctx);
  drawTrashBucket(ctx, state);
  drawDigitalScale(ctx, state);

  // Magnetic field arcs under magnets being pried or snapping back
  for (const m of state.magnets) {
    if (m.status === 'prying' || m.status === 'snapping_back') {
      drawMagneticFieldArcs(ctx, m, state.elapsedSec);
    }
  }

  // Draw magnets (held/prying on top)
  const nonHeld = state.magnets.filter(
    (m) => m.status !== 'confiscated' && m.status !== 'free_held' && m.status !== 'prying',
  );
  const held = state.magnets.filter(
    (m) => m.status === 'free_held' || m.status === 'prying',
  );
  for (const m of nonHeld) {
    drawMagnet(ctx, m, state.elapsedSec);
  }
  for (const m of held) {
    drawMagnet(ctx, m, state.elapsedSec);
  }

  // Breakaway / Clang sparks
  for (const s of state.sparks) {
    const alpha = Math.max(0, 1 - s.ageSec / s.maxAgeSec);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

export function ScaleMagnetModal() {
  const taskId: TaskId = 'karwan_scale_magnet';
  const startTask = useGameStore((s) => s.startTask);
  const completeTask = useGameStore((s) => s.completeTask);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<ScaleMagnetState>(createInitialScaleState());
  const heldIdRef = useRef<string | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const pointerRef = useRef<{ active: boolean; x: number; y: number; vx: number; vy: number; t: number }>({
    active: false,
    x: 194,
    y: 160,
    vx: 0,
    vy: 0,
    t: 0,
  });
  const rafRef = useRef<number>(0);
  const winTimerRef = useRef<number | null>(null);
  const isWinningRef = useRef<boolean>(false);

  const [displayedGrams, setDisplayedGrams] = useState(1350);
  const [removedCount, setRemovedCount] = useState(0);
  const [stage, setStage] = useState<ScaleStage>('prying_magnets');
  const [banter, setBanter] = useState(BANTER_START);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 194, y: 160 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || 1)) * SCENE_W,
      y: ((clientY - rect.top) / (rect.height || 1)) * SCENE_H,
    };
  }, []);

  const triggerTare = useCallback(() => {
    if (isWinningRef.current) return;
    unlockScaleMagnetAudio();
    const ev = pressTareButton(stateRef.current);
    if (ev.type === 'scale_calibrated') {
      isWinningRef.current = true;
      setStage('calibrated');
      setDisplayedGrams(1000);
      setBanter(BANTER_WIN);
      playTareVictory();
      winTimerRef.current = window.setTimeout(() => {
        completeTask(taskId);
      }, 700);
    }
  }, [completeTask]);

  useEffect(() => {
    startTask(taskId);
    unlockScaleMagnetAudio();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        triggerTare();
      }
    };
    const onBlur = () => {
      if (heldIdRef.current) {
        releaseHeldMagnet(stateRef.current, heldIdRef.current, 0, 0);
        heldIdRef.current = null;
      }
      pointerRef.current.active = false;
      stopStrainHum();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);

    let lastTime = performance.now();
    let prevPryingHigh = false;
    let prevGramsUi = 1350;

    const frame = (now: number) => {
      const dtSec = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = stateRef.current;
      const ptr = pointerRef.current;
      const events = stepScaleSimulation(sim, dtSec, {
        active: ptr.active,
        x: ptr.x,
        y: ptr.y,
      });

      const pryingMag = sim.magnets.find((m) => m.status === 'prying');
      if (pryingMag) {
        startStrainHum();
        updateStrainHum(pryingMag.strain);
        if (pryingMag.strain > 0.45 && !prevPryingHigh) {
          prevPryingHigh = true;
          setBanter(BANTER_PRYING);
        }
      } else {
        stopStrainHum();
        prevPryingHigh = false;
      }

      for (const ev of events) {
        if (ev.type === 'magnet_broken_free') {
          playMagnetBreakaway();
          setBanter(BANTER_BREAKAWAY);
        } else if (ev.type === 'magnet_snapped_back') {
          playMagnetSnapBackClang();
          setBanter(BANTER_SNAP_BACK);
        } else if (ev.type === 'magnet_confiscated') {
          playBinConfiscate(ev.removedCount);
          setRemovedCount(ev.removedCount);
          if (ev.removedCount < TARGET_MAGNET_COUNT) {
            setBanter(
              `ধরা পড়েছে ${ev.magnet.cheatGrams} গ্রামের চুম্বক! দোকানদারের মুখ লাল হয়ে গেছে!`,
            );
          }
        } else if (ev.type === 'all_magnets_removed') {
          setStage('ready_to_tare');
          setBanter(BANTER_READY_TARE);
        }
      }

      if (sim.displayedGrams !== prevGramsUi) {
        prevGramsUi = sim.displayedGrams;
        setDisplayedGrams(sim.displayedGrams);
      }

      // DPR-scaled render
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(SCENE_W * dpr);
        const targetH = Math.round(SCENE_H * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawScaleScene(ctx, sim);
        }
      }

      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      disposeScaleMagnetAudio();
    };
  }, [startTask, triggerTare]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (isWinningRef.current) return;
      unlockScaleMagnetAudio();
      const pt = toLogical(e.clientX, e.clientY);

      if (stateRef.current.stage === 'ready_to_tare' && hitTestTareButton(pt.x, pt.y)) {
        triggerTare();
        return;
      }

      const hitId = hitTestMagnet(stateRef.current, pt.x, pt.y);
      if (!hitId) return;

      beginPryMagnet(stateRef.current, hitId);
      heldIdRef.current = hitId;
      pointerIdRef.current = e.pointerId;
      pointerRef.current = {
        active: true,
        x: pt.x,
        y: pt.y,
        vx: 0,
        vy: 0,
        t: performance.now(),
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      startStrainHum();
    },
    [toLogical, triggerTare],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointerIdRef.current !== e.pointerId || !heldIdRef.current) return;
      const pt = toLogical(e.clientX, e.clientY);
      const now = performance.now();
      const prev = pointerRef.current;
      const dt = Math.max(0.008, (now - prev.t) / 1000);
      const vx = (pt.x - prev.x) / dt;
      const vy = (pt.y - prev.y) / dt;
      pointerRef.current = {
        active: true,
        x: pt.x,
        y: pt.y,
        vx: prev.vx * 0.4 + vx * 0.6,
        vy: prev.vy * 0.4 + vy * 0.6,
        t: now,
      };
    },
    [toLogical],
  );

  const handlePointerUpOrCancel = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const id = heldIdRef.current;
    const ptr = pointerRef.current;
    heldIdRef.current = null;
    pointerIdRef.current = null;
    ptr.active = false;
    stopStrainHum();
    if (id) {
      releaseHeldMagnet(stateRef.current, id, ptr.vx, ptr.vy);
    }
  }, []);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Karwan Bazar Scale Magnet Pry"
        className="flex max-h-[96dvh] w-full max-w-150 flex-col gap-2 rounded-3xl border-4 border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top BSTI Inspector Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
                Karwan Bazar Scale Pry
              </h2>
              <span
                className={`rounded-full border-2 border-outline px-2 py-0.5 font-mono text-[11px] font-bold ${
                  stage === 'calibrated'
                    ? 'bg-civic text-outline'
                    : stage === 'ready_to_tare'
                      ? 'bg-amber-300 text-outline'
                      : 'bg-red-600 text-white'
                }`}
              >
                {(displayedGrams / 1000).toFixed(3)} kg
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
              <span className="font-bangla text-slate-800">
                চুম্বক জব্দ: {removedCount} / {TARGET_MAGNET_COUNT}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: TARGET_MAGNET_COUNT }).map((_, idx) => {
                  const done = idx < removedCount;
                  return (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-md border-2 border-outline text-[10px] font-bold transition-colors ${
                        done
                          ? 'bg-civic text-outline shadow-[0_2px_0_0_#090d16]'
                          : 'bg-white text-slate-400'
                      }`}
                    >
                      {done ? '✓' : '🧲'}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close"
            className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16]"
          >
            <X className="h-5 w-5 stroke-3" />
          </button>
        </div>

        {/* Dynamic Karwan Bazar Banter Strip */}
        <div
          className={`flex min-h-9 items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            stage === 'calibrated'
              ? 'bg-emerald-300'
              : stage === 'ready_to_tare'
                ? 'bg-lime-200'
                : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Scaled Karwan Bazar Scale Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{ touchAction: 'none' }}
            className="aspect-540/330 w-full max-w-140 cursor-grab rounded-2xl border-4 border-outline bg-[#e4cba0] shadow-[0_6px_0_0_#090d16] active:cursor-grabbing"
          />
        </div>

        {/* Fallback TARE Button + Helper Line */}
        <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:justify-between">
          <p className="font-bangla text-center text-[11px] font-bold text-slate-700 sm:text-left">
            পাল্লার নিচের ৩টি চুম্বক টেনে ছিঁড়ে ডানের বালতিতে ফেলুন — মাঝে ছাড়লে আবার লেগে যাবে!
          </p>
          <button
            type="button"
            disabled={stage !== 'ready_to_tare'}
            onClick={triggerTare}
            className={`min-h-11 shrink-0 cursor-pointer rounded-2xl border-[3px] border-outline px-4 py-1.5 font-bangla text-xs font-extrabold shadow-[0_4px_0_0_#090d16] transition-all active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
              stage === 'ready_to_tare'
                ? 'animate-pulse bg-amber-300 text-outline'
                : stage === 'calibrated'
                  ? 'bg-civic text-outline'
                  : 'bg-slate-200 text-slate-600'
            }`}
          >
            TARE / জিরো করুন (Space)
          </button>
        </div>
      </section>
    </div>
  );
}
