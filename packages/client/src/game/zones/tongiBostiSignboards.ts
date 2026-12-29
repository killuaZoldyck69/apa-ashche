import { getZoneMeta } from '@apa-ashche/shared';
import type Phaser from 'phaser';

interface SignboardSpec {
  rx: number;
  ry: number;
  text: string;
  fontSize: string;
  color: string;
  strokeThickness: number;
  backgroundColor?: string;
  padding?: { x: number; y: number };
}

const TONGI_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.362,
    ry: 0.488,
    text: 'সোনা বানু মাজার শরীফ',
    fontSize: '10px',
    color: '#ffffff',
    strokeThickness: 3.5,
  },
  {
    rx: 0.835,
    ry: 0.085,
    text: 'মাদক আস্তানা',
    fontSize: '9px',
    color: '#fef3c7',
    strokeThickness: 0,
    backgroundColor: '#991b1b',
    padding: { x: 4, y: 1 },
  },
  {
    rx: 0.68,
    ry: 0.545,
    text: 'পান-সিগারেট টং',
    fontSize: '9px',
    color: '#fef3c7',
    strokeThickness: 0,
    backgroundColor: '#78350f',
    padding: { x: 4, y: 1 },
  },
  {
    rx: 0.79,
    ry: 0.668,
    text: 'নিষিদ্ধ পল্লী • গলি',
    fontSize: '9px',
    color: '#fee2e2',
    strokeThickness: 0,
    backgroundColor: '#7f1d1d',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.255,
    ry: 0.758,
    text: 'সুলভ শৌচাগার',
    fontSize: '9px',
    color: '#ecfeff',
    strokeThickness: 0,
    backgroundColor: '#0e7490',
    padding: { x: 4, y: 1 },
  },
] as const;

/**
 * Renders crisp Bangla Phaser labels anchored proportionally across Tongi Shona
 * Banu Mazar Bosti's shrine facade, stash den, pan stall, parlor lane, and
 * public toilet booth (Depth 5).
 */
export function drawTongiBostiSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('tongi_mazar_bosti');
  for (const s of TONGI_SIGNBOARDS) {
    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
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
      .text(zone.x + zone.w * s.rx, zone.y + zone.h * s.ry, s.text, style)
      .setOrigin(0.5)
      .setDepth(5);
  }
}
