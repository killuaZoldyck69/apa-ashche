import type { ZoneId, ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';
import { playWaterTaxiHorn } from '../../utils/soundboard';

const TAXI_W = 86;
const TAXI_H = 36;
const TAXI_EAST_KEY = 'hatirjheel_water_taxi_east';
const TAXI_WEST_KEY = 'hatirjheel_water_taxi_west';
const TAXI_CYCLE_MS = 26_000;

const NOUKA_W = 54;
const NOUKA_H = 22;

interface WaterRect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

interface WaveCrest {
  areaIndex: number;
  xFrac: number;
  yFrac: number;
  speedPxPerSec: number;
  widthPx: number;
  phase: number;
}

interface NoukaPalette {
  canopyPrimary: number;
  canopyStripe: number;
}

const NOUKA_PALETTES: readonly NoukaPalette[] = [
  { canopyPrimary: 0xdc2626, canopyStripe: 0xfacc15 }, // Crimson-red & gold
  { canopyPrimary: 0x15803d, canopyStripe: 0xfef3c7 }, // Emerald-green & cream
  { canopyPrimary: 0x2563eb, canopyStripe: 0xf8fafc }, // Royal-blue & white
  { canopyPrimary: 0xea580c, canopyStripe: 0xfde68a }, // Marigold-orange & terracotta
] as const;

interface NoukaConfig {
  variant: 0 | 1 | 2 | 3;
  rxMin: number;
  rxMax: number;
  ryBase: number;
  ryAmp: number;
  periodMs: number;
  phaseOffsetMs: number;
  oarPeriodMs: number;
  crossBridge: boolean;
}

const NOUKA_CONFIGS: readonly NoukaConfig[] = [
  // Nouka 0: West Lake lazy figure-eight / back-and-forth row
  {
    variant: 0,
    rxMin: 0.06,
    rxMax: 0.37,
    ryBase: 0.54,
    ryAmp: 0.032,
    periodMs: 28_000,
    phaseOffsetMs: 2_500,
    oarPeriodMs: 1_450,
    crossBridge: false,
  },
  // Nouka 1: East Lake scenic drift in front of amphitheater
  {
    variant: 1,
    rxMin: 0.62,
    rxMax: 0.93,
    ryBase: 0.55,
    ryAmp: 0.034,
    periodMs: 31_000,
    phaseOffsetMs: 11_000,
    oarPeriodMs: 1_550,
    crossBridge: false,
  },
  // Nouka 2: East Lake lower southern bay gentle drift
  {
    variant: 2,
    rxMin: 0.61,
    rxMax: 0.88,
    ryBase: 0.645,
    ryAmp: 0.02,
    periodMs: 34_000,
    phaseOffsetMs: 20_000,
    oarPeriodMs: 1_650,
    crossBridge: false,
  },
  // Nouka 3: Cross-bridge rower slipping underneath the red arch bridge
  {
    variant: 3,
    rxMin: 0.34,
    rxMax: 0.86,
    ryBase: 0.605,
    ryAmp: 0.004,
    periodMs: 38_000,
    phaseOffsetMs: 7_000,
    oarPeriodMs: 1_320,
    crossBridge: true,
  },
] as const;

export interface HatirjheelWaterController {
  update: (
    nowMs: number,
    localPlayerZoneId: ZoneId | null,
    isVisible: boolean,
  ) => void;
  destroy: () => void;
}

function drawWaterTaxiTexture(
  g: Phaser.GameObjects.Graphics,
  heading: 'east' | 'west',
): void {
  const isEast = heading === 'east';
  const cx = TAXI_W / 2;
  const cy = TAXI_H / 2;
  const sx = (lx: number) => (isEast ? cx + lx : cx - lx);

  // Subtle drop shadow inside the water
  g.fillStyle(0x0369a1, 0.34);
  g.fillEllipse(cx, cy + 4, TAXI_W - 10, TAXI_H - 8);

  // Sleek white-and-blue Dhaka Water Taxi hull with pointed bow
  const hullPts = [
    { x: sx(-39), y: cy - 11 },
    { x: sx(18), y: cy - 13 },
    { x: sx(40), y: cy },
    { x: sx(18), y: cy + 13 },
    { x: sx(-39), y: cy + 11 },
    { x: sx(-41), y: cy },
  ];
  g.fillStyle(0xf8fafc, 1);
  g.lineStyle(2.5, 0x090d16, 1);
  g.beginPath();
  g.moveTo(hullPts[0].x, hullPts[0].y);
  for (let i = 1; i < hullPts.length; i += 1) {
    g.lineTo(hullPts[i].x, hullPts[i].y);
  }
  g.closePath();
  g.fillPath();
  g.strokePath();

  // Blue lower hull accent & red side trim stripes
  const stripeX = isEast ? sx(-36) : sx(22);
  g.fillStyle(0x0284c7, 1);
  g.fillRect(stripeX, cy - 10, 58, 3);
  g.fillRect(stripeX, cy + 7, 58, 3);

  g.fillStyle(0xdc2626, 1);
  g.fillRect(stripeX, cy - 7, 56, 2);
  g.fillRect(stripeX, cy + 5, 56, 2);

  // White cabin roof
  const roofLeft = isEast ? sx(-29) : sx(16);
  g.fillStyle(0xe0f2fe, 1);
  g.lineStyle(2, 0x090d16, 1);
  g.fillRoundedRect(roofLeft, cy - 8, 45, 16, 5);
  g.strokeRoundedRect(roofLeft, cy - 8, 45, 16, 5);

  // Curved blue-tinted forward cabin windshield
  const windPts = [
    { x: sx(13), y: cy - 7 },
    { x: sx(23), y: cy - 5 },
    { x: sx(25), y: cy },
    { x: sx(23), y: cy + 5 },
    { x: sx(13), y: cy + 7 },
  ];
  g.fillStyle(0x0369a1, 1);
  g.lineStyle(1.8, 0x090d16, 1);
  g.beginPath();
  g.moveTo(windPts[0].x, windPts[0].y);
  for (let i = 1; i < windPts.length; i += 1) {
    g.lineTo(windPts[i].x, windPts[i].y);
  }
  g.closePath();
  g.fillPath();
  g.strokePath();

  // Glass glare streak
  g.lineStyle(1.5, 0xbae6fd, 0.9);
  g.beginPath();
  g.moveTo(sx(16), cy - 4);
  g.lineTo(sx(20), cy - 1);
  g.strokePath();

  // Rooftop AC / vent pod
  const acLeft = isEast ? sx(-16) : sx(1);
  g.fillStyle(0xf8fafc, 1);
  g.lineStyle(1.5, 0x090d16, 0.9);
  g.fillRoundedRect(acLeft, cy - 5, 17, 10, 2);
  g.strokeRoundedRect(acLeft, cy - 5, 17, 10, 2);
  g.fillStyle(0x64748b, 0.85);
  g.fillRect(acLeft + 3, cy - 2, 11, 1.5);
  g.fillRect(acLeft + 3, cy + 1, 11, 1.5);

  // Stern outboard motor hood
  const motorLeft = isEast ? sx(-41) : sx(-34);
  g.fillStyle(0x334155, 1);
  g.lineStyle(1.5, 0x090d16, 1);
  g.fillRoundedRect(motorLeft, cy - 3.5, 7, 7, 2);
  g.strokeRoundedRect(motorLeft, cy - 3.5, 7, 7, 2);
}

function drawNoukaTexture(
  g: Phaser.GameObjects.Graphics,
  palette: NoukaPalette,
  heading: 'east' | 'west',
): void {
  const isEast = heading === 'east';
  const cx = NOUKA_W / 2;
  const cy = NOUKA_H / 2;
  const sx = (lx: number) => (isEast ? cx + lx : cx - lx);

  // Subtle water shadow
  g.fillStyle(0x0369a1, 0.3);
  g.fillEllipse(cx, cy + 3, NOUKA_W - 8, NOUKA_H - 6);

  // Tapered pointed wooden hull
  const hullPts = [
    { x: sx(-25), y: cy },
    { x: sx(-14), y: cy - 8 },
    { x: sx(13), y: cy - 8 },
    { x: sx(25), y: cy },
    { x: sx(13), y: cy + 8 },
    { x: sx(-14), y: cy + 8 },
  ];
  g.fillStyle(0x92400e, 1);
  g.lineStyle(2, 0x090d16, 1);
  g.beginPath();
  g.moveTo(hullPts[0].x, hullPts[0].y);
  for (let i = 1; i < hullPts.length; i += 1) {
    g.lineTo(hullPts[i].x, hullPts[i].y);
  }
  g.closePath();
  g.fillPath();
  g.strokePath();

  // Inner wooden planking deck
  const innerPts = [
    { x: sx(-19), y: cy },
    { x: sx(-11), y: cy - 5.5 },
    { x: sx(11), y: cy - 5.5 },
    { x: sx(19), y: cy },
    { x: sx(11), y: cy + 5.5 },
    { x: sx(-11), y: cy + 5.5 },
  ];
  g.fillStyle(0xb45309, 1);
  g.beginPath();
  g.moveTo(innerPts[0].x, innerPts[0].y);
  for (let i = 1; i < innerPts.length; i += 1) {
    g.lineTo(innerPts[i].x, innerPts[i].y);
  }
  g.closePath();
  g.fillPath();

  // Interior wooden bench ribs
  g.lineStyle(1.4, 0x78350f, 1);
  for (const rx of [-12, 12]) {
    g.beginPath();
    g.moveTo(sx(rx), cy - 5);
    g.lineTo(sx(rx), cy + 5);
    g.strokePath();
  }

  // Colorful arched woven bamboo canopy ("ছই")
  const canopyLeft = isEast ? sx(-9) : sx(9);
  g.fillStyle(palette.canopyPrimary, 1);
  g.lineStyle(1.8, 0x090d16, 1);
  g.fillRoundedRect(canopyLeft, cy - 6.8, 18, 13.6, 5);
  g.strokeRoundedRect(canopyLeft, cy - 6.8, 18, 13.6, 5);

  // Decorative woven stripes across the ছই
  g.fillStyle(palette.canopyStripe, 0.92);
  g.fillRect(canopyLeft + 3.5, cy - 5.5, 3, 11);
  g.fillRect(canopyLeft + 11.5, cy - 5.5, 3, 11);

  // Center bamboo ridge highlight
  g.lineStyle(1.3, 0xffffff, 0.55);
  g.beginPath();
  g.moveTo(canopyLeft + 2, cy);
  g.lineTo(canopyLeft + 16, cy);
  g.strokePath();

  // Small dark silhouette of boatman seated at stern
  g.fillStyle(0x090d16, 0.85);
  g.fillCircle(sx(-15), cy, 2.7);
}

function getNoukaTextureKey(variant: number, heading: 'east' | 'west'): string {
  return `hatirjheel_nouka_${variant}_${heading}`;
}

function ensureHatirjheelBoatTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists(TAXI_EAST_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    drawWaterTaxiTexture(g, 'east');
    g.generateTexture(TAXI_EAST_KEY, TAXI_W, TAXI_H);
    g.destroy();
  }
  if (!scene.textures.exists(TAXI_WEST_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    drawWaterTaxiTexture(g, 'west');
    g.generateTexture(TAXI_WEST_KEY, TAXI_W, TAXI_H);
    g.destroy();
  }

  for (let i = 0; i < NOUKA_PALETTES.length; i += 1) {
    const eastKey = getNoukaTextureKey(i, 'east');
    if (!scene.textures.exists(eastKey)) {
      const g = scene.make.graphics({ x: 0, y: 0 }, false);
      drawNoukaTexture(g, NOUKA_PALETTES[i], 'east');
      g.generateTexture(eastKey, NOUKA_W, NOUKA_H);
      g.destroy();
    }
    const westKey = getNoukaTextureKey(i, 'west');
    if (!scene.textures.exists(westKey)) {
      const g = scene.make.graphics({ x: 0, y: 0 }, false);
      drawNoukaTexture(g, NOUKA_PALETTES[i], 'west');
      g.generateTexture(westKey, NOUKA_W, NOUKA_H);
      g.destroy();
    }
  }
}

/**
 * Computes the visible portion of a boat sprite outside the central bridge deck
 * `[bridgeLeft, bridgeRight]` and inside Hatirjheel's horizontal zone bounds,
 * applying Phaser 4 `setCrop(...)` (including safe `flipX` math).
 */
export function applyBridgeUnderpassCrop(
  sprite: Phaser.GameObjects.Image,
  texW: number,
  texH: number,
  zone: ZoneRect,
  bridgeLeft: number,
  bridgeRight: number,
): boolean {
  const left = sprite.x - texW / 2;
  const right = sprite.x + texW / 2;
  const zoneLeft = zone.x;
  const zoneRight = zone.x + zone.w;

  // Clip against left and right lake halves (a single boat is far narrower than the bridge)
  const westVisLeft = Math.max(zoneLeft, left);
  const westVisRight = Math.min(bridgeLeft, right);
  const westVisW = westVisRight - westVisLeft;

  const eastVisLeft = Math.max(bridgeRight, left);
  const eastVisRight = Math.min(zoneRight, right);
  const eastVisW = eastVisRight - eastVisLeft;

  let visLeft = 0;
  let visW = 0;
  if (westVisW >= eastVisW && westVisW > 1) {
    visLeft = westVisLeft;
    visW = westVisW;
  } else if (eastVisW > 1) {
    visLeft = eastVisLeft;
    visW = eastVisW;
  } else {
    sprite.setVisible(false);
    return false;
  }

  const cropX = sprite.flipX ? texW - (visLeft + visW - left) : visLeft - left;
  sprite.setVisible(true);
  sprite.setCrop(cropX, 0, visW, texH);
  return true;
}

/**
 * Draws a V-shaped wake segment only across intervals strictly outside
 * `[bridgeLeft, bridgeRight]` and within `[zoneLeft, zoneRight]`.
 */
function strokeClippedSegment(
  g: Phaser.GameObjects.Graphics,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  zoneLeft: number,
  zoneRight: number,
  bridgeLeft: number,
  bridgeRight: number,
): void {
  const clipIntervals: Array<[number, number]> = [
    [zoneLeft, bridgeLeft],
    [bridgeRight, zoneRight],
  ];
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const spanX = x1 - x0;

  for (const [lo, hi] of clipIntervals) {
    const segMin = Math.max(minX, lo);
    const segMax = Math.min(maxX, hi);
    if (segMax - segMin < 1) continue;
    if (Math.abs(spanX) < 0.001) {
      if (x0 >= lo && x0 <= hi) {
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.strokePath();
      }
    } else {
      const tA = (segMin - x0) / spanX;
      const tB = (segMax - x0) / spanX;
      g.beginPath();
      g.moveTo(x0 + spanX * tA, y0 + (y1 - y0) * tA);
      g.lineTo(x0 + spanX * tB, y0 + (y1 - y0) * tB);
      g.strokePath();
    }
  }
}

function buildWaveCrests(zone: ZoneRect): {
  areas: WaterRect[];
  crests: WaveCrest[];
} {
  const areas: WaterRect[] = [
    // West Lake upper main open water
    {
      x0: zone.x + zone.w * 0.015,
      x1: zone.x + zone.w * 0.415,
      y0: zone.y + zone.h * 0.48,
      y1: zone.y + zone.h * 0.63,
    },
    // West Lake lower bay (east of wooden pier & moored boat)
    {
      x0: zone.x + zone.w * 0.315,
      x1: zone.x + zone.w * 0.415,
      y0: zone.y + zone.h * 0.63,
      y1: zone.y + zone.h * 0.79,
    },
    // East Lake main open water (south of amphitheater stage)
    {
      x0: zone.x + zone.w * 0.585,
      x1: zone.x + zone.w * 0.985,
      y0: zone.y + zone.h * 0.48,
      y1: zone.y + zone.h * 0.69,
    },
    // East Lake upper-left cove (between bridge and amphitheater)
    {
      x0: zone.x + zone.w * 0.585,
      x1: zone.x + zone.w * 0.665,
      y0: zone.y + zone.h * 0.35,
      y1: zone.y + zone.h * 0.48,
    },
  ];

  // Deterministic pseudo-random distribution (28 wave crests total)
  const counts = [10, 3, 12, 3];
  const crests: WaveCrest[] = [];
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let ai = 0; ai < areas.length; ai += 1) {
    const count = counts[ai];
    for (let i = 0; i < count; i += 1) {
      crests.push({
        areaIndex: ai,
        xFrac: (i + 0.15 + rand() * 0.7) / count,
        yFrac: 0.14 + rand() * 0.72,
        speedPxPerSec: 6 + rand() * 8,
        widthPx: 18 + rand() * 14,
        phase: rand() * Math.PI * 2,
      });
    }
  }

  return { areas, crests };
}

/**
 * Self-contained 60fps Hatirjheel Lake ambient water & boat controller:
 * drifting cartoon wave crests, moored pier/amphitheater ripples, a cruising
 * Dhaka Water Taxi with clipped V-wake, and 4 rowing traditional "নৌকা" boats
 * passing cleanly underneath the central red arch bridge via Phaser 4 `setCrop`.
 */
export function createHatirjheelWaterController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): HatirjheelWaterController {
  ensureHatirjheelBoatTextures(scene);

  const bridgeLeft = zone.x + zone.w * 0.422;
  const bridgeRight = zone.x + zone.w * 0.578;
  const zoneLeft = zone.x;
  const zoneRight = zone.x + zone.w;

  const { areas, crests } = buildWaveCrests(zone);

  const waterGraphics = scene.add.graphics().setDepth(2);
  const oarGraphics = scene.add.graphics().setDepth(3.1);

  const taxiSprite = scene.add
    .image(0, 0, TAXI_EAST_KEY)
    .setOrigin(0.5, 0.5)
    .setDepth(3)
    .setVisible(false);

  const noukaSprites = NOUKA_CONFIGS.map((cfg) =>
    scene.add
      .image(0, 0, getNoukaTextureKey(cfg.variant, 'east'))
      .setOrigin(0.5, 0.5)
      .setDepth(3)
      .setVisible(false),
  );

  const mooredBoatPos = {
    x: zone.x + zone.w * 0.275,
    y: zone.y + zone.h * 0.7,
  };
  const stageWaterPos = {
    x: zone.x + zone.w * 0.75,
    y: zone.y + zone.h * 0.44,
  };

  let lastHornCycle = -1;

  return {
    update(nowMs, localPlayerZoneId, isVisible) {
      if (!isVisible) {
        return;
      }

      const tSec = nowMs / 1000;
      waterGraphics.clear();
      oarGraphics.clear();

      // 1. Drifting cartoon wave crests & troughs (Depth 2)
      for (const c of crests) {
        const area = areas[c.areaIndex];
        const spanW = Math.max(20, area.x1 - area.x0 - c.widthPx);
        const startOffset = c.xFrac * spanW;
        const drift = ((startOffset + tSec * c.speedPxPerSec) % spanW + spanW) % spanW;
        const wx = area.x0 + c.widthPx / 2 + drift;
        const baseY = area.y0 + (area.y1 - area.y0) * c.yFrac;
        const wy = baseY + Math.sin(tSec * 2.1 + c.phase) * 1.5;
        const waveAlpha = 0.18 + 0.34 * (0.5 + 0.5 * Math.sin(tSec * 1.7 + c.phase));

        const halfW = c.widthPx / 2;

        // Darker teal wave trough accent underneath
        waterGraphics.lineStyle(2, 0x0284c7, waveAlpha * 0.6);
        waterGraphics.beginPath();
        waterGraphics.moveTo(wx - halfW * 0.8, wy + 4);
        waterGraphics.lineTo(wx, wy + 6);
        waterGraphics.lineTo(wx + halfW * 0.8, wy + 4);
        waterGraphics.strokePath();

        // Crisp pale-cyan/white curved cartoon wave crest
        waterGraphics.lineStyle(2, 0xe0f2fe, waveAlpha);
        waterGraphics.beginPath();
        waterGraphics.moveTo(wx - halfW, wy + 1.5);
        waterGraphics.lineTo(wx - halfW * 0.35, wy - 1.5);
        waterGraphics.lineTo(wx + halfW * 0.35, wy + 1.5);
        waterGraphics.lineTo(wx + halfW, wy - 1.5);
        waterGraphics.strokePath();
      }

      // 2. Expanding oval ripples around illustrated moored Water Taxi
      for (let i = 0; i < 2; i += 1) {
        const p = (tSec * 0.42 + i * 0.5) % 1;
        const alpha = (1 - p) * 0.34;
        waterGraphics.lineStyle(1.8, 0xe0f2fe, alpha);
        waterGraphics.strokeEllipse(
          mooredBoatPos.x,
          mooredBoatPos.y + 4,
          44 + p * 28,
          16 + p * 12,
        );
      }

      // 3. Expanding waterline arc ripples along southern edge of amphitheater circular stage
      for (let i = 0; i < 2; i += 1) {
        const p = (tSec * 0.32 + i * 0.5) % 1;
        const alpha = (1 - p) * 0.3;
        waterGraphics.lineStyle(2, 0xe0f2fe, alpha);
        waterGraphics.beginPath();
        waterGraphics.arc(
          stageWaterPos.x,
          stageWaterPos.y,
          56 + p * 24,
          Math.PI * 0.12,
          Math.PI * 0.88,
        );
        waterGraphics.strokePath();
      }

      // 4. Cruising Hatirjheel Water Taxi (deterministic 26s alternating cycle)
      const taxiCycleIndex = Math.floor(nowMs / TAXI_CYCLE_MS);
      const taxiElapsed = ((nowMs % TAXI_CYCLE_MS) + TAXI_CYCLE_MS) % TAXI_CYCLE_MS;
      const taxiProgress = taxiElapsed / TAXI_CYCLE_MS;
      const taxiGoingWest = taxiCycleIndex % 2 === 1;
      const taxiDesiredKey = taxiGoingWest ? TAXI_WEST_KEY : TAXI_EAST_KEY;
      if (taxiSprite.texture.key !== taxiDesiredKey) {
        taxiSprite.setTexture(taxiDesiredKey);
      }

      const startRx = taxiGoingWest ? 1.05 : -0.05;
      const endRx = taxiGoingWest ? -0.05 : 1.05;
      const taxiX = zone.x + zone.w * (startRx + (endRx - startRx) * taxiProgress);
      const taxiY =
        zone.y + zone.h * 0.545 + Math.sin(tSec * 3.1) * 2.0;

      // Keep crop edges perfectly horizontal under bridge deck
      const taxiNearBridge =
        taxiX >= bridgeLeft - TAXI_W && taxiX <= bridgeRight + TAXI_W;
      taxiSprite.setPosition(taxiX, taxiY);
      taxiSprite.setRotation(taxiNearBridge ? 0 : Math.sin(tSec * 2.6) * 0.025);
      applyBridgeUnderpassCrop(
        taxiSprite,
        TAXI_W,
        TAXI_H,
        zone,
        bridgeLeft,
        bridgeRight,
      );

      // Tapering foamy white V-wake behind the cruising Water Taxi
      const wakeDir = taxiGoingWest ? 1 : -1;
      const sternX = taxiX + wakeDir * 39;
      const wakeLen = 88;
      const wakeSlices = 5;
      for (let s = 0; s < wakeSlices; s += 1) {
        const f0 = s / wakeSlices;
        const f1 = (s + 1) / wakeSlices;
        const x0 = sternX + wakeDir * (f0 * wakeLen);
        const x1 = sternX + wakeDir * (f1 * wakeLen);
        const spread0 = 6 + f0 * 18;
        const spread1 = 6 + f1 * 18;
        const alpha = (1 - f0) * 0.5;
        waterGraphics.lineStyle(3 - f0 * 1.4, 0xf0f9ff, alpha);
        strokeClippedSegment(
          waterGraphics,
          x0,
          taxiY - spread0,
          x1,
          taxiY - spread1,
          zoneLeft,
          zoneRight,
          bridgeLeft,
          bridgeRight,
        );
        strokeClippedSegment(
          waterGraphics,
          x0,
          taxiY + spread0,
          x1,
          taxiY + spread1,
          zoneLeft,
          zoneRight,
          bridgeLeft,
          bridgeRight,
        );
        // Inner white foam trail line
        if (s < 3) {
          waterGraphics.lineStyle(2.2, 0xe0f2fe, alpha * 0.65);
          strokeClippedSegment(
            waterGraphics,
            x0,
            taxiY,
            x1,
            taxiY,
            zoneLeft,
            zoneRight,
            bridgeLeft,
            bridgeRight,
          );
        }
      }

      if (
        localPlayerZoneId === 'hatirjheel' &&
        taxiCycleIndex !== lastHornCycle &&
        taxiProgress >= 0.06 &&
        taxiProgress <= 0.28
      ) {
        lastHornCycle = taxiCycleIndex;
        playWaterTaxiHorn();
      }

      // 5. Four animated traditional "নৌকা" wooden country boats
      for (let i = 0; i < NOUKA_CONFIGS.length; i += 1) {
        const cfg = NOUKA_CONFIGS[i];
        const sprite = noukaSprites[i];

        const cyclePos =
          (((nowMs + cfg.phaseOffsetMs) % cfg.periodMs) + cfg.periodMs) %
          cfg.periodMs;
        const u = (cyclePos / cfg.periodMs) * Math.PI * 2;
        // Smooth back-and-forth sinusoid along [rxMin, rxMax]
        const waveX = 0.5 - 0.5 * Math.cos(u);
        const goingWest = Math.sin(u) < 0;
        const nx = zone.x + zone.w * (cfg.rxMin + (cfg.rxMax - cfg.rxMin) * waveX);

        // Figure-eight vertical drift for local boats; straight lane for bridge underpass
        const driftY = cfg.crossBridge
          ? Math.sin(u) * cfg.ryAmp
          : Math.sin(u * 2) * cfg.ryAmp;
        const bobY = Math.sin(tSec * 2.8 + i * 1.6) * 1.8;
        const ny = zone.y + zone.h * (cfg.ryBase + driftY) + bobY;

        const desiredKey = getNoukaTextureKey(
          cfg.variant,
          goingWest ? 'west' : 'east',
        );
        if (sprite.texture.key !== desiredKey) {
          sprite.setTexture(desiredKey);
        }

        const nearBridge =
          nx >= bridgeLeft - NOUKA_W && nx <= bridgeRight + NOUKA_W;
        sprite.setPosition(nx, ny);
        sprite.setRotation(
          nearBridge ? 0 : Math.sin(tSec * 2.3 + i * 1.3) * 0.04,
        );

        applyBridgeUnderpassCrop(
          sprite,
          NOUKA_W,
          NOUKA_H,
          zone,
          bridgeLeft,
          bridgeRight,
        );

        // Live rowing wooden oar ("বৈঠা") + dip splash ring (hidden under bridge)
        const dirSign = goingWest ? 1 : -1;
        const oarPivotX = nx + dirSign * 14;
        const oarPivotY = ny + 3;
        const oarPhase = (nowMs / cfg.oarPeriodMs) * Math.PI * 2 + i * 1.7;
        const sweep = Math.sin(oarPhase);
        const oarTipX = oarPivotX + dirSign * (sweep * 9 - 2);
        const oarTipY = oarPivotY + 11 + Math.cos(oarPhase) * 2.5;

        const oarVisible =
          oarPivotX >= zoneLeft + 4 &&
          oarPivotX <= zoneRight - 4 &&
          (oarPivotX < bridgeLeft - 2 || oarPivotX > bridgeRight + 2) &&
          (oarTipX < bridgeLeft - 1 || oarTipX > bridgeRight + 1);

        if (oarVisible) {
          // Wooden oar shaft
          oarGraphics.lineStyle(3, 0x090d16, 0.9);
          oarGraphics.beginPath();
          oarGraphics.moveTo(oarPivotX, oarPivotY);
          oarGraphics.lineTo(oarTipX, oarTipY);
          oarGraphics.strokePath();

          oarGraphics.lineStyle(1.8, 0x78350f, 1);
          oarGraphics.beginPath();
          oarGraphics.moveTo(oarPivotX, oarPivotY);
          oarGraphics.lineTo(oarTipX, oarTipY);
          oarGraphics.strokePath();

          // Small rounded paddle blade at the tip
          oarGraphics.fillStyle(0x78350f, 1);
          oarGraphics.lineStyle(1.4, 0x090d16, 1);
          oarGraphics.fillCircle(oarTipX, oarTipY, 2.4);
          oarGraphics.strokeCircle(oarTipX, oarTipY, 2.4);

          // Tiny expanding splash ring whenever the oar dips into the water
          const dipProgress = (oarPhase / (Math.PI * 2)) % 1;
          if (dipProgress >= 0.05 && dipProgress <= 0.55) {
            const sp = (dipProgress - 0.05) / 0.5;
            waterGraphics.lineStyle(1.5, 0xf0f9ff, (1 - sp) * 0.55);
            waterGraphics.strokeCircle(oarTipX, oarTipY, 2.5 + sp * 7.5);
          }
        }
      }
    },

    destroy() {
      waterGraphics.destroy();
      oarGraphics.destroy();
      taxiSprite.destroy();
      for (const sprite of noukaSprites) {
        sprite.destroy();
      }
    },
  };
}
