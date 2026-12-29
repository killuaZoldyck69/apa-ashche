import { getZoneMeta } from '@apa-ashche/shared';
import type Phaser from 'phaser';

interface SignboardSpec {
  rx: number;
  ry: number;
  text: string;
  fontSize: string;
}

const TONG_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.318,
    ry: 0.127,
    text: 'সানোয়ার চাচার চায়ের টং',
    fontSize: '10px',
  },
  {
    rx: 0.328,
    ry: 0.864,
    text: 'বৈঠকখানা ও আড্ডা',
    fontSize: '10px',
  },
] as const;

/**
 * Renders crisp Bangla Phaser labels centered inside the blank white wooden
 * signboard plaques of the direct main-map "সানোয়ার চাচার চায়ের টং" interior.
 */
export function drawSanoarTongSignboards(scene: Phaser.Scene): void {
  const zone = getZoneMeta('national_stadium');
  for (const s of TONG_SIGNBOARDS) {
    scene.add
      .text(zone.x + zone.w * s.rx, zone.y + zone.h * s.ry, s.text, {
        fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
        fontSize: s.fontSize,
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#090d16',
        strokeThickness: 3.5,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(5);
  }
}
