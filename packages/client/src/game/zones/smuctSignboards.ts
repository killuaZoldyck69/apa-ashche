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

const SMUCT_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.325,
    ry: 0.055,
    text: 'শান্ত-মারিয়াম ইউনিভার্সিটি (SMUCT)',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '13px',
    color: '#ffffff',
    strokeThickness: 4,
    depth: 5,
    rotation: -0.22,
  },
  {
    rx: 0.79,
    ry: 0.18,
    text: 'MRT-6 • SMUCT',
    fontFamily: 'Space Mono, monospace',
    fontSize: '10px',
    color: '#ffffff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#059669',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.19,
    ry: 0.56,
    text: 'CSE & DESIGN LAB',
    fontFamily: 'Space Mono, monospace',
    fontSize: '10px',
    color: '#ecfeff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0e7490',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.31,
    ry: 0.78,
    text: 'ক্যাম্পাস আড্ডা',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '13px',
    color: '#fef9c3',
    strokeThickness: 4,
    depth: 32,
  },
] as const;

/**
 * Renders crisp English & Bangla Phaser labels anchored proportionally over
 * Shanto-Mariam University (SMUCT)'s academic roof plaque, MRT-6 kiosk bar,
 * cutaway CSE & Design Studio, and overhead adda shade canopy.
 */
export function drawSmuctSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('smuct_campus');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of SMUCT_SIGNBOARDS) {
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
