import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

const STEAM_SPAWN_INTERVAL_MS = 550;
const STEAM_LIFE_MS = 2_400;

interface SteamPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageMs: number;
}

interface RiverRipple {
  xFrac: number;
  yFrac: number;
  speedFrac: number;
  lengthPx: number;
  phase: number;
}

export interface RooppurAmbienceController {
  update: (
    nowMs: number,
    deltaMs: number,
    isVisible: boolean,
    activeSabotage: string,
  ) => void;
  destroy: () => void;
}

function buildRiverRipples(): RiverRipple[] {
  const ripples: RiverRipple[] = [];
  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 14; i += 1) {
    ripples.push({
      xFrac: 0.012 + rand() * 0.056,
      yFrac: (i + rand() * 0.8) / 14,
      speedFrac: 0.025 + rand() * 0.02,
      lengthPx: 14 + rand() * 14,
      phase: rand() * Math.PI * 2,
    });
  }
  return ripples;
}

/**
 * Lightweight camera-frustum-culled ambience controller for Rooppur Atomic Energy Center:
 * - Depth 2: Drifting pale-cyan Padma River edge ripples & intake pipe swirls
 * - Depth 4: Pulsing Cherenkov cyan reactor window glow (crimson on critical sabotage)
 * - Depth 18: Pooled cartoon white steam puffs rising from both cooling tower rims
 */
export function createRooppurAmbienceController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): RooppurAmbienceController {
  const riverGraphics = scene.add.graphics().setDepth(2);
  const coreGraphics = scene.add.graphics().setDepth(4);
  const steamGraphics = scene.add.graphics().setDepth(18);

  const ripples = buildRiverRipples();
  const puffs: SteamPuff[] = [];
  const towerRims = [
    { x: zone.x + zone.w * 0.295, y: zone.y + zone.h * 0.075 },
    { x: zone.x + zone.w * 0.26, y: zone.y + zone.h * 0.245 },
  ];

  const intakeX = zone.x + zone.w * 0.068;
  const intakeY = zone.y + zone.h * 0.395;
  const coreX = zone.x + zone.w * 0.35;
  const coreY = zone.y + zone.h * 0.715;

  let spawnAccumMs = 0;
  let towerToggle = 0;

  return {
    update(nowMs, deltaMs, isVisible, activeSabotage) {
      if (!isVisible) {
        return;
      }

      const tSec = nowMs / 1000;
      const dtSec = Math.min(0.1, deltaMs / 1000);
      const isBlackout = activeSabotage === 'desco_blackout';
      const isCritical = activeSabotage !== '' && !isBlackout;

      // 1. Padma River intake ripples & swirls (Depth 2)
      riverGraphics.clear();
      const riverTop = zone.y + zone.h * 0.03;
      const riverSpanH = zone.h * 0.94;
      for (const r of ripples) {
        const yFrac = (r.yFrac + tSec * r.speedFrac) % 1;
        const rx = zone.x + zone.w * r.xFrac;
        const ry = riverTop + yFrac * riverSpanH;
        const alpha = 0.2 + 0.24 * (0.5 + 0.5 * Math.sin(tSec * 2.2 + r.phase));
        riverGraphics.lineStyle(2, 0xe0f2fe, alpha);
        riverGraphics.beginPath();
        riverGraphics.moveTo(rx, ry);
        riverGraphics.lineTo(rx + Math.sin(tSec * 2 + r.phase) * 2, ry + r.lengthPx);
        riverGraphics.strokePath();
      }
      for (let i = 0; i < 2; i += 1) {
        const p = (tSec * 0.48 + i * 0.5) % 1;
        riverGraphics.lineStyle(1.8, 0x38bdf8, (1 - p) * 0.42);
        riverGraphics.strokeCircle(intakeX, intakeY, 8 + p * 18);
      }

      // 2. Cherenkov Reactor Core Pulse (Depth 4)
      coreGraphics.clear();
      if (!isBlackout) {
        const coreColor = isCritical ? 0xef4444 : 0x22d3ee;
        const innerColor = isCritical ? 0xfca5a5 : 0xa5f3fc;
        const freq = isCritical ? 7.2 : 2.6;
        const baseA = isCritical ? 0.22 : 0.14;
        const spanA = isCritical ? 0.22 : 0.2;
        const pulse = 0.5 + 0.5 * Math.sin(tSec * freq);
        const alpha = baseA + spanA * pulse;

        coreGraphics.fillStyle(coreColor, alpha * 0.7);
        coreGraphics.fillEllipse(coreX, coreY, 64 + pulse * 14, 42 + pulse * 9);
        coreGraphics.fillStyle(innerColor, Math.min(0.42, alpha));
        coreGraphics.fillEllipse(coreX, coreY, 34 + pulse * 8, 22 + pulse * 5);
        coreGraphics.lineStyle(2, coreColor, Math.min(0.46, alpha * 1.2));
        coreGraphics.strokeEllipse(coreX, coreY, 54 + pulse * 10, 35 + pulse * 6);
      }

      // 3. Rising Cooling-Tower Steam Puffs (Depth 18, pooled array)
      steamGraphics.clear();
      if (!isBlackout) {
        spawnAccumMs += deltaMs;
        if (spawnAccumMs >= STEAM_SPAWN_INTERVAL_MS) {
          spawnAccumMs -= STEAM_SPAWN_INTERVAL_MS;
          const rim = towerRims[towerToggle % towerRims.length];
          towerToggle += 1;
          puffs.push({
            x: rim.x + (Math.random() - 0.5) * 14,
            y: rim.y,
            vx: 10 + Math.random() * 8,
            vy: -20 - Math.random() * 9,
            ageMs: 0,
          });
        }
      }

      for (let i = puffs.length - 1; i >= 0; i -= 1) {
        const p = puffs[i];
        p.ageMs += deltaMs;
        if (p.ageMs >= STEAM_LIFE_MS) {
          puffs.splice(i, 1);
          continue;
        }
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        const frac = p.ageMs / STEAM_LIFE_MS;
        const radius = 10 + frac * 18;
        const alpha = (1 - frac) * (isBlackout ? 0.14 : 0.38);
        steamGraphics.fillStyle(0xf8fafc, alpha);
        steamGraphics.fillCircle(p.x, p.y, radius);
      }
    },

    destroy() {
      puffs.length = 0;
      riverGraphics.destroy();
      coreGraphics.destroy();
      steamGraphics.destroy();
    },
  };
}
