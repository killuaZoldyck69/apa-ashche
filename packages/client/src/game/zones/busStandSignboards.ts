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

const BUS_STAND_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.25,
    ry: 0.06,
    text: 'চাঁদা কাউন্টার',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '12px',
    color: '#fde68a',
    strokeThickness: 3.5,
    depth: 5,
    rotation: -0.22,
  },
  {
    rx: 0.885,
    ry: 0.095,
    text: 'ঢাকা বাস টার্মিনাল',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '13px',
    color: '#ffffff',
    strokeThickness: 4,
    depth: 5,
    rotation: 0.3,
  },
  {
    rx: 0.915,
    ry: 0.565,
    text: 'CNG & PUMP',
    fontFamily: 'Space Mono, monospace',
    fontSize: '10px',
    color: '#ffffff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0f766e',
    padding: { x: 4, y: 1 },
  },
  {
    rx: 0.74,
    ry: 0.67,
    text: 'ফিলিং স্টেশন',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '14px',
    color: '#fef08a',
    strokeThickness: 4,
    depth: 32,
    rotation: 0.28,
  },
] as const;

/**
 * Renders crisp English & Bangla Phaser labels anchored proportionally over
 * Bus Stand & Pump's blank toll booth, shelter, cashier office, and canopy roofs.
 */
export function drawBusStandSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('bus_stand');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of BUS_STAND_SIGNBOARDS) {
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
