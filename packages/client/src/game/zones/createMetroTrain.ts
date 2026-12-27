import type { ZoneId, ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';
import { playMetroWhoosh } from '../../utils/soundboard';

const TRAIN_SOUTH_KEY = 'mrt6_train_vertical';
const TRAIN_NORTH_KEY = 'mrt6_train_vertical_north';
const SHADOW_TEX_KEY = 'mrt6_train_shadow';

const CYCLE_MS = 22_000;
const PASS_MS = 4_800;
const SHADOW_OFFSET_X = 18;
const SHADOW_OFFSET_Y = 10;
const COACH_COUNT = 6;

export interface ShahbaghMetroController {
  update: (
    nowMs: number,
    overheadAlpha: number,
    localPlayerZoneId: ZoneId | null,
  ) => void;
  destroy: () => void;
}

function drawMetroCoaches(
  g: Phaser.GameObjects.Graphics,
  trainW: number,
  trainH: number,
  heading: 'south' | 'north',
): void {
  const isSouth = heading === 'south';
  const couplerGap = 5;
  const totalGaps = couplerGap * (COACH_COUNT - 1);
  const coachH = (trainH - totalGaps - 4) / COACH_COUNT;
  const bodyX = 2;
  const bodyW = trainW - 4;

  // Dark accordion couplers connecting adjacent coaches
  for (let i = 0; i < COACH_COUNT - 1; i += 1) {
    const cy = 2 + (i + 1) * coachH + i * couplerGap;
    g.fillStyle(0x0f172a, 1);
    g.fillRect(bodyX + 6, cy - 1, bodyW - 12, couplerGap + 2);
    g.fillStyle(0x334155, 1);
    g.fillRect(bodyX + 10, cy + 1, bodyW - 20, couplerGap - 2);
  }

  for (let i = 0; i < COACH_COUNT; i += 1) {
    const y = 2 + i * (coachH + couplerGap);
    const isFront = isSouth ? i === COACH_COUNT - 1 : i === 0;
    const isTail = isSouth ? i === 0 : i === COACH_COUNT - 1;
    const radius = isFront || isTail ? 11 : 4;

    g.fillStyle(0xe2e8f0, 1);
    g.lineStyle(2.5, 0x090d16, 1);
    g.fillRoundedRect(bodyX, y, bodyW, coachH, radius);
    g.strokeRoundedRect(bodyX, y, bodyW, coachH, radius);

    g.fillStyle(0xf8fafc, 0.92);
    g.fillRoundedRect(bodyX + 8, y + 4, bodyW - 16, coachH - 8, 4);

    g.fillStyle(0x006747, 1);
    g.fillRect(bodyX + 2.5, y + 6, 3.2, coachH - 12);
    g.fillRect(bodyX + bodyW - 5.7, y + 6, 3.2, coachH - 12);
    g.fillStyle(0xef4444, 1);
    g.fillRect(bodyX + 6.2, y + 8, 2, coachH - 16);
    g.fillRect(bodyX + bodyW - 8.2, y + 8, 2, coachH - 16);

    const podW = Math.max(12, bodyW - 24);
    const podH = Math.max(10, Math.round(coachH * 0.2));
    const podX = bodyX + (bodyW - podW) / 2;
    for (const py of [y + Math.round(coachH * 0.2), y + Math.round(coachH * 0.6)]) {
      g.fillStyle(0xcbd5e1, 1);
      g.lineStyle(1.5, 0x090d16, 0.85);
      g.fillRoundedRect(podX, py, podW, podH, 3);
      g.strokeRoundedRect(podX, py, podW, podH, 3);
      g.fillStyle(0x475569, 0.75);
      g.fillRect(podX + 3, py + Math.round(podH * 0.3), podW - 6, 2);
      g.fillRect(podX + 3, py + Math.round(podH * 0.65), podW - 6, 2);
    }

    if (isTail) {
      const glassY = isSouth ? y + 3 : y + coachH - 13;
      const tlY = isSouth ? y + 2.5 : y + coachH - 2.5;
      g.fillStyle(0x0f172a, 1);
      g.fillRoundedRect(bodyX + 7, glassY, bodyW - 14, 10, 4);
      g.fillStyle(0x38bdf8, 0.6);
      g.fillRect(bodyX + 10, glassY + 2, bodyW - 24, 3);
      g.fillStyle(0xef4444, 1);
      g.fillCircle(bodyX + 10, tlY, 2.8);
      g.fillCircle(bodyX + bodyW - 10, tlY, 2.8);
    }

    if (isFront) {
      const glassY = isSouth ? y + coachH - 13 : y + 3;
      const hlY = isSouth ? y + coachH - 2 : y + 2;
      g.fillStyle(0x0f172a, 1);
      g.fillRoundedRect(bodyX + 7, glassY, bodyW - 14, 10, 4);
      g.fillStyle(0x38bdf8, 0.65);
      g.fillRect(bodyX + 10, glassY + 2, bodyW - 24, 3);
      g.fillStyle(0xfacc15, 0.5);
      g.fillCircle(bodyX + 10, hlY, 5.2);
      g.fillCircle(bodyX + bodyW - 10, hlY, 5.2);
      g.fillStyle(0xfef08a, 1);
      g.fillCircle(bodyX + 10, hlY, 3);
      g.fillCircle(bodyX + bodyW - 10, hlY, 3);
    }
  }
}

function ensureMetroTextures(
  scene: Phaser.Scene,
  trainW: number,
  trainH: number,
): void {
  if (!scene.textures.exists(TRAIN_SOUTH_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    drawMetroCoaches(g, trainW, trainH, 'south');
    g.generateTexture(TRAIN_SOUTH_KEY, trainW, trainH);
    g.destroy();
  }
  if (!scene.textures.exists(TRAIN_NORTH_KEY)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    drawMetroCoaches(g, trainW, trainH, 'north');
    g.generateTexture(TRAIN_NORTH_KEY, trainW, trainH);
    g.destroy();
  }
  if (!scene.textures.exists(SHADOW_TEX_KEY)) {
    const sg = scene.make.graphics({ x: 0, y: 0 }, false);
    sg.fillStyle(0x090d16, 0.28);
    sg.fillRoundedRect(2, 2, trainW - 4, trainH - 4, 10);
    sg.generateTexture(SHADOW_TEX_KEY, trainW, trainH);
    sg.destroy();
  }
}

/**
 * Self-contained looping animation controller for the Dhaka MRT-6 metro train
 * running along Shahbagh's twin viaduct rails using separate south/north
 * textures so Phaser 4 `setCrop` clips identically in WebGL and Canvas.
 */
export function createShahbaghMetroController(
  scene: Phaser.Scene,
  zone: ZoneRect,
): ShahbaghMetroController {
  const trainW = Math.max(36, Math.round(zone.w * 0.062));
  const trainH = Math.max(360, Math.round(zone.h * 0.72));

  ensureMetroTextures(scene, trainW, trainH);

  const trainShadow = scene.add
    .image(0, 0, SHADOW_TEX_KEY)
    .setOrigin(0.5, 0.5)
    .setDepth(4)
    .setVisible(false);

  const trainSprite = scene.add
    .image(0, 0, TRAIN_SOUTH_KEY)
    .setOrigin(0.5, 0.5)
    .setDepth(31)
    .setVisible(false);

  let lastAudioCycle = -1;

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

  return {
    update(nowMs, overheadAlpha, localPlayerZoneId) {
      const cycleIndex = Math.floor(nowMs / CYCLE_MS);
      const elapsed = ((nowMs % CYCLE_MS) + CYCLE_MS) % CYCLE_MS;

      if (elapsed > PASS_MS) {
        trainSprite.setVisible(false);
        trainShadow.setVisible(false);
        return;
      }

      const isNorthbound = cycleIndex % 2 === 1;
      const desiredKey = isNorthbound ? TRAIN_NORTH_KEY : TRAIN_SOUTH_KEY;
      if (trainSprite.texture.key !== desiredKey) {
        trainSprite.setTexture(desiredKey);
      }

      const trackX = isNorthbound
        ? zone.x + zone.w * 0.535
        : zone.x + zone.w * 0.465;

      const t = elapsed / PASS_MS;
      const paced = 0.85 * t + 0.15 * (t * t * (3 - 2 * t));
      const topOutsideY = zone.y - trainH / 2;
      const bottomOutsideY = zone.y + zone.h + trainH / 2;
      const centerY = isNorthbound
        ? bottomOutsideY - paced * (bottomOutsideY - topOutsideY)
        : topOutsideY + paced * (bottomOutsideY - topOutsideY);

      trainSprite.setPosition(trackX, centerY);
      applyVerticalZoneCrop(trainSprite, centerY);

      const shadowY = centerY + SHADOW_OFFSET_Y;
      trainShadow.setPosition(trackX + SHADOW_OFFSET_X, shadowY);
      applyVerticalZoneCrop(trainShadow, shadowY);

      const syncedAlpha = Math.max(0.38, Math.min(1, overheadAlpha));
      trainSprite.setAlpha(syncedAlpha);
      trainShadow.setAlpha(syncedAlpha * 0.85);

      if (
        localPlayerZoneId === 'shahbagh' &&
        cycleIndex !== lastAudioCycle &&
        elapsed < 1500
      ) {
        lastAudioCycle = cycleIndex;
        playMetroWhoosh();
      }
    },

    destroy() {
      trainSprite.destroy();
      trainShadow.destroy();
    },
  };
}
