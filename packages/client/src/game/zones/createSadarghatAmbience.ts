import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

interface WaterBox {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

interface WaveArc {
  boxIdx: number;
  xFrac: number;
  yFrac: number;
  speedPxPerSec: number;
  widthPx: number;
  phase: number;
}

export interface SadarghatAmbienceController {
  update: (nowMs: number, isVisible: boolean) => void;
  destroy: () => void;
}

function buildWaves(zone: ZoneRect): { boxes: WaterBox[]; waves: WaveArc[] } {
  const boxes: WaterBox[] = [
    // Far-west open river
    { x0: zone.x + zone.w * 0.01, x1: zone.x + zone.w * 0.075, y0: zone.y + zone.h * 0.72, y1: zone.y + zone.h * 0.97 },
    // South of wooden Water Taxi pontoon
    { x0: zone.x + zone.w * 0.08, x1: zone.x + zone.w * 0.25, y0: zone.y + zone.h * 0.84, y1: zone.y + zone.h * 0.97 },
    // Wide center channel between Water Taxi Ghat & Launch Pontoon 1
    { x0: zone.x + zone.w * 0.265, x1: zone.x + zone.w * 0.5, y0: zone.y + zone.h * 0.71, y1: zone.y + zone.h * 0.97 },
    // South of moored multi-deck Dhaka launches
    { x0: zone.x + zone.w * 0.52, x1: zone.x + zone.w * 0.94, y0: zone.y + zone.h * 0.85, y1: zone.y + zone.h * 0.97 },
    // Far-east open river
    { x0: zone.x + zone.w * 0.955, x1: zone.x + zone.w * 0.99, y0: zone.y + zone.h * 0.72, y1: zone.y + zone.h * 0.97 },
  ];

  const counts = [2, 4, 9, 8, 1]; // 24 wave arcs total
  const waves: WaveArc[] = [];
  let seed = 8842;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let bi = 0; bi < boxes.length; bi += 1) {
    const n = counts[bi];
    for (let i = 0; i < n; i += 1) {
      waves.push({
        boxIdx: bi,
        xFrac: (i + 0.15 + rand() * 0.7) / n,
        yFrac: 0.12 + rand() * 0.76,
        speedPxPerSec: 6 + rand() * 8,
        widthPx: 16 + rand() * 14,
        phase: rand() * Math.PI * 2,
      });
    }
  }
  return { boxes, waves };
}

/**
 * Lightweight camera-frustum-culled Depth-2 ambience controller for Sadarghat:
 * - ~24 drifting pale-cyan/white cartoon wave arcs across open Buriganga water
 * - Expanding shoreline ripples along the moored Water Taxi & both Dhaka launches
 */
export function createSadarghatAmbienceController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): SadarghatAmbienceController {
  const g = scene.add.graphics().setDepth(2);
  const { boxes, waves } = buildWaves(zone);

  const mooredVessels = [
    { x: zone.x + zone.w * 0.165, y: zone.y + zone.h * 0.855, w: 68, h: 20 },
    { x: zone.x + zone.w * 0.605, y: zone.y + zone.h * 0.89, w: 120, h: 30 },
    { x: zone.x + zone.w * 0.845, y: zone.y + zone.h * 0.88, w: 112, h: 28 },
  ];

  return {
    update(nowMs, isVisible) {
      if (!isVisible) {
        return;
      }

      const tSec = nowMs / 1000;
      g.clear();

      // 1. Drifting Buriganga wave arcs
      for (const w of waves) {
        const box = boxes[w.boxIdx];
        const spanW = Math.max(12, box.x1 - box.x0 - w.widthPx);
        const offset = ((w.xFrac * spanW + tSec * w.speedPxPerSec) % spanW + spanW) % spanW;
        const wx = box.x0 + w.widthPx / 2 + offset;
        const wy =
          box.y0 +
          (box.y1 - box.y0) * w.yFrac +
          Math.sin(tSec * 2.0 + w.phase) * 1.4;
        const alpha = 0.16 + 0.28 * (0.5 + 0.5 * Math.sin(tSec * 1.8 + w.phase));
        const hw = w.widthPx / 2;

        g.lineStyle(2, 0xe0f2fe, alpha);
        g.beginPath();
        g.moveTo(wx - hw, wy + 1.2);
        g.lineTo(wx - hw * 0.35, wy - 1.4);
        g.lineTo(wx + hw * 0.35, wy + 1.2);
        g.lineTo(wx + hw, wy - 1.4);
        g.strokePath();
      }

      // 2. Expanding oval ripples around moored Water Taxi & both docked launches
      for (let v = 0; v < mooredVessels.length; v += 1) {
        const mv = mooredVessels[v];
        for (let i = 0; i < 2; i += 1) {
          const p = (tSec * 0.34 + i * 0.5 + v * 0.19) % 1;
          const alpha = (1 - p) * 0.3;
          g.lineStyle(1.8, 0xe0f2fe, alpha);
          g.strokeEllipse(mv.x, mv.y + 4, mv.w + p * 34, mv.h + p * 14);
        }
      }
    },

    destroy() {
      g.destroy();
    },
  };
}
