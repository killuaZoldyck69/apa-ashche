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

const SECRETARIAT_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.5,
    ry: 0.12,
    text: 'জাতীয় সংসদ ভবন',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '14px',
    color: '#ffffff',
    strokeThickness: 4,
    depth: 5,
  },
  {
    rx: 0.5,
    ry: 0.31,
    text: 'SOUTH PLAZA',
    fontFamily: 'Space Mono, monospace',
    fontSize: '11px',
    color: '#fef3c7',
    strokeThickness: 3,
    depth: 5,
  },
  {
    rx: 0.5,
    ry: 0.615,
    text: 'গোল-টেবিল বৈঠক',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '13px',
    color: '#fde68a',
    strokeThickness: 4,
    depth: 5,
  },
  {
    rx: 0.89,
    ry: 0.58,
    text: 'VIP GATE',
    fontFamily: 'Space Mono, monospace',
    fontSize: '10px',
    color: '#fef08a',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#1e293b',
    padding: { x: 4, y: 1 },
  },
] as const;

/**
 * Renders crisp English & Bangla Phaser labels anchored proportionally over
 * Secretariat / Jatiya Sangsad Bhaban's blank stone & plaza signboards.
 */
export function drawSecretariatSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('secretariat');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of SECRETARIAT_SIGNBOARDS) {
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
