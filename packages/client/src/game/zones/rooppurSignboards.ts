import { getZoneMeta } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface RooppurSignboardRefs {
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
  backgroundColor?: string;
  padding?: { x: number; y: number };
}

const ROOPPUR_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.795,
    ry: 0.365,
    text: 'GRID SHUTTLE',
    fontFamily: 'Space Mono, monospace',
    fontSize: '9px',
    color: '#fffbeb',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#b45309',
    padding: { x: 4, y: 1 },
  },
  {
    rx: 0.888,
    ry: 0.578,
    text: 'TURBINE HALL',
    fontFamily: 'Fredoka, Nunito, sans-serif',
    fontSize: '9px',
    color: '#ffffff',
    strokeThickness: 3,
    depth: 5,
  },
  {
    rx: 0.35,
    ry: 0.515,
    text: 'REACTOR CONTROL',
    fontFamily: 'Space Mono, monospace',
    fontSize: '9px',
    color: '#ecfeff',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#0e7490',
    padding: { x: 5, y: 1 },
  },
] as const;

/**
 * Renders crisp Bangla & English Phaser labels anchored proportionally over
 * Rooppur Atomic Energy Center's East entrance overhead canopy (returned for
 * synced alpha fade), Grid Shuttle shelter, Turbine Hall, and Reactor Control Room.
 */
export function drawRooppurSignboards(
  scene: Phaser.Scene,
): RooppurSignboardRefs {
  const zone = getZoneMeta('rooppur_atomic');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of ROOPPUR_SIGNBOARDS) {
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

  // Depth 32 header centered inside the East entrance overhead gate canopy bar
  const gatePt = pos(0.887, 0.485);
  const gateHeaderText = scene.add
    .text(gatePt.x, gatePt.y, 'রূপপুর পারমাণবিক', {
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
