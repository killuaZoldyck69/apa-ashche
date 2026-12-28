import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface HsiaAmbientController {
  update: (timeMs: number, isVisible: boolean, isBlackout: boolean) => void;
  destroy: () => void;
}

/**
 * Lightweight Depth-4 ambient glow controller for HSIA Airport Terminal 3:
 * - Subtle rotating radar glint & aviation warning LED atop the ATC Tower dome
 * - Soft cyan X-ray baggage belt scanner glow + animated scanline
 *
 * Strictly camera frustum-culled and cleared during DESCO Blackout.
 */
export function createHsiaAmbientController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): HsiaAmbientController {
  const g = scene.add.graphics().setDepth(4);

  const radarX = zone.x + zone.w * 0.13;
  const radarY = zone.y + zone.h * 0.085;
  const xrayX = zone.x + zone.w * 0.335;
  const xrayY = zone.y + zone.h * 0.5;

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

      // 1. Rotating ATC Tower radar glint + outer ping ring + red aviation LED
      const sweepAngle = tSec * 1.9;
      const arcSpan = 0.72;
      g.fillStyle(0x67e8f9, 0.22);
      g.beginPath();
      g.moveTo(radarX, radarY);
      g.arc(radarX, radarY, 28, sweepAngle, sweepAngle + arcSpan);
      g.closePath();
      g.fillPath();

      const ping = (tSec * 0.55) % 1;
      g.lineStyle(1.8, 0xa5f3fc, (1 - ping) * 0.32);
      g.strokeCircle(radarX, radarY, 14 + ping * 22);

      const ledOn = Math.sin(tSec * 4.2) > 0;
      g.fillStyle(0xef4444, ledOn ? 0.85 : 0.28);
      g.fillCircle(radarX, radarY, ledOn ? 4 : 3);

      // 2. Customs X-ray baggage belt cyan scanner glow + sweeping scanline
      const pulse = 0.5 + 0.5 * Math.sin(tSec * 3.4);
      const glowAlpha = 0.12 + 0.12 * pulse;
      g.fillStyle(0x22d3ee, glowAlpha);
      g.fillRoundedRect(xrayX - 18, xrayY - 24, 36, 48, 6);
      g.lineStyle(1.8, 0x67e8f9, glowAlpha * 1.35);
      g.strokeRoundedRect(xrayX - 18, xrayY - 24, 36, 48, 6);

      const scanFrac = 0.5 + 0.5 * Math.sin(tSec * 2.8);
      const scanY = xrayY - 20 + scanFrac * 40;
      g.lineStyle(2, 0xe0f2fe, 0.65);
      g.beginPath();
      g.moveTo(xrayX - 15, scanY);
      g.lineTo(xrayX + 15, scanY);
      g.strokePath();
    },

    destroy() {
      g.destroy();
    },
  };
}
