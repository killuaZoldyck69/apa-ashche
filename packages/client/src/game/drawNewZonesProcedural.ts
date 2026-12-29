import type { ZoneRect } from '@apa-ashche/shared';
import Phaser from 'phaser';

function addZoneSign(
  scene: Phaser.Scene,
  x: number,
  y: number,
  en: string,
  bn: string,
  color = '#090d16',
  bg?: string,
): void {
  scene.add
    .text(x, y - 14, en, {
      fontFamily: 'Fredoka, Nunito, sans-serif',
      fontSize: '20px',
      fontStyle: 'bold',
      color,
      align: 'center',
      ...(bg ? { backgroundColor: bg, padding: { x: 8, y: 2 } } : {}),
    })
    .setOrigin(0.5)
    .setDepth(0.6);

  scene.add
    .text(x, y + 16, bn, {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '22px',
      fontStyle: 'bold',
      color,
      align: 'center',
      stroke: color === '#ffffff' ? '#090d16' : '#fef3c7',
      strokeThickness: 3,
    })
    .setOrigin(0.5)
    .setDepth(0.6);
}

/**
 * Draws styled cartoon procedural placeholders for the 12 new outer Mega-Dhaka
 * zones whenever their custom `_bg.webp` art files are not yet placed in `/assets/zones/`.
 * Every landmark uses `zone.x` / `zone.y`-relative coordinates so zone shifts stay aligned.
 */
export function drawNewZoneProcedural(
  scene: Phaser.Scene,
  g: Phaser.GameObjects.Graphics,
  zone: ZoneRect,
): void {
  const baseColor = Phaser.Display.Color.HexStringToColor(zone.floorColor).color;
  g.fillStyle(baseColor, 1);
  g.fillRect(zone.x, zone.y, zone.w, zone.h);

  // Subtle base tile grid
  g.lineStyle(2, 0x090d16, 0.06);
  for (let x = zone.x + 64; x < zone.x + zone.w; x += 64) {
    g.beginPath();
    g.moveTo(x, zone.y);
    g.lineTo(x, zone.y + zone.h);
    g.strokePath();
  }
  for (let y = zone.y + 64; y < zone.y + zone.h; y += 64) {
    g.beginPath();
    g.moveTo(zone.x, y);
    g.lineTo(zone.x + zone.w, y);
    g.strokePath();
  }

  const zx = zone.x;
  const zy = zone.y;
  const cx = zx + zone.w / 2;
  const cy = zy + zone.h / 2;

  switch (zone.id) {
    case 'hsia_airport': {
      // Asphalt runway RWY 14/32 + terminal concourse block
      g.fillStyle(0x334155, 1);
      g.fillRect(zx + 40, zy + 300, zone.w - 80, 260);
      g.fillStyle(0xf8fafc, 0.9);
      for (let rx = zx + 80; rx < zx + zone.w - 100; rx += 90) {
        g.fillRect(rx, zy + 424, 52, 12);
      }
      for (let i = 0; i < 4; i += 1) {
        g.fillRect(zx + 60, zy + 332 + i * 54, 46, 22);
        g.fillRect(zx + zone.w - 106, zy + 332 + i * 54, 46, 22);
      }
      g.fillStyle(0x1e293b, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 340, zy + 60, 820, 160, 18);
      g.strokeRoundedRect(zx + 340, zy + 60, 820, 160, 18);
      g.fillStyle(0x38bdf8, 0.7);
      g.fillRoundedRect(zx + 370, zy + 90, 760, 92, 10);
      // ATC tower
      g.fillStyle(0xf8fafc, 1);
      g.fillRoundedRect(zx + 1260, zy + 60, 150, 160, 20);
      g.strokeRoundedRect(zx + 1260, zy + 60, 150, 160, 20);
      g.fillStyle(0xef4444, 1);
      g.fillCircle(zx + 1335, zy + 140, 34);
      addZoneSign(scene, zx + 750, zy + 140, 'HSIA TERMINAL 3', 'শাহজালাল বিমানবন্দর', '#ffffff');
      addZoneSign(scene, zx + 460, zy + 370, 'RWY 14/32', 'রানওয়ে ১৪/৩২', '#fef08a');
      break;
    }
    case 'smuct_campus': {
      // Fallback placeholder only when smuct_campus_bg.webp fails to load
      g.fillStyle(0x16a34a, 0.55);
      g.fillRoundedRect(zx + 70, zy + 80, 440, 360, 28);
      g.fillStyle(0xb91c1c, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 38, zy, 442, 245, 14);
      g.strokeRoundedRect(zx + 38, zy, 442, 245, 14);
      addZoneSign(scene, cx, cy - 120, 'SMUCT CAMPUS', 'শান্ত-মারিয়াম ক্যাম্পাস', '#7c2d12');
      break;
    }
    case 'rooppur_atomic': {
      // Twin concrete cooling towers + yellow radiation hazard rings
      g.fillStyle(0xfacc15, 0.35);
      g.fillCircle(zx + 210, zy + 190, 118);
      g.fillCircle(zx + 210, zy + 470, 118);
      for (const ty of [zy + 190, zy + 470]) {
        g.fillStyle(0x94a3b8, 1);
        g.lineStyle(5, 0x090d16, 1);
        g.fillCircle(zx + 210, ty, 88);
        g.strokeCircle(zx + 210, ty, 88);
        g.fillStyle(0x38bdf8, 0.75);
        g.fillCircle(zx + 210, ty, 44);
        g.strokeCircle(zx + 210, ty, 44);
      }
      addZoneSign(scene, zx + 560, zy + 440, 'ROOPPUR ATOMIC PLANT', 'রূপপুর পারমাণবিক কেন্দ্র', '#090d16', '#fde047');
      break;
    }
    case 'army_cantonment': {
      // Crisp parade ground + green HQ block
      g.fillStyle(0x4d7c0f, 0.25);
      g.lineStyle(4, 0x365314, 0.7);
      g.strokeRect(zx + 60, zy + 80, zone.w - 120, 260);
      g.fillStyle(0x3f6212, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 120, zy + 380, 280, 200, 14);
      g.strokeRoundedRect(zx + 120, zy + 380, 280, 200, 14);
      addZoneSign(scene, zx + 260, zy + 480, 'CANTONMENT HQ', 'সেনানিবাস সদর দপ্তর', '#fef08a');
      addZoneSign(scene, cx, zy + 940, 'DHAKA CANTONMENT', 'ঢাকা সেনানিবাস', '#14532d');
      break;
    }
    case 'khilkhet_lake_city': {
      // Milon Football Ground green pitch with crisp white markings + tea stall row
      const px = zx + 150;
      const py = zy + 280;
      const pw = 420;
      const ph = 520;
      g.fillStyle(0x16a34a, 1);
      g.fillRoundedRect(px, py, pw, ph, 14);
      g.lineStyle(4, 0xffffff, 0.9);
      g.strokeRect(px + 20, py + 20, pw - 40, ph - 40);
      g.beginPath();
      g.moveTo(px + 20, py + ph / 2);
      g.lineTo(px + pw - 20, py + ph / 2);
      g.strokePath();
      g.strokeCircle(px + pw / 2, py + ph / 2, 54);
      g.strokeRect(px + 120, py + 20, pw - 240, 74);
      g.strokeRect(px + 120, py + ph - 94, pw - 240, 74);
      // Tea stall row
      g.fillStyle(0x92400e, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 60, zy + 100, 140, 240, 12);
      g.strokeRoundedRect(zx + 60, zy + 100, 140, 240, 12);
      addZoneSign(scene, zx + 130, zy + 220, 'TEA', 'চা-স্টল', '#fef3c7');
      addZoneSign(scene, px + pw / 2, py + ph / 2, 'MILON GROUND', 'মিলন ফুটবল মাঠ', '#ffffff');
      break;
    }
    case 'gulshan_circle': {
      // Neon corner Night Club wing (top-right)
      g.fillStyle(0x0f172a, 1);
      g.fillRect(zx + 620, zy + 24, 356, 310);
      g.lineStyle(5, 0xec4899, 0.95);
      g.strokeRect(zx + 628, zy + 32, 340, 294);
      g.lineStyle(3, 0x22d3ee, 0.85);
      g.strokeRect(zx + 644, zy + 48, 308, 262);
      g.fillStyle(0xd946ef, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 780, zy + 80, 150, 160, 16);
      g.strokeRoundedRect(zx + 780, zy + 80, 150, 160, 16);
      addZoneSign(scene, zx + 855, zy + 160, 'NIGHT CLUB', 'নাইট ক্লাব', '#fef08a');
      // Gulshan-2 roundabout fountain
      g.fillStyle(0x0284c7, 0.9);
      g.lineStyle(5, 0x090d16, 1);
      g.fillCircle(zx + 500, zy + 370, 62);
      g.strokeCircle(zx + 500, zy + 370, 62);
      g.fillStyle(0xbae6fd, 0.85);
      g.fillCircle(zx + 500, zy + 370, 34);
      addZoneSign(scene, zx + 500, zy + 580, 'GULSHAN-2 CIRCLE', 'গুলশান-২ সার্কেল', '#581c87');
      break;
    }
    case 'hatirjheel': {
      // Shimmering blue Hatirjheel lake body + amphitheater island
      g.fillStyle(0x0284c7, 0.85);
      g.fillRoundedRect(zx + 40, zy + 40, zone.w - 80, zone.h - 80, 50);
      g.fillStyle(0x38bdf8, 0.35);
      g.fillRoundedRect(zx + 110, zy + 100, zone.w - 220, zone.h - 200, 40);
      // Promenade walkway along edges
      g.fillStyle(0xe2e8f0, 0.95);
      g.fillRect(zx, zy, zone.w, 60);
      g.fillRect(zx, zy + zone.h - 60, zone.w, 60);
      g.fillRect(zx, zy, 70, zone.h);
      g.fillRect(zx + zone.w - 70, zy, 70, zone.h);
      // Amphitheater island
      g.fillStyle(0x16a34a, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 620, zy + 260, 240, 140, 32);
      g.strokeRoundedRect(zx + 620, zy + 260, 240, 140, 32);
      addZoneSign(scene, zx + 740, zy + 330, 'AMPHITHEATER', 'হাতিরঝিল লেক', '#ffffff');
      break;
    }
    case 'wasa_hq': {
      g.fillStyle(0x0891b2, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 80, zy + 380, 200, 180, 28);
      g.strokeRoundedRect(zx + 80, zy + 380, 200, 180, 28);
      g.fillStyle(0x67e8f9, 0.8);
      g.fillCircle(zx + 180, zy + 470, 60);
      addZoneSign(scene, cx, zy + 170, 'DHAKA WASA HQ', 'ঢাকা ওয়াসা ভবন', '#155e75');
      break;
    }
    case 'high_court': {
      // Historic terracotta red dome courtyard
      g.fillStyle(0xb91c1c, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 480, zy + 240, 260, 180, 18);
      g.strokeRoundedRect(zx + 480, zy + 240, 260, 180, 18);
      g.fillStyle(0xfef3c7, 1);
      g.fillCircle(zx + 610, zy + 330, 56);
      g.strokeCircle(zx + 610, zy + 330, 56);
      addZoneSign(scene, zx + 610, zy + 330, 'COURT', 'হাইকোর্ট', '#7f1d1d');
      addZoneSign(scene, cx, zy + 130, 'HIGH COURT & SUPREME', 'হাইকোর্ট প্রাঙ্গণ', '#78350f');
      break;
    }
    case 'desco_hq': {
      // High-voltage substation pad with amber hazard stripes
      g.fillStyle(0xf59e0b, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 310, zy + 380, 220, 180, 14);
      g.strokeRoundedRect(zx + 310, zy + 380, 220, 180, 14);
      g.fillStyle(0x0f172a, 1);
      g.fillRect(zx + 340, zy + 410, 50, 120);
      g.fillRect(zx + 430, zy + 410, 50, 120);
      addZoneSign(scene, cx, zy + 120, 'DESCO GRID HQ', 'ডেসকো সদর দপ্তর', '#78350f');
      break;
    }
    case 'national_stadium': {
      // Terracotta running track + vibrant football pitch + VIP pavilion
      g.fillStyle(0xc2410c, 0.85);
      g.fillRoundedRect(zx + 60, zy + 70, 680, 610, 140);
      g.fillStyle(0x16a34a, 1);
      g.fillRoundedRect(zx + 120, zy + 130, 560, 490, 90);
      g.lineStyle(4, 0xffffff, 0.9);
      g.strokeRect(zx + 170, zy + 175, 460, 400);
      g.beginPath();
      g.moveTo(zx + 400, zy + 175);
      g.lineTo(zx + 400, zy + 575);
      g.strokePath();
      g.strokeCircle(zx + 400, zy + 375, 62);
      // VIP Pavilion
      g.fillStyle(0xf8fafc, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 770, zy + 200, 150, 260, 14);
      g.strokeRoundedRect(zx + 770, zy + 200, 150, 260, 14);
      addZoneSign(scene, zx + 400, zy + 375, "SANOAR CHACHA'S TONG", 'সানোয়ার চাচার চায়ের টং', '#ffffff');
      break;
    }
    case 'sadarghat': {
      // Timber terminal apron + launch shed + Buriganga waterfront glow
      g.fillStyle(0x0284c7, 0.45);
      g.fillRect(zx, zy + zone.h - 110, zone.w, 110);
      g.fillStyle(0x9a3412, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillRoundedRect(zx + 540, zy + 110, 460, 140, 14);
      g.strokeRoundedRect(zx + 540, zy + 110, 460, 140, 14);
      // Stylized moored launch bows along southern edge
      for (const lx of [zx + 240, zx + 560, zx + 980, zx + 1300]) {
        g.fillStyle(0xf8fafc, 1);
        g.lineStyle(3, 0x090d16, 1);
        g.fillRoundedRect(lx - 65, zy + zone.h - 92, 130, 74, 24);
        g.strokeRoundedRect(lx - 65, zy + zone.h - 92, 130, 74, 24);
        g.fillStyle(0x0284c7, 1);
        g.fillRect(lx - 48, zy + zone.h - 70, 96, 16);
      }
      addZoneSign(scene, zx + 770, zy + 180, 'SADARGHAT TERMINAL', 'সদরঘাট লঞ্চ টার্মিনাল', '#fef3c7');
      break;
    }
    case 'tongi_mazar_bosti': {
      // Turag River edge + Shona Banu shrine + gritty alley blocks
      g.fillStyle(0x0f766e, 0.72);
      g.fillRect(zx, zy, 120, zone.h);
      g.fillStyle(0x16a34a, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillCircle(zx + 330, zy + 380, 72);
      g.strokeCircle(zx + 330, zy + 380, 72);
      addZoneSign(scene, cx + 60, cy, 'TONGI MAZAR BOSTI', 'টঙ্গী সোনা বানু মাজার বস্তি', '#fef3c7');
      break;
    }
    default: {
      addZoneSign(scene, cx, cy, zone.label.toUpperCase(), zone.banglaLabel);
    }
  }
}
