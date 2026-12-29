import { ZONE_RECTS, type ZoneId } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface ZoneArtAsset {
  zoneId: ZoneId;
  bgKey: string;
  bgUrl: string;
  overheadKey: string;
  overheadUrl: string;
}

const ZONE_IDS: readonly ZoneId[] = ZONE_RECTS.map((z) => z.id);

export const ZONE_ART_CONFIG: Record<ZoneId, ZoneArtAsset> = ZONE_IDS.reduce(
  (acc, id) => {
    if (id === 'national_stadium') {
      acc[id] = {
        zoneId: id,
        bgKey: `zone_${id}_bg`,
        bgUrl: '/assets/zones/sanoar_tong_bg.webp',
        overheadKey: '',
        overheadUrl: '',
      };
      return acc;
    }
    if (id === 'khilkhet_lake_city') {
      acc[id] = {
        zoneId: id,
        bgKey: `zone_${id}_bg`,
        bgUrl: '/assets/zones/milon_football_ground_bg.webp',
        overheadKey: `zone_${id}_overhead`,
        overheadUrl: '/assets/zones/milon_football_ground_overhead.webp',
      };
      return acc;
    }
    acc[id] = {
      zoneId: id,
      bgKey: `zone_${id}_bg`,
      bgUrl: `/assets/zones/${id}_bg.webp`,
      overheadKey: `zone_${id}_overhead`,
      overheadUrl: `/assets/zones/${id}_overhead.webp`,
    };
    return acc;
  },
  {} as Record<ZoneId, ZoneArtAsset>,
);

export const ZONE_ART_LIST: readonly ZoneArtAsset[] = Object.values(ZONE_ART_CONFIG);

/**
 * Returns true only when an optional pre-rendered zone texture actually
 * loaded with real dimensions (never matching Phaser's 1x1 __MISSING fallback).
 */
export function hasLoadedZoneTexture(
  scene: Phaser.Scene,
  key: string,
  failedKeys: ReadonlySet<string>,
): boolean {
  if (failedKeys.has(key) || !scene.textures.exists(key)) {
    return false;
  }
  const tex = scene.textures.get(key);
  if (!tex || tex.key === '__MISSING') {
    return false;
  }
  const source = tex.getSourceImage() as
    | { width?: number; height?: number }
    | null
    | undefined;
  return Boolean(
    source &&
      typeof source.width === 'number' &&
      typeof source.height === 'number' &&
      source.width > 1 &&
      source.height > 1,
  );
}
