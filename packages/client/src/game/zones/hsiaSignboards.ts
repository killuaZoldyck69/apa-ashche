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

const HSIA_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.717,
    ry: 0.485,
    text: 'হযরত শাহজালাল বিমানবন্দর • T3',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '11px',
    color: '#ffffff',
    strokeThickness: 3.5,
    depth: 5,
  },
  {
    rx: 0.24,
    ry: 0.395,
    text: 'কাস্টমস ও ব্যাগেজ',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#f0f9ff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0284c7',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.505,
    ry: 0.97,
    text: 'MRT-6 • বিমানবন্দর',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#ecfdf5',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#059669',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.13,
    ry: 0.365,
    text: 'ATC TOWER',
    fontFamily: 'Space Mono, monospace',
    fontSize: '9px',
    color: '#f8fafc',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#334155',
    padding: { x: 4, y: 1 },
  },
] as const;

/**
 * Renders crisp Bangla & English Phaser signboards anchored proportionally over
 * HSIA Terminal 3's wave-roof plaque, cutaway Customs & Baggage hall,
 * MRT-6 escalator plaza, and ATC Tower base.
 */
export function drawHsiaSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('hsia_airport');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of HSIA_SIGNBOARDS) {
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
