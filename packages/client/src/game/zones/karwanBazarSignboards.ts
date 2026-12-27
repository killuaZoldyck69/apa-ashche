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

const KARWAN_BAZAR_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.15,
    ry: 0.07,
    text: 'TCB BHABAN',
    fontFamily: 'Fredoka, Nunito, sans-serif',
    fontSize: '15px',
    color: '#ffffff',
    strokeThickness: 4,
    depth: 5,
  },
  {
    rx: 0.58,
    ry: 0.05,
    text: 'কাওরান বাজার আড়ত',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '16px',
    color: '#fef08a',
    strokeThickness: 5,
    depth: 32,
  },
  {
    rx: 0.17,
    ry: 0.94,
    text: 'সার্ক ফোয়ারা',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '14px',
    color: '#fef3c7',
    strokeThickness: 4,
    depth: 5,
  },
  {
    rx: 0.74,
    ry: 0.72,
    text: 'LPG CAGE',
    fontFamily: 'Space Mono, monospace',
    fontSize: '11px',
    color: '#fef08a',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#dc2626',
    padding: { x: 5, y: 2 },
  },
  {
    rx: 0.78,
    ry: 0.63,
    text: 'DESCO',
    fontFamily: 'Space Mono, monospace',
    fontSize: '10px',
    color: '#090d16',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#facc15',
    padding: { x: 4, y: 1 },
  },
] as const;

/**
 * Renders crisp, typo-free English & Bangla Phaser labels anchored
 * proportionally over Karwan Bazar's blank signboard positions.
 */
export function drawKarwanBazarSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('karwan_bazar');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of KARWAN_BAZAR_SIGNBOARDS) {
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
