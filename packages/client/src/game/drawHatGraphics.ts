import type { HatId } from '@apa-ashche/shared';
import type Phaser from 'phaser';

/**
 * Pure Phaser 4 helper rendering cosmetic bean hats in local avatar space.
 * Drawn inside the flip-able bodyGroup so hats mirror cleanly with facingLeft.
 */
export function drawHatGraphics(
  g: Phaser.GameObjects.Graphics,
  hat: HatId,
): void {
  g.clear();

  switch (hat) {
    case 'press_badge': {
      g.fillStyle(0x0284c7, 1);
      g.lineStyle(2.5, 0x090d16, 1);
      g.fillRoundedRect(-16, -28, 32, 8, 3);
      g.strokeRoundedRect(-16, -28, 32, 8, 3);

      g.fillStyle(0xf8fafc, 1);
      g.fillRoundedRect(-13, -39, 26, 14, 3);
      g.strokeRoundedRect(-13, -39, 26, 14, 3);

      g.fillStyle(0x0ea5e9, 1);
      g.fillRect(-10, -36, 20, 8);
      return;
    }
    case 'police_cap': {
      g.fillStyle(0x1e3a8a, 1);
      g.lineStyle(2.8, 0x090d16, 1);
      g.fillRoundedRect(-16, -39, 32, 16, 4);
      g.strokeRoundedRect(-16, -39, 32, 16, 4);

      g.fillStyle(0xef4444, 1);
      g.fillRect(-17, -27, 34, 5);
      g.strokeRect(-17, -27, 34, 5);

      g.fillStyle(0x0f172a, 1);
      g.fillRoundedRect(-4, -23, 25, 5, 2.5);
      g.strokeRoundedRect(-4, -23, 25, 5, 2.5);

      g.fillStyle(0xfacc15, 1);
      g.fillCircle(0, -33, 3.5);
      g.lineStyle(1.5, 0x090d16, 1);
      g.strokeCircle(0, -33, 3.5);
      return;
    }
    case 'student_headband': {
      g.fillStyle(0x10b981, 1);
      g.lineStyle(2.2, 0x090d16, 1);
      g.fillRoundedRect(-29, -27, 13, 6, 2);
      g.strokeRoundedRect(-29, -27, 13, 6, 2);

      g.lineStyle(2.8, 0x090d16, 1);
      g.fillRoundedRect(-18, -26, 36, 8, 3);
      g.strokeRoundedRect(-18, -26, 36, 8, 3);

      g.fillStyle(0xef4444, 1);
      g.fillCircle(4, -22, 3.2);
      g.lineStyle(1.5, 0x090d16, 1);
      g.strokeCircle(4, -22, 3.2);
      return;
    }
    case 'panjabi_cap': {
      g.fillStyle(0xf8fafc, 1);
      g.lineStyle(2.8, 0x090d16, 1);
      g.fillRoundedRect(-16, -37, 32, 14, 7);
      g.strokeRoundedRect(-16, -37, 32, 14, 7);

      g.lineStyle(2, 0x94a3b8, 1);
      g.beginPath();
      g.moveTo(-12, -29);
      g.lineTo(12, -29);
      g.strokePath();
      return;
    }
    case 'neta_shades': {
      g.fillStyle(0x090d16, 1);
      g.fillRect(-18, -14, 16, 3);

      g.lineStyle(2, 0xf59e0b, 1);
      g.fillRoundedRect(-2, -18, 12, 10, 2);
      g.strokeRoundedRect(-2, -18, 12, 10, 2);
      g.fillRoundedRect(11, -18, 12, 10, 2);
      g.strokeRoundedRect(11, -18, 12, 10, 2);

      g.fillStyle(0xf59e0b, 1);
      g.fillRect(9, -15, 3, 2.5);
      return;
    }
    default:
      return;
  }
}
