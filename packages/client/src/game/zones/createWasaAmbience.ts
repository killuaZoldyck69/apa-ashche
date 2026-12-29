import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface WasaAmbienceController {
  update: (
    nowMs: number,
    isVisible: boolean,
    isBlackout: boolean,
    activeSabotage: string,
  ) => void;
  destroy: () => void;
}

/**
 * Draws an elliptical arc polyline so rotating ripple arcs match the
 * isometric clarifier basin cleanly using Phaser 4 Graphics APIs.
 */
function strokeEllipticalArc(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  startAngle: number,
  endAngle: number,
  segments = 16,
): void {
  g.beginPath();
  for (let i = 0; i <= segments; i += 1) {
    const a = startAngle + ((endAngle - startAngle) * i) / segments;
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    if (i === 0) {
      g.moveTo(x, y);
    } else {
      g.lineTo(x, y);
    }
  }
  g.strokePath();
}

/**
 * Camera-frustum-culled live ambience controller for Dhaka WASA Main Office:
 * - Depth 3: Slowly rotating pale-cyan/sky-blue ripple arcs inside the
 *   circular water treatment clarifier basin plus subtle skimmer foam glints.
 * - Depth 4: Pump & Drainage Valve Room telemetry glow & status LED dots
 *   (cyan/emerald normally, shifting to amber-red pulses during active
 *   facility sabotages when `!isBlackout`).
 */
export function createWasaAmbienceController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): WasaAmbienceController {
  const waterG = scene.add.graphics().setDepth(3);
  const telemetryG = scene.add.graphics().setDepth(4);

  const basinX = zone.x + zone.w * 0.8;
  const basinY = zone.y + zone.h * 0.228;
  const consoleX = zone.x + zone.w * 0.168;
  const consoleY = zone.y + zone.h * 0.715;

  const statusDots = [
    { x: zone.x + zone.w * 0.155, y: zone.y + zone.h * 0.712, phase: 0 },
    { x: zone.x + zone.w * 0.172, y: zone.y + zone.h * 0.703, phase: 1.7 },
    { x: zone.x + zone.w * 0.34, y: zone.y + zone.h * 0.795, phase: 3.1 },
  ] as const;

  let telemetryCleared = true;

  return {
    update(nowMs, isVisible, isBlackout, activeSabotage) {
      if (!isVisible) {
        return;
      }

      const tSec = nowMs / 1000;

      // 1. Clarifier Basin Water Swirl (Depth 3)
      waterG.clear();
      const baseRot = tSec * 0.45;
      const rings = [
        { rx: 52, ry: 32, color: 0xbae6fd, span: 1.45, offset: 0, alpha: 0.24 },
        { rx: 38, ry: 23.5, color: 0x38bdf8, span: 1.65, offset: 1.1, alpha: 0.34 },
        { rx: 24, ry: 14.5, color: 0xbae6fd, span: 1.5, offset: 2.4, alpha: 0.3 },
      ] as const;

      for (let i = 0; i < rings.length; i += 1) {
        const ring = rings[i];
        const pulse = 0.5 + 0.5 * Math.sin(tSec * 1.9 + i * 1.4);
        const a = ring.offset + baseRot * (i === 1 ? -0.85 : 1);
        const alpha = Math.min(0.42, Math.max(0.18, ring.alpha - 0.06 + pulse * 0.12));

        waterG.lineStyle(2, ring.color, alpha);
        strokeEllipticalArc(waterG, basinX, basinY, ring.rx, ring.ry, a, a + ring.span);
        strokeEllipticalArc(
          waterG,
          basinX,
          basinY,
          ring.rx,
          ring.ry,
          a + Math.PI,
          a + Math.PI + ring.span * 0.85,
        );
      }

      // Gentle foam glints rotating around the central clarifier skimmer
      for (let j = 0; j < 4; j += 1) {
        const ang = baseRot * 1.25 + (j * Math.PI) / 2;
        const gx = basinX + Math.cos(ang) * 16;
        const gy = basinY + Math.sin(ang) * 10;
        const gp = 0.5 + 0.5 * Math.sin(tSec * 3.2 + j * 1.5);
        waterG.fillStyle(0xe0f2fe, 0.18 + gp * 0.22);
        waterG.fillCircle(gx, gy, 1.6 + gp * 0.9);
      }

      // 2. Pump & Valve Telemetry Glow (Depth 4, cleared during blackout)
      if (isBlackout) {
        if (!telemetryCleared) {
          telemetryG.clear();
          telemetryCleared = true;
        }
        return;
      }

      telemetryCleared = false;
      telemetryG.clear();

      const hasSabotage = activeSabotage.length > 0;
      const glowPulse = 0.5 + 0.5 * Math.sin(tSec * (hasSabotage ? 8.0 : 2.5));

      // Subtle illumination over cutaway pressure-gauge console monitors
      telemetryG.fillStyle(
        hasSabotage ? 0xf97316 : 0x22d3ee,
        0.14 + glowPulse * 0.14,
      );
      telemetryG.fillEllipse(consoleX, consoleY, 44, 24);

      // 3 pulsing pressure-gauge status LED dots
      for (let i = 0; i < statusDots.length; i += 1) {
        const dot = statusDots[i];
        const p = 0.5 + 0.5 * Math.sin(tSec * (hasSabotage ? 9.0 : 3.4) + dot.phase);
        const ledColor = hasSabotage
          ? i % 2 === 0
            ? 0xf97316
            : 0xef4444
          : i % 2 === 0
            ? 0x34d399
            : 0x22d3ee;

        telemetryG.fillStyle(ledColor, 0.22 + p * 0.26);
        telemetryG.fillCircle(dot.x, dot.y, 6 + p * 2.5);
        telemetryG.fillStyle(ledColor, 0.72 + p * 0.28);
        telemetryG.fillCircle(dot.x, dot.y, 2.5);
      }
    },

    destroy() {
      waterG.destroy();
      telemetryG.destroy();
    },
  };
}
