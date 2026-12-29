import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface MilonGroundAmbienceController {
  update: (
    nowMs: number,
    isVisible: boolean,
    isBlackout: boolean,
    localPlayerX: number,
    localPlayerY: number,
  ) => void;
  destroy: () => void;
}

interface WaveArc {
  rxMin: number;
  rxMax: number;
  ry: number;
  speed: number;
  len: number;
  phase: number;
}

const LAKE_WAVES: readonly WaveArc[] = [
  { rxMin: 0.73, rxMax: 0.97, ry: 0.04, speed: 0.018, len: 22, phase: 0.1 },
  { rxMin: 0.74, rxMax: 0.98, ry: 0.08, speed: 0.014, len: 26, phase: 0.48 },
  { rxMin: 0.78, rxMax: 0.97, ry: 0.12, speed: 0.02, len: 20, phase: 0.77 },
  { rxMin: 0.88, rxMax: 0.98, ry: 0.16, speed: 0.015, len: 18, phase: 0.31 },
  { rxMin: 0.86, rxMax: 0.98, ry: 0.22, speed: 0.017, len: 22, phase: 0.64 },
  { rxMin: 0.75, rxMax: 0.91, ry: 0.06, speed: 0.016, len: 20, phase: 0.89 },
] as const;

/**
 * Camera-frustum-culled live ambience controller for Milon Football Ground
 * (`ZONE_RECTS.khilkhet_lake_city`):
 * - Depth 2: Drifting pale-cyan water arcs across Khilkhet Lake + moored boat ripples.
 * - Depth 6: 4 fluttering red corner flags + subtle center-spot football kick pulse
 *   when the local player runs near the kickoff circle.
 */
export function createMilonGroundAmbienceController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): MilonGroundAmbienceController {
  const waterG = scene.add.graphics().setDepth(2);
  const pitchG = scene.add.graphics().setDepth(6);

  const boatX = zone.x + zone.w * 0.925;
  const boatY = zone.y + zone.h * 0.195;
  const ballX = zone.x + zone.w * 0.5;
  const ballY = zone.y + zone.h * 0.545;

  const cornerFlags = [
    { x: zone.x + zone.w * 0.228, y: zone.y + zone.h * 0.34, phase: 0 },
    { x: zone.x + zone.w * 0.776, y: zone.y + zone.h * 0.34, phase: 1.4 },
    { x: zone.x + zone.w * 0.155, y: zone.y + zone.h * 0.742, phase: 2.7 },
    { x: zone.x + zone.w * 0.852, y: zone.y + zone.h * 0.742, phase: 4.1 },
  ] as const;

  let lastKickPulseMs = -Infinity;

  return {
    update(nowMs, isVisible, isBlackout, localPlayerX, localPlayerY) {
      if (!isVisible) {
        return;
      }

      const tSec = nowMs / 1000;

      // 1. Khilkhet Lake Water Ripples (Depth 2)
      waterG.clear();
      for (let i = 0; i < LAKE_WAVES.length; i += 1) {
        const w = LAKE_WAVES[i];
        const u = (tSec * w.speed + w.phase) % 1;
        const wx = zone.x + zone.w * (w.rxMin + (w.rxMax - w.rxMin) * u);
        const wy = zone.y + zone.h * w.ry + Math.sin(tSec * 2.1 + i) * 1.4;
        const alpha = 0.16 + 0.22 * Math.sin(u * Math.PI);
        waterG.lineStyle(2, 0xe0f2fe, alpha);
        waterG.beginPath();
        waterG.moveTo(wx - w.len / 2, wy);
        waterG.lineTo(wx, wy - 2);
        waterG.lineTo(wx + w.len / 2, wy);
        waterG.strokePath();
      }

      // Moored Water Taxi waterline ripples
      for (let r = 0; r < 2; r += 1) {
        const p = (tSec * 0.42 + r * 0.5) % 1;
        waterG.lineStyle(1.8, 0xe0f2fe, (1 - p) * 0.34);
        waterG.strokeEllipse(boatX, boatY, 34 + p * 34, 16 + p * 16);
      }

      // 2. Fluttering Red Corner Flags & Center-Spot Football Pulse (Depth 6)
      pitchG.clear();
      for (const cf of cornerFlags) {
        const flutter = Math.sin(tSec * 5.2 + cf.phase) * 3.5;
        pitchG.fillStyle(0xef4444, isBlackout ? 0.45 : 0.92);
        pitchG.beginPath();
        pitchG.moveTo(cf.x, cf.y - 12);
        pitchG.lineTo(cf.x + 11, cf.y - 8 + flutter);
        pitchG.lineTo(cf.x, cf.y - 3);
        pitchG.closePath();
        pitchG.fillPath();
      }

      const distToBall = Math.hypot(localPlayerX - ballX, localPlayerY - ballY);
      if (distToBall <= 58 && nowMs - lastKickPulseMs > 900) {
        lastKickPulseMs = nowMs;
      }

      const sincePulse = nowMs - lastKickPulseMs;
      if (sincePulse >= 0 && sincePulse < 650) {
        const p = sincePulse / 650;
        pitchG.lineStyle(3, 0xfef08a, (1 - p) * 0.85);
        pitchG.strokeCircle(ballX, ballY, 10 + p * 28);
      } else if (!isBlackout) {
        const idle = 0.5 + 0.5 * Math.sin(tSec * 3.0);
        pitchG.lineStyle(2, 0xffffff, 0.14 + idle * 0.18);
        pitchG.strokeEllipse(ballX, ballY + 4, 22 + idle * 6, 10 + idle * 3);
      }
    },

    destroy() {
      waterG.destroy();
      pitchG.destroy();
    },
  };
}
