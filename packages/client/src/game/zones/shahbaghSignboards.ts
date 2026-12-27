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

const SHAHBAGH_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.14,
    ry: 0.08,
    text: 'BSMMU',
    fontFamily: 'Fredoka, Nunito, sans-serif',
    fontSize: '16px',
    color: '#ffffff',
    strokeThickness: 4,
    depth: 5,
  },
  {
    rx: 0.86,
    ry: 0.08,
    text: 'BIRDEM',
    fontFamily: 'Fredoka, Nunito, sans-serif',
    fontSize: '16px',
    color: '#ffffff',
    strokeThickness: 4,
    depth: 5,
  },
  {
    rx: 0.74,
    ry: 0.25,
    text: 'MRT-6',
    fontFamily: 'Space Mono, monospace',
    fontSize: '13px',
    color: '#fef08a',
    strokeThickness: 3,
    depth: 5,
    backgroundColor: '#15803d',
    padding: { x: 6, y: 2 },
  },
  {
    rx: 0.11,
    ry: 0.78,
    text: 'জাতীয় জাদুঘর',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '15px',
    color: '#fef3c7',
    strokeThickness: 4,
    depth: 5,
  },
  {
    rx: 0.26,
    ry: 0.71,
    text: 'ফুলের মার্কেট',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '13px',
    color: '#090d16',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#f59e0b',
    padding: { x: 6, y: 2 },
  },
  {
    rx: 0.84,
    ry: 0.84,
    text: 'সোহরাওয়ার্দী উদ্যান',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '15px',
    color: '#fef9c3',
    strokeThickness: 5,
    depth: 32,
  },
  {
    rx: 0.5,
    ry: 0.56,
    text: 'SHAHBAGH',
    fontFamily: 'Fredoka, Space Mono, sans-serif',
    fontSize: '14px',
    color: '#fde68a',
    strokeThickness: 4,
    depth: 5,
  },
] as const;

/**
 * Renders crisp, typo-free English & Bangla Phaser labels anchored
 * proportionally over Shahbagh's blank signboard positions.
 */
export function drawShahbaghSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('shahbagh');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of SHAHBAGH_SIGNBOARDS) {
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

    scene.add.text(pt.x, pt.y, s.text, style).setOrigin(0.5).setDepth(s.depth);
  }
}
