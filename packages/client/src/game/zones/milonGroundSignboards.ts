import { getZoneMeta } from '@apa-ashche/shared';
import type Phaser from 'phaser';

export interface MilonSignboardRefs {
  dugoutHeaderText: Phaser.GameObjects.Text;
}

/**
 * Renders crisp Bangla Phaser labels anchored proportionally over Milon
 * Football Ground's scoreboard, clubhouse fascia, Water Taxi ticket kiosk,
 * shorbot stall, and players' dugout roof (Depth 32, synced alpha).
 */
export function drawMilonGroundSignboards(
  scene: Phaser.Scene,
): MilonSignboardRefs {
  const zone = getZoneMeta('khilkhet_lake_city');
  const pos = (rx: number, ry: number) => ({
    x: zone.x + zone.w * rx,
    y: zone.y + zone.h * ry,
  });

  // Scoreboard header + live score readout
  const sbTitlePt = pos(0.61, 0.197);
  scene.add
    .text(sbTitlePt.x, sbTitlePt.y, 'মিলন ফুটবল মাঠ', {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#fde68a',
      stroke: '#090d16',
      strokeThickness: 2.5,
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(5);

  const sbScorePt = pos(0.61, 0.222);
  scene.add
    .text(sbScorePt.x, sbScorePt.y, 'মিলন ২ - ১ টং', {
      fontFamily: '"Hind Siliguri", "Space Mono", sans-serif',
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#4ade80',
      stroke: '#090d16',
      strokeThickness: 2.5,
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(5);

  // Clubhouse & kit room badge
  const chPt = pos(0.29, 0.138);
  scene.add
    .text(chPt.x, chPt.y, 'ক্লাব হাউস ও কিট রুম', {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#ecfeff',
      backgroundColor: '#1e3a8a',
      padding: { x: 4, y: 1 },
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(5);

  // Water Taxi ticket kiosk badge
  const wtPt = pos(0.762, 0.105);
  scene.add
    .text(wtPt.x, wtPt.y, 'ওয়াটার ট্যাক্সি ঘাট', {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#ecfeff',
      backgroundColor: '#0e7490',
      padding: { x: 4, y: 1 },
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(5);

  // Lemon shorbot stall tag
  const shPt = pos(0.095, 0.822);
  scene.add
    .text(shPt.x, shPt.y, 'লেবুর শরবত', {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#fef3c7',
      backgroundColor: '#92400e',
      padding: { x: 4, y: 1 },
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(5);

  // Overhead dugout roof header (Depth 32, synced with milonOverheadImage.alpha)
  const dgPt = pos(0.74, 0.795);
  const dugoutHeaderText = scene.add
    .text(dgPt.x, dgPt.y, 'খেলোয়াড় ডাগআউট', {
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

  return { dugoutHeaderText };
}
