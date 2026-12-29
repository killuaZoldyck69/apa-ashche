import {
  CONNECTORS,
  MAP_BOUNDS,
  type MapConnector,
} from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface BoundsRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BoomGateEntry {
  connector: MapConnector;
  bounds: BoundsRect;
  cx: number;
  cy: number;
  arm: Phaser.GameObjects.Graphics;
  angleDeg: number;
}

export interface BoomGateController {
  update: (
    dtSec: number,
    playerPositions: readonly { x: number; y: number }[],
    isRectInView: (rect: BoundsRect) => boolean,
  ) => void;
  destroy: () => void;
}

/**
 * Draws the scenic non-rectangular Mega-Dhaka world backdrop:
 * - Deep urban canopy slate-green `#182420` across MAP_BOUNDS
 * - Subtle canopy clusters for texture
 * - Shimmering Hatirjheel East & Buriganga South water bands
 */
export function drawMegaMapBackdrop(scene: Phaser.Scene): void {
  const g = scene.add.graphics();
  g.setDepth(-2);

  // Base slate-green urban canopy void
  g.fillStyle(0x182420, 1);
  g.fillRect(0, 0, MAP_BOUNDS.WIDTH, MAP_BOUNDS.HEIGHT);

  // Subtle geometric Dhaka canopy/block texture (deterministic pattern)
  g.fillStyle(0x1f302a, 0.72);
  for (let gx = 40; gx < MAP_BOUNDS.WIDTH; gx += 180) {
    for (let gy = 40; gy < MAP_BOUNDS.HEIGHT; gy += 180) {
      const jitterX = ((gx * 37 + gy * 17) % 60) - 30;
      const jitterY = ((gx * 13 + gy * 29) % 60) - 30;
      const r = 34 + ((gx + gy) % 28);
      g.fillCircle(gx + jitterX, gy + jitterY, r);
    }
  }

  g.fillStyle(0x121d19, 0.55);
  for (let gx = 120; gx < MAP_BOUNDS.WIDTH; gx += 260) {
    for (let gy = 100; gy < MAP_BOUNDS.HEIGHT; gy += 240) {
      g.fillRoundedRect(gx, gy, 110, 74, 18);
    }
  }

  // Hatirjheel East lake water band (frames Gulshan / Hatirjheel / Stadium connectors)
  g.fillStyle(0x0c4a6e, 0.92);
  g.fillRoundedRect(3700, 3020, MAP_BOUNDS.WIDTH - 3700, 1180, 48);
  g.fillStyle(0x0284c7, 0.45);
  g.fillRoundedRect(3730, 3060, MAP_BOUNDS.WIDTH - 3730, 1100, 40);
  // Shimmering water wave lines
  g.lineStyle(3, 0x7dd3fc, 0.25);
  for (let wy = 3100; wy < 4160; wy += 64) {
    for (let wx = 3760; wx < MAP_BOUNDS.WIDTH - 80; wx += 180) {
      const off = ((wy / 64) % 2) * 70;
      g.beginPath();
      g.moveTo(wx + off, wy);
      g.lineTo(wx + off + 68, wy);
      g.strokePath();
    }
  }

  // Sadarghat South Buriganga River band
  g.fillStyle(0x0c4a6e, 0.96);
  g.fillRect(0, 4960, MAP_BOUNDS.WIDTH, MAP_BOUNDS.HEIGHT - 4960);
  g.fillStyle(0x0369a1, 0.48);
  g.fillRect(0, 5010, MAP_BOUNDS.WIDTH, MAP_BOUNDS.HEIGHT - 5010);
  g.lineStyle(3, 0xbae6fd, 0.22);
  for (let wy = 5040; wy < MAP_BOUNDS.HEIGHT - 40; wy += 58) {
    for (let wx = 60; wx < MAP_BOUNDS.WIDTH - 100; wx += 200) {
      const off = ((wy / 58) % 2) * 90;
      g.beginPath();
      g.moveTo(wx + off, wy);
      g.lineTo(wx + off + 84, wy);
      g.strokePath();
    }
  }
}

/**
 * Renders every typed connector (`road`, `alley`, `bridge`, `gate`, `turnstile`, `pier`)
 * and returns a frustum-culled controller for animated security boom-barrier gates.
 */
export function drawTypedConnectors(scene: Phaser.Scene): BoomGateController {
  const floorG = scene.add.graphics();
  floorG.setDepth(-0.5);

  const overheadG = scene.add.graphics();
  overheadG.setDepth(29.5);

  const gates: BoomGateEntry[] = [];
  const staticObjects: Phaser.GameObjects.GameObject[] = [floorG, overheadG];

  for (const c of CONNECTORS) {
    if (c.segments && c.segments.length >= 2) {
      for (const s of c.segments) {
        const sHoriz = s.orientation === 'horizontal';
        const scx = s.x + s.w / 2;
        const scy = s.y + s.h / 2;
        if (c.style === 'pier') {
          floorG.fillStyle(0x0284c7, 0.95);
          floorG.fillRect(s.x - 10, s.y - 10, s.w + 20, s.h + 20);
          floorG.fillStyle(0x78350f, 1);
          floorG.fillRect(s.x, s.y, s.w, s.h);
          floorG.fillStyle(0xb45309, 1);
          if (sHoriz) {
            for (let px = s.x + 4; px < s.x + s.w - 4; px += 16) {
              floorG.fillRect(px, s.y + 6, 12, s.h - 12);
            }
            floorG.lineStyle(3, 0xfef3c7, 0.55);
            floorG.beginPath();
            floorG.moveTo(s.x, s.y + 8);
            floorG.lineTo(s.x + s.w, s.y + 8);
            floorG.moveTo(s.x, s.y + s.h - 8);
            floorG.lineTo(s.x + s.w, s.y + s.h - 8);
            floorG.strokePath();
          } else {
            for (let py = s.y + 4; py < s.y + s.h - 4; py += 16) {
              floorG.fillRect(s.x + 6, py, s.w - 12, 12);
            }
            floorG.lineStyle(3, 0xfef3c7, 0.55);
            floorG.beginPath();
            floorG.moveTo(s.x + 8, s.y);
            floorG.lineTo(s.x + 8, s.y + s.h);
            floorG.moveTo(s.x + s.w - 8, s.y);
            floorG.lineTo(s.x + s.w - 8, s.y + s.h);
            floorG.strokePath();
          }
        } else {
          floorG.fillStyle(0x334155, 1);
          floorG.fillRect(s.x - 2, s.y - 2, s.w + 4, s.h + 4);
          floorG.fillStyle(0xfacc15, 0.78);
          if (sHoriz) {
            for (let sx = s.x + 12; sx < s.x + s.w - 12; sx += 30) {
              floorG.fillRect(sx, scy - 2.5, 16, 5);
            }
          } else {
            for (let sy = s.y + 10; sy < s.y + s.h - 10; sy += 26) {
              floorG.fillRect(scx - 2.5, sy, 5, 14);
            }
          }
        }
      }

      if (c.style === 'gate') {
        const gateSeg = c.segments[c.segments.length - 1];
        const gHoriz = gateSeg.orientation === 'horizontal';
        const gcx = gateSeg.x + gateSeg.w / 2;
        const gcy = gateSeg.y + gateSeg.h / 2;
        const stripeCount = 6;
        if (gHoriz) {
          const sh = gateSeg.h / stripeCount;
          for (let i = 0; i < stripeCount; i += 1) {
            floorG.fillStyle(i % 2 === 0 ? 0xfacc15 : 0x090d16, 0.85);
            floorG.fillRect(gcx - 8, gateSeg.y + i * sh, 16, sh);
          }
        } else {
          const sw = gateSeg.w / stripeCount;
          for (let i = 0; i < stripeCount; i += 1) {
            floorG.fillStyle(i % 2 === 0 ? 0xfacc15 : 0x090d16, 0.85);
            floorG.fillRect(gateSeg.x + i * sw, gcy - 8, sw, 16);
          }
        }

        const pivotX = gHoriz ? gcx : gateSeg.x + 10;
        const pivotY = gHoriz ? gateSeg.y + 10 : gcy;
        const post = scene.add.graphics();
        post.setDepth(18.8);
        post.fillStyle(0x1e293b, 1);
        post.lineStyle(3, 0x090d16, 1);
        post.fillRoundedRect(pivotX - 10, pivotY - 10, 20, 20, 5);
        post.strokeRoundedRect(pivotX - 10, pivotY - 10, 20, 20, 5);
        staticObjects.push(post);

        const arm = scene.add.graphics();
        arm.setPosition(pivotX, pivotY);
        arm.setDepth(19);
        const armLen = gHoriz ? gateSeg.h - 20 : gateSeg.w - 20;
        const segs = 5;
        const segLen = armLen / segs;
        for (let i = 0; i < segs; i += 1) {
          arm.fillStyle(i % 2 === 0 ? 0xef4444 : 0xf8fafc, 1);
          if (gHoriz) {
            arm.fillRect(-5, i * segLen, 10, segLen);
          } else {
            arm.fillRect(i * segLen, -5, segLen, 10);
          }
        }
        arm.lineStyle(2.5, 0x090d16, 1);
        if (gHoriz) {
          arm.strokeRect(-5, 0, 10, armLen);
        } else {
          arm.strokeRect(0, -5, armLen, 10);
        }
        staticObjects.push(arm);

        gates.push({
          connector: c,
          bounds: {
            x: gateSeg.x - 100,
            y: gateSeg.y - 100,
            w: gateSeg.w + 200,
            h: gateSeg.h + 200,
          },
          cx: gcx,
          cy: gcy,
          arm,
          angleDeg: 0,
        });
      }
      continue;
    }

    const isHoriz = c.orientation === 'horizontal';
    const cx = c.x + c.w / 2;
    const cy = c.y + c.h / 2;

    if (c.style === 'road') {
      floorG.fillStyle(0x334155, 1);
      floorG.fillRect(c.x - 2, c.y - 2, c.w + 4, c.h + 4);
      floorG.fillStyle(0xfacc15, 0.78);
      if (isHoriz) {
        for (let sx = c.x + 8; sx < c.x + c.w - 8; sx += 26) {
          floorG.fillRect(sx, cy - 2.5, 14, 5);
        }
      } else {
        for (let sy = c.y + 8; sy < c.y + c.h - 8; sy += 26) {
          floorG.fillRect(cx - 2.5, sy, 5, 14);
        }
      }
      // Subtle white zebra strips near ends for outer roads
      if (Math.max(c.w, c.h) >= 60) {
        floorG.fillStyle(0xf8fafc, 0.75);
        if (isHoriz) {
          for (let i = -2; i <= 2; i += 1) {
            floorG.fillRect(c.x + 8, cy + i * 20 - 5, 18, 10);
            floorG.fillRect(c.x + c.w - 26, cy + i * 20 - 5, 18, 10);
          }
        } else {
          for (let i = -2; i <= 2; i += 1) {
            floorG.fillRect(cx + i * 20 - 5, c.y + 8, 10, 18);
            floorG.fillRect(cx + i * 20 - 5, c.y + c.h - 26, 10, 18);
          }
        }
      }
    } else if (c.style === 'alley') {
      // Warm brick-paved Dhaka goli
      floorG.fillStyle(0xb45309, 1);
      floorG.fillRect(c.x - 2, c.y - 2, c.w + 4, c.h + 4);
      floorG.fillStyle(0xd97706, 0.85);
      floorG.fillRect(c.x + 4, c.y + 4, c.w - 8, c.h - 8);
      floorG.lineStyle(2, 0x78350f, 0.45);
      if (isHoriz) {
        for (let sx = c.x + 16; sx < c.x + c.w; sx += 18) {
          floorG.beginPath();
          floorG.moveTo(sx, c.y + 2);
          floorG.lineTo(sx, c.y + c.h - 2);
          floorG.strokePath();
        }
      } else {
        for (let sy = c.y + 16; sy < c.y + c.h; sy += 18) {
          floorG.beginPath();
          floorG.moveTo(c.x + 2, sy);
          floorG.lineTo(c.x + c.w - 2, sy);
          floorG.strokePath();
        }
      }
    } else if (c.style === 'bridge') {
      // Shimmering water beneath bridge + Hatirjheel red steel arch railings
      floorG.fillStyle(0x0284c7, 0.95);
      floorG.fillRect(c.x - 16, c.y - 16, c.w + 32, c.h + 32);
      floorG.fillStyle(0x475569, 1);
      floorG.fillRect(c.x, c.y, c.w, c.h);
      floorG.fillStyle(0xcbd5e1, 0.35);
      if (isHoriz) {
        floorG.fillRect(c.x, c.y + 10, c.w, 6);
        floorG.fillRect(c.x, c.y + c.h - 16, c.w, 6);
        // Parabolic red steel arches (Depth 29.5 overhead trim)
        overheadG.lineStyle(7, 0xdc2626, 0.95);
        overheadG.beginPath();
        overheadG.moveTo(c.x, c.y + 6);
        overheadG.lineTo(cx, c.y - 28);
        overheadG.lineTo(c.x + c.w, c.y + 6);
        overheadG.strokePath();
        overheadG.beginPath();
        overheadG.moveTo(c.x, c.y + c.h - 6);
        overheadG.lineTo(cx, c.y + c.h - 32);
        overheadG.lineTo(c.x + c.w, c.y + c.h - 6);
        overheadG.strokePath();
      } else {
        floorG.fillRect(c.x + 10, c.y, 6, c.h);
        floorG.fillRect(c.x + c.w - 16, c.y, 6, c.h);
        overheadG.lineStyle(7, 0xdc2626, 0.95);
        overheadG.beginPath();
        overheadG.moveTo(c.x + 6, c.y);
        overheadG.lineTo(c.x - 24, cy);
        overheadG.lineTo(c.x + 6, c.y + c.h);
        overheadG.strokePath();
        overheadG.beginPath();
        overheadG.moveTo(c.x + c.w - 6, c.y);
        overheadG.lineTo(c.x + c.w + 24, cy);
        overheadG.lineTo(c.x + c.w - 6, c.y + c.h);
        overheadG.strokePath();
      }
      overheadG.lineStyle(2.5, 0x090d16, 0.75);
      overheadG.strokeRect(c.x, c.y, c.w, c.h);
    } else if (c.style === 'gate') {
      // Striped security checkpost + animated boom barrier
      floorG.fillStyle(0x334155, 1);
      floorG.fillRect(c.x, c.y, c.w, c.h);
      const stripeCount = 6;
      if (isHoriz) {
        const sh = c.h / stripeCount;
        for (let i = 0; i < stripeCount; i += 1) {
          floorG.fillStyle(i % 2 === 0 ? 0xfacc15 : 0x090d16, 0.85);
          floorG.fillRect(cx - 8, c.y + i * sh, 16, sh);
        }
      } else {
        const sw = c.w / stripeCount;
        for (let i = 0; i < stripeCount; i += 1) {
          floorG.fillStyle(i % 2 === 0 ? 0xfacc15 : 0x090d16, 0.85);
          floorG.fillRect(c.x + i * sw, cy - 8, sw, 16);
        }
      }

      // Guard post pedestal
      const pivotX = isHoriz ? cx : c.x + 10;
      const pivotY = isHoriz ? c.y + 10 : cy;
      const post = scene.add.graphics();
      post.setDepth(18.8);
      post.fillStyle(0x1e293b, 1);
      post.lineStyle(3, 0x090d16, 1);
      post.fillRoundedRect(pivotX - 10, pivotY - 10, 20, 20, 5);
      post.strokeRoundedRect(pivotX - 10, pivotY - 10, 20, 20, 5);
      staticObjects.push(post);

      // Animated red-and-white boom arm
      const arm = scene.add.graphics();
      arm.setPosition(pivotX, pivotY);
      arm.setDepth(19);
      const armLen = isHoriz ? c.h - 20 : c.w - 20;
      const segs = 5;
      const segLen = armLen / segs;
      for (let i = 0; i < segs; i += 1) {
        arm.fillStyle(i % 2 === 0 ? 0xef4444 : 0xf8fafc, 1);
        if (isHoriz) {
          arm.fillRect(-5, i * segLen, 10, segLen);
        } else {
          arm.fillRect(i * segLen, -5, segLen, 10);
        }
      }
      arm.lineStyle(2.5, 0x090d16, 1);
      if (isHoriz) {
        arm.strokeRect(-5, 0, 10, armLen);
      } else {
        arm.strokeRect(0, -5, armLen, 10);
      }
      staticObjects.push(arm);

      gates.push({
        connector: c,
        bounds: { x: c.x - 100, y: c.y - 100, w: c.w + 200, h: c.h + 200 },
        cx,
        cy,
        arm,
        angleDeg: 0,
      });
    } else if (c.style === 'turnstile') {
      // Steel stadium turnstile corridor
      floorG.fillStyle(0x475569, 1);
      floorG.fillRect(c.x, c.y, c.w, c.h);
      floorG.fillStyle(0xe2e8f0, 0.9);
      floorG.fillRect(c.x + 8, c.y + 8, c.w - 16, c.h - 16);
      floorG.fillStyle(0x0f766e, 1);
      floorG.lineStyle(2.5, 0x090d16, 1);
      for (let tx = c.x + 22; tx < c.x + c.w - 22; tx += 36) {
        floorG.fillRoundedRect(tx, cy - 18, 12, 36, 4);
        floorG.strokeRoundedRect(tx, cy - 18, 12, 36, 4);
      }
    } else if (c.style === 'pier') {
      // Wooden Buriganga launch gangway over water
      floorG.fillStyle(0x0284c7, 0.95);
      floorG.fillRect(c.x - 12, c.y - 10, c.w + 24, c.h + 20);
      floorG.fillStyle(0x78350f, 1);
      floorG.fillRect(c.x, c.y, c.w, c.h);
      floorG.fillStyle(0xb45309, 1);
      for (let py = c.y + 4; py < c.y + c.h - 4; py += 16) {
        floorG.fillRect(c.x + 6, py, c.w - 12, 12);
      }
      floorG.lineStyle(3, 0xfef3c7, 0.55);
      floorG.beginPath();
      floorG.moveTo(c.x + 8, c.y);
      floorG.lineTo(c.x + 8, c.y + c.h);
      floorG.moveTo(c.x + c.w - 8, c.y);
      floorG.lineTo(c.x + c.w - 8, c.y + c.h);
      floorG.strokePath();
    }
  }

  return {
    update(dtSec, playerPositions, isRectInView) {
      for (const gate of gates) {
        if (!isRectInView(gate.bounds)) {
          continue;
        }
        let someoneNear = false;
        for (const p of playerPositions) {
          if (Math.hypot(p.x - gate.cx, p.y - gate.cy) <= 90) {
            someoneNear = true;
            break;
          }
        }
        const targetAngle = someoneNear ? -78 : 0;
        const speed = 1 - Math.exp(-10 * dtSec);
        gate.angleDeg += (targetAngle - gate.angleDeg) * speed;
        gate.arm.setAngle(gate.angleDeg);
      }
    },
    destroy() {
      for (const obj of staticObjects) {
        obj.destroy();
      }
    },
  };
}
