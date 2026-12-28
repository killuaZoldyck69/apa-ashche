import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface GulshanAmbientController {
  update: (timeMs: number, isVisible: boolean, isBlackout: boolean) => void;
  destroy: () => void;
}

const NEON_STOPS: readonly number[] = [0xec4899, 0xa855f7, 0x22d3ee];

const STREETLAMP_TIPS: readonly { rx: number; ry: number }[] = [
  { rx: 0.425, ry: 0.175 },
  { rx: 0.575, ry: 0.175 },
  { rx: 0.255, ry: 0.335 },
  { rx: 0.745, ry: 0.415 },
  { rx: 0.425, ry: 0.715 },
  { rx: 0.575, ry: 0.715 },
] as const;

function lerpColorHex(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 0xff;
  const ag = (a >> 8) & 0xff;
  const ab = a & 0xff;
  const br = (b >> 16) & 0xff;
  const bg = (b >> 8) & 0xff;
  const bb = b & 0xff;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | bl;
}

function drawIsoDiamond(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  halfW: number,
  halfH: number,
  fillColor: number,
  fillAlpha: number,
  strokeAlpha = 0,
): void {
  g.fillStyle(fillColor, fillAlpha);
  g.beginPath();
  g.moveTo(cx, cy - halfH);
  g.lineTo(cx + halfW, cy);
  g.lineTo(cx, cy + halfH);
  g.lineTo(cx - halfW, cy);
  g.closePath();
  g.fillPath();

  if (strokeAlpha > 0) {
    g.lineStyle(2.5, fillColor, strokeAlpha);
    g.strokePath();
  }
}

/**
 * Lightweight Depth-4 ambient glow controller for twilight Gulshan-2 Circle:
 * - Pulsing neon wash cycling magenta / violet / cyan over the VIP Night Club LED dancefloor
 * - Two rhythmic speaker-beat halos beside the DJ booth
 * - Soft warm amber halos on the 6 roundabout twilight streetlamp tips
 * - Gentle cyan ripple shimmer inside the central fountain basin
 *
 * Strictly frustum-culled and automatically extinguished during DESCO Blackout.
 */
export function createGulshanAmbientController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): GulshanAmbientController {
  const g = scene.add.graphics().setDepth(4);

  const floorX = zone.x + zone.w * 0.805;
  const floorY = zone.y + zone.h * 0.785;
  const djX = zone.x + zone.w * 0.9;
  const djY = zone.y + zone.h * 0.84;
  const fountainX = zone.x + zone.w * 0.5;
  const fountainY = zone.y + zone.h * 0.49;

  return {
    update(timeMs, isVisible, isBlackout) {
      if (!isVisible) {
        return;
      }

      g.clear();
      if (isBlackout) {
        return;
      }

      // 1. Isometric LED dancefloor neon wash (magenta -> violet -> cyan)
      const cyclePos = ((timeMs * 0.00055) % NEON_STOPS.length + NEON_STOPS.length) % NEON_STOPS.length;
      const idxA = Math.floor(cyclePos);
      const idxB = (idxA + 1) % NEON_STOPS.length;
      const frac = cyclePos - idxA;
      const neonColor = lerpColorHex(NEON_STOPS[idxA], NEON_STOPS[idxB], frac);
      const washAlpha = 0.12 + 0.16 * (0.5 + 0.5 * Math.sin(timeMs * 0.005));

      drawIsoDiamond(g, floorX, floorY, 78, 44, neonColor, washAlpha * 0.42);
      drawIsoDiamond(g, floorX, floorY, 62, 35, neonColor, washAlpha, washAlpha * 0.85);
      drawIsoDiamond(
        g,
        floorX,
        floorY,
        34,
        19,
        NEON_STOPS[idxB],
        washAlpha * 0.75,
      );

      // 2. Two rhythmic speaker-beat halos at the DJ booth
      const beat = Math.pow(0.5 + 0.5 * Math.sin(timeMs * 0.013), 3);
      const beatAlpha = 0.1 + 0.18 * beat;
      const speakers = [
        { x: djX - 18, y: djY - 10, color: 0xec4899 },
        { x: djX + 18, y: djY + 10, color: 0x22d3ee },
      ];
      for (const sp of speakers) {
        const radius = 14 + beat * 16;
        g.fillStyle(sp.color, beatAlpha * 0.55);
        g.fillCircle(sp.x, sp.y, radius);
        g.lineStyle(2, sp.color, beatAlpha);
        g.strokeCircle(sp.x, sp.y, radius + 3);
      }

      // 3. Soft warm amber halos on the roundabout twilight streetlamp tips
      const lampPulse = 0.06 + 0.05 * (0.5 + 0.5 * Math.sin(timeMs * 0.0018));
      for (let i = 0; i < STREETLAMP_TIPS.length; i += 1) {
        const lamp = STREETLAMP_TIPS[i];
        const lx = zone.x + zone.w * lamp.rx;
        const ly = zone.y + zone.h * lamp.ry;
        const shimmer = lampPulse + 0.015 * Math.sin(timeMs * 0.003 + i * 1.1);
        g.fillStyle(0xfbbf24, shimmer * 0.7);
        g.fillCircle(lx, ly, 34);
        g.fillStyle(0xfde68a, Math.min(0.11, shimmer));
        g.fillCircle(lx, ly, 16);
      }

      // 4. Gentle cyan ripple shimmer inside the central fountain basin
      const tSec = timeMs / 1000;
      for (let i = 0; i < 2; i += 1) {
        const p = (tSec * 0.45 + i * 0.5) % 1;
        const alpha = (1 - p) * 0.26;
        g.lineStyle(2, 0x38bdf8, alpha);
        g.strokeEllipse(fountainX, fountainY, 36 + p * 36, 22 + p * 22);
      }
    },

    destroy() {
      g.destroy();
    },
  };
}
