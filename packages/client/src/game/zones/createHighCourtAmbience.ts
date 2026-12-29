import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface HighCourtAmbienceController {
  update: (nowMs: number, isVisible: boolean) => void;
  destroy: () => void;
}

/**
 * Lightweight camera-frustum-culled Depth-4 ambience controller for Bangladesh
 * High Court rendering concentric pale-cyan ripples and subtle water-jet
 * sparkles inside the Kadam Foara lotus fountain basin.
 */
export function createHighCourtAmbienceController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): HighCourtAmbienceController {
  const g = scene.add.graphics().setDepth(4);
  const fx = zone.x + zone.w * 0.5;
  const fy = zone.y + zone.h * 0.53;

  return {
    update(nowMs, isVisible) {
      if (!isVisible) {
        return;
      }

      const tSec = nowMs / 1000;
      g.clear();

      // 3 phase-shifted concentric pale-cyan water rings inside Kadam Foara basin
      for (let i = 0; i < 3; i += 1) {
        const p = (tSec * 0.36 + i / 3) % 1;
        const alpha = 0.16 + (1 - p) * 0.22;
        g.lineStyle(2, 0xe0f2fe, alpha);
        g.strokeEllipse(fx, fy, 58 + p * 88, 34 + p * 48);
      }

      // Gentle shimmering water-jet droplets around the lotus centerpiece
      for (let j = 0; j < 6; j += 1) {
        const angle = (j * Math.PI) / 3 + tSec * 0.35;
        const pulse = 0.5 + 0.5 * Math.sin(tSec * 3.8 + j * 1.1);
        const dx = fx + Math.cos(angle) * (18 + pulse * 8);
        const dy = fy + Math.sin(angle) * (10 + pulse * 5) - 6;
        g.fillStyle(0xe0f2fe, 0.2 + pulse * 0.28);
        g.fillCircle(dx, dy, 1.8 + pulse * 1.0);
      }
    },

    destroy() {
      g.destroy();
    },
  };
}
