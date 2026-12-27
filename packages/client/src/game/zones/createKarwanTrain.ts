import type { ZoneId, ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';
import { playRailwayPass } from '../../utils/soundboard';

const BR_SOUTH_KEY = 'br_train_vertical';
const BR_NORTH_KEY = 'br_train_vertical_north';
const BR_SHADOW_KEY = 'br_train_shadow';

const CYCLE_MS = 30_000;
const PASS_MS = 6_800;
const SHADOW_OFFSET_X = 12;
const SHADOW_OFFSET_Y = 8;
const UNIT_COUNT = 5; // 1 Diesel Locomotive + 4 Intercity Coaches
const BEAM_MARGIN = 16;
const EXHAUST_INTERVAL_MS = 220;

export interface KarwanTrainController {
  update: (nowMs: number, localPlayerZoneId: ZoneId | null) => void;
  destroy: () => void;
}

function drawBrTrain(
  g: Phaser.GameObjects.Graphics,
  trainW: number,
  trainH: number,
  heading: 'south' | 'north',
): void {
  const isSouth = heading === 'south';
  const bodyX = 3;
  const bodyW = trainW - 6;
  const couplerGap = 6;
  const padTop = isSouth ? 4 : BEAM_MARGIN;
  const padBottom = isSouth ? BEAM_MARGIN : 4;
  const usableH = trainH - padTop - padBottom;
  const totalGaps = couplerGap * (UNIT_COUNT - 1);
  const unitH = (usableH - totalGaps) / UNIT_COUNT;

  // Draw dark gangway connectors between cars
  for (let i = 0; i < UNIT_COUNT - 1; i += 1) {
    const cy = padTop + (i + 1) * unitH + i * couplerGap;
    g.fillStyle(0x0f172a, 1);
    g.fillRect(bodyX + 10, cy - 1, bodyW - 20, couplerGap + 2);
    g.fillStyle(0x334155, 1);
    g.fillRect(bodyX + 14, cy + 1, bodyW - 28, couplerGap - 2);
  }

  for (let i = 0; i < UNIT_COUNT; i += 1) {
    const y = padTop + i * (unitH + couplerGap);
    const isLoco = isSouth ? i === UNIT_COUNT - 1 : i === 0;
    const isTailCoach = isSouth ? i === 0 : i === UNIT_COUNT - 1;

    if (isLoco) {
      // Soft translucent headlight beam ahead of leading locomotive nose
      g.fillStyle(0xfef08a, 0.24);
      if (isSouth) {
        g.fillTriangle(
          bodyX + 10,
          y + unitH - 2,
          bodyX + bodyW - 10,
          y + unitH - 2,
          bodyX + bodyW / 2,
          y + unitH + BEAM_MARGIN - 2,
        );
        g.fillRect(bodyX + 8, y + unitH - 2, bodyW - 16, BEAM_MARGIN - 4);
      } else {
        g.fillTriangle(
          bodyX + 10,
          y + 2,
          bodyX + bodyW - 10,
          y + 2,
          bodyX + bodyW / 2,
          y - BEAM_MARGIN + 2,
        );
        g.fillRect(bodyX + 8, y - BEAM_MARGIN + 4, bodyW - 16, BEAM_MARGIN - 4);
      }

      // Iconic BR deep navy-blue diesel locomotive body
      g.fillStyle(0x1d4ed8, 1);
      g.lineStyle(2.5, 0x090d16, 1);
      g.fillRoundedRect(bodyX, y, bodyW, unitH, 10);
      g.strokeRoundedRect(bodyX, y, bodyW, unitH, 10);

      // Warning-yellow chevron stripes on leading nose
      g.fillStyle(0xfacc15, 1);
      const noseBandY = isSouth ? y + unitH - 24 : y + 4;
      g.fillRoundedRect(bodyX + 2, noseBandY, bodyW - 4, 20, 6);
      g.fillStyle(0x090d16, 0.85);
      for (let s = 0; s < 3; s += 1) {
        const sx = bodyX + 9 + s * 14;
        g.fillRect(sx, noseBandY + 4, 6, 12);
      }

      // Recessed cab windshield
      const glassY = isSouth ? y + unitH - 42 : y + 26;
      g.fillStyle(0x0f172a, 1);
      g.lineStyle(2, 0x090d16, 1);
      g.fillRoundedRect(bodyX + 8, glassY, bodyW - 16, 14, 4);
      g.strokeRoundedRect(bodyX + 8, glassY, bodyW - 16, 14, 4);
      g.fillStyle(0x38bdf8, 0.65);
      g.fillRect(bodyX + 12, glassY + 3, bodyW - 28, 4);

      // Dark circular rooftop exhaust fan grilles
      const grille1Y = isSouth ? y + 24 : y + unitH - 24;
      const grille2Y = isSouth ? y + 52 : y + unitH - 52;
      for (const gy of [grille1Y, grille2Y]) {
        g.fillStyle(0x1e293b, 1);
        g.lineStyle(2, 0x090d16, 1);
        g.fillCircle(bodyX + bodyW / 2, gy, 11);
        g.strokeCircle(bodyX + bodyW / 2, gy, 11);
        g.fillStyle(0x475569, 1);
        g.fillCircle(bodyX + bodyW / 2, gy, 5);
      }

      // Warm yellow headlight lenses
      const hlY = isSouth ? y + unitH - 3 : y + 3;
      g.fillStyle(0xfacc15, 0.6);
      g.fillCircle(bodyX + 14, hlY, 5.5);
      g.fillCircle(bodyX + bodyW - 14, hlY, 5.5);
      g.fillStyle(0xfef08a, 1);
      g.fillCircle(bodyX + 14, hlY, 3.2);
      g.fillCircle(bodyX + bodyW - 14, hlY, 3.2);
    } else {
      // Classic Bangladesh Railway bottle-green & red passenger coach
      g.fillStyle(0x15803d, 1);
      g.lineStyle(2.5, 0x090d16, 1);
      g.fillRoundedRect(bodyX, y, bodyW, unitH, isTailCoach ? 8 : 4);
      g.strokeRoundedRect(bodyX, y, bodyW, unitH, isTailCoach ? 8 : 4);

      // Red longitudinal side trim + crisp white stripe accents
      g.fillStyle(0xdc2626, 1);
      g.fillRect(bodyX + 3, y + 6, 6, unitH - 12);
      g.fillRect(bodyX + bodyW - 9, y + 6, 6, unitH - 12);
      g.fillStyle(0xf8fafc, 0.92);
      g.fillRect(bodyX + 9.5, y + 6, 2.2, unitH - 12);
      g.fillRect(bodyX + bodyW - 11.7, y + 6, 2.2, unitH - 12);

      // Lighter roof panel
      g.fillStyle(0x16a34a, 0.85);
      g.fillRoundedRect(bodyX + 14, y + 6, bodyW - 28, unitH - 12, 3);

      // Rooftop water-tank / AC vent pods
      const podW = Math.max(14, bodyW - 30);
      const podH = Math.max(14, Math.round(unitH * 0.2));
      const podX = bodyX + (bodyW - podW) / 2;
      for (const frac of [0.22, 0.62]) {
        const py = y + Math.round(unitH * frac);
        g.fillStyle(0xe2e8f0, 1);
        g.lineStyle(1.5, 0x090d16, 0.8);
        g.fillRoundedRect(podX, py, podW, podH, 3);
        g.strokeRoundedRect(podX, py, podW, podH, 3);
        g.fillStyle(0x64748b, 0.75);
        g.fillRect(podX + 3, py + Math.round(podH * 0.35), podW - 6, 2);
        g.fillRect(podX + 3, py + Math.round(podH * 0.68), podW - 6, 2);
      }

      // Red taillights on rear end of final coach
      if (isTailCoach) {
        const tlY = isSouth ? y + 3 : y + unitH - 3;
        g.fillStyle(0xef4444, 1);
        g.fillCircle(bodyX + 14, tlY, 3.2);
        g.fillCircle(bodyX + bodyW - 14, tlY, 3.2);
      }
    }
  }
}

function ensureBrTrainTextures(
  scene: Phaser.Scene,
  trainW: number,
  trainH: number,
): void {
  if (!scene.textures.exists(BR_SOUTH_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    drawBrTrain(g, trainW, trainH, 'south');
    g.generateTexture(BR_SOUTH_KEY, trainW, trainH);
    g.destroy();
  }
  if (!scene.textures.exists(BR_NORTH_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    drawBrTrain(g, trainW, trainH, 'north');
    g.generateTexture(BR_NORTH_KEY, trainW, trainH);
    g.destroy();
  }
  if (!scene.textures.exists(BR_SHADOW_KEY)) {
    const sg = scene.make.graphics({ x: 0, y: 0 }, false);
    sg.fillStyle(0x090d16, 0.26);
    sg.fillRoundedRect(4, 10, trainW - 8, trainH - 20, 10);
    sg.generateTexture(BR_SHADOW_KEY, trainW, trainH);
    sg.destroy();
  }
}

/**
 * Self-contained looping animation controller for the Bangladesh Railway diesel
 * train on Karwan Bazar's eastern track. Uses separate south/north textures with
 * `flipY = false` so Phaser 4 `setCrop` clips identically in WebGL and Canvas.
 */
export function createKarwanTrainController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): KarwanTrainController {
  const trainW = Math.max(44, Math.round(zone.w * 0.084));
  const trainH = Math.max(480, Math.round(zone.h * 0.88));
  const trackX = zone.x + zone.w * 0.885;

  ensureBrTrainTextures(scene, trainW, trainH);

  const trainShadow = scene.add
    .image(0, 0, BR_SHADOW_KEY)
    .setOrigin(0.5, 0.5)
    .setDepth(4)
    .setVisible(false);

  const trainSprite = scene.add
    .image(0, 0, BR_SOUTH_KEY)
    .setOrigin(0.5, 0.5)
    .setDepth(15)
    .setVisible(false);

  let lastAudioCycle = -1;
  let lastExhaustAt = 0;

  const applyVerticalZoneCrop = (
    img: Phaser.GameObjects.Image,
    centerY: number,
  ) => {
    const top = centerY - trainH / 2;
    const bottom = centerY + trainH / 2;
    const visTop = Math.max(zone.y, top);
    const visBottom = Math.min(zone.y + zone.h, bottom);
    const visH = visBottom - visTop;

    if (visH <= 1) {
      img.setVisible(false);
      return;
    }

    img.setVisible(true);
    img.setCrop(0, visTop - top, trainW, visH);
  };

  const spawnExhaustPuff = (x: number, y: number, driftDir: number) => {
    const puff = scene.add.graphics();
    puff.setPosition(x, y);
    puff.setDepth(16);
    puff.fillStyle(0xe2e8f0, 0.58);
    puff.fillCircle(0, 0, 7 + Math.random() * 4);
    scene.tweens.add({
      targets: puff,
      x: x + (Math.random() - 0.5) * 14,
      y: y + driftDir * (16 + Math.random() * 14),
      scale: 2.0,
      alpha: 0,
      duration: 650,
      ease: 'Quad.easeOut',
      onComplete: () => puff.destroy(),
    });
  };

  return {
    update(nowMs, localPlayerZoneId) {
      const cycleIndex = Math.floor(nowMs / CYCLE_MS);
      const elapsed = ((nowMs % CYCLE_MS) + CYCLE_MS) % CYCLE_MS;

      if (elapsed > PASS_MS) {
        trainSprite.setVisible(false);
        trainShadow.setVisible(false);
        return;
      }

      const isNorthbound = cycleIndex % 2 === 1;
      const desiredKey = isNorthbound ? BR_NORTH_KEY : BR_SOUTH_KEY;
      if (trainSprite.texture.key !== desiredKey) {
        trainSprite.setTexture(desiredKey);
      }

      const t = elapsed / PASS_MS;
      const topOutsideY = zone.y - trainH / 2;
      const bottomOutsideY = zone.y + zone.h + trainH / 2;
      const centerY = isNorthbound
        ? bottomOutsideY - t * (bottomOutsideY - topOutsideY)
        : topOutsideY + t * (bottomOutsideY - topOutsideY);

      trainSprite.setPosition(trackX, centerY);
      applyVerticalZoneCrop(trainSprite, centerY);

      const shadowY = centerY + SHADOW_OFFSET_Y;
      trainShadow.setPosition(trackX + SHADOW_OFFSET_X, shadowY);
      applyVerticalZoneCrop(trainShadow, shadowY);

      // Locomotive exhaust grille puffs (auto-destroyed after 650ms)
      const exhaustWorldY = isNorthbound
        ? centerY - trainH * 0.36
        : centerY + trainH * 0.36;
      if (
        exhaustWorldY >= zone.y + 8 &&
        exhaustWorldY <= zone.y + zone.h - 8 &&
        nowMs - lastExhaustAt >= EXHAUST_INTERVAL_MS
      ) {
        lastExhaustAt = nowMs;
        spawnExhaustPuff(trackX, exhaustWorldY, isNorthbound ? 1 : -1);
      }

      if (
        localPlayerZoneId === 'karwan_bazar' &&
        cycleIndex !== lastAudioCycle &&
        elapsed < 1500
      ) {
        lastAudioCycle = cycleIndex;
        playRailwayPass();
      }
    },

    destroy() {
      trainSprite.destroy();
      trainShadow.destroy();
    },
  };
}
