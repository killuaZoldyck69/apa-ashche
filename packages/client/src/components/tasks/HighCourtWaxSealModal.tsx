import type { TaskId } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeWaxSealAudio,
  playEarlyLiftSquish,
  playHighCourtGavelVictory,
  playWaxDripPlop,
  playWaxOverflowSplat,
  playWaxReadyChime,
  startSealHiss,
  stopSealHiss,
  unlockWaxSealAudio,
  updateSealHiss,
} from './waxSeal/waxSealAudio';
import {
  LADLE_SPOUT_X,
  LADLE_SPOUT_Y,
  OVERFLOW_R,
  RESET_SHEET_DURATION_MS,
  SCENE_H,
  SCENE_W,
  SEAL_CX,
  SEAL_CY,
  SHEET_RECT,
  TARGET_MAX_R,
  TARGET_MIN_R,
  createInitialWaxState,
  pickRandomWritCase,
  stepWaxSimulation,
  type WaxSealStage,
  type WaxSealState,
} from './waxSeal/waxSealLogic';

let lastWritCaseId: string | undefined;

const BANTER_START =
  'পেশকার সাহেব: চেপে ধরে লাল মোম ঢালুন — গোল দাগের ভেতরেই থামবেন!';
const BANTER_SWEET_SPOT = 'ব্যস ব্যস! আর একটুখানি — এবার ছেড়ে দিন!';
const BANTER_OVERFLOW =
  'আরে! জজ সাহেবের সইয়ের ওপর মোম পড়ে গেছে — নতুন কাগজ দিচ্ছি!';
const BANTER_STAMP_READY =
  'দারুণ গোল হয়েছে! এবার পিতলের হাইকোর্ট সিলটা মোমের ওপর চেপে ধরে রাখুন!';
const BANTER_COOLING =
  'শোঁওওও! চেপে ধরে রাখুন — মোম ঠান্ডা হয়ে নকশা বসছে...';
const BANTER_EARLY_LIFT =
  'আরে! মোম এখনও নরম — সিলটা পুরো ঠান্ডা হওয়া পর্যন্ত চেপে ধরুন!';
const BANTER_WIN =
  'হাইকোর্টের সিলগালা সম্পন্ন! রাত ১২টায় আগাম জামিন মঞ্জুর! ⚖️🔴';

interface HighCourtWaxSealModalProps {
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

function traceOrganicWaxPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  lobeNoise: number[],
): void {
  const count = lobeNoise.length;
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const r = radius * lobeNoise[i];
    pts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r * 0.92 });
  }

  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % count];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    if (i === 0) {
      const prev = pts[count - 1];
      ctx.moveTo((prev.x + curr.x) / 2, (prev.y + curr.y) / 2);
    }
    ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
  }
  ctx.closePath();
}

function drawMahoganyBench(ctx: CanvasRenderingContext2D, timeSec: number): void {
  const bg = ctx.createLinearGradient(0, 0, SCENE_W, SCENE_H);
  bg.addColorStop(0, '#5e3824');
  bg.addColorStop(0.5, '#4a2c1d');
  bg.addColorStop(1, '#3b2115');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Subtle wood grain curves
  ctx.strokeStyle = 'rgba(20, 10, 5, 0.25)';
  ctx.lineWidth = 2;
  for (let y = 18; y < SCENE_H; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(160, y + 5, 360, y - 5, SCENE_W, y + 2);
    ctx.stroke();
  }

  // Subtle brass-trimmed desk blotter corners
  ctx.strokeStyle = 'rgba(212, 162, 76, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, SCENE_W - 20, SCENE_H - 20);

  // Flickering brass wax-warmer tealight candle upper-left
  const cx = 34;
  const cy = 54;
  const flicker = 0.85 + Math.sin(timeSec * 14) * 0.15;
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 44 * flicker);
  glow.addColorStop(0, 'rgba(255, 210, 90, 0.42)');
  glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 44 * flicker, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#c99738';
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.fill();

  // Dancing candle flame
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.ellipse(cx + Math.sin(timeSec * 18) * 1.2, cy - 2, 4, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.ellipse(cx, cy - 1, 2, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cheeky wooden "পরবর্তী তারিখ: ২০২৯" rubber stamp resting bottom-left
  ctx.save();
  ctx.translate(32, 266);
  ctx.rotate(-0.18);
  drawRoundedRect(ctx, -24, -18, 48, 36, 5);
  ctx.fillStyle = '#8b5a34';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawRoundedRect(ctx, -20, -13, 40, 26, 3);
  ctx.fillStyle = '#fef3c7';
  ctx.fill();
  ctx.fillStyle = '#991b1b';
  ctx.font = '800 5.5px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('পরবর্তী তারিখ', 0, -2);
  ctx.fillText('২০২৯!', 0, 7);
  ctx.restore();
}

function drawWritParchment(
  ctx: CanvasRenderingContext2D,
  state: WaxSealState,
): void {
  const { x, y, w, h } = SHEET_RECT;
  let slideOffsetX = 0;
  if (state.stage === 'resetting_sheet') {
    const t = 1 - Math.max(0, state.resetMs) / RESET_SHEET_DURATION_MS;
    slideOffsetX = t < 0.5 ? -t * 2 * 480 : (1 - (t - 0.5) * 2) * 480;
  }

  ctx.save();
  ctx.translate(slideOffsetX, 0);

  // Parchment shadow
  drawRoundedRect(ctx, x + 5, y + 6, w, h, 6);
  ctx.fillStyle = 'rgba(9, 13, 22, 0.36)';
  ctx.fill();

  // Cream legal stamp-paper
  drawRoundedRect(ctx, x, y, w, h, 6);
  ctx.fillStyle = '#f5eedc';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Ornate dark-teal colonial border filigree
  ctx.strokeStyle = '#115e59';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(17, 94, 89, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);

  // Official Supreme Court header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#115e59';
  ctx.font = '800 10px "Hind Siliguri", sans-serif';
  ctx.fillText('বাংলাদেশ সুপ্রিম কোর্ট · হাইকোর্ট বিভাগ', x + w / 2, y + 32);

  ctx.fillStyle = '#090d16';
  ctx.font = '800 14px "Hind Siliguri", sans-serif';
  ctx.fillText(state.writCase.titleBn, x + w / 2, y + 53);

  ctx.fillStyle = '#991b1b';
  ctx.font = '700 10px "Hind Siliguri", sans-serif';
  ctx.fillText(state.writCase.clauseBn, x + w / 2, y + 71);

  ctx.fillStyle = '#475569';
  ctx.font = '700 9px "Hind Siliguri", sans-serif';
  ctx.fillText(state.writCase.petitionerBn, x + w / 2, y + 87);

  // Mock judicial script lines
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const ly = y + 108 + i * 13;
    ctx.beginPath();
    ctx.moveTo(x + 34, ly);
    ctx.lineTo(x + w - (i === 3 ? 98 : 34), ly);
    ctx.stroke();
  }

  // Judge signature placeholder on left bottom
  ctx.fillStyle = '#334155';
  ctx.font = 'italic 700 10px serif';
  ctx.textAlign = 'left';
  ctx.fillText('Justice K. Rahman', x + 36, y + 232);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 34, y + 238);
  ctx.lineTo(x + 148, y + 238);
  ctx.stroke();
  ctx.fillStyle = '#64748b';
  ctx.font = '700 8px "Hind Siliguri", sans-serif';
  ctx.fillText('বিচারপতির স্বাক্ষর', x + 36, y + 250);

  // Crisp crimson satin legal ribbon passing underneath seal target
  ctx.save();
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(SEAL_CX - 13, y + 150, 26, h - 150);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(SEAL_CX - 13, y + 150, 26, h - 150);
  // Ribbon swallow-tail notch shadow
  ctx.fillStyle = 'rgba(255, 210, 180, 0.25)';
  ctx.fillRect(SEAL_CX - 3, y + 151, 4, h - 152);
  ctx.restore();

  // Target dashed circular ring during pour stage
  if (state.stage === 'pour_wax') {
    const inSweet =
      state.puddleRadius >= TARGET_MIN_R && state.puddleRadius <= TARGET_MAX_R;
    const danger = state.puddleRadius > TARGET_MAX_R;
    const ringColor = danger ? '#ef4444' : inSweet ? '#16a34a' : '#d97706';

    ctx.save();
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = inSweet ? 2.8 : 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(SEAL_CX, SEAL_CY, TARGET_MIN_R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(SEAL_CX, SEAL_CY, TARGET_MAX_R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (inSweet) {
      ctx.fillStyle = '#15803d';
      ctx.font = '800 10.5px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓ একদম ঠিক!', SEAL_CX, SEAL_CY + TARGET_MAX_R + 15);
    } else if (danger) {
      ctx.fillStyle = '#b91c1c';
      ctx.font = '800 10px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('বেশি হয়ে যাচ্ছে!', SEAL_CX, SEAL_CY + OVERFLOW_R + 12);
    }
  }

  // Organic molten/cured crimson wax puddle
  if (state.puddleRadius > 1) {
    const flare = state.pressDepth * 7;
    const r = state.puddleRadius + flare + state.puddleRipple * 1.8;

    // Puddle cast shadow
    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 22, 0.25)';
    traceOrganicWaxPath(ctx, SEAL_CX + 2, SEAL_CY + 3, r, state.lobeNoise);
    ctx.fill();
    ctx.restore();

    // Rich crimson radial wax fill
    traceOrganicWaxPath(ctx, SEAL_CX, SEAL_CY, r, state.lobeNoise);
    const waxGrad = ctx.createRadialGradient(
      SEAL_CX - r * 0.22,
      SEAL_CY - r * 0.22,
      4,
      SEAL_CX,
      SEAL_CY,
      r,
    );
    waxGrad.addColorStop(0, state.waxTemp > 0.4 ? '#ef4444' : '#dc2626');
    waxGrad.addColorStop(0.68, '#b91c1c');
    waxGrad.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = waxGrad;
    ctx.fill();
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glossy liquid highlight while soft
    if (state.stage !== 'lifting_seal' && state.stage !== 'sealed') {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 228, 230, ${(0.48 * state.waxTemp).toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(SEAL_CX, SEAL_CY, Math.max(4, r * 0.62), Math.PI * 1.1, Math.PI * 1.55);
      ctx.stroke();
      ctx.restore();
    }

    // 3D Embossed Scales of Justice medallion unveiled in lifting_seal / sealed!
    if (state.stage === 'lifting_seal' || state.stage === 'sealed') {
      const innerR = Math.max(20, r - 9);
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(SEAL_CX, SEAL_CY, innerR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(254, 202, 202, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(SEAL_CX - 1, SEAL_CY - 1, innerR - 2, Math.PI * 0.9, Math.PI * 1.85);
      ctx.stroke();

      // Embossed Scales of Justice (ন্যায়দণ্ড)
      ctx.save();
      ctx.translate(SEAL_CX, SEAL_CY);
      ctx.strokeStyle = '#fef2f2';
      ctx.fillStyle = '#fecaca';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      // Center pillar
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(0, 12);
      ctx.moveTo(-9, 12);
      ctx.lineTo(9, 12);
      // Crossbeam
      ctx.moveTo(-16, -8);
      ctx.lineTo(16, -8);
      ctx.stroke();
      // Left & right balance pans
      for (const side of [-16, 16]) {
        ctx.beginPath();
        ctx.moveTo(side, -8);
        ctx.lineTo(side - 6, 3);
        ctx.moveTo(side, -8);
        ctx.lineTo(side + 6, 3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(side, 3, 6, 0, Math.PI, false);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawBrassLadle(
  ctx: CanvasRenderingContext2D,
  state: WaxSealState,
): void {
  if (state.stage !== 'pour_wax' && state.stage !== 'resetting_sheet') return;

  const tiltRad = (state.ladleTiltDeg * Math.PI) / 180;
  ctx.save();
  ctx.translate(LADLE_SPOUT_X + 26, LADLE_SPOUT_Y - 12);
  ctx.rotate(-tiltRad * 0.85);

  // Brass handle extending up-right
  drawRoundedRect(ctx, 18, -5, 68, 10, 4);
  ctx.fillStyle = '#b7862e';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Ladle curved bowl
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI, false);
  ctx.closePath();
  ctx.fillStyle = '#d4a24c';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Molten crimson wax pooled inside bowl
  ctx.beginPath();
  ctx.ellipse(-2, 0, 17, 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.restore();

  // Falling crimson wax drops
  for (const d of state.drops) {
    ctx.save();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, d.r * 0.85, d.r * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 228, 230, 0.7)';
    ctx.beginPath();
    ctx.arc(d.x - 1.2, d.y - 1.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBrassSeal(
  ctx: CanvasRenderingContext2D,
  state: WaxSealState,
): void {
  if (state.stage === 'pour_wax' || state.stage === 'resetting_sheet') return;

  const { sealX, sealY, pressDepth, coolProgress } = state;
  const pressYOffset = pressDepth * 9;
  const sx = sealX;
  const sy = sealY - 26 + pressYOffset;

  // Cast shadow tightens beneath brass die as seal presses down
  ctx.save();
  ctx.fillStyle = `rgba(9, 13, 22, ${(0.22 + pressDepth * 0.18).toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(
    sealX + (1 - pressDepth) * 6,
    sealY + 8,
    30 + (1 - pressDepth) * 6,
    18 + (1 - pressDepth) * 4,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();

  // Beveled brass cylindrical die base
  ctx.save();
  ctx.translate(sx, sy);

  ctx.fillStyle = '#9c7120';
  ctx.beginPath();
  ctx.ellipse(0, 22, 31, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#e0b14b';
  ctx.fillRect(-26, 6, 52, 16);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(-26, 6, 52, 16);

  ctx.fillStyle = '#f3cc70';
  ctx.beginPath();
  ctx.ellipse(0, 6, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Turned-mahogany upright handle
  drawRoundedRect(ctx, -13, -44, 26, 48, 10);
  ctx.fillStyle = '#6e321e';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Top round wooden knob
  ctx.fillStyle = '#8a3e25';
  ctx.beginPath();
  ctx.arc(0, -48, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glossy wood highlight
  ctx.fillStyle = 'rgba(255, 225, 200, 0.35)';
  ctx.beginPath();
  ctx.arc(-5, -53, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Orbiting circular Cooling Ring (hot orange -> cool emerald-cyan)
  if (state.stage === 'stamping_cool' || (state.stage === 'stamp_ready' && coolProgress > 0.02)) {
    const pct = Math.round(coolProgress * 100);
    const ringColor = coolProgress > 0.65 ? '#2ec4b6' : '#ff6b35';
    ctx.save();
    ctx.strokeStyle = 'rgba(9, 13, 22, 0.55)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(SEAL_CX, SEAL_CY, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(
      SEAL_CX,
      SEAL_CY,
      56,
      -Math.PI / 2,
      -Math.PI / 2 + coolProgress * Math.PI * 2,
    );
    ctx.stroke();

    drawRoundedRect(ctx, SEAL_CX - 48, SEAL_CY - 82, 96, 18, 6);
    ctx.fillStyle = '#090d16';
    ctx.fill();
    ctx.fillStyle = ringColor;
    ctx.font = '800 9.5px "Hind Siliguri", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`ঠান্ডা হচ্ছে · ${pct}%`, SEAL_CX, SEAL_CY - 73);
    ctx.restore();
  }
}

function drawWaxScene(ctx: CanvasRenderingContext2D, state: WaxSealState): void {
  drawMahoganyBench(ctx, state.elapsedSec);
  drawWritParchment(ctx, state);
  drawBrassLadle(ctx, state);

  // Cooling steam wisps rising around brass base
  for (const w of state.steamWisps) {
    const life = 1 - w.ageSec / w.maxAgeSec;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${(life * 0.62).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w.x, w.y);
    ctx.quadraticCurveTo(
      w.x + Math.sin(state.elapsedSec * 9 + w.phase) * 7,
      w.y - 8,
      w.x,
      w.y - 16,
    );
    ctx.stroke();
    ctx.restore();
  }

  drawBrassSeal(ctx, state);

  // Golden sparkles around finished embossed seal
  for (const s of state.sparklePuffs) {
    const alpha = Math.max(0, 1 - s.ageSec / s.maxAgeSec);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Victory banner
  if (state.stage === 'sealed') {
    ctx.save();
    drawRoundedRect(ctx, 114, 122, 292, 48, 12);
    ctx.fillStyle = 'rgba(254, 242, 242, 0.96)';
    ctx.fill();
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#991b1b';
    ctx.font = '800 17px "Hind Siliguri", sans-serif';
    ctx.fillText('আদেশ সিলগালা · SEALED! ⚖️', SCENE_W / 2, 146);
    ctx.restore();
  }
}

export function HighCourtWaxSealModal({
  taskId = 'hc_case_file_desk',
  subtitleBn,
}: HighCourtWaxSealModalProps) {
  const startTask = useGameStore((s) => s.startTask);
  const completeTask = useGameStore((s) => s.completeTask);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const writCase = useMemo(() => {
    const picked = pickRandomWritCase(lastWritCaseId);
    lastWritCaseId = picked.id;
    return picked;
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<WaxSealState>(createInitialWaxState(writCase));
  const inputRef = useRef<{
    canvasHold: boolean;
    buttonHold: boolean;
    spaceHold: boolean;
    pointerX: number;
    pointerY: number;
    pointerActive: boolean;
  }>({
    canvasHold: false,
    buttonHold: false,
    spaceHold: false,
    pointerX: SEAL_CX,
    pointerY: SEAL_CY,
    pointerActive: false,
  });
  const rafRef = useRef<number>(0);
  const winTimerRef = useRef<number | null>(null);
  const isWinningRef = useRef<boolean>(false);

  const [stage, setStage] = useState<WaxSealStage>('pour_wax');
  const [banter, setBanter] = useState(BANTER_START);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: SEAL_CX, y: SEAL_CY };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || 1)) * SCENE_W,
      y: ((clientY - rect.top) / (rect.height || 1)) * SCENE_H,
    };
  }, []);

  useEffect(() => {
    startTask(taskId);
    unlockWaxSealAudio();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        unlockWaxSealAudio();
        inputRef.current.spaceHold = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        inputRef.current.spaceHold = false;
      }
    };
    const onBlur = () => {
      inputRef.current.canvasHold = false;
      inputRef.current.buttonHold = false;
      inputRef.current.spaceHold = false;
      stopSealHiss();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let lastTime = performance.now();
    let prevSweet = false;
    let prevStage: WaxSealStage = 'pour_wax';

    const frame = (now: number) => {
      const dtSec = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const inp = inputRef.current;
      const holding = inp.canvasHold || inp.buttonHold || inp.spaceHold;
      const autoCenter = inp.buttonHold || inp.spaceHold;
      const sim = stateRef.current;

      const events = stepWaxSimulation(sim, dtSec, {
        holding,
        pointerX: inp.pointerX,
        pointerY: inp.pointerY,
        pointerActive: inp.pointerActive,
        autoCenter,
      });

      if (sim.stage === 'stamping_cool') {
        startSealHiss();
        updateSealHiss(sim.coolProgress);
      } else {
        stopSealHiss();
      }

      // Dynamic sweet-spot banter during pouring
      if (sim.stage === 'pour_wax') {
        const inSweet =
          sim.puddleRadius >= TARGET_MIN_R && sim.puddleRadius <= TARGET_MAX_R;
        if (inSweet && !prevSweet) {
          prevSweet = true;
          setBanter(BANTER_SWEET_SPOT);
        } else if (!inSweet && prevSweet) {
          prevSweet = false;
        }
      }

      for (const ev of events) {
        if (ev.type === 'wax_drip_landed') {
          playWaxDripPlop(ev.puddleRadius);
        } else if (ev.type === 'wax_overflowed') {
          playWaxOverflowSplat();
          prevSweet = false;
          setStage('resetting_sheet');
          setBanter(BANTER_OVERFLOW);
        } else if (ev.type === 'wax_poured_ready') {
          playWaxReadyChime();
          setStage('stamp_ready');
          setBanter(BANTER_STAMP_READY);
        } else if (ev.type === 'stamp_pressed') {
          startSealHiss();
          setStage('stamping_cool');
          setBanter(BANTER_COOLING);
        } else if (ev.type === 'stamp_lifted_early') {
          playEarlyLiftSquish();
          setStage('stamp_ready');
          setBanter(BANTER_EARLY_LIFT);
        } else if (ev.type === 'seal_cured') {
          stopSealHiss();
          playHighCourtGavelVictory();
          setStage('lifting_seal');
        } else if (ev.type === 'writ_sealed') {
          if (!isWinningRef.current) {
            isWinningRef.current = true;
            setStage('sealed');
            setBanter(BANTER_WIN);
            winTimerRef.current = window.setTimeout(() => {
              completeTask(taskId);
            }, 750);
          }
        }
      }

      if (sim.stage !== prevStage) {
        prevStage = sim.stage;
        if (sim.stage === 'pour_wax') {
          setStage('pour_wax');
          setBanter(BANTER_START);
        }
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
          drawWaxScene(ctx, sim);
        }
      }

      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      disposeWaxSealAudio();
    };
  }, [completeTask, startTask, taskId]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const pt = toLogical(e.clientX, e.clientY);
      inputRef.current.pointerX = pt.x;
      inputRef.current.pointerY = pt.y;
      inputRef.current.pointerActive = true;
    },
    [toLogical],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      unlockWaxSealAudio();
      const pt = toLogical(e.clientX, e.clientY);
      inputRef.current.pointerX = pt.x;
      inputRef.current.pointerY = pt.y;
      inputRef.current.pointerActive = true;
      inputRef.current.canvasHold = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [toLogical],
  );

  const handlePointerUpOrCancel = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      inputRef.current.canvasHold = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    },
    [],
  );

  const isStage2 =
    stage === 'stamp_ready' ||
    stage === 'stamping_cool' ||
    stage === 'lifting_seal' ||
    stage === 'sealed';

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="High Court Midnight Bail Wax Seal"
        className="flex max-h-[96dvh] w-full max-w-150 flex-col gap-2 rounded-3xl border-4 border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top High Court Chamber Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
                High Court Wax Seal
              </h2>
              <span className="rounded-full border-2 border-outline bg-[#115e59] px-2 py-0.5 font-bangla text-[11px] font-bold text-amber-100">
                {writCase.docketNoBn}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
              <span
                className={`rounded-full border-2 border-outline px-2 py-0.5 font-bangla ${
                  isStage2 ? 'bg-civic text-outline' : 'bg-amber-300 text-outline'
                }`}
              >
                {isStage2 ? '✓ ' : ''}১. গরম মোম ঢালুন
              </span>
              <span className="text-slate-500">→</span>
              <span
                className={`rounded-full border-2 border-outline px-2 py-0.5 font-bangla ${
                  stage === 'sealed' || stage === 'lifting_seal'
                    ? 'bg-civic text-outline'
                    : isStage2
                      ? 'bg-amber-300 text-outline'
                      : 'bg-white text-slate-500'
                }`}
              >
                {stage === 'sealed' || stage === 'lifting_seal' ? '✓ ' : ''}২. ব্রাস সিল চেপে ধরুন
              </span>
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

        {/* Dynamic Chamber Banter Strip */}
        <div
          className={`flex min-h-9 items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            stage === 'sealed' ? 'bg-emerald-300' : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Scaled Colonial High Court Bench Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{ touchAction: 'none' }}
            className="aspect-520/330 w-full max-w-135 cursor-pointer rounded-2xl border-4 border-outline bg-[#4a2c1d] shadow-[0_6px_0_0_#090d16]"
          />
        </div>

        {/* Dynamic Hold Button + Helper Copy */}
        <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:justify-between">
          <p className="font-bangla text-center text-[11px] font-bold text-slate-700 sm:text-left">
            প্রথমে গোল দাগের ভেতর লাল মোম ঢালুন — তারপর পিতলের সিল চেপে ধরে ঠান্ডা হওয়া পর্যন্ত অপেক্ষা করুন
          </p>
          <button
            type="button"
            disabled={stage === 'lifting_seal' || stage === 'sealed'}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              unlockWaxSealAudio();
              inputRef.current.buttonHold = true;
            }}
            onPointerUp={() => {
              inputRef.current.buttonHold = false;
            }}
            onPointerCancel={() => {
              inputRef.current.buttonHold = false;
            }}
            className={`min-h-11 shrink-0 cursor-pointer rounded-2xl border-[3px] border-outline px-4 py-1.5 font-bangla text-xs font-extrabold shadow-[0_4px_0_0_#090d16] transition-all active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm ${
              isStage2 ? 'bg-amber-300 text-outline' : 'bg-red-600 text-white'
            }`}
          >
            {isStage2
              ? 'চেপে ধরে সিল ঠান্ডা করুন (HOLD / Space)'
              : 'চেপে ধরে গরম মোম ঢালুন (HOLD / Space)'}
          </button>
        </div>
      </section>
    </div>
  );
}
