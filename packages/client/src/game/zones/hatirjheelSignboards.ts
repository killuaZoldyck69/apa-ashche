import { getZoneMeta } from '@apa-ashche/shared';
import type Phaser from 'phaser';

interface SignboardSpec {
  rx: number;
  ry: number;
  text: string;
  fontFamily: string;
  fontSize: string;
  color: string;
  strokeThickness: number;
  depth: number;
  backgroundColor?: string;
  padding?: { x: number; y: number };
}

const HATIRJHEEL_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.5,
    ry: 0.24,
    text: 'হাতিরঝিল ব্রিজ',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '15px',
    color: '#fef9c3',
    strokeThickness: 5,
    depth: 32,
  },
  {
    rx: 0.76,
    ry: 0.14,
    text: 'হাতিরঝিল অ্যাম্ফিথিয়েটার',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '14px',
    color: '#ffffff',
    strokeThickness: 4,
    depth: 5,
  },
  {
    rx: 0.21,
    ry: 0.57,
    text: 'ওয়াটার ট্যাক্সি ঘাট',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '11px',
    color: '#ecfeff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0284c7',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.065,
    ry: 0.69,
    text: 'সুলভ শৌচাগার',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#ecfeff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0e7490',
    padding: { x: 4, y: 1 },
  },
] as const;

/**
 * Renders crisp Bangla Phaser labels anchored proportionally over Hatirjheel's
 * crimson steel arch bridge, semicircular amphitheater, Water Taxi pier, and
 * cyan-and-white public toilet booth.
 */
export function drawHatirjheelSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('hatirjheel');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of HATIRJHEEL_SIGNBOARDS) {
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

    scene.add
      .text(pt.x, pt.y, s.text, style)
      .setOrigin(0.5)
      .setDepth(s.depth);
  }
}
