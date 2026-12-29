import {
  PUBLIC_TOILETS,
  TRANSIT_NETWORK_META,
  TRANSIT_STATIONS,
  type TransitArrivalPayload,
} from '@apa-ashche/shared';
import Phaser from 'phaser';
import { playTransitChime } from '../utils/soundboard';
import type { BoundsRect } from './drawConnectorsAndBackdrop';
import { ZONE_ART_CONFIG, hasLoadedZoneTexture } from './zones/zoneArtConfig';

interface ToiletVisual {
  id: string;
  badgeX: number;
  badgeY: number;
  bounds: BoundsRect;
  badgeBg: Phaser.GameObjects.Graphics;
  badgeText: Phaser.GameObjects.Text;
  wasOccupied: boolean | null;
}

export interface TransitAndToiletController {
  update: (
    time: number,
    occupiedToiletIds: ReadonlySet<string>,
    isRectInView: (rect: BoundsRect) => boolean,
  ) => void;
  spawnArrivalRipple: (
    arrival: TransitArrivalPayload,
    camCenterX: number,
    camCenterY: number,
  ) => void;
  destroy: () => void;
}

export function createTransitAndToiletController(
  scene: Phaser.Scene,
  failedZoneAssets: ReadonlySet<string> = new Set(),
): TransitAndToiletController {
  const staticObjects: Phaser.GameObjects.GameObject[] = [];
  const toiletVisuals: ToiletVisual[] = [];
  const stationRings: Array<{
    x: number;
    y: number;
    color: number;
    bounds: BoundsRect;
    ring: Phaser.GameObjects.Graphics;
  }> = [];

  const hasSmuctBg = hasLoadedZoneTexture(
    scene,
    ZONE_ART_CONFIG.smuct_campus.bgKey,
    failedZoneAssets,
  );
  const hasRooppurBg = hasLoadedZoneTexture(
    scene,
    ZONE_ART_CONFIG.rooppur_atomic.bgKey,
    failedZoneAssets,
  );
  const hasHsiaBg = hasLoadedZoneTexture(
    scene,
    ZONE_ART_CONFIG.hsia_airport.bgKey,
    failedZoneAssets,
  );
  const hasGulshanBg = hasLoadedZoneTexture(
    scene,
    ZONE_ART_CONFIG.gulshan_circle.bgKey,
    failedZoneAssets,
  );
  const hasHatirjheelBg = hasLoadedZoneTexture(
    scene,
    ZONE_ART_CONFIG.hatirjheel.bgKey,
    failedZoneAssets,
  );
  const hasSadarghatBg = hasLoadedZoneTexture(
    scene,
    ZONE_ART_CONFIG.sadarghat.bgKey,
    failedZoneAssets,
  );
  const hasHighCourtBg = hasLoadedZoneTexture(
    scene,
    ZONE_ART_CONFIG.high_court.bgKey,
    failedZoneAssets,
  );
  const hasDescoBg = hasLoadedZoneTexture(
    scene,
    ZONE_ART_CONFIG.desco_hq.bgKey,
    failedZoneAssets,
  );
  const hasMilonBg = hasLoadedZoneTexture(
    scene,
    ZONE_ART_CONFIG.khilkhet_lake_city.bgKey,
    failedZoneAssets,
  );
  const hasTongiBg = hasLoadedZoneTexture(
    scene,
    ZONE_ART_CONFIG.tongi_mazar_bosti.bgKey,
    failedZoneAssets,
  );

  // 1. Render all 11 Fast Transit Station kiosks
  for (const st of TRANSIT_STATIONS) {
    const meta = TRANSIT_NETWORK_META[st.network];
    const colorInt = Phaser.Display.Color.HexStringToColor(meta.color).color;
    const bgInt = Phaser.Display.Color.HexStringToColor(meta.bgHex).color;

    const ring = scene.add.graphics();
    ring.setDepth(4.2);
    staticObjects.push(ring);
    stationRings.push({
      x: st.x,
      y: st.y,
      color: colorInt,
      bounds: { x: st.x - 80, y: st.y - 80, w: 160, h: 160 },
      ring,
    });

    // Skip opaque kiosk box on illustrated zones (keep pulsing floor ring)
    if (
      (st.id === 'transit_mrt_smuct' && hasSmuctBg) ||
      (st.id === 'transit_shuttle_rooppur' && hasRooppurBg) ||
      (st.id === 'transit_mrt_airport' && hasHsiaBg) ||
      (st.id === 'transit_mrt_highcourt' && hasHighCourtBg) ||
      (st.id === 'transit_shuttle_desco' && hasDescoBg) ||
      (st.id === 'transit_water_khilkhet' && hasMilonBg) ||
      (st.id === 'transit_shuttle_gulshan' && hasGulshanBg) ||
      (st.id === 'transit_water_hatirjheel' && hasHatirjheelBg) ||
      (st.id === 'transit_water_sadarghat' && hasSadarghatBg)
    ) {
      continue;
    }

    const g = scene.add.graphics();
    g.setDepth(4.5);
    g.fillStyle(0x090d16, 0.28);
    g.fillRoundedRect(st.x - 32, st.y - 20, 68, 48, 12);
    g.fillStyle(bgInt, 1);
    g.lineStyle(3.5, 0x090d16, 1);
    g.fillRoundedRect(st.x - 34, st.y - 24, 68, 48, 12);
    g.strokeRoundedRect(st.x - 34, st.y - 24, 68, 48, 12);
    g.fillStyle(colorInt, 1);
    g.fillRoundedRect(st.x - 28, st.y - 18, 56, 18, 6);
    staticObjects.push(g);

    const iconTag =
      st.network === 'mrt6' ? 'MRT-6' : st.network === 'water_taxi' ? 'BOAT' : 'SHUTTLE';
    const tag = scene.add
      .text(st.x, st.y - 9, iconTag, {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#090d16',
      })
      .setOrigin(0.5)
      .setDepth(4.8);
    const lbl = scene.add
      .text(st.x, st.y + 34, st.bnLabel, {
        fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: meta.bgHex,
        padding: { x: 5, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(4.8);
    staticObjects.push(tag, lbl);
  }

  // 2. Render all 5 `সুলভ শৌচাগার` Public Toilet street booths
  for (const t of PUBLIC_TOILETS) {
    const isHatirjheelBooth = t.id === 'toilet_hatirjheel' && hasHatirjheelBg;
    const isSadarghatBooth = t.id === 'toilet_sadarghat' && hasSadarghatBg;
    const isTongiBooth = t.id === 'toilet_tongi' && hasTongiBg;
    const useIllustratedBooth = isHatirjheelBooth || isSadarghatBooth || isTongiBooth;
    const badgeX = isHatirjheelBooth ? t.x - 52 : t.x;
    const badgeY = isHatirjheelBooth
      ? t.y + 34
      : isSadarghatBooth
        ? t.y - 18
        : isTongiBooth
          ? t.y - 10
          : t.y + 39;

    if (!useIllustratedBooth) {
      const g = scene.add.graphics();
      g.setDepth(6.2);
      // Drop shadow
      g.fillStyle(0x090d16, 0.28);
      g.fillRoundedRect(t.x - 28, t.y - 22, 60, 56, 10);
      // Cyan-and-white street booth body
      g.fillStyle(0xf8fafc, 1);
      g.lineStyle(3.5, 0x090d16, 1);
      g.fillRoundedRect(t.x - 30, t.y - 28, 60, 56, 10);
      g.strokeRoundedRect(t.x - 30, t.y - 28, 60, 56, 10);
      // Cyan roof stripe
      g.fillStyle(0x06b6d4, 1);
      g.fillRoundedRect(t.x - 30, t.y - 28, 60, 18, { tl: 10, tr: 10, bl: 0, br: 0 });
      g.strokeRoundedRect(t.x - 30, t.y - 28, 60, 18, { tl: 10, tr: 10, bl: 0, br: 0 });
      // Door frame
      g.fillStyle(0x0e7490, 1);
      g.fillRoundedRect(t.x - 14, t.y - 6, 28, 34, 4);
      g.strokeRoundedRect(t.x - 14, t.y - 6, 28, 34, 4);
      staticObjects.push(g);

      const wcText = scene.add
        .text(t.x, t.y - 19, 'WC', {
          fontFamily: 'Space Mono, monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#090d16',
        })
        .setOrigin(0.5)
        .setDepth(6.4);

      const titleText = scene.add
        .text(t.x, t.y - 42, 'সুলভ শৌচাগার', {
          fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#ecfeff',
          backgroundColor: '#0e7490',
          padding: { x: 5, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(6.5);
      staticObjects.push(wcText, titleText);
    }

    const badgeBg = scene.add.graphics();
    badgeBg.setDepth(6.5);
    const badgeText = scene.add
      .text(badgeX, badgeY, 'খালি', {
        fontFamily: '"Hind Siliguri", Space Mono, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#052e16',
      })
      .setOrigin(0.5)
      .setDepth(6.6);

    staticObjects.push(badgeBg, badgeText);
    toiletVisuals.push({
      id: t.id,
      badgeX,
      badgeY,
      bounds: { x: t.x - 110, y: t.y - 80, w: 190, h: 160 },
      badgeBg,
      badgeText,
      wasOccupied: null,
    });
  }

  return {
    update(time, occupiedToiletIds, isRectInView) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 0.005);
      for (const sr of stationRings) {
        if (!isRectInView(sr.bounds)) {
          continue;
        }
        sr.ring.clear();
        sr.ring.lineStyle(3, sr.color, 0.25 + pulse * 0.35);
        sr.ring.strokeCircle(sr.x, sr.y, 44 + pulse * 10);
      }

      for (const tv of toiletVisuals) {
        if (!isRectInView(tv.bounds)) {
          continue;
        }
        const occupied = occupiedToiletIds.has(tv.id);
        if (tv.wasOccupied === occupied) {
          continue;
        }
        tv.wasOccupied = occupied;
        tv.badgeBg.clear();
        tv.badgeBg.fillStyle(occupied ? 0xef4444 : 0x4ade80, 1);
        tv.badgeBg.lineStyle(2.5, 0x090d16, 1);
        tv.badgeBg.fillRoundedRect(tv.badgeX - 28, tv.badgeY - 10, 56, 20, 6);
        tv.badgeBg.strokeRoundedRect(tv.badgeX - 28, tv.badgeY - 10, 56, 20, 6);
        tv.badgeText.setText(occupied ? 'ব্যস্ত' : 'খালি');
        tv.badgeText.setColor(occupied ? '#ffffff' : '#052e16');
      }
    },

    spawnArrivalRipple(arrival, camCenterX, camCenterY) {
      const meta = TRANSIT_NETWORK_META[arrival.network];
      const netColor = Phaser.Display.Color.HexStringToColor(meta.color).color;
      const dist = Math.hypot(arrival.x - camCenterX, arrival.y - camCenterY);
      if (dist <= 950) {
        playTransitChime(arrival.network);
      }

      for (let i = 0; i < 2; i += 1) {
        const ring = scene.add.graphics();
        ring.setPosition(arrival.x, arrival.y);
        ring.setDepth(19.2);
        ring.lineStyle(i === 0 ? 6 : 4, netColor, 0.95);
        ring.strokeCircle(0, 0, 26);
        scene.tweens.add({
          targets: ring,
          scale: i === 0 ? 3.2 : 2.1,
          alpha: 0,
          duration: i === 0 ? 750 : 520,
          delay: i * 110,
          ease: 'Cubic.easeOut',
          onComplete: () => ring.destroy(),
        });
      }
    },

    destroy() {
      for (const obj of staticObjects) {
        obj.destroy();
      }
    },
  };
}
