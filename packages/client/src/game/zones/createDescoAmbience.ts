import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface DescoAmbienceController {
  update: (nowMs: number, isVisible: boolean, isBlackout: boolean) => void;
  destroy: () => void;
}

interface TransformerAnchor {
  x: number;
  y: number;
  nextArcMs: number;
  arcUntilMs: number;
  seed: number;
}

const ARC_DURATION_MS = 160;

/**
 * Deterministic pseudo-random jitter in [-1, 1] so substation micro-arcs stay
 * crisp and lively without allocating objects per frame.
 */
function arcJitter(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

/**
 * Camera-frustum-culled live ambience controller for DESCO Main Office:
 * - Depth 4: SCADA monitor bank & Master Breaker glow (cyan/amber normally,
 *   urgent flashing crimson during `desco_blackout`).
 * - Depth 18: Brief 160ms pale-cyan high-voltage micro-arcs across the three
 *   substation transformers' ceramic insulator bushings.
 */
export function createDescoAmbienceController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): DescoAmbienceController {
  const glowG = scene.add.graphics().setDepth(4);
  const sparkG = scene.add.graphics().setDepth(18);

  const scadaX = zone.x + zone.w * 0.22;
  const scadaY = zone.y + zone.h * 0.74;
  const breakerX = zone.x + zone.w * 0.22;
  const breakerY = zone.y + zone.h * 0.795;

  const transformers: TransformerAnchor[] = [
    { x: zone.x + zone.w * 0.835, y: zone.y + zone.h * 0.67, nextArcMs: 0, arcUntilMs: 0, seed: 11 },
    { x: zone.x + zone.w * 0.625, y: zone.y + zone.h * 0.8, nextArcMs: 0, arcUntilMs: 0, seed: 29 },
    { x: zone.x + zone.w * 0.835, y: zone.y + zone.h * 0.8, nextArcMs: 0, arcUntilMs: 0, seed: 47 },
  ];

  let initialized = false;
  let wasVisible = false;
  let sparkCleared = true;

  function scheduleNextMs(baseSeed: number, isBlackout: boolean): number {
    if (isBlackout) {
      return 550 + Math.floor(Math.abs(arcJitter(baseSeed)) * 300);
    }
    return 2200 + Math.floor(Math.abs(arcJitter(baseSeed)) * 1800);
  }

  return {
    update(nowMs, isVisible, isBlackout) {
      if (!isVisible) {
        if (wasVisible && !sparkCleared) {
          sparkG.clear();
          sparkCleared = true;
        }
        wasVisible = false;
        return;
      }
      wasVisible = true;

      if (!initialized) {
        initialized = true;
        for (let i = 0; i < transformers.length; i += 1) {
          transformers[i].nextArcMs = nowMs + 600 + i * 780;
          transformers[i].arcUntilMs = 0;
        }
      }

      const tSec = nowMs / 1000;
      glowG.clear();

      if (isBlackout) {
        // Urgent flashing crimson alert across SCADA monitors & Master Breaker Switchboard
        const flash = 0.5 + 0.5 * Math.sin(tSec * 9.5);
        const coreAlpha = 0.18 + flash * 0.26;
        glowG.fillStyle(0xef4444, coreAlpha);
        glowG.fillEllipse(scadaX, scadaY, 108, 44);
        glowG.fillEllipse(breakerX, breakerY, 96, 40);
        glowG.fillStyle(0xfca5a5, coreAlpha * 0.55);
        glowG.fillEllipse(breakerX, breakerY, 54, 22);
        glowG.lineStyle(3, 0xef4444, 0.35 + flash * 0.5);
        glowG.strokeEllipse(breakerX, breakerY, 84 + flash * 18, 34 + flash * 8);
      } else {
        // Calm pulsing cyan SCADA screens + warm amber Master Breaker glow
        const scadaPulse = 0.5 + 0.5 * Math.sin(tSec * 2.6);
        const breakerPulse = 0.5 + 0.5 * Math.sin(tSec * 3.1 + 1.2);
        glowG.fillStyle(0x22d3ee, 0.14 + scadaPulse * 0.18);
        glowG.fillEllipse(scadaX, scadaY, 112, 42);
        glowG.fillStyle(0x67e8f9, 0.08 + scadaPulse * 0.1);
        glowG.fillEllipse(scadaX, scadaY, 64, 24);
        glowG.fillStyle(0xfacc15, 0.14 + breakerPulse * 0.16);
        glowG.fillEllipse(breakerX, breakerY, 90, 34);
      }

      // Substation high-voltage micro-arcs across the 3 transformers' bushings
      let anySpark = false;
      for (const tr of transformers) {
        if (nowMs >= tr.nextArcMs) {
          tr.seed += 1;
          tr.arcUntilMs = nowMs + ARC_DURATION_MS;
          tr.nextArcMs = nowMs + scheduleNextMs(tr.seed, isBlackout);
        }
        if (nowMs < tr.arcUntilMs) {
          if (!anySpark) {
            sparkG.clear();
            anySpark = true;
            sparkCleared = false;
          }
          const startX = tr.x - 19;
          const endX = tr.x + 19;
          const stepX = (endX - startX) / 3;
          const p1y = tr.y + arcJitter(tr.seed * 3.1) * 7;
          const p2y = tr.y + arcJitter(tr.seed * 5.7) * 7;

          // Outer pale-cyan electric glow
          sparkG.lineStyle(4, 0x38bdf8, 0.72);
          sparkG.beginPath();
          sparkG.moveTo(startX, tr.y);
          sparkG.lineTo(startX + stepX, p1y);
          sparkG.lineTo(startX + stepX * 2, p2y);
          sparkG.lineTo(endX, tr.y);
          sparkG.strokePath();

          // Crisp hot-white core
          sparkG.lineStyle(1.8, 0xe0f2fe, 0.98);
          sparkG.beginPath();
          sparkG.moveTo(startX, tr.y);
          sparkG.lineTo(startX + stepX, p1y);
          sparkG.lineTo(startX + stepX * 2, p2y);
          sparkG.lineTo(endX, tr.y);
          sparkG.strokePath();

          sparkG.fillStyle(0xe0f2fe, 0.85);
          sparkG.fillCircle(startX, tr.y, 3);
          sparkG.fillCircle(endX, tr.y, 3);
        }
      }

      if (!anySpark && !sparkCleared) {
        sparkG.clear();
        sparkCleared = true;
      }
    },

    destroy() {
      glowG.destroy();
      sparkG.destroy();
    },
  };
}
