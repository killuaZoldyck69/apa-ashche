import { getZoneMeta } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface DescoSignboardRefs {
  gateHeaderText: Phaser.GameObjects.Text;
}

interface SignboardSpec {
  rx: number;
  ry: number;
  text: string;
  fontFamily: string;
  fontSize: string;
  color: string;
  strokeThickness: number;
  depth: number;
  rotation?: number;
  backgroundColor?: string;
  padding?: { x: number; y: number };
}

const DESCO_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.24,
    ry: 0.125,
    text: 'DESCO ভবন',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#ffffff',
    strokeThickness: 3.5,
    depth: 5,
    rotation: -0.42,
  },
  {
    rx: 0.79,
    ry: 0.312,
    text: 'GRID SHUTTLE',
    fontFamily: '"Space Mono", Fredoka, sans-serif',
    fontSize: '9px',
    color: '#fef3c7',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#b45309',
    padding: { x: 4, y: 1 },
  },
  {
    rx: 0.22,
    ry: 0.605,
    text: 'মাস্টার গ্রিড কন্ট্রোল',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '9px',
    color: '#ecfeff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0e7490',
    padding: { x: 4, y: 1 },
  },
  {
    rx: 0.74,
    ry: 0.62,
    text: 'হাই-ভোল্টেজ সাবস্টেশন',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '9px',
    color: '#090d16',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#f59e0b',
    padding: { x: 5, y: 1 },
  },
] as const;

/**
 * Renders crisp Bangla/English Phaser labels anchored proportionally over DESCO
 * Main Office's corporate HQ building, Grid Shuttle shelter, cutaway Master
 * Grid Control Room, high-voltage substation yard, and North entrance gantry
 * (returned at Depth 32 for synced walk-under alpha fading).
 */
export function drawDescoSignboards(scene: Phaser.Scene): DescoSignboardRefs {
  const zone = getZoneMeta('desco_hq');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of DESCO_SIGNBOARDS) {
    const pt = pos(s.rx, s.ry);
    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: s.fontFamily,
      fontSize: s.fontSize,
      fontStyle: 'bold',
      color: s.color,
      align: 'center',
      ...(s.strokeThickness > 0
        ? { stroke: '#090d16', strokeThickness: s.strokeThickness }
        : {}),
      ...(s.backgroundColor ? { backgroundColor: s.backgroundColor } : {}),
      ...(s.padding ? { padding: s.padding } : {}),
    };

    const label = scene.add
      .text(pt.x, pt.y, s.text, style)
      .setOrigin(0.5)
      .setDepth(s.depth);

    if (s.rotation !== undefined) {
      label.setRotation(s.rotation);
    }
  }

  const gatePt = pos(0.5, 0.185);
  const gateHeaderText = scene.add
    .text(gatePt.x, gatePt.y, 'ডেসকো মেইন গেট', {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#090d16',
      strokeThickness: 3.5,
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(32)
    .setAlpha(0.94);

  return { gateHeaderText };
}
