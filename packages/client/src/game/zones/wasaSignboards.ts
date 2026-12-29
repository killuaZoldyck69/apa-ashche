import { getZoneMeta } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface WasaSignboardRefs {
  gateHeaderText: Phaser.GameObjects.Text;
}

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

const WASA_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.252,
    ry: 0.118,
    text: 'WASA মেইন অফিস',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#ffffff',
    strokeThickness: 3.5,
    depth: 5,
    rotation: -0.42,
  },
  {
    rx: 0.255,
    ry: 0.578,
    text: 'পাম্প ও ড্রেনেজ কন্ট্রোল',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '9px',
    color: '#ecfeff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0e7490',
    padding: { x: 4, y: 1 },
  },
  {
    rx: 0.76,
    ry: 0.592,
    text: 'ওয়াটার ট্রিটমেন্ট ট্যাংক',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '9px',
    color: '#7dd3fc',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0f172a',
    padding: { x: 5, y: 1 },
  },
] as const;

/**
 * Renders crisp Bangla Phaser labels anchored proportionally over Dhaka WASA
 * Main Office's corporate HQ building, cutaway Pump & Drainage Control Room,
 * municipal blue water storage tanks, and North entrance portal gantry
 * (returned at Depth 32 for synced walk-under alpha fading).
 */
export function drawWasaSignboards(scene: Phaser.Scene): WasaSignboardRefs {
  const zone = getZoneMeta('wasa_hq');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of WASA_SIGNBOARDS) {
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

    const label = scene.add
      .text(pt.x, pt.y, s.text, style)
      .setOrigin(0.5)
      .setDepth(s.depth);

    if (s.rotation !== undefined) {
      label.setRotation(s.rotation);
    }
  }

  const gatePt = pos(0.5, 0.256);
  const gateHeaderText = scene.add
    .text(gatePt.x, gatePt.y, 'ঢাকা ওয়াসা ভবন', {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#090d16',
      strokeThickness: 3.5,
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(32)
    .setAlpha(0.94);

  return { gateHeaderText };
}
