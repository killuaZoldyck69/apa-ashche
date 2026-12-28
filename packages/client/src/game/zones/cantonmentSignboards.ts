import { getZoneMeta } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface CantonmentSignboardRefs {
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
  alpha?: number;
}

const CANTONMENT_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.795,
    ry: 0.36,
    text: 'গ্যারিসন ব্যারাক',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#ffffff',
    strokeThickness: 3.5,
    depth: 5,
    rotation: 0.52,
  },
  {
    rx: 0.175,
    ry: 0.375,
    text: 'RADAR COMMAND',
    fontFamily: 'Space Mono, monospace',
    fontSize: '9px',
    color: '#ecfdf5',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#047857',
    padding: { x: 4, y: 1 },
  },
  {
    rx: 0.19,
    ry: 0.105,
    text: 'MOTOR POOL',
    fontFamily: 'Space Mono, monospace',
    fontSize: '9px',
    color: '#fef3c7',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#3f6212',
    padding: { x: 4, y: 1 },
  },
] as const;

/**
 * Renders crisp Bangla & English Phaser labels anchored proportionally over
 * Dhaka Army Cantonment's barracks roof plaque, radar command bunker, motor pool,
 * and South Main Gate overhead archway header (returned for synced alpha fade).
 */
export function drawCantonmentSignboards(
  scene: Phaser.Scene,
): CantonmentSignboardRefs {
  const zone = getZoneMeta('army_cantonment');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of CANTONMENT_SIGNBOARDS) {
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
    if (typeof s.alpha === 'number') {
      obj.setAlpha(s.alpha);
    }
  }

  // Depth 32 header centered inside the South Main Gate overhead archway plaque
  const gatePt = pos(0.5, 0.862);
  const gateHeaderText = scene.add
    .text(gatePt.x, gatePt.y, 'ঢাকা সেনানিবাস', {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#090d16',
      strokeThickness: 4,
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(32)
    .setAlpha(0.94);

  return { gateHeaderText };
}
