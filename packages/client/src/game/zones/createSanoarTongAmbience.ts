import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface SanoarTongAmbienceController {
  update: (nowMs: number, isVisible: boolean, isBlackout: boolean) => void;
  destroy: () => void;
}

interface SteamSource {
  x: number;
  y: number;
  spreadX: number;
  phase: number;
}

/**
 * Camera-frustum-culled live interior ambience controller for
 * "সানোয়ার চাচার চায়ের টং" (ZONE_RECTS.national_stadium):
 * - Depth 4: Warm amber overhead bulb glow over the tea counter + oscillating
 *   teal-blue wall fan blade blur.
 * - Depth 18: Deterministic rising warm-white cartoon steam wisps from the
 *   brass kettle, aluminum milk pot, left tea table, and SE tray stool glasses.
 */
export function createSanoarTongAmbienceController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): SanoarTongAmbienceController {
  const lightingG = scene.add.graphics().setDepth(4);
  const steamG = scene.add.graphics().setDepth(18);

  const bulbX = zone.x + zone.w * 0.28;
  const bulbY = zone.y + zone.h * 0.28;
  const fanX = zone.x + zone.w * 0.908;
  const fanY = zone.y + zone.h * 0.228;

  const steamSources: readonly SteamSource[] = [
    { x: zone.x + zone.w * 0.265, y: zone.y + zone.h * 0.255, spreadX: 4, phase: 0 },
    { x: zone.x + zone.w * 0.32, y: zone.y + zone.h * 0.25, spreadX: 5, phase: 0.45 },
    { x: zone.x + zone.w * 0.285, y: zone.y + zone.h * 0.545, spreadX: 6, phase: 0.2 },
    { x: zone.x + zone.w * 0.625, y: zone.y + zone.h * 0.725, spreadX: 5, phase: 0.75 },
  ] as const;

  let clearedForBlackout = false;

  return {
    update(nowMs, isVisible, isBlackout) {
      if (!isVisible) {
        return;
      }

      if (isBlackout) {
        if (!clearedForBlackout) {
          lightingG.clear();
          steamG.clear();
          clearedForBlackout = true;
        }
        return;
      }
      clearedForBlackout = false;

      const tSec = nowMs / 1000;

      // 1. Warm Tea-Stall Overhead Bulb Glow & Oscillating Wall Fan (Depth 4)
      lightingG.clear();
      const bulbPulse = 0.5 + 0.5 * Math.sin(tSec * 2.1);
      lightingG.fillStyle(0xfbbf24, 0.06 + bulbPulse * 0.06);
      lightingG.fillCircle(bulbX, bulbY, 108);
      lightingG.fillStyle(0xfef08a, 0.05 + bulbPulse * 0.04);
      lightingG.fillCircle(bulbX, bulbY, 54);

      const fanSwayX = fanX + Math.sin(tSec * 1.45) * 4;
      const bladeRot = tSec * 13.5;
      lightingG.fillStyle(0x7dd3fc, 0.14);
      lightingG.fillCircle(fanSwayX, fanY, 17);
      lightingG.lineStyle(2.5, 0xe0f2fe, 0.34);
      for (let b = 0; b < 3; b += 1) {
        const ang = bladeRot + (b * Math.PI * 2) / 3;
        lightingG.beginPath();
        lightingG.moveTo(fanSwayX, fanY);
        lightingG.lineTo(
          fanSwayX + Math.cos(ang) * 14,
          fanY + Math.sin(ang) * 12,
        );
        lightingG.strokePath();
      }
      lightingG.fillStyle(0x0284c7, 0.5);
      lightingG.fillCircle(fanSwayX, fanY, 3.5);

      // 2. Boiling Tea Stove & Cup Steam Wisps (Depth 18)
      steamG.clear();
      for (let s = 0; s < steamSources.length; s += 1) {
        const src = steamSources[s];
        for (let p = 0; p < 3; p += 1) {
          const u = (tSec / 1.4 + src.phase + p / 3) % 1;
          const sy = src.y - u * 16;
          const sx = src.x + Math.sin(tSec * 2.8 + p * 2.1 + s) * src.spreadX * u;
          const alpha = (1 - u) * 0.34;
          const r = 2.8 + u * 3.8;
          steamG.fillStyle(0xfef9c3, alpha);
          steamG.fillCircle(sx, sy, r);
        }
      }
    },

    destroy() {
      lightingG.destroy();
      steamG.destroy();
    },
  };
}
