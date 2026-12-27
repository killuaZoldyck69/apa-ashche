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
  rotation?: number;
  backgroundColor?: string;
  padding?: { x: number; y: number };
}

const LOCAL_THANA_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.15,
    ry: 0.055,
    text: 'খিলক্ষেত থানা',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '14px',
    color: '#ffffff',
    strokeThickness: 4,
    depth: 5,
    rotation: -0.22,
  },
  {
    rx: 0.15,
    ry: 0.48,
    text: 'CCTV CONTROL',
    fontFamily: 'Space Mono, monospace',
    fontSize: '10px',
    color: '#ecfeff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0e7490',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.11,
    ry: 0.96,
    text: 'হাজতখানা',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '12px',
    color: '#e2e8f0',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#334155',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.74,
    ry: 0.14,
    text: 'DMP CHECKPOST',
    fontFamily: 'Space Mono, monospace',
    fontSize: '10px',
    color: '#ffffff',
    strokeThickness: 0,
    depth: 32,
    backgroundColor: '#1d4ed8',
    padding: { x: 5, y: 1 },
  },
] as const;

/**
 * Renders crisp English & Bangla Phaser labels anchored proportionally over
 * Khilkhet Thana's blank roof plaque, CCTV console, lockup cell, and checkpost.
 */
export function drawLocalThanaSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('local_thana');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of LOCAL_THANA_SIGNBOARDS) {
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

    const obj = scene.add
      .text(pt.x, pt.y, s.text, style)
      .setOrigin(0.5)
      .setDepth(s.depth);
    if (s.rotation) {
      obj.setRotation(s.rotation);
    }
  }
}
