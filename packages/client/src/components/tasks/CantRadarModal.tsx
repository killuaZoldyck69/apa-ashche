import type { TaskId } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeCantRadarAudio,
  playBlipPing,
  playChopperLocked,
  playCivilianCaution,
  playRadarVictory,
  startRadarHum,
  stopRadarHum,
  unlockCantRadarAudio,
  updateLockEscalation,
} from './cantRadar/cantRadarAudio';
import {
  RADAR_CX,
  RADAR_CY,
  RADAR_RADIUS,
  RANGE_RINGS,
  RETICLE_RADIUS_PX,
  SCENE_H,
  SCENE_W,
  TARGET_LOCKS,
  TELEMETRY_RECT,
  clampToRadarScope,
  computeBearingDeg,
  createInitialRadarState,
  stepRadarSimulation,
  type CantRadarState,
  type RadarContact,
} from './cantRadar/cantRadarLogic';

const SWEEP_TRAIL_RAD = (65 * Math.PI) / 180;
const TOUCH_RETICLE_OFFSET_Y = -26;

const BANTER_START =
  'রাডার অফিসার: আকাশে অচেনা হেলিকপ্টার ঢুকেছে — কার্সর দিয়ে লাল ব্লিপটা ধরে লক করুন!';
const BANTER_TRACKING = 'হ্যাঁ, ধরে রাখুন! সিগন্যাল লক হচ্ছে...';
const BANTER_CIVILIAN =
  'আরে! ওটা বিমান বাংলাদেশের ফ্লাইট — অচেনা হেলিকপ্টার খুঁজুন!';
const BANTER_ESCAPED =
  'একটা হেলিকপ্টার সীমান্তের দিকে বেরিয়ে গেছে — নতুন সিগন্যাল আসছে!';
const BANTER_WIN =
  'সব অচেনা হেলিকপ্টারের রুট শনাক্ত! আকাশসীমা সুরক্ষিত! 🚁📡';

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

function drawDhakaVectorBackdrop(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.14)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Stylized Turag / Buriganga river ribbon across the scope
  ctx.beginPath();
  ctx.moveTo(RADAR_CX - 142, RADAR_CY - 38);
  ctx.bezierCurveTo(
    RADAR_CX - 90,
    RADAR_CY - 12,
    RADAR_CX - 55,
    RADAR_CY + 52,
    RADAR_CX - 14,
    RADAR_CY + 94,
  );
  ctx.bezierCurveTo(
    RADAR_CX + 18,
    RADAR_CY + 126,
    RADAR_CX + 76,
    RADAR_CY + 106,
    RADAR_CX + 132,
    RADAR_CY + 68,
  );
  ctx.stroke();

  // Eastern Balu canal curve
  ctx.beginPath();
  ctx.moveTo(RADAR_CX + 46, RADAR_CY - 138);
  ctx.bezierCurveTo(
    RADAR_CX + 72,
    RADAR_CY - 66,
    RADAR_CX + 58,
    RADAR_CY + 6,
    RADAR_CX + 96,
    RADAR_CY + 84,
  );
  ctx.stroke();

  // Faint Cantonment / Dhaka arterial corridors
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.09)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(RADAR_CX - 18, RADAR_CY - 144);
  ctx.lineTo(RADAR_CX + 12, RADAR_CY + 144);
  ctx.moveTo(RADAR_CX - 142, RADAR_CY + 10);
  ctx.lineTo(RADAR_CX + 142, RADAR_CY - 14);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center DAC-HQ marker
  ctx.strokeStyle = 'rgba(110, 255, 165, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(RADAR_CX - 7, RADAR_CY);
  ctx.lineTo(RADAR_CX + 7, RADAR_CY);
  ctx.moveTo(RADAR_CX, RADAR_CY - 7);
  ctx.lineTo(RADAR_CX, RADAR_CY + 7);
  ctx.stroke();

  ctx.fillStyle = 'rgba(110, 255, 165, 0.42)';
  ctx.font = '700 8px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('DAC-HQ', RADAR_CX, RADAR_CY + 16);
  ctx.restore();
}

function drawSweepWedge(ctx: CanvasRenderingContext2D, sweepAngleRad: number): void {
  const steps = 18;
  const sliceAngle = SWEEP_TRAIL_RAD / steps;
  for (let i = 0; i < steps; i++) {
    const t = i / steps; // 0 = faint tail, 1 = leading edge
    const start = sweepAngleRad - SWEEP_TRAIL_RAD + i * sliceAngle;
    const end = start + sliceAngle + 0.008;
    const alpha = Math.pow(t, 1.85) * 0.26;
    ctx.fillStyle = `rgba(34, 255, 119, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(RADAR_CX, RADAR_CY);
    ctx.arc(RADAR_CX, RADAR_CY, RADAR_RADIUS, start, end);
    ctx.closePath();
    ctx.fill();
  }

  // Razor-bright leading sweep line
  const ex = RADAR_CX + Math.cos(sweepAngleRad) * RADAR_RADIUS;
  const ey = RADAR_CY + Math.sin(sweepAngleRad) * RADAR_RADIUS;
  ctx.strokeStyle = '#6dff9e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(RADAR_CX, RADAR_CY);
  ctx.lineTo(ex, ey);
  ctx.stroke();
}

function drawContact(
  ctx: CanvasRenderingContext2D,
  c: RadarContact,
  isHovered: boolean,
  timeSec: number,
): void {
  const glow = c.phosphorGlow;

  // Breadcrumb fading echo dots
  for (let i = 0; i < c.trail.length; i++) {
    const p = c.trail[i];
    const ratio = (i + 1) / (c.trail.length + 1);
    const dotAlpha = ratio * glow * (c.kind === 'chopper' ? 0.52 : 0.28);
    ctx.fillStyle =
      c.kind === 'chopper'
        ? `rgba(255, 130, 54, ${dotAlpha.toFixed(3)})`
        : c.kind === 'civilian'
          ? `rgba(56, 232, 158, ${dotAlpha.toFixed(3)})`
          : `rgba(134, 239, 172, ${(dotAlpha * 0.85).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, c.kind === 'chopper' ? 1.8 + ratio * 1.1 : 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(c.x, c.y);

  if (c.kind === 'chopper') {
    const color = c.locked
      ? '#22ff77'
      : c.lockProgress > 0.45
        ? '#ff3b30'
        : glow > 0.72
          ? '#ffbe0b'
          : '#ff5a36';

    // Soft phosphor halo
    const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 16);
    halo.addColorStop(0, c.locked ? 'rgba(34,255,119,0.55)' : 'rgba(255,90,54,0.48)');
    halo.addColorStop(1, 'rgba(255,90,54,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing diamond warning frame
    if (!c.locked && (glow > 0.62 || isHovered || c.lockProgress > 0)) {
      const pulse = 1 + Math.sin(timeSec * 12) * 0.14;
      const d = (isHovered ? 12 : 10) * pulse;
      ctx.strokeStyle = color;
      ctx.lineWidth = isHovered ? 2 : 1.4;
      ctx.globalAlpha = Math.min(1, 0.45 + glow * 0.55);
      ctx.beginPath();
      ctx.moveTo(0, -d);
      ctx.lineTo(d, 0);
      ctx.lineTo(0, d);
      ctx.lineTo(-d, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Tiny spinning rotor cross-ticks
    ctx.save();
    ctx.rotate(timeSec * (c.locked ? 4 : 16));
    ctx.strokeStyle = c.locked ? '#bbf7d0' : '#fef08a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.stroke();
    ctx.restore();

    // Hot blip core
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Monospace callsign tag
    ctx.font = '700 8.5px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = c.locked ? '#6dff9e' : '#ffe299';
    ctx.fillText(
      c.locked ? 'LOCKED!' : `${c.callsign} · ${c.altitudeFt}ft`,
      0,
      c.locked ? -16 : 19,
    );
  } else if (c.kind === 'civilian') {
    const heading = Math.atan2(c.vy, c.vx);
    ctx.globalAlpha = Math.min(1, 0.36 + glow * 0.64);
    ctx.save();
    ctx.rotate(heading);
    ctx.fillStyle = '#38e89e';
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(-5, -4.5);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(-5, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.font = '700 7.5px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText(`${c.callsign} · ${Math.round(c.altitudeFt / 1000)}k ft`, 0, 15);
    ctx.globalAlpha = 1;
  } else {
    // bird_flock: 3 fluttering tiny dots
    ctx.globalAlpha = Math.min(1, 0.34 + glow * 0.56);
    ctx.fillStyle = '#bbf7d0';
    for (let b = 0; b < 3; b++) {
      const ang = (b * Math.PI * 2) / 3 + timeSec * 4.5;
      const bx = Math.cos(ang) * 4.2;
      const by = Math.sin(ang) * 3.2;
      ctx.beginPath();
      ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = '700 7px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(187, 247, 208, 0.8)';
    ctx.fillText('BIO', 0, 13);
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawReticle(
  ctx: CanvasRenderingContext2D,
  state: CantRadarState,
  isTrackingChopper: boolean,
): void {
  const { reticleX: x, reticleY: y, activeLockProgress: p, holdingClamp } = state;
  const accent =
    p >= 0.99
      ? '#22ff77'
      : p > 0.55
        ? '#ff3b30'
        : p > 0.05
          ? '#ffbe0b'
          : holdingClamp
            ? '#6dff9e'
            : 'rgba(109, 255, 158, 0.88)';

  ctx.save();
  ctx.translate(x, y);

  // Subtle base targeting ring
  ctx.strokeStyle = holdingClamp
    ? 'rgba(109, 255, 158, 0.45)'
    : 'rgba(109, 255, 158, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, RETICLE_RADIUS_PX, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Fine inner crosshair ticks
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-4, 0);
  ctx.moveTo(4, 0);
  ctx.lineTo(10, 0);
  ctx.moveTo(0, -10);
  ctx.lineTo(0, -4);
  ctx.moveTo(0, 4);
  ctx.lineTo(0, 10);
  ctx.stroke();

  // 4 corner brackets physically pinching inward as lockProgress climbs 0 -> 1
  const bracketR = RETICLE_RADIUS_PX - p * 12;
  const arm = 7;
  ctx.strokeStyle = accent;
  ctx.lineWidth = holdingClamp ? 2.8 : 2.2;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  for (const [sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(sx * bracketR, sy * (bracketR - arm));
    ctx.lineTo(sx * bracketR, sy * bracketR);
    ctx.lineTo(sx * (bracketR - arm), sy * bracketR);
    ctx.stroke();
  }

  // Bold clockwise Lock-On Progress Arc
  if (p > 0.01) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      RETICLE_RADIUS_PX + 3,
      -Math.PI / 2,
      -Math.PI / 2 + p * Math.PI * 2,
    );
    ctx.stroke();

    // Live percentage readout beside bracket
    ctx.font = '700 10px "Space Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.fillText(`${Math.round(p * 100)}%`, RETICLE_RADIUS_PX + 8, 4);
  } else if (isTrackingChopper) {
    ctx.font = '700 8.5px "Space Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffbe0b';
    ctx.fillText('LOCK', RETICLE_RADIUS_PX + 8, 4);
  }

  ctx.restore();
}

function drawTelemetryPanel(
  ctx: CanvasRenderingContext2D,
  state: CantRadarState,
  hovered: RadarContact | null,
): void {
  const { x, y, w, h } = TELEMETRY_RECT;

  // Panel bezel
  drawRoundedRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#04140d';
  ctx.fill();
  ctx.strokeStyle = '#3b4d42';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Subtle scanlines inside telemetry screen
  ctx.save();
  drawRoundedRect(ctx, x + 2, y + 2, w - 4, h - 4, 8);
  ctx.clip();
  ctx.fillStyle = 'rgba(34, 255, 119, 0.03)';
  for (let sy = y; sy < y + h; sy += 4) {
    ctx.fillRect(x, sy, w, 1);
  }
  ctx.restore();

  // Header
  ctx.fillStyle = '#6dff9e';
  ctx.font = '700 9.5px "Space Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('IFF TELEMETRY', x + 10, y + 20);
  ctx.strokeStyle = 'rgba(109, 255, 158, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 26);
  ctx.lineTo(x + w - 10, y + 26);
  ctx.stroke();

  // Live Target IFF Box
  drawRoundedRect(ctx, x + 8, y + 34, w - 16, 100, 6);
  ctx.fillStyle = hovered
    ? hovered.kind === 'chopper'
      ? 'rgba(255, 90, 54, 0.14)'
      : 'rgba(56, 232, 158, 0.1)'
    : 'rgba(10, 42, 26, 0.55)';
  ctx.fill();
  ctx.strokeStyle = hovered
    ? hovered.kind === 'chopper'
      ? 'rgba(255, 190, 11, 0.7)'
      : 'rgba(56, 232, 158, 0.55)'
    : 'rgba(109, 255, 158, 0.2)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  if (hovered) {
    const brg = computeBearingDeg(hovered.x, hovered.y);
    const isChopper = hovered.kind === 'chopper';
    ctx.fillStyle = isChopper ? '#ffbe0b' : '#38e89e';
    ctx.font = '700 13px "Space Mono", monospace';
    ctx.fillText(hovered.callsign, x + 15, y + 54);

    ctx.fillStyle = isChopper ? '#ff7b5c' : '#6ee7b7';
    ctx.font = '700 10px "Hind Siliguri", sans-serif';
    ctx.fillText(hovered.labelBn, x + 15, y + 71);

    ctx.fillStyle = '#d1fae5';
    ctx.font = '700 9px "Space Mono", monospace';
    ctx.fillText(`BRG ${String(brg).padStart(3, '0')}°`, x + 15, y + 90);
    ctx.fillText(`ALT ${hovered.altitudeFt.toLocaleString()} FT`, x + 15, y + 105);

    ctx.fillStyle = isChopper ? '#ff5a36' : '#34d399';
    ctx.font = '700 8.5px "Space Mono", monospace';
    ctx.fillText(
      isChopper ? 'IFF: HOSTILE / NONE' : hovered.kind === 'civilian' ? 'IFF: CIV VERIFIED' : 'IFF: BIO-ECHO',
      x + 15,
      y + 123,
    );
  } else {
    ctx.fillStyle = 'rgba(109, 255, 158, 0.5)';
    ctx.font = '700 9px "Space Mono", monospace';
    ctx.fillText('NO CONTACT', x + 15, y + 66);
    ctx.fillStyle = 'rgba(109, 255, 158, 0.35)';
    ctx.fillText('SWEEP CURSOR', x + 15, y + 83);
    ctx.fillText('OVER RED BLIP', x + 15, y + 97);
    const brg = computeBearingDeg(state.reticleX, state.reticleY);
    ctx.fillStyle = 'rgba(109, 255, 158, 0.55)';
    ctx.fillText(`RET ${String(brg).padStart(3, '0')}°`, x + 15, y + 122);
  }

  // Active Clamp Indicator Pill
  drawRoundedRect(ctx, x + 8, y + 144, w - 16, 26, 6);
  ctx.fillStyle = state.holdingClamp ? '#16a34a' : 'rgba(15, 48, 30, 0.65)';
  ctx.fill();
  ctx.strokeStyle = state.holdingClamp ? '#6dff9e' : 'rgba(109, 255, 158, 0.25)';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = state.holdingClamp ? '#ecfdf5' : 'rgba(109, 255, 158, 0.55)';
  ctx.font = '700 8.5px "Space Mono", monospace';
  ctx.fillText(
    state.holdingClamp ? 'ACTIVE PING · 1.35x' : 'HOLD / SPACE: 1.35x',
    x + w / 2,
    y + 160,
  );

  // Locked Target Dossier Slots
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6dff9e';
  ctx.font = '700 9px "Space Mono", monospace';
  ctx.fillText(`LOCK LOG (${state.lockedCount}/${TARGET_LOCKS})`, x + 10, y + 190);

  for (let i = 0; i < TARGET_LOCKS; i++) {
    const slotY = y + 198 + i * 32;
    const entry = state.lockedLog[i];
    drawRoundedRect(ctx, x + 8, slotY, w - 16, 25, 5);
    ctx.fillStyle = entry
      ? 'rgba(34, 197, 94, 0.22)'
      : 'rgba(10, 36, 22, 0.5)';
    ctx.fill();
    ctx.strokeStyle = entry
      ? 'rgba(109, 255, 158, 0.72)'
      : 'rgba(109, 255, 158, 0.2)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = '700 8.5px "Space Mono", monospace';
    if (entry) {
      ctx.fillStyle = '#86efac';
      ctx.fillText(
        `[✓] ${entry.callsign} · ${String(entry.bearingDeg).padStart(3, '0')}°`,
        x + 14,
        slotY + 16,
      );
    } else {
      ctx.fillStyle = 'rgba(109, 255, 158, 0.35)';
      ctx.fillText(`[ ] SLOT 0${i + 1} · ---°`, x + 14, slotY + 16);
    }
  }
}

function drawRadarScene(
  ctx: CanvasRenderingContext2D,
  state: CantRadarState,
): void {
  // Olive-steel military console chassis background
  ctx.fillStyle = '#2b362f';
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Brushed panel seam & corner bolts
  drawRoundedRect(ctx, 8, 8, SCENE_W - 16, SCENE_H - 16, 16);
  ctx.fillStyle = '#232e27';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.stroke();

  const boltPositions = [
    [22, 22],
    [SCENE_W - 22, 22],
    [22, SCENE_H - 22],
    [SCENE_W - 22, SCENE_H - 22],
  ] as const;
  for (const [bx, by] of boltPositions) {
    ctx.fillStyle = '#526358';
    ctx.beginPath();
    ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Outer bolted circular radar bezel
  ctx.fillStyle = '#18211c';
  ctx.beginPath();
  ctx.arc(RADAR_CX, RADAR_CY, RADAR_RADIUS + 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Rim bolts
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    const rx = RADAR_CX + Math.cos(a) * (RADAR_RADIUS + 7);
    const ry = RADAR_CY + Math.sin(a) * (RADAR_RADIUS + 7);
    ctx.fillStyle = '#4c5e53';
    ctx.beginPath();
    ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Clip circular CRT phosphor glass
  ctx.save();
  ctx.beginPath();
  ctx.arc(RADAR_CX, RADAR_CY, RADAR_RADIUS, 0, Math.PI * 2);
  ctx.clip();

  // Curved CRT glass radial gradient
  const glass = ctx.createRadialGradient(
    RADAR_CX,
    RADAR_CY,
    10,
    RADAR_CX,
    RADAR_CY,
    RADAR_RADIUS,
  );
  glass.addColorStop(0, '#082417');
  glass.addColorStop(0.75, '#051a11');
  glass.addColorStop(1, '#03100a');
  ctx.fillStyle = glass;
  ctx.fillRect(
    RADAR_CX - RADAR_RADIUS,
    RADAR_CY - RADAR_RADIUS,
    RADAR_RADIUS * 2,
    RADAR_RADIUS * 2,
  );

  // Faint Dhaka River & Cantonment vector grid
  drawDhakaVectorBackdrop(ctx);

  // 3 concentric range rings
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.28)';
  ctx.lineWidth = 1.2;
  for (const r of RANGE_RINGS) {
    ctx.beginPath();
    ctx.arc(RADAR_CX, RADAR_CY, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crosshair axes
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(RADAR_CX - RADAR_RADIUS, RADAR_CY);
  ctx.lineTo(RADAR_CX + RADAR_RADIUS, RADAR_CY);
  ctx.moveTo(RADAR_CX, RADAR_CY - RADAR_RADIUS);
  ctx.lineTo(RADAR_CX, RADAR_CY + RADAR_RADIUS);
  ctx.stroke();

  // 30° degree rim ticks
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const inner = deg % 90 === 0 ? RADAR_RADIUS - 9 : RADAR_RADIUS - 5;
    ctx.strokeStyle =
      deg % 90 === 0 ? 'rgba(109, 255, 158, 0.65)' : 'rgba(74, 222, 128, 0.35)';
    ctx.lineWidth = deg % 90 === 0 ? 1.8 : 1;
    ctx.beginPath();
    ctx.moveTo(RADAR_CX + Math.cos(rad) * inner, RADAR_CY + Math.sin(rad) * inner);
    ctx.lineTo(
      RADAR_CX + Math.cos(rad) * RADAR_RADIUS,
      RADAR_CY + Math.sin(rad) * RADAR_RADIUS,
    );
    ctx.stroke();
  }

  // Glowing 65° radar sweep wedge
  drawSweepWedge(ctx, state.sweepAngleRad);

  // Expanding sonar burst rings on lock
  for (const b of state.sonarBursts) {
    const t = b.ageSec / b.maxAgeSec;
    const radius = 10 + t * 58;
    const alpha = (1 - t) * 0.9;
    ctx.strokeStyle = `rgba(34, 255, 119, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 3 * (1 - t) + 1;
    ctx.beginPath();
    ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Airspace contacts
  const hovered = state.hoveredContactId
    ? (state.contacts.find((c) => c.id === state.hoveredContactId) ?? null)
    : null;
  for (const c of state.contacts) {
    drawContact(ctx, c, hovered?.id === c.id, state.elapsedSec);
  }

  // Tactical reticle
  if (!state.completed) {
    drawReticle(ctx, state, hovered?.kind === 'chopper');
  }

  // Subtle horizontal CRT scanlines across scope
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let sy = RADAR_CY - RADAR_RADIUS; sy < RADAR_CY + RADAR_RADIUS; sy += 3) {
    ctx.fillRect(RADAR_CX - RADAR_RADIUS, sy, RADAR_RADIUS * 2, 1);
  }

  // Victory banner inside CRT scope
  if (state.completed) {
    ctx.fillStyle = 'rgba(4, 28, 16, 0.8)';
    ctx.fillRect(RADAR_CX - RADAR_RADIUS, RADAR_CY - 30, RADAR_RADIUS * 2, 60);
    ctx.strokeStyle = '#6dff9e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(RADAR_CX - RADAR_RADIUS, RADAR_CY - 30);
    ctx.lineTo(RADAR_CX + RADAR_RADIUS, RADAR_CY - 30);
    ctx.moveTo(RADAR_CX - RADAR_RADIUS, RADAR_CY + 30);
    ctx.lineTo(RADAR_CX + RADAR_RADIUS, RADAR_CY + 30);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#6dff9e';
    ctx.font = '700 16px "Space Mono", monospace';
    ctx.fillText('AIRSPACE LOCKED', RADAR_CX, RADAR_CY - 4);
    ctx.fillStyle = '#d1fae5';
    ctx.font = '700 13px "Hind Siliguri", sans-serif';
    ctx.fillText('আকাশসীমা শনাক্ত!', RADAR_CX, RADAR_CY + 17);
  }

  ctx.restore();

  // Outer scope rim highlight
  ctx.strokeStyle = '#3f624d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(RADAR_CX, RADAR_CY, RADAR_RADIUS, 0, Math.PI * 2);
  ctx.stroke();

  // N / E / S / W glowing bezel labels
  ctx.fillStyle = '#6dff9e';
  ctx.font = '700 10px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', RADAR_CX, RADAR_CY - RADAR_RADIUS + 16);
  ctx.fillText('S', RADAR_CX, RADAR_CY + RADAR_RADIUS - 16);
  ctx.fillText('E', RADAR_CX + RADAR_RADIUS - 16, RADAR_CY);
  ctx.fillText('W', RADAR_CX - RADAR_RADIUS + 16, RADAR_CY);
  ctx.textBaseline = 'alphabetic';

  // Right-hand CRT Telemetry Readout Panel
  drawTelemetryPanel(ctx, state, hovered);
}

export function CantRadarModal() {
  const taskId: TaskId = 'cant_radar_console';
  const startTask = useGameStore((s) => s.startTask);
  const completeTask = useGameStore((s) => s.completeTask);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<CantRadarState>(createInitialRadarState());
  const pointerRef = useRef<{ inside: boolean; pointerDown: boolean; spaceDown: boolean; x: number; y: number }>({
    inside: false,
    pointerDown: false,
    spaceDown: false,
    x: RADAR_CX,
    y: RADAR_CY,
  });
  const rafRef = useRef<number>(0);
  const winTimerRef = useRef<number | null>(null);
  const banterHoldUntilRef = useRef<number>(0);
  const isWinningRef = useRef<boolean>(false);

  const [lockedCount, setLockedCount] = useState(0);
  const [banter, setBanter] = useState(BANTER_START);
  const [isWinning, setIsWinning] = useState(false);
  const [cursorHidden, setCursorHidden] = useState(false);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: RADAR_CX, y: RADAR_CY };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || 1)) * SCENE_W,
      y: ((clientY - rect.top) / (rect.height || 1)) * SCENE_H,
    };
  }, []);

  useEffect(() => {
    startTask(taskId);
    unlockCantRadarAudio();
    startRadarHum();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        unlockCantRadarAudio();
        pointerRef.current.spaceDown = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        pointerRef.current.spaceDown = false;
      }
    };
    const onBlur = () => {
      pointerRef.current.pointerDown = false;
      pointerRef.current.spaceDown = false;
      stopRadarHum();
    };
    const onFocus = () => {
      if (!isWinningRef.current) startRadarHum();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);

    let lastTime = performance.now();
    let prevTrackingBanter = false;

    const frame = (now: number) => {
      const dtSec = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const ptr = pointerRef.current;
      const holding = ptr.pointerDown || ptr.spaceDown;
      const sim = stateRef.current;
      const events = stepRadarSimulation(sim, dtSec, {
        inside: ptr.inside,
        holding,
        x: ptr.x,
        y: ptr.y,
      });

      const hovered = sim.hoveredContactId
        ? (sim.contacts.find((c) => c.id === sim.hoveredContactId) ?? null)
        : null;
      const isTrackingChopper = Boolean(
        hovered && hovered.kind === 'chopper' && !hovered.locked && ptr.inside && !sim.completed,
      );

      updateLockEscalation(sim.activeLockProgress, isTrackingChopper);

      for (const ev of events) {
        if (ev.type === 'blip_pinged') {
          playBlipPing(ev.kind === 'chopper');
        } else if (ev.type === 'civilian_hovered') {
          playCivilianCaution();
          banterHoldUntilRef.current = now + 2200;
          setBanter(BANTER_CIVILIAN);
        } else if (ev.type === 'chopper_escaped') {
          banterHoldUntilRef.current = now + 2200;
          setBanter(BANTER_ESCAPED);
        } else if (ev.type === 'chopper_locked') {
          playChopperLocked(ev.lockedCount);
          setLockedCount(ev.lockedCount);
          if (ev.lockedCount < TARGET_LOCKS) {
            banterHoldUntilRef.current = now + 2100;
            setBanter(
              `টার্গেট লকড! (${ev.contact.callsign}) — আরও ${TARGET_LOCKS - ev.lockedCount}টি বাকি!`,
            );
          }
        } else if (ev.type === 'all_choppers_locked') {
          if (!isWinningRef.current) {
            isWinningRef.current = true;
            setIsWinning(true);
            setBanter(BANTER_WIN);
            stopRadarHum();
            playRadarVictory();
            winTimerRef.current = window.setTimeout(() => {
              completeTask(taskId);
            }, 750);
          }
        }
      }

      if (!sim.completed && now > banterHoldUntilRef.current) {
        const shouldShowTracking = isTrackingChopper && sim.activeLockProgress > 0.25;
        if (shouldShowTracking !== prevTrackingBanter) {
          prevTrackingBanter = shouldShowTracking;
          setBanter(shouldShowTracking ? BANTER_TRACKING : BANTER_START);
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
          drawRadarScene(ctx, sim);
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
      window.removeEventListener('focus', onFocus);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      disposeCantRadarAudio();
    };
  }, [completeTask, startTask]);

  const updatePointerPos = useCallback(
    (clientX: number, clientY: number, pointerType: string) => {
      const pt = toLogical(clientX, clientY);
      const yOffset = pointerType === 'touch' ? TOUCH_RETICLE_OFFSET_Y : 0;
      const dist = Math.hypot(pt.x - RADAR_CX, pt.y + yOffset - RADAR_CY);
      const clamped = clampToRadarScope(pt.x, pt.y + yOffset);
      pointerRef.current.x = clamped.x;
      pointerRef.current.y = clamped.y;
      const insideScope = dist <= RADAR_RADIUS + 18 || pointerRef.current.pointerDown;
      pointerRef.current.inside = insideScope;
      setCursorHidden(insideScope && pointerType === 'mouse' && !isWinningRef.current);
    },
    [toLogical],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      unlockCantRadarAudio();
      startRadarHum();
      pointerRef.current.pointerDown = true;
      updatePointerPos(e.clientX, e.clientY, e.pointerType);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [updatePointerPos],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      updatePointerPos(e.clientX, e.clientY, e.pointerType);
    },
    [updatePointerPos],
  );

  const handlePointerUpOrCancel = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      pointerRef.current.pointerDown = false;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      if (e.pointerType === 'touch') {
        pointerRef.current.inside = false;
      }
    },
    [],
  );

  const handlePointerLeave = useCallback(() => {
    if (!pointerRef.current.pointerDown) {
      pointerRef.current.inside = false;
      setCursorHidden(false);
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
        aria-label="Army Cantonment Moving Radar Lock"
        className="flex max-h-[96dvh] w-full max-w-150 flex-col gap-2 rounded-3xl border-4 border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Cantonment Bunker Header & Lock Progress Badges */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
                Cantonment Radar Lock
              </h2>
              <span className="rounded-full border-2 border-outline bg-[#2b362f] px-2 py-0.5 font-mono text-[10px] font-bold text-[#6dff9e]">
                DAC-HQ · PPI
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
              <span className="font-bangla text-slate-800">
                শনাক্ত হেলিকপ্টার: {lockedCount} / {TARGET_LOCKS}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: TARGET_LOCKS }).map((_, idx) => {
                  const done = idx < lockedCount;
                  return (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-md border-2 border-outline text-[10px] font-bold transition-colors ${
                        done
                          ? 'bg-civic text-outline shadow-[0_2px_0_0_#090d16]'
                          : 'bg-[#18211c] text-emerald-400/50'
                      }`}
                    >
                      {done ? '✓' : '⌖'}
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

        {/* Dynamic Radar Officer Banter Strip */}
        <div
          className={`flex min-h-9 items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isWinning ? 'bg-emerald-300' : 'bg-[#d8e2d0]'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Scaled Military Phosphor CRT Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            onPointerLeave={handlePointerLeave}
            style={{ touchAction: 'none' }}
            className={`aspect-520/340 w-full max-w-135 rounded-2xl border-4 border-outline bg-[#2b362f] shadow-[0_6px_0_0_#090d16] ${
              cursorHidden ? 'cursor-none' : 'cursor-crosshair'
            }`}
          />
        </div>
      </section>
    </div>
  );
}
