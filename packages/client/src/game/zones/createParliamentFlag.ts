import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';

const STRIP_COUNT = 18;
const DISC_SEGMENTS = 24;

export interface ParliamentFlagController {
  update: (nowMs: number, windBoost?: boolean) => void;
  destroy: () => void;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * Math.max(0, Math.min(1, t)));
}

function blendHex(hexA: number, hexB: number, t: number): number {
  const ar = (hexA >> 16) & 0xff;
  const ag = (hexA >> 8) & 0xff;
  const ab = hexA & 0xff;
  const br = (hexB >> 16) & 0xff;
  const bg = (hexB >> 8) & 0xff;
  const bb = hexB & 0xff;
  const r = lerpChannel(ar, br, t);
  const g = lerpChannel(ag, bg, t);
  const b = lerpChannel(ab, bb, t);
  return (r << 16) | (g << 8) | b;
}

/**
 * Procedural 60fps waving Bangladesh National Flag on a ceremonial flagpole
 * standing directly on the South Plaza landing of Jatiya Sangsad Bhaban.
 */
export function createParliamentFlagController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): ParliamentFlagController {
  const baseX = zone.x + zone.w * 0.5;
  const baseY = zone.y + zone.h * 0.275;
  const poleH = Math.round(zone.h * 0.105);
  const poleTopY = baseY - poleH;
  const flagW = Math.round(zone.w * 0.068);
  const flagH = Math.round(flagW * 0.6); // Official 10:6 ratio
  const flagTopY = poleTopY + 5;
  const hoistX = baseX + 2;

  const entityDepth = 10 + baseY * 0.001;

  // Ground shadow cast diagonally onto South Plaza bricks (below entities)
  const shadowGraphics = scene.add.graphics();
  shadowGraphics.setDepth(4);
  shadowGraphics.setAlpha(0.24);

  // Static two-tier marble pedestal, metallic pole & gold finial (drawn once)
  const staticPoleGraphics = scene.add.graphics();
  staticPoleGraphics.setDepth(entityDepth);

  // Lower marble tier
  staticPoleGraphics.fillStyle(0xcbd5e1, 1);
  staticPoleGraphics.lineStyle(2.5, 0x090d16, 1);
  staticPoleGraphics.fillRoundedRect(baseX - 18, baseY - 6, 36, 10, 3);
  staticPoleGraphics.strokeRoundedRect(baseX - 18, baseY - 6, 36, 10, 3);

  // Upper marble tier
  staticPoleGraphics.fillStyle(0xe2e8f0, 1);
  staticPoleGraphics.fillRoundedRect(baseX - 11, baseY - 12, 22, 8, 2);
  staticPoleGraphics.strokeRoundedRect(baseX - 11, baseY - 12, 22, 8, 2);

  // Tapered silver-grey flagpole
  staticPoleGraphics.fillStyle(0x64748b, 1);
  staticPoleGraphics.lineStyle(2.5, 0x090d16, 1);
  staticPoleGraphics.beginPath();
  staticPoleGraphics.moveTo(baseX - 3, baseY - 10);
  staticPoleGraphics.lineTo(baseX + 3, baseY - 10);
  staticPoleGraphics.lineTo(baseX + 1.8, poleTopY);
  staticPoleGraphics.lineTo(baseX - 1.8, poleTopY);
  staticPoleGraphics.closePath();
  staticPoleGraphics.fillPath();
  staticPoleGraphics.strokePath();

  // Metallic highlight along left edge of pole
  staticPoleGraphics.fillStyle(0xf1f5f9, 0.9);
  staticPoleGraphics.fillRect(baseX - 1.4, poleTopY + 1, 1.4, poleH - 12);

  // Gleaming gold finial sphere
  staticPoleGraphics.fillStyle(0xfacc15, 1);
  staticPoleGraphics.lineStyle(2, 0x090d16, 1);
  staticPoleGraphics.fillCircle(baseX, poleTopY - 2, 4.2);
  staticPoleGraphics.strokeCircle(baseX, poleTopY - 2, 4.2);
  staticPoleGraphics.fillStyle(0xfef9c3, 0.9);
  staticPoleGraphics.fillCircle(baseX - 1.2, poleTopY - 3.2, 1.4);

  // Dynamic cloth layer
  const flagGraphics = scene.add.graphics();
  flagGraphics.setDepth(entityDepth + 0.0001);

  return {
    update(nowMs, windBoost = false) {
      const phase = nowMs * 0.001 * (windBoost ? 5.8 : 3.6);
      const gust = 0.85 + 0.15 * Math.sin(nowMs * 0.0011);

      const waveY = (u: number): number => {
        const amp = flagH * 0.16 * Math.pow(u, 1.15) * gust;
        return (
          Math.sin(u * Math.PI * 2.1 - phase) * amp +
          Math.sin(u * Math.PI * 4.2 - phase * 1.55) * (amp * 0.22)
        );
      };

      const xAt = (u: number, dy: number): number =>
        hoistX + u * flagW - Math.abs(dy) * 0.15;

      // 1. Update swaying ground shadow
      const tipShadowX = baseX + poleH * 0.55;
      const tipShadowY = baseY + poleH * 0.28;
      const shadowSway = waveY(1) * 0.45;

      shadowGraphics.clear();
      shadowGraphics.lineStyle(5, 0x090d16, 1);
      shadowGraphics.beginPath();
      shadowGraphics.moveTo(baseX, baseY);
      shadowGraphics.lineTo(tipShadowX, tipShadowY);
      shadowGraphics.strokePath();

      shadowGraphics.fillStyle(0x090d16, 1);
      shadowGraphics.beginPath();
      shadowGraphics.moveTo(tipShadowX - 12, tipShadowY - 6);
      shadowGraphics.lineTo(tipShadowX + 24, tipShadowY + 6 + shadowSway);
      shadowGraphics.lineTo(tipShadowX + 12, tipShadowY + 22 + shadowSway);
      shadowGraphics.lineTo(tipShadowX - 24, tipShadowY + 8);
      shadowGraphics.closePath();
      shadowGraphics.fillPath();

      // 2. Redraw multi-strip waving bottle-green cloth with dynamic fold shading
      flagGraphics.clear();

      const stripW = flagW / STRIP_COUNT;
      const greenBase = 0x006a4e;
      const greenCrest = 0x05805f;
      const greenTrough = 0x004f3a;

      const uSamples: number[] = [];
      const dySamples: number[] = [];
      const xSamples: number[] = [];

      for (let i = 0; i <= STRIP_COUNT; i += 1) {
        const u = i / STRIP_COUNT;
        const dy = waveY(u);
        uSamples.push(u);
        dySamples.push(dy);
        xSamples.push(xAt(u, dy));
      }

      for (let i = 0; i < STRIP_COUNT; i += 1) {
        const x0 = xSamples[i];
        const x1 = xSamples[i + 1];
        const dy0 = dySamples[i];
        const dy1 = dySamples[i + 1];
        const slope = (dy1 - dy0) / stripW;
        const shade = Math.max(-1, Math.min(1, -slope * 2.2));
        const fill =
          shade >= 0
            ? blendHex(greenBase, greenCrest, shade)
            : blendHex(greenBase, greenTrough, -shade);

        flagGraphics.fillStyle(fill, 1);
        flagGraphics.beginPath();
        flagGraphics.moveTo(x0, flagTopY + dy0);
        flagGraphics.lineTo(x1 + 0.5, flagTopY + dy1);
        flagGraphics.lineTo(x1 + 0.5, flagTopY + flagH + dy1);
        flagGraphics.lineTo(x0, flagTopY + flagH + dy0);
        flagGraphics.closePath();
        flagGraphics.fillPath();
      }

      // 3. Deformed official crimson disc (offset left of center: cxU=0.45, cyV=0.50, rU=0.20)
      const cxU = 0.45;
      const cyV = 0.5;
      const rU = 0.2;
      const rV = rU / 0.6;
      const discSlope = (waveY(cxU + 0.04) - waveY(cxU - 0.04)) / (flagW * 0.08);
      const discShade = Math.max(-1, Math.min(1, -discSlope * 1.8));
      const discColor =
        discShade >= 0
          ? blendHex(0xf42a41, 0xff4d60, discShade * 0.6)
          : blendHex(0xf42a41, 0xc81d31, -discShade * 0.7);

      flagGraphics.fillStyle(discColor, 1);
      flagGraphics.beginPath();
      for (let i = 0; i < DISC_SEGMENTS; i += 1) {
        const ang = (i * Math.PI * 2) / DISC_SEGMENTS;
        const u = cxU + Math.cos(ang) * rU;
        const v = cyV + Math.sin(ang) * rV;
        const dy = waveY(u);
        const px = xAt(u, dy);
        const py = flagTopY + v * flagH + dy;
        if (i === 0) {
          flagGraphics.moveTo(px, py);
        } else {
          flagGraphics.lineTo(px, py);
        }
      }
      flagGraphics.closePath();
      flagGraphics.fillPath();

      // 4. Chunky 2.5px #090d16 cartoon ink outline around waving cloth perimeter
      flagGraphics.lineStyle(2.5, 0x090d16, 1);
      flagGraphics.beginPath();
      flagGraphics.moveTo(xSamples[0], flagTopY + dySamples[0]);
      for (let i = 1; i <= STRIP_COUNT; i += 1) {
        flagGraphics.lineTo(xSamples[i], flagTopY + dySamples[i]);
      }
      for (let i = STRIP_COUNT; i >= 0; i -= 1) {
        flagGraphics.lineTo(xSamples[i], flagTopY + flagH + dySamples[i]);
      }
      flagGraphics.closePath();
      flagGraphics.strokePath();
    },

    destroy() {
      shadowGraphics.destroy();
      staticPoleGraphics.destroy();
      flagGraphics.destroy();
    },
  };
}
