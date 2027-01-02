import type { TaskId } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeRooppurAuditAudio,
  playAuditVictory,
  playHeavyStampSlam,
  playLensGlideTick,
  playLegitVerified,
  playScamExposed,
  playWrongStampTap,
  unlockRooppurAuditAudio,
} from './rooppurAudit/rooppurAuditAudio';
import {
  CLIPBOARD_RECT,
  LEDGER_RECT,
  LENS_RADIUS_PX,
  LENS_ZOOM_FACTOR,
  PRICE_COL_X,
  ROWS_TOP_Y,
  ROW_HEIGHT,
  SCENE_H,
  SCENE_W,
  STAMP_DROP_TOTAL_SEC,
  TARGET_STAMPS,
  attemptStampAt,
  createInitialAuditState,
  findRevealedScamUnderLens,
  stepAuditSimulation,
  type AuditEvent,
  type AuditRow,
  type RooppurAuditState,
} from './rooppurAudit/rooppurAuditLogic';

const TOUCH_LENS_OFFSET_Y = -28;
const BANGLA_DIGITS = ['১', '২', '৩', '৪', '৫', '৬'] as const;

const BANTER_START =
  'অডিট অফিসার: লেন্সটা দামের ওপর ঘোরান — হোয়াইটনারের নিচে লুকানো শূন্য দেখলেই ক্লিক করে সিল মারুন!';
const BANTER_NEED_INSPECT =
  'আগে আতশকাঁচটা দামের ওপর ধরুন — খালি চোখে আসল দুর্নীতি দেখা যায় না!';
const BANTER_WRONG_LEGIT =
  'আরে! ওটা তো আসল বাজারদর — সৎ বিলে লাল সিল মারবেন না!';
const BANTER_WIN = 'সব বালিশ-কেলেঙ্কারি ধরা পড়েছে! ভুয়া ভাউচার সিলগালা! 🔍🔴';

interface RooppurAuditModalProps {
  taskId?: TaskId;
  subtitleBn?: string;
}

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

function drawDeskAndClipboard(ctx: CanvasRenderingContext2D): void {
  // Warm teak auditor desk backdrop
  ctx.fillStyle = '#5c3b24';
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Subtle wood grain planks
  ctx.fillStyle = 'rgba(34, 19, 9, 0.2)';
  for (let y = 0; y < SCENE_H; y += 26) {
    ctx.fillRect(0, y, SCENE_W, 2);
  }
  ctx.strokeStyle = 'rgba(130, 86, 52, 0.22)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const gy = 18 + i * 38;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.bezierCurveTo(160, gy + (i % 2 === 0 ? 5 : -4), 360, gy - 4, SCENE_W, gy + 3);
    ctx.stroke();
  }

  // Clipboard cast shadow
  drawRoundedRect(
    ctx,
    CLIPBOARD_RECT.x + 5,
    CLIPBOARD_RECT.y + 6,
    CLIPBOARD_RECT.w,
    CLIPBOARD_RECT.h,
    14,
  );
  ctx.fillStyle = 'rgba(9, 13, 22, 0.42)';
  ctx.fill();

  // Clipboard wood backing
  drawRoundedRect(
    ctx,
    CLIPBOARD_RECT.x,
    CLIPBOARD_RECT.y,
    CLIPBOARD_RECT.w,
    CLIPBOARD_RECT.h,
    14,
  );
  ctx.fillStyle = '#8b5a34';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Small red ink-pad resting near bottom-right corner
  ctx.save();
  ctx.translate(498, 296);
  ctx.rotate(0.14);
  drawRoundedRect(ctx, -22, -16, 44, 32, 6);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawRoundedRect(ctx, -16, -10, 32, 20, 3);
  ctx.fillStyle = '#b91c1c';
  ctx.fill();
  ctx.restore();
}

function drawScamStampImprint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  slamProgress: number,
): void {
  // Elastic 1.65 -> 1.0 drop-slam scale over 140ms
  const p = Math.min(1, Math.max(0, slamProgress));
  const ease = 1 - Math.pow(1 - p, 3);
  const scale = p < 1 ? 1.65 - 0.65 * ease : 1;
  const alpha = p < 1 ? 0.45 + 0.55 * ease : 0.92;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // Rectangular double-border distress rubber stamp
  drawRoundedRect(ctx, -56, -13, 112, 26, 4);
  ctx.fillStyle = 'rgba(185, 28, 28, 0.1)';
  ctx.fill();
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  drawRoundedRect(ctx, -52, -9.5, 104, 19, 2);
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#b91c1c';
  ctx.font = '800 10.5px "Hind Siliguri", "Space Mono", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ভুয়া বিল! · SCAM', 0, 0.5);

  ctx.restore();
}

function drawVoucherSheet(
  ctx: CanvasRenderingContext2D,
  state: RooppurAuditState,
  insideLens: boolean,
): void {
  const { x, y, w, h } = LEDGER_RECT;

  // Cream/pale-mint government voucher paper
  drawRoundedRect(ctx, x, y, w, h, 4);
  ctx.fillStyle = insideLens ? '#fffdf4' : '#f4efe2';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Horizontal blue ledger rulings
  ctx.strokeStyle = insideLens ? 'rgba(59, 130, 246, 0.22)' : 'rgba(59, 130, 246, 0.17)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 6; i++) {
    const ly = ROWS_TOP_Y + i * ROW_HEIGHT;
    ctx.beginPath();
    ctx.moveTo(x + 8, ly);
    ctx.lineTo(x + w - 8, ly);
    ctx.stroke();
  }

  // Red vertical margin line
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 42, y + 60);
  ctx.lineTo(x + 42, y + h - 8);
  ctx.stroke();

  // Column divider before price
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.26)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 292, y + 60);
  ctx.lineTo(x + 292, y + h - 8);
  ctx.stroke();

  // Subtle coffee-cup ring stain in bottom-left corner
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 72, 34, 0.15)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x + 34, y + h - 22, 18, 0.2, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  // Official Rooppur Voucher Header
  ctx.fillStyle = '#0f3d2e';
  ctx.fillRect(x + 1, y + 1, w - 2, 20);
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 10px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('রূপপুর পারমাণবিক আবাসন প্রকল্প — ক্রয় ভাউচার #২৬', x + w / 2, y + 14.5);

  ctx.fillStyle = '#1e293b';
  ctx.font = '700 9.5px "Space Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('MEMO: BALISH-2026', x + 16, y + 38);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748b';
  ctx.fillText('STATUS: PENDING AUDIT', x + w - 16, y + 38);

  // Column titles bar
  ctx.fillStyle = 'rgba(15, 61, 46, 0.08)';
  ctx.fillRect(x + 8, y + 46, w - 16, 20);
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 9.5px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ক্রম', x + 15, y + 59.5);
  ctx.fillText('মালামালের বিবরণ', x + 52, y + 59.5);
  ctx.fillText('পরিমাণ', x + 242, y + 59.5);
  ctx.textAlign = 'center';
  ctx.fillText(insideLens ? 'আসল মূল্য (UV)' : 'দাবি কৃত মূল্য', PRICE_COL_X, y + 59.5);

  // 6 Ledger Rows
  for (const row of state.rows) {
    drawLedgerRow(ctx, row, state, insideLens);
  }
}

function drawLedgerRow(
  ctx: CanvasRenderingContext2D,
  row: AuditRow,
  state: RooppurAuditState,
  insideLens: boolean,
): void {
  const { rect } = row;
  const cy = rect.y + rect.h / 2;

  // Revealed unstamped scam row pulsing highlight (Base pass only)
  if (!insideLens && row.revealed && row.isScam && !row.stamped) {
    const pulse = 0.14 + Math.sin(state.elapsedSec * 7) * 0.07;
    ctx.fillStyle = `rgba(220, 38, 38, ${pulse.toFixed(3)})`;
    ctx.fillRect(rect.x, rect.y + 1, rect.w, rect.h - 1);
    ctx.save();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(rect.x + 1, rect.y + 2, rect.w - 2, rect.h - 3);
    ctx.restore();

    // Floating micro-cue
    ctx.fillStyle = '#b91c1c';
    ctx.font = '700 8px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('[ক্লিক করে সিল মারুন!]', rect.x + 286, cy + 12);
  }

  // Row index
  ctx.fillStyle = '#475569';
  ctx.font = '700 11px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(BANGLA_DIGITS[row.rowIndex] ?? String(row.rowIndex + 1), rect.x + 15, cy + 4);

  // Item name
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 11px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(row.itemBn, rect.x + 40, cy + 3);

  // Quantity
  ctx.fillStyle = '#475569';
  ctx.font = '700 10px "Hind Siliguri", sans-serif';
  ctx.fillText(row.qtyLabel, rect.x + 190, cy + 3);

  // Price Column
  if (insideLens) {
    if (row.isScam) {
      // Translucent cyan UV-reveal ring dissolving whiteout smudge
      ctx.save();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
      ctx.beginPath();
      ctx.ellipse(row.priceCenterX, cy, 48, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      // Blazing crimson inflated price + micro-printed note
      ctx.fillStyle = '#b91c1c';
      ctx.font = '800 13.5px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(row.truePriceBn, row.priceCenterX, cy + 1);

      ctx.fillStyle = '#991b1b';
      ctx.font = '700 6.8px "Hind Siliguri", sans-serif';
      ctx.fillText(row.hiddenNoteBn, row.priceCenterX, cy + 11.5);
    } else {
      // Honest dark-ink price + emerald watermark
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 12px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(row.truePriceBn, row.priceCenterX, cy + 1);

      ctx.fillStyle = '#15803d';
      ctx.font = '700 7px "Hind Siliguri", sans-serif';
      ctx.fillText(row.hiddenNoteBn, row.priceCenterX, cy + 11.5);
    }

    // Circular focus dwell progress ring during the 0.28s inspect
    if (!row.revealed && row.inspectProgress > 0.01) {
      ctx.save();
      ctx.strokeStyle = row.isScam ? '#dc2626' : '#16a34a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(
        row.priceCenterX,
        cy,
        22,
        -Math.PI / 2,
        -Math.PI / 2 + row.inspectProgress * Math.PI * 2,
      );
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Base Naked-Eye view
    if (row.revealed && row.isScam) {
      ctx.fillStyle = '#b91c1c';
      ctx.font = '800 12.5px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(row.truePriceBn, row.priceCenterX, cy + 4);
    } else if (row.revealed && !row.isScam) {
      ctx.fillStyle = '#15803d';
      ctx.font = '700 11.5px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${row.surfacePriceBn} ✓`, row.priceCenterX, cy + 4);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.font = '700 12px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(row.surfacePriceBn, row.priceCenterX - 10, cy + 4);

      // Subtle pale-ivory correction-fluid whiteout smudge beside innocent digits
      if (row.isScam) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.75)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(row.priceCenterX + 18, cy + 1, 16, 7.5, -0.06, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Red rubber-stamp imprint on stamped rows
  if (row.stamped) {
    drawScamStampImprint(
      ctx,
      row.priceCenterX - 6,
      cy,
      row.stampAngleRad,
      row.stampSlamProgress,
    );
  }
}

function drawBrassClipboardClip(ctx: CanvasRenderingContext2D): void {
  const cx = SCENE_W / 2;
  ctx.save();
  // Clip base plate
  drawRoundedRect(ctx, cx - 54, 8, 108, 22, 6);
  ctx.fillStyle = '#b7862e';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Clip spring arch
  drawRoundedRect(ctx, cx - 26, 2, 52, 12, 6);
  ctx.fillStyle = '#d4a64a';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Rivets
  for (const rx of [cx - 40, cx + 40]) {
    ctx.fillStyle = '#6e4e18';
    ctx.beginPath();
    ctx.arc(rx, 19, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMagnifyingGlass(
  ctx: CanvasRenderingContext2D,
  state: RooppurAuditState,
): void {
  const { lensX: lx, lensY: ly } = state;

  // 1. Soft cast drop shadow beneath the lens
  ctx.save();
  ctx.fillStyle = 'rgba(9, 13, 22, 0.28)';
  ctx.beginPath();
  ctx.arc(lx + 6, ly + 8, LENS_RADIUS_PX + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Turned-mahogany wooden handle angled down-right away from text
  ctx.save();
  ctx.translate(lx, ly);
  ctx.rotate(Math.PI * 0.25);

  // Brass collar
  drawRoundedRect(ctx, LENS_RADIUS_PX + 2, -6.5, 13, 13, 2);
  ctx.fillStyle = '#b7862e';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Handle shadow
  drawRoundedRect(ctx, LENS_RADIUS_PX + 14, -5, 58, 16, 7);
  ctx.fillStyle = 'rgba(9, 13, 22, 0.28)';
  ctx.fill();

  // Handle wood body
  drawRoundedRect(ctx, LENS_RADIUS_PX + 13, -8, 58, 16, 7);
  ctx.fillStyle = '#5c2d16';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Specular wood highlight
  ctx.fillStyle = 'rgba(255, 220, 180, 0.24)';
  ctx.fillRect(LENS_RADIUS_PX + 18, -5, 46, 3.5);
  ctx.restore();

  // 3. Pass 2 — Clipped Circular Optical Magnifier (1.38x True Zoom + Hidden Ink!)
  ctx.save();
  ctx.beginPath();
  ctx.arc(lx, ly, LENS_RADIUS_PX, 0, Math.PI * 2);
  ctx.clip();

  // Base warm optical tint
  ctx.fillStyle = '#efe8d5';
  ctx.fillRect(lx - LENS_RADIUS_PX, ly - LENS_RADIUS_PX, LENS_RADIUS_PX * 2, LENS_RADIUS_PX * 2);

  // Exact zoom transform centered on (lx, ly)
  ctx.translate(lx, ly);
  ctx.scale(LENS_ZOOM_FACTOR, LENS_ZOOM_FACTOR);
  ctx.translate(-lx, -ly);
  drawVoucherSheet(ctx, state, true);
  ctx.restore();

  // 4. Curved glass inner shadow & specular crescent glint
  ctx.save();
  ctx.beginPath();
  ctx.arc(lx, ly, LENS_RADIUS_PX, 0, Math.PI * 2);
  ctx.clip();

  const edgeShade = ctx.createRadialGradient(lx, ly, LENS_RADIUS_PX - 12, lx, ly, LENS_RADIUS_PX);
  edgeShade.addColorStop(0, 'rgba(9, 13, 22, 0)');
  edgeShade.addColorStop(1, 'rgba(9, 13, 22, 0.16)');
  ctx.fillStyle = edgeShade;
  ctx.fillRect(lx - LENS_RADIUS_PX, ly - LENS_RADIUS_PX, LENS_RADIUS_PX * 2, LENS_RADIUS_PX * 2);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(lx, ly, LENS_RADIUS_PX - 10, Math.PI * 1.08, Math.PI * 1.44);
  ctx.stroke();
  ctx.restore();

  // 5. Burnished brass rim with dark cartoon outline
  ctx.save();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(lx, ly, LENS_RADIUS_PX + 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#c99738';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.arc(lx, ly, LENS_RADIUS_PX + 2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#8f641c';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(lx, ly, LENS_RADIUS_PX + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawActiveStampDrop(
  ctx: CanvasRenderingContext2D,
  state: RooppurAuditState,
): void {
  const drop = state.activeStampDrop;
  if (!drop) return;

  const t = Math.min(1, drop.ageSec / STAMP_DROP_TOTAL_SEC);
  // 0..0.54 slam down, 0.54..1 lift up
  const liftY = t < 0.54 ? (1 - t / 0.54) * 58 : ((t - 0.54) / 0.46) * 68;
  const scale = 1 + liftY * 0.008;

  ctx.save();
  ctx.translate(drop.x, drop.y - liftY);
  ctx.rotate(drop.angleRad);
  ctx.scale(scale, scale);

  // Stamp base rubber pad block
  drawRoundedRect(ctx, -44, -8, 88, 16, 4);
  ctx.fillStyle = '#334155';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Red wooden handle body
  drawRoundedRect(ctx, -18, -32, 36, 26, 6);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Chunky wooden knob
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.arc(0, -38, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
}

function drawVictoryMasterSeal(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.translate(SCENE_W / 2, 130);
  ctx.rotate(-0.14);

  drawRoundedRect(ctx, -172, -32, 344, 64, 10);
  ctx.fillStyle = 'rgba(254, 242, 242, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 5;
  ctx.stroke();

  drawRoundedRect(ctx, -165, -25, 330, 50, 6);
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#b91c1c';
  ctx.font = '800 22px "Hind Siliguri", sans-serif';
  ctx.fillText('ভাউচার বাতিল!', 0, -1);
  ctx.font = '700 13px "Space Mono", monospace';
  ctx.fillText('AUDIT FAILED · 3/3 CAUGHT', 0, 18);
  ctx.restore();
}

function drawAuditScene(
  ctx: CanvasRenderingContext2D,
  state: RooppurAuditState,
): void {
  ctx.save();
  if (state.shakeMs > 0) {
    const amp = Math.min(4.5, (state.shakeMs / 150) * 4.5);
    ctx.translate(
      Math.sin(state.elapsedSec * 90) * amp,
      Math.cos(state.elapsedSec * 110) * amp,
    );
  }

  drawDeskAndClipboard(ctx);
  drawVoucherSheet(ctx, state, false);
  drawBrassClipboardClip(ctx);

  // Crimson ink-splatter droplets on stamp slam
  for (const s of state.inkSplatters) {
    ctx.save();
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (!state.completed) {
    drawMagnifyingGlass(ctx, state);
  }

  drawActiveStampDrop(ctx, state);

  if (state.completed) {
    drawVictoryMasterSeal(ctx);
  }

  ctx.restore();
}

export function RooppurAuditModal({
  taskId = 'rooppur_console_left',
  subtitleBn,
}: RooppurAuditModalProps) {
  const startTask = useGameStore((s) => s.startTask);
  const completeTask = useGameStore((s) => s.completeTask);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<RooppurAuditState>(createInitialAuditState());
  const lensTargetRef = useRef<{ x: number; y: number }>({ x: 160, y: 170 });
  const rafRef = useRef<number>(0);
  const winTimerRef = useRef<number | null>(null);
  const isWinningRef = useRef<boolean>(false);

  const [stampedCount, setStampedCount] = useState(0);
  const [banter, setBanter] = useState(BANTER_START);
  const [isWinning, setIsWinning] = useState(false);
  const [scamReadyUnderLens, setScamReadyUnderLens] = useState(false);
  const [cursorHidden, setCursorHidden] = useState(false);

  const handleAuditEvent = useCallback(
    (ev: AuditEvent) => {
      if (ev.type === 'scam_exposed') {
        playScamExposed();
        setBanter(
          `ধরা পড়েছে! ${ev.row.surfacePriceBn} বানিয়ে ${ev.row.truePriceBn} লিখেছে — ক্লিক করে 'ভুয়া বিল' সিল মারুন!`,
        );
      } else if (ev.type === 'legit_verified') {
        playLegitVerified();
      } else if (ev.type === 'scam_stamped') {
        playHeavyStampSlam(ev.stampedCount);
        setStampedCount(ev.stampedCount);
        setBanter(
          `ধামাকা সিল! '${ev.row.itemBn}'-এর দাম ${ev.row.truePriceBn} — আর ${TARGET_STAMPS - ev.stampedCount}টা ভুয়া বিল খুঁজুন!`,
        );
      } else if (ev.type === 'audit_completed') {
        if (!isWinningRef.current) {
          isWinningRef.current = true;
          setStampedCount(TARGET_STAMPS);
          setIsWinning(true);
          setBanter(BANTER_WIN);
          playAuditVictory();
          winTimerRef.current = window.setTimeout(() => {
            completeTask(taskId);
          }, 750);
        }
      } else if (ev.type === 'need_inspection') {
        playWrongStampTap();
        setBanter(BANTER_NEED_INSPECT);
      } else if (ev.type === 'wrong_legit_stamp') {
        playWrongStampTap();
        setBanter(BANTER_WRONG_LEGIT);
      }
    },
    [completeTask, taskId],
  );

  const triggerStamp = useCallback(
    (px: number, py: number) => {
      if (isWinningRef.current) return;
      unlockRooppurAuditAudio();
      const ev = attemptStampAt(stateRef.current, px, py);
      handleAuditEvent(ev);
    },
    [handleAuditEvent],
  );

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 160, y: 170 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || 1)) * SCENE_W,
      y: ((clientY - rect.top) / (rect.height || 1)) * SCENE_H,
    };
  }, []);

  useEffect(() => {
    startTask(taskId);
    unlockRooppurAuditAudio();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        triggerStamp(stateRef.current.lensX, stateRef.current.lensY);
      }
    };
    const onBlur = () => {
      disposeRooppurAuditAudio();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);

    let lastTime = performance.now();
    let prevReady = false;

    const frame = (now: number) => {
      const dtSec = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = stateRef.current;
      const events = stepAuditSimulation(sim, dtSec, lensTargetRef.current);

      const speed = Math.hypot(sim.lensVelX, sim.lensVelY);
      if (speed > 260 && !sim.completed) {
        playLensGlideTick();
      }

      for (const ev of events) {
        handleAuditEvent(ev);
      }

      const readyNow = Boolean(!sim.completed && findRevealedScamUnderLens(sim));
      if (readyNow !== prevReady) {
        prevReady = readyNow;
        setScamReadyUnderLens(readyNow);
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
          drawAuditScene(ctx, sim);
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
      disposeRooppurAuditAudio();
    };
  }, [handleAuditEvent, startTask, taskId, triggerStamp]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const pt = toLogical(e.clientX, e.clientY);
      const yOffset = e.pointerType === 'touch' ? TOUCH_LENS_OFFSET_Y : 0;
      lensTargetRef.current = { x: pt.x, y: pt.y + yOffset };
      if (e.pointerType === 'mouse' && !isWinningRef.current) {
        setCursorHidden(true);
      }
    },
    [toLogical],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      unlockRooppurAuditAudio();
      const pt = toLogical(e.clientX, e.clientY);
      if (e.pointerType === 'touch') {
        lensTargetRef.current = { x: pt.x, y: pt.y + TOUCH_LENS_OFFSET_Y };
        e.currentTarget.setPointerCapture(e.pointerId);
        // Only stamp on touch if tapping directly on a revealed scam row
        const row = stateRef.current.rows.find(
          (r) =>
            !r.stamped &&
            r.isScam &&
            r.revealed &&
            pt.x >= r.rect.x &&
            pt.x <= r.rect.x + r.rect.w &&
            pt.y >= r.rect.y &&
            pt.y <= r.rect.y + r.rect.h,
        );
        if (row) triggerStamp(pt.x, pt.y);
      } else {
        lensTargetRef.current = { x: pt.x, y: pt.y };
        triggerStamp(pt.x, pt.y);
      }
    },
    [toLogical, triggerStamp],
  );

  const handlePointerUpOrCancel = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    },
    [],
  );

  const handlePointerLeave = useCallback(() => {
    setCursorHidden(false);
  }, []);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Rooppur Balish Invoice Audit"
        className="flex max-h-[96dvh] w-full max-w-150 flex-col gap-2 rounded-3xl border-4 border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Rooppur Auditor Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
                Rooppur Balish Audit
              </h2>
              <span className="rounded-full border-2 border-outline bg-amber-300 px-2 py-0.5 font-mono text-[10px] font-bold text-outline">
                VOUCHER #26
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
              <span className="font-bangla text-slate-800">
                ভুয়া বিল শনাক্ত: {stampedCount} / {TARGET_STAMPS}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: TARGET_STAMPS }).map((_, idx) => {
                  const done = idx < stampedCount;
                  return (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-md border-2 border-outline text-[10px] font-bold transition-colors ${
                        done
                          ? 'bg-panic text-white shadow-[0_2px_0_0_#090d16]'
                          : 'bg-white text-slate-400'
                      }`}
                    >
                      {done ? '✓' : '🔍'}
                    </span>
                  );
                })}
              </div>
            </div>
            {subtitleBn && (
              <p className="mt-0.5 font-bangla text-[11px] font-bold text-slate-700">
                {subtitleBn}
              </p>
            )}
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

        {/* Dynamic Satire Banter Strip */}
        <div
          className={`flex min-h-9 items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isWinning ? 'bg-emerald-300' : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Scaled Dual-Pass Optical Magnifier Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            onPointerLeave={handlePointerLeave}
            style={{ touchAction: 'none' }}
            className={`aspect-540/340 w-full max-w-140 rounded-2xl border-4 border-outline bg-[#5c3b24] shadow-[0_6px_0_0_#090d16] ${
              cursorHidden ? 'cursor-none' : 'cursor-pointer'
            }`}
          />
        </div>

        {/* Stamp Action Button + Helper Line */}
        <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:justify-between">
          <p className="font-bangla text-center text-[11px] font-bold text-slate-700 sm:text-left">
            আতশকাঁচ ঘুরিয়ে লুকানো শূন্য খুঁজুন — লাল দাম ধরা পড়লে ক্লিক বা Space চেপে &lsquo;ভুয়া বিল&rsquo; সিল মারুন
          </p>
          <button
            type="button"
            disabled={isWinning}
            onClick={() => triggerStamp(stateRef.current.lensX, stateRef.current.lensY)}
            className={`min-h-11 shrink-0 cursor-pointer rounded-2xl border-[3px] border-outline px-4 py-1.5 font-bangla text-xs font-extrabold shadow-[0_4px_0_0_#090d16] transition-all active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
              scamReadyUnderLens
                ? 'animate-pulse bg-red-600 text-white'
                : 'bg-white text-outline'
            }`}
          >
            সিল মারুন! (Space)
          </button>
        </div>
      </section>
    </div>
  );
}
