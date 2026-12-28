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

const GULSHAN_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.24,
    ry: 0.055,
    text: 'GULSHAN TOWER',
    fontFamily: 'Fredoka, Nunito, sans-serif',
    fontSize: '12px',
    color: '#fef3c7',
    strokeThickness: 4,
    depth: 5,
    rotation: -0.45,
  },
  {
    rx: 0.85,
    ry: 0.13,
    text: 'GRID SHUTTLE',
    fontFamily: 'Space Mono, monospace',
    fontSize: '10px',
    color: '#fffbeb',
    strokeThickness: 0,
    depth: 5,
    rotation: 0.38,
    backgroundColor: '#b45309',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.5,
    ry: 0.64,
    text: 'গুলশান-২ গোলচত্বর',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '13px',
    color: '#fef9c3',
    strokeThickness: 4,
    depth: 5,
  },
  {
    rx: 0.17,
    ry: 0.67,
    text: 'GULSHAN PLAZA',
    fontFamily: 'Fredoka, Nunito, sans-serif',
    fontSize: '11px',
    color: '#ffffff',
    strokeThickness: 4,
    depth: 5,
    rotation: -0.45,
  },
  {
    rx: 0.67,
    ry: 0.965,
    text: 'VIP CLUB • LOUNGE',
    fontFamily: 'Space Mono, monospace',
    fontSize: '10px',
    color: '#fdf2f8',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#be185d',
    padding: { x: 5, y: 1 },
  },
] as const;

/**
 * Renders crisp English & Bangla Phaser labels anchored proportionally over
 * twilight Gulshan-2 Circle's tower roof plaque, Grid Shuttle shelter sign bar,
 * roundabout curb, plaza dining lounge, and VIP Night Club entrance.
 */
export function drawGulshanSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('gulshan_circle');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of GULSHAN_SIGNBOARDS) {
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
