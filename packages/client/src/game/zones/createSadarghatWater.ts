import type { ZoneId, ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';
import { playLaunchHorn } from '../../utils/soundboard';

const NOUKA_W = 50;
const NOUKA_H = 20;

const BARGE_W = 96;
const BARGE_H = 30;
const BARGE_EAST_KEY = 'sadar_river_barge_east';
const BARGE_WEST_KEY = 'sadar_river_barge_west';
const BARGE_CYCLE_MS = 34_000;

const SMOKE_SPAWN_INTERVAL_MS = 850;
const SMOKE_LIFE_MS = 1_600;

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

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageMs: number;
}

interface NoukaPalette {
  canopyPrimary: number;
  canopyStripe: number;
}

const NOUKA_PALETTES: readonly NoukaPalette[] = [
  { canopyPrimary: 0xdc2626, canopyStripe: 0xfacc15 }, // Crimson-gold
  { canopyPrimary: 0x15803d, canopyStripe: 0xfef3c7 }, // Emerald-cream
  { canopyPrimary: 0x2563eb, canopyStripe: 0xf8fafc }, // Cobalt-white
] as const;

interface NoukaConfig {
  variant: 0 | 1 | 2;
  rxMin: number;
  rxMax: number;
  ryBase: number;
  ryAmp: number;
  periodMs: number;
  phaseOffsetMs: number;
  oarPeriodMs: number;
}

const NOUKA_CONFIGS: readonly NoukaConfig[] = [
  {
    variant: 0,
    rxMin: 0.28,
    rxMax: 0.46,
    ryBase: 0.785,
    ryAmp: 0.018,
    periodMs: 26_000,
    phaseOffsetMs: 1_500,
    oarPeriodMs: 1_420,
  },
  {
    variant: 1,
    rxMin: 0.285,
    rxMax: 0.455,
    ryBase: 0.855,
    ryAmp: 0.02,
    periodMs: 29_000,
    phaseOffsetMs: 12_000,
    oarPeriodMs: 1_540,
  },
  {
    variant: 2,
    rxMin: 0.26,
    rxMax: 0.47,
    ryBase: 0.925,
    ryAmp: 0.008,
    periodMs: 32_000,
    phaseOffsetMs: 21_000,
    oarPeriodMs: 1_620,
  },
] as const;

export interface SadarghatWaterController {
  update: (
    nowMs: number,
    localPlayerZoneId: ZoneId | null,
    isBlackout: boolean,
    isVisible: boolean,
  ) => void;
  destroy: () => void;
}

function getNoukaKey(variant: number, heading: 'east' | 'west'): string {
  return `sadar_nouka_${variant}_${heading}`;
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

  g.fillStyle(0x0369a1, 0.3);
  g.fillEllipse(cx, cy + 2.5, NOUKA_W - 6, NOUKA_H - 5);

  const hullPts = [
    { x: sx(-23), y: cy },
    { x: sx(-13), y: cy - 7.5 },
    { x: sx(12), y: cy - 7.5 },
    { x: sx(23), y: cy },
    { x: sx(12), y: cy + 7.5 },
    { x: sx(-13), y: cy + 7.5 },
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

  const innerPts = [
    { x: sx(-17), y: cy },
    { x: sx(-10), y: cy - 5 },
    { x: sx(10), y: cy - 5 },
    { x: sx(17), y: cy },
    { x: sx(10), y: cy + 5 },
    { x: sx(-10), y: cy + 5 },
  ];
  g.fillStyle(0xb45309, 1);
  g.beginPath();
  g.moveTo(innerPts[0].x, innerPts[0].y);
  for (let i = 1; i < innerPts.length; i += 1) {
    g.lineTo(innerPts[i].x, innerPts[i].y);
  }
  g.closePath();
  g.fillPath();

  g.lineStyle(1.3, 0x78350f, 1);
  for (const rx of [-11, 11]) {
    g.beginPath();
    g.moveTo(sx(rx), cy - 4.5);
    g.lineTo(sx(rx), cy + 4.5);
    g.strokePath();
  }

  // Woven arched ছই canopy
  const canopyLeft = isEast ? sx(-8) : sx(8);
  g.fillStyle(palette.canopyPrimary, 1);
  g.lineStyle(1.7, 0x090d16, 1);
  g.fillRoundedRect(canopyLeft, cy - 6.2, 16, 12.4, 4.5);
  g.strokeRoundedRect(canopyLeft, cy - 6.2, 16, 12.4, 4.5);

  g.fillStyle(palette.canopyStripe, 0.92);
  g.fillRect(canopyLeft + 3, cy - 5, 2.8, 10);
  g.fillRect(canopyLeft + 10.2, cy - 5, 2.8, 10);

  g.lineStyle(1.2, 0xffffff, 0.55);
  g.beginPath();
  g.moveTo(canopyLeft + 2, cy);
  g.lineTo(canopyLeft + 14, cy);
  g.strokePath();

  g.fillStyle(0x090d16, 0.85);
  g.fillCircle(sx(-13.5), cy, 2.4);
}

function drawCargoBargeTexture(
  g: Phaser.GameObjects.Graphics,
  heading: 'east' | 'west',
): void {
  const isEast = heading === 'east';
  const cx = BARGE_W / 2;
  const cy = BARGE_H / 2;
  const sx = (lx: number) => (isEast ? cx + lx : cx - lx);

  g.fillStyle(0x0369a1, 0.36);
  g.fillEllipse(cx, cy + 3, BARGE_W - 8, BARGE_H - 6);

  // Weathered teal-and-rust Bangladeshi river cargo trawler hull
  const hullPts = [
    { x: sx(-44), y: cy - 10 },
    { x: sx(28), y: cy - 11.5 },
    { x: sx(46), y: cy },
    { x: sx(28), y: cy + 11.5 },
    { x: sx(-44), y: cy + 10 },
    { x: sx(-46), y: cy },
  ];
  g.fillStyle(0x0f766e, 1);
  g.lineStyle(2.4, 0x090d16, 1);
  g.beginPath();
  g.moveTo(hullPts[0].x, hullPts[0].y);
  for (let i = 1; i < hullPts.length; i += 1) {
    g.lineTo(hullPts[i].x, hullPts[i].y);
  }
  g.closePath();
  g.fillPath();
  g.strokePath();

  // Rust steel gunwale trim stripes
  const deckLeft = isEast ? sx(-41) : sx(25);
  g.fillStyle(0xb45309, 1);
  g.fillRect(deckLeft, cy - 9, 66, 3);
  g.fillRect(deckLeft, cy + 6, 66, 3);

  // Cargo hold bed
  const holdLeft = isEast ? sx(-18) : sx(26);
  g.fillStyle(0x334155, 1);
  g.lineStyle(1.6, 0x090d16, 0.9);
  g.fillRoundedRect(holdLeft, cy - 7, 44, 14, 3);
  g.strokeRoundedRect(holdLeft, cy - 7, 44, 14, 3);

  // Canvas-covered sand / jute mounds inside cargo hold
  g.fillStyle(0xd6d3d1, 1);
  g.lineStyle(1.4, 0x090d16, 0.75);
  g.fillEllipse(sx(-3), cy, 18, 10);
  g.strokeEllipse(sx(-3), cy, 18, 10);
  g.fillStyle(0xca8a04, 1);
  g.fillEllipse(sx(14), cy, 16, 9);
  g.strokeEllipse(sx(14), cy, 16, 9);

  // Compact white stern wheelhouse
  const houseLeft = isEast ? sx(-40) : sx(-22);
  g.fillStyle(0xf8fafc, 1);
  g.lineStyle(1.8, 0x090d16, 1);
  g.fillRoundedRect(houseLeft, cy - 7.5, 18, 15, 3);
  g.strokeRoundedRect(houseLeft, cy - 7.5, 18, 15, 3);

  // Sky-blue forward bridge glass
  const glassLeft = isEast ? sx(-26) : sx(-22);
  g.fillStyle(0x0284c7, 1);
  g.fillRect(glassLeft, cy - 5, 4, 10);
}

function ensureSadarghatBoatTextures(scene: Phaser.Scene): void {
  for (let i = 0; i < NOUKA_PALETTES.length; i += 1) {
    const eastKey = getNoukaKey(i, 'east');
    if (!scene.textures.exists(eastKey)) {
      const g = scene.make.graphics({ x: 0, y: 0 }, false);
      drawNoukaTexture(g, NOUKA_PALETTES[i], 'east');
      g.generateTexture(eastKey, NOUKA_W, NOUKA_H);
      g.destroy();
    }
    const westKey = getNoukaKey(i, 'west');
    if (!scene.textures.exists(westKey)) {
      const g = scene.make.graphics({ x: 0, y: 0 }, false);
      drawNoukaTexture(g, NOUKA_PALETTES[i], 'west');
      g.generateTexture(westKey, NOUKA_W, NOUKA_H);
      g.destroy();
    }
  }

  if (!scene.textures.exists(BARGE_EAST_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    drawCargoBargeTexture(g, 'east');
    g.generateTexture(BARGE_EAST_KEY, BARGE_W, BARGE_H);
    g.destroy();
  }
  if (!scene.textures.exists(BARGE_WEST_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    drawCargoBargeTexture(g, 'west');
    g.generateTexture(BARGE_WEST_KEY, BARGE_W, BARGE_H);
    g.destroy();
  }
}

/**
 * Clips a sprite horizontally against `[zone.x, zone.x + zone.w]` using
 * Phaser 4 `setCrop(...)`, handling both `flipX = false` and `flipX = true`.
 */
export function applyHorizontalZoneCrop(
  sprite: {
    x: number;
    flipX: boolean;
    setVisible: (v: boolean) => unknown;
    setCrop: (x: number, y: number, w: number, h: number) => unknown;
  },
  texW: number,
  texH: number,
  zone: Pick<ZoneRect, 'x' | 'w'>,
): boolean {
  const left = sprite.x - texW / 2;
  const right = sprite.x + texW / 2;
  const visLeft = Math.max(zone.x, left);
  const visRight = Math.min(zone.x + zone.w, right);
  const visW = visRight - visLeft;

  if (visW <= 1) {
    sprite.setVisible(false);
    return false;
  }

  const cropX = sprite.flipX ? texW - (visRight - left) : visLeft - left;
  sprite.setVisible(true);
  sprite.setCrop(cropX, 0, visW, texH);
  return true;
}

function buildWaves(zone: ZoneRect): { areas: WaterRect[]; crests: WaveCrest[] } {
  const areas: WaterRect[] = [
    // Open West Channel (left of Water Taxi Ghat)
    {
      x0: zone.x + zone.w * 0.005,
      x1: zone.x + zone.w * 0.075,
      y0: zone.y + zone.h * 0.72,
      y1: zone.y + zone.h * 0.985,
    },
    // Open Lower-West Strip (south of moored Water Taxi)
    {
      x0: zone.x + zone.w * 0.075,
      x1: zone.x + zone.w * 0.255,
      y0: zone.y + zone.h * 0.895,
      y1: zone.y + zone.h * 0.985,
    },
    // Wide Central Open Buriganga Bay (between Water Taxi Ghat & Launch 1)
    {
      x0: zone.x + zone.w * 0.255,
      x1: zone.x + zone.w * 0.485,
      y0: zone.y + zone.h * 0.72,
      y1: zone.y + zone.h * 0.985,
    },
    // Open Lower-East Edge (south of both docked launches)
    {
      x0: zone.x + zone.w * 0.485,
      x1: zone.x + zone.w * 0.995,
      y0: zone.y + zone.h * 0.945,
      y1: zone.y + zone.h * 0.99,
    },
    // Far-East Sliver (right of Launch 2)
    {
      x0: zone.x + zone.w * 0.955,
      x1: zone.x + zone.w * 0.995,
      y0: zone.y + zone.h * 0.72,
      y1: zone.y + zone.h * 0.95,
    },
  ];

  // 34 deterministic cartoon wave streaks across safe open-water regions
  const counts = [4, 5, 15, 8, 2];
  const crests: WaveCrest[] = [];
  let seed = 7331;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let ai = 0; ai < areas.length; ai += 1) {
    const n = counts[ai];
    for (let i = 0; i < n; i += 1) {
      crests.push({
        areaIndex: ai,
        xFrac: (i + 0.15 + rand() * 0.7) / n,
        yFrac: 0.12 + rand() * 0.76,
        speedPxPerSec: 8 + rand() * 10,
        widthPx: 14 + rand() * 14,
        phase: rand() * Math.PI * 2,
      });
    }
  }
  return { areas, crests };
}

/**
 * Self-contained 60fps Buriganga River animation controller for Sadarghat:
 * - Depth 2: Flowing current waves, embankment shoreline lapping, moored hull ripples & barge V-wake
 * - Depth 3 / 3.1: 3 rowing Old Dhaka "খেয়া নৌকা" boats + passing cargo barge (`setCrop` clipped)
 * - Depth 18: Pooled red-and-blue launch diesel funnel smoke & pulsing navigation beacons
 *
 * Strictly camera frustum-culled and plays `playLaunchHorn()` once per barge pass
 * only when the local player is standing inside `sadarghat`.
 */
export function createSadarghatWaterController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): SadarghatWaterController {
  ensureSadarghatBoatTextures(scene);

  const { areas, crests } = buildWaves(zone);
  const waterGraphics = scene.add.graphics().setDepth(2);
  const oarGraphics = scene.add.graphics().setDepth(3.1);
  const launchDetailsGraphics = scene.add.graphics().setDepth(18);

  const noukaSprites = NOUKA_CONFIGS.map((cfg) =>
    scene.add
      .image(0, 0, getNoukaKey(cfg.variant, 'east'))
      .setOrigin(0.5, 0.5)
      .setDepth(3)
      .setVisible(false),
  );

  const bargeSprite = scene.add
    .image(0, 0, BARGE_EAST_KEY)
    .setOrigin(0.5, 0.5)
    .setDepth(3)
    .setVisible(false);

  const mooredHulls = [
    { x: zone.x + zone.w * 0.165, y: zone.y + zone.h * 0.878, w: zone.w * 0.1, h: 20 },
    { x: zone.x + zone.w * 0.605, y: zone.y + zone.h * 0.935, w: zone.w * 0.21, h: 26 },
    { x: zone.x + zone.w * 0.845, y: zone.y + zone.h * 0.925, w: zone.w * 0.18, h: 24 },
  ];

  const funnelPos = {
    x: zone.x + zone.w * 0.675,
    y: zone.y + zone.h * 0.785,
  };
  const bridgeBeacons = [
    { x: zone.x + zone.w * 0.57, y: zone.y + zone.h * 0.745 },
    { x: zone.x + zone.w * 0.818, y: zone.y + zone.h * 0.765 },
  ];
  const bowBeacons = [
    { x: zone.x + zone.w * 0.525, y: zone.y + zone.h * 0.865, color: 0xef4444 },
    { x: zone.x + zone.w * 0.695, y: zone.y + zone.h * 0.865, color: 0x22c55e },
    { x: zone.x + zone.w * 0.765, y: zone.y + zone.h * 0.855, color: 0xef4444 },
    { x: zone.x + zone.w * 0.925, y: zone.y + zone.h * 0.855, color: 0x22c55e },
  ];

  const smokePuffs: SmokePuff[] = [];
  let lastNowMs = 0;
  let smokeAccumMs = 0;
  let lastHornCycle = -1;

  const zoneLeft = zone.x;
  const zoneRight = zone.x + zone.w;

  const strokeZoneClipped = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ) => {
    const minX = Math.min(x0, x1);
    const maxX = Math.max(x0, x1);
    const segMin = Math.max(minX, zoneLeft);
    const segMax = Math.min(maxX, zoneRight);
    if (segMax - segMin < 1) return;
    const spanX = x1 - x0;
    if (Math.abs(spanX) < 0.001) {
      if (x0 >= zoneLeft && x0 <= zoneRight) {
        waterGraphics.beginPath();
        waterGraphics.moveTo(x0, y0);
        waterGraphics.lineTo(x1, y1);
        waterGraphics.strokePath();
      }
      return;
    }
    const tA = (segMin - x0) / spanX;
    const tB = (segMax - x0) / spanX;
    waterGraphics.beginPath();
    waterGraphics.moveTo(x0 + spanX * tA, y0 + (y1 - y0) * tA);
    waterGraphics.lineTo(x0 + spanX * tB, y0 + (y1 - y0) * tB);
    waterGraphics.strokePath();
  };

  return {
    update(nowMs, localPlayerZoneId, isBlackout, isVisible) {
      if (!isVisible) {
        lastNowMs = nowMs;
        return;
      }

      const deltaMs = lastNowMs === 0 ? 16 : Math.min(100, Math.max(0, nowMs - lastNowMs));
      lastNowMs = nowMs;
      const tSec = nowMs / 1000;
      const dtSec = deltaMs / 1000;

      waterGraphics.clear();
      oarGraphics.clear();
      launchDetailsGraphics.clear();

      // 1. Drifting Buriganga current waves (West -> East)
      for (const c of crests) {
        const area = areas[c.areaIndex];
        const spanW = Math.max(10, area.x1 - area.x0 - c.widthPx);
        const drift = ((c.xFrac * spanW + tSec * c.speedPxPerSec) % spanW + spanW) % spanW;
        const wx = area.x0 + c.widthPx / 2 + drift;
        const baseY = area.y0 + (area.y1 - area.y0) * c.yFrac;
        const wy = baseY + Math.sin(tSec * 2.2 + c.phase) * 1.2;
        const alpha = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(tSec * 1.7 + c.phase));
        const hw = c.widthPx / 2;

        waterGraphics.lineStyle(1.8, 0x0369a1, alpha * 0.58);
        waterGraphics.beginPath();
        waterGraphics.moveTo(wx - hw * 0.8, wy + 3.5);
        waterGraphics.lineTo(wx, wy + 5);
        waterGraphics.lineTo(wx + hw * 0.8, wy + 3.5);
        waterGraphics.strokePath();

        waterGraphics.lineStyle(2, 0xe0f2fe, alpha);
        waterGraphics.beginPath();
        waterGraphics.moveTo(wx - hw, wy + 1.2);
        waterGraphics.lineTo(wx - hw * 0.35, wy - 1.2);
        waterGraphics.lineTo(wx + hw * 0.35, wy + 1.2);
        waterGraphics.lineTo(wx + hw, wy - 1.2);
        waterGraphics.strokePath();
      }

      // 2. Embankment shoreline lapping shimmer along ry ≈ 0.715
      const wallY = zone.y + zone.h * 0.715;
      const foamGaps: Array<[number, number]> = [
        [zone.x + zone.w * 0.005, zone.x + zone.w * 0.08],
        [zone.x + zone.w * 0.255, zone.x + zone.w * 0.505],
      ];
      for (let gi = 0; gi < foamGaps.length; gi += 1) {
        const [gx0, gx1] = foamGaps[gi];
        for (let sx = gx0 + 10; sx < gx1 - 12; sx += 34) {
          const lap = 0.5 + 0.5 * Math.sin(tSec * 2.5 + sx * 0.04 + gi);
          const alpha = 0.14 + lap * 0.18;
          waterGraphics.lineStyle(2, 0xf0f9ff, alpha);
          waterGraphics.beginPath();
          waterGraphics.moveTo(sx, wallY + lap * 2);
          waterGraphics.lineTo(Math.min(gx1 - 4, sx + 22), wallY + lap * 2);
          waterGraphics.strokePath();
        }
      }

      // 3. Expanding waterline ripples hugging moored Water Taxi & docked launches
      for (let vi = 0; vi < mooredHulls.length; vi += 1) {
        const hull = mooredHulls[vi];
        for (let i = 0; i < 2; i += 1) {
          const p = (tSec * 0.34 + i * 0.5 + vi * 0.21) % 1;
          const alpha = (1 - p) * 0.3;
          waterGraphics.lineStyle(1.8, 0xe0f2fe, alpha);
          waterGraphics.strokeEllipse(
            hull.x,
            hull.y,
            hull.w + p * 26,
            hull.h + p * 12,
          );
        }
      }

      // 4. Three Old Dhaka "খেয়া নৌকা" wooden rowing boats in central bay
      for (let i = 0; i < NOUKA_CONFIGS.length; i += 1) {
        const cfg = NOUKA_CONFIGS[i];
        const sprite = noukaSprites[i];

        const cyclePos =
          (((nowMs + cfg.phaseOffsetMs) % cfg.periodMs) + cfg.periodMs) %
          cfg.periodMs;
        const u = (cyclePos / cfg.periodMs) * Math.PI * 2;
        const waveX = 0.5 - 0.5 * Math.cos(u);
        const goingWest = Math.sin(u) < 0;

        const nx = zone.x + zone.w * (cfg.rxMin + (cfg.rxMax - cfg.rxMin) * waveX);
        const ny =
          zone.y +
          zone.h * (cfg.ryBase + Math.sin(u * 2) * cfg.ryAmp) +
          Math.sin(tSec * 2.6 + i * 1.5) * 1.5;

        const desiredKey = getNoukaKey(cfg.variant, goingWest ? 'west' : 'east');
        if (sprite.texture.key !== desiredKey) {
          sprite.setTexture(desiredKey);
        }
        sprite.setPosition(nx, ny);
        sprite.setRotation(Math.sin(tSec * 2.2 + i * 1.4) * 0.035);
        applyHorizontalZoneCrop(sprite, NOUKA_W, NOUKA_H, zone);

        // Live wooden oar ("বৈঠা") + dip splash ring
        const dirSign = goingWest ? 1 : -1;
        const oarPivotX = nx + dirSign * 12;
        const oarPivotY = ny + 2.5;
        const oarPhase = (nowMs / cfg.oarPeriodMs) * Math.PI * 2 + i * 1.6;
        const sweep = Math.sin(oarPhase);
        const oarTipX = oarPivotX + dirSign * (sweep * 8 - 1.5);
        const oarTipY = oarPivotY + 10 + Math.cos(oarPhase) * 2;

        oarGraphics.lineStyle(2.8, 0x090d16, 0.9);
        oarGraphics.beginPath();
        oarGraphics.moveTo(oarPivotX, oarPivotY);
        oarGraphics.lineTo(oarTipX, oarTipY);
        oarGraphics.strokePath();

        oarGraphics.lineStyle(1.7, 0x78350f, 1);
        oarGraphics.beginPath();
        oarGraphics.moveTo(oarPivotX, oarPivotY);
        oarGraphics.lineTo(oarTipX, oarTipY);
        oarGraphics.strokePath();

        oarGraphics.fillStyle(0x78350f, 1);
        oarGraphics.lineStyle(1.3, 0x090d16, 1);
        oarGraphics.fillCircle(oarTipX, oarTipY, 2.2);
        oarGraphics.strokeCircle(oarTipX, oarTipY, 2.2);

        const dip = (oarPhase / (Math.PI * 2)) % 1;
        if (dip >= 0.05 && dip <= 0.55) {
          const sp = (dip - 0.05) / 0.5;
          waterGraphics.lineStyle(1.4, 0xf0f9ff, (1 - sp) * 0.5);
          waterGraphics.strokeCircle(oarTipX, oarTipY, 2 + sp * 6.5);
        }
      }

      // 5. Passing Buriganga Cargo Barge along far-south edge (34s alternating cycle)
      const bargeCycleIndex = Math.floor(nowMs / BARGE_CYCLE_MS);
      const bargeElapsed =
        ((nowMs % BARGE_CYCLE_MS) + BARGE_CYCLE_MS) % BARGE_CYCLE_MS;
      const bargeProgress = bargeElapsed / BARGE_CYCLE_MS;
      const bargeGoingWest = bargeCycleIndex % 2 === 1;
      const desiredBargeKey = bargeGoingWest ? BARGE_WEST_KEY : BARGE_EAST_KEY;
      if (bargeSprite.texture.key !== desiredBargeKey) {
        bargeSprite.setTexture(desiredBargeKey);
      }

      const startRx = bargeGoingWest ? 1.05 : -0.05;
      const endRx = bargeGoingWest ? -0.05 : 1.05;
      const bx = zone.x + zone.w * (startRx + (endRx - startRx) * bargeProgress);
      const by = zone.y + zone.h * 0.968 + Math.sin(tSec * 2.4) * 1.4;
      const nearZoneEdge = bx < zoneLeft + BARGE_W || bx > zoneRight - BARGE_W;

      bargeSprite.setPosition(bx, by);
      bargeSprite.setRotation(nearZoneEdge ? 0 : Math.sin(tSec * 1.9) * 0.02);
      applyHorizontalZoneCrop(bargeSprite, BARGE_W, BARGE_H, zone);

      // Soft white V-wake behind barge stern (clipped to zone edges)
      const wakeDir = bargeGoingWest ? 1 : -1;
      const sternX = bx + wakeDir * 44;
      const wakeLen = 78;
      for (let s = 0; s < 4; s += 1) {
        const f0 = s / 4;
        const f1 = (s + 1) / 4;
        const x0 = sternX + wakeDir * (f0 * wakeLen);
        const x1 = sternX + wakeDir * (f1 * wakeLen);
        const sp0 = 5 + f0 * 12;
        const sp1 = 5 + f1 * 12;
        const alpha = (1 - f0) * 0.44;
        waterGraphics.lineStyle(2.4 - f0 * 1, 0xf0f9ff, alpha);
        strokeZoneClipped(x0, by - sp0, x1, by - sp1);
        strokeZoneClipped(x0, by + sp0, x1, by + sp1);
      }

      if (
        localPlayerZoneId === 'sadarghat' &&
        bargeCycleIndex !== lastHornCycle &&
        bargeProgress >= 0.06 &&
        bargeProgress <= 0.28
      ) {
        lastHornCycle = bargeCycleIndex;
        playLaunchHorn();
      }

      // 6. Living docked launch funnel smoke & navigation beacons (Depth 18)
      if (!isBlackout) {
        smokeAccumMs += deltaMs;
        if (smokeAccumMs >= SMOKE_SPAWN_INTERVAL_MS) {
          smokeAccumMs -= SMOKE_SPAWN_INTERVAL_MS;
          smokePuffs.push({
            x: funnelPos.x + (Math.random() - 0.5) * 4,
            y: funnelPos.y,
            vx: 6 + Math.random() * 5,
            vy: -14 - Math.random() * 6,
            ageMs: 0,
          });
        }

        // Captain-bridge amber blinkers
        const bridgePulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(tSec * 3.1));
        for (const bp of bridgeBeacons) {
          launchDetailsGraphics.fillStyle(0xfacc15, bridgePulse * 0.35);
          launchDetailsGraphics.fillCircle(bp.x, bp.y, 7);
          launchDetailsGraphics.fillStyle(0xfef08a, bridgePulse * 0.9);
          launchDetailsGraphics.fillCircle(bp.x, bp.y, 2.6);
        }

        // Bow/stern red & green port/starboard indicator dots
        const navBlink = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(tSec * 2.4 + 1.1));
        for (const nb of bowBeacons) {
          launchDetailsGraphics.fillStyle(nb.color, navBlink * 0.32);
          launchDetailsGraphics.fillCircle(nb.x, nb.y, 5.5);
          launchDetailsGraphics.fillStyle(nb.color, navBlink * 0.92);
          launchDetailsGraphics.fillCircle(nb.x, nb.y, 2.2);
        }
      }

      for (let i = smokePuffs.length - 1; i >= 0; i -= 1) {
        const p = smokePuffs[i];
        p.ageMs += deltaMs;
        if (p.ageMs >= SMOKE_LIFE_MS) {
          smokePuffs.splice(i, 1);
          continue;
        }
        p.x += p.vx * dtSec;
        p.y += p.vy * dtSec;
        const frac = p.ageMs / SMOKE_LIFE_MS;
        const r = 4 + frac * 8;
        const a = (1 - frac) * (isBlackout ? 0.1 : 0.28);
        launchDetailsGraphics.fillStyle(0xd6d3d1, a);
        launchDetailsGraphics.fillCircle(p.x, p.y, r);
      }
    },

    destroy() {
      smokePuffs.length = 0;
      waterGraphics.destroy();
      oarGraphics.destroy();
      launchDetailsGraphics.destroy();
      for (const sprite of noukaSprites) {
        sprite.destroy();
      }
      bargeSprite.destroy();
    },
  };
}
