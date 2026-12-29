import { getZoneMeta } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface SadarghatSignboardRefs {
  shedLeftText: Phaser.GameObjects.Text;
  shedRightText: Phaser.GameObjects.Text;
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

const SADARGHAT_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.418,
    ry: 0.175,
    text: 'সদরঘাট লঞ্চ টার্মিনাল • BIWTA',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '11px',
    color: '#ffffff',
    strokeThickness: 3.5,
    depth: 5,
  },
  {
    rx: 0.59,
    ry: 0.105,
    text: 'কার্গো ম্যানিফেস্ট',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#ecfeff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0e7490',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.91,
    ry: 0.19,
    text: 'হারবার মাস্টার',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#ffffff',
    strokeThickness: 3.5,
    depth: 5,
    rotation: 0.25,
  },
  {
    rx: 0.168,
    ry: 0.115,
    text: 'সুলভ শৌচাগার',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '9px',
    color: '#ecfeff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0e7490',
    padding: { x: 4, y: 1 },
  },
  {
    rx: 0.165,
    ry: 0.69,
    text: 'ওয়াটার ট্যাক্সি ঘাট',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#ecfeff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0284c7',
    padding: { x: 5, y: 1 },
  },
] as const;

/**
 * Renders crisp Bangla Phaser labels anchored proportionally over Sadarghat's
 * BIWTA terminal roof, Cargo Manifest Hall, Harbor Master office, Badamtoli
 * Public Toilet, Water Taxi Ghat, and both overhead pier canopies (returned at
 * Depth 32 for synced walk-under alpha fading).
 */
export function drawSadarghatSignboards(
  scene: Phaser.Scene,
): SadarghatSignboardRefs {
  const zone = getZoneMeta('sadarghat');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of SADARGHAT_SIGNBOARDS) {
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

  const leftPt = pos(0.378, 0.575);
  const shedLeftText = scene.add
    .text(leftPt.x, leftPt.y, 'যাত্রী ছাউনি • ঘাট ১', {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#090d16',
      strokeThickness: 3.5,
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(32)
    .setAlpha(0.94);

  const rightPt = pos(0.622, 0.575);
  const shedRightText = scene.add
    .text(rightPt.x, rightPt.y, 'লঞ্চ বোর্ডিং • ঘাট ২', {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#090d16',
      strokeThickness: 3.5,
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(32)
    .setAlpha(0.94);

  return { shedLeftText, shedRightText };
}
