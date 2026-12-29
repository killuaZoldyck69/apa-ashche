import { getZoneMeta } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface HighCourtSignboardRefs {
  archHeaderText: Phaser.GameObjects.Text;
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

const HIGH_COURT_SIGNBOARDS: readonly SignboardSpec[] = [
  {
    rx: 0.255,
    ry: 0.235,
    text: 'হাইকোর্ট ভবন',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '11px',
    color: '#ffffff',
    strokeThickness: 3.5,
    depth: 5,
  },
  {
    rx: 0.5,
    ry: 0.695,
    text: 'কদম ফোয়ারা',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#fef9c3',
    strokeThickness: 3.5,
    depth: 5,
  },
  {
    rx: 0.19,
    ry: 0.595,
    text: 'আইনজীবী চেম্বার',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#fef3c7',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#78350f',
    padding: { x: 5, y: 1 },
  },
  {
    rx: 0.715,
    ry: 0.285,
    text: 'MRT-6 • হাইকোর্ট',
    fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
    fontSize: '10px',
    color: '#ecfdf5',
    strokeThickness: 0,
    depth: 5,
    backgroundColor: '#059669',
    padding: { x: 5, y: 1 },
  },
] as const;

/**
 * Renders crisp Bangla Phaser labels anchored proportionally over Bangladesh
 * High Court's domed building, Kadam Foara roundabout, Lawyers' Bar Chamber,
 * MRT-6 entrance, and colonial South Gate Archway (returned at Depth 32 for
 * synced walk-under alpha fading).
 */
export function drawHighCourtSignboards(
  scene: Phaser.Scene,
): HighCourtSignboardRefs {
  const zone = getZoneMeta('high_court');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  for (const s of HIGH_COURT_SIGNBOARDS) {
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

  const archPt = pos(0.5, 0.858);
  const archHeaderText = scene.add
    .text(archPt.x, archPt.y, 'বাংলাদেশ সুপ্রিম কোর্ট', {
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

  return { archHeaderText };
}
