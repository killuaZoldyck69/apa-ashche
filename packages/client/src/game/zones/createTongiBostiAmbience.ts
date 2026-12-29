import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface TongiBostiAmbienceController {
  update: (nowMs: number, isVisible: boolean, isBlackout: boolean) => void;
  destroy: () => void;
}

/**
 * Camera-frustum-culled moody ambience controller for Tongi Shona Banu Mazar
 * Bosti (`ZONE_RECTS.tongi_mazar_bosti`):
 * - Depth 2: Turag River drifting murky teal-cyan wave streaks + moored boat ripples.
 * - Depth 4: Flickering crimson red-light parlor string-bulb mood wash + swaying
 *   warm-amber hanging lamp over the drug stash packaging table (`!isBlackout`).
 */
export function createTongiBostiAmbienceController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): TongiBostiAmbienceController {
  const waterG = scene.add.graphics().setDepth(2);
  const moodG = scene.add.graphics().setDepth(4);

  const boatX = zone.x + zone.w * 0.065;
  const boatY = zone.y + zone.h * 0.715;
  const parlorCorridorX = zone.x + zone.w * 0.71;
  const parlorCorridorY = zone.y + zone.h * 0.73;
  const stashLampX = zone.x + zone.w * 0.84;
  const stashLampY = zone.y + zone.h * 0.24;

  const parlorRooms = [
    { x: zone.x + zone.w * 0.685, y: zone.y + zone.h * 0.84 },
    { x: zone.x + zone.w * 0.798, y: zone.y + zone.h * 0.84 },
    { x: zone.x + zone.w * 0.905, y: zone.y + zone.h * 0.84 },
  ] as const;

  let moodCleared = true;

  return {
    update(nowMs, isVisible, isBlackout) {
      if (!isVisible) {
        return;
      }

      const tSec = nowMs / 1000;

      // 1. Turag River Water Ripples (Depth 2)
      waterG.clear();
      for (let i = 0; i < 12; i += 1) {
        const u = (tSec * 0.045 + i * 0.083) % 1;
        const ry = 0.04 + u * 0.92;
        const rx = 0.02 + ((i * 0.031) % 0.075);
        const wx = zone.x + zone.w * rx + Math.sin(tSec * 1.4 + i) * 3;
        const wy = zone.y + zone.h * ry;
        const alpha = 0.16 + 0.2 * Math.sin(u * Math.PI);
        waterG.lineStyle(2, i % 2 === 0 ? 0x99f6e4 : 0x0f766e, alpha);
        waterG.beginPath();
        waterG.moveTo(wx - 8, wy);
        waterG.lineTo(wx, wy + 2);
        waterG.lineTo(wx + 8, wy);
        waterG.strokePath();
      }

      // Moored wooden boat hull ripples
      for (let r = 0; r < 2; r += 1) {
        const p = (tSec * 0.36 + r * 0.5) % 1;
        waterG.lineStyle(1.6, 0x99f6e4, (1 - p) * 0.3);
        waterG.strokeEllipse(boatX, boatY, 26 + p * 28, 12 + p * 12);
      }

      // 2. Red-Light Parlor & Drug Stash Den Mood Lighting (Depth 4)
      if (isBlackout) {
        if (!moodCleared) {
          moodG.clear();
          moodCleared = true;
        }
        return;
      }
      moodCleared = false;
      moodG.clear();

      // Occasional subtle fluorescent flicker
      const flickerWave = Math.sin(tSec * 17.3) * Math.sin(tSec * 4.7);
      const flickerMul = flickerWave > 0.88 ? 0.55 : 1;
      const crimsonAlpha = (0.12 + 0.16 * (0.5 + 0.5 * Math.sin(tSec * 2.4))) * flickerMul;

      moodG.fillStyle(0xef4444, crimsonAlpha);
      moodG.fillRoundedRect(
        parlorCorridorX - 78,
        parlorCorridorY - 28,
        156,
        56,
        18,
      );
      for (let i = 0; i < parlorRooms.length; i += 1) {
        const rm = parlorRooms[i];
        const rp = 0.5 + 0.5 * Math.sin(tSec * 2.1 + i * 1.6);
        moodG.fillStyle(0xdc2626, (0.1 + rp * 0.12) * flickerMul);
        moodG.fillCircle(rm.x, rm.y, 44);
      }

      // Swaying warm-amber hanging bulb over wooden stash packaging table
      const swayX = stashLampX + Math.sin(tSec * 1.8) * 5;
      const lampPulse = 0.5 + 0.5 * Math.sin(tSec * 3.1 + 0.8);
      moodG.fillStyle(0xf59e0b, 0.1 + lampPulse * 0.1);
      moodG.fillCircle(swayX, stashLampY, 68);
      moodG.fillStyle(0xfef08a, 0.08 + lampPulse * 0.08);
      moodG.fillCircle(swayX, stashLampY, 28);
    },

    destroy() {
      waterG.destroy();
      moodG.destroy();
    },
  };
}
