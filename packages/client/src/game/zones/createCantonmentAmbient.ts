import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface CantonmentAmbientController {
  update: (timeMs: number, isVisible: boolean, isBlackout: boolean) => void;
  destroy: () => void;
}

/**
 * Lightweight Depth-4 ambient glow controller for Dhaka Army Cantonment:
 * - Rotating emerald-cyan radar sweep wedge over the bunker radar screen
 * - Subtle rotating glint on the bunker rooftop radar dish
 * - Faint warm sweeping searchlight beam from the top-right watchtower
 *
 * Strictly camera frustum-culled and cleared during DESCO Blackout.
 */
export function createCantonmentAmbientController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): CantonmentAmbientController {
  const g = scene.add.graphics().setDepth(4);

  const screenX = zone.x + zone.w * 0.125;
  const screenY = zone.y + zone.h * 0.435;
  const dishX = zone.x + zone.w * 0.265;
  const dishY = zone.y + zone.h * 0.355;
  const towerX = zone.x + zone.w * 0.905;
  const towerY = zone.y + zone.h * 0.085;

  return {
    update(timeMs, isVisible, isBlackout) {
      if (!isVisible) {
        return;
      }

      g.clear();
      if (isBlackout) {
        return;
      }

      const tSec = timeMs / 1000;

      // 1. Bunker circular radar screen sweep wedge (emerald / cyan)
      const sweepAngle = tSec * 2.1;
      const pulseAlpha = 0.18 + 0.2 * (0.5 + 0.5 * Math.sin(tSec * 2.8));
      g.lineStyle(1.4, 0x22c55e, 0.22);
      g.strokeCircle(screenX, screenY, 22);
      g.strokeCircle(screenX, screenY, 12);

      g.fillStyle(0x22c55e, pulseAlpha * 0.72);
      g.beginPath();
      g.moveTo(screenX, screenY);
      g.arc(screenX, screenY, 22, sweepAngle, sweepAngle + 0.65);
      g.closePath();
      g.fillPath();

      g.lineStyle(2, 0x22d3ee, Math.min(0.38, pulseAlpha));
      g.beginPath();
      g.moveTo(screenX, screenY);
      g.lineTo(
        screenX + Math.cos(sweepAngle + 0.65) * 22,
        screenY + Math.sin(sweepAngle + 0.65) * 22,
      );
      g.strokePath();

      // Tiny radar contact blip
      const blipAlpha = 0.2 + 0.5 * Math.max(0, Math.sin(tSec * 2.1 - 1.2));
      g.fillStyle(0x67e8f9, blipAlpha * 0.55);
      g.fillCircle(screenX + 9, screenY - 7, 2.2);

      // 2. Rooftop radar dish rotating glint
      const dishAngle = tSec * 1.45;
      g.lineStyle(2, 0x67e8f9, 0.24);
      g.beginPath();
      g.arc(dishX, dishY, 16, dishAngle, dishAngle + 0.9);
      g.strokePath();
      g.fillStyle(0x22c55e, 0.25 + 0.25 * Math.sin(tSec * 3.8));
      g.fillCircle(dishX, dishY, 3);

      // 3. Top-right watchtower warm sweeping searchlight beam
      const beamAngle = 2.515 + 0.365 * Math.sin(tSec * 0.85);
      const halfCone = 0.16;
      const beamLen = 260;
      const beamAlpha = 0.08 + 0.06 * (0.5 + 0.5 * Math.sin(tSec * 1.7));

      g.fillStyle(0xfef08a, beamAlpha);
      g.beginPath();
      g.moveTo(towerX, towerY);
      g.lineTo(
        towerX + Math.cos(beamAngle - halfCone) * beamLen,
        towerY + Math.sin(beamAngle - halfCone) * beamLen,
      );
      g.lineTo(
        towerX + Math.cos(beamAngle + halfCone) * beamLen,
        towerY + Math.sin(beamAngle + halfCone) * beamLen,
      );
      g.closePath();
      g.fillPath();

      // Soft lamp origin halo
      g.fillStyle(0xfef08a, Math.min(0.28, beamAlpha * 2));
      g.fillCircle(towerX, towerY, 10);
    },

    destroy() {
      g.destroy();
    },
  };
}
