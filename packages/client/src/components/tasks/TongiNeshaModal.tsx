import { RefreshCw, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeTongiNeshaAudio,
  playCapPop,
  playCapTwistClick,
  playCoughGag,
  playFoilSizzle,
  playLighterFlick,
  playNeshaCompleteChord,
  playPaperCrushScrub,
  playPlasticBagCrinkle,
  playSyrupGlug,
  startInhaleDraw,
  stopInhaleDraw,
  unlockTongiNeshaAudio,
  updateInhaleDraw,
} from './tongiNesha/tongiNeshaAudio';
import {
  CAP_CENTER_X,
  CAP_CENTER_Y,
  CAP_TARGET_DEG,
  DANDY_SWEET_MAX,
  DANDY_SWEET_MIN,
  DANDY_TARGET_PUFFS,
  FOIL_MAX_X,
  FOIL_MIN_X,
  FOIL_Y,
  NEWSPAPER_RECT,
  PHENSY_MAX_TILT_DEG,
  PHENSY_OVER_TILT_DEG,
  PHENSY_SWEET_MAX_DEG,
  PHENSY_SWEET_MIN_DEG,
  ROLL_STRIP_RECT,
  SCENE_H,
  SCENE_W,
  YABA_ALIGN_RADIUS_PX,
  createInitialNeshaState,
  pickRandomNeshaMode,
  stepNeshaSimulation,
  type NeshaMode,
  type NeshaState,
} from './tongiNesha/tongiNeshaLogic';

let lastNeshaMode: NeshaMode | null = null;

const MODE_META: Record<
  NeshaMode,
  { badgeBn: string; badgeEn: string; accent: string; banter: string }
> = {
  dandy: {
    badgeBn: 'ড্যান্ডি',
    badgeEn: 'DANDY',
    accent: 'bg-amber-400',
    banter:
      'মামা, পলিথিনে চেপে ধরে আস্তে টান দিন — সবুজ দাগে ছাড়বেন, নইলে কাশি উঠবে!',
  },
  ganja: {
    badgeBn: 'গাঁজা',
    badgeEn: 'GANJA',
    accent: 'bg-lime-500',
    banter:
      'আগে খবরের কাগজে ভালো করে ডলে গুঁড়া করুন — তারপর পেঁচিয়ে আগুন ধরান!',
  },
  yaba: {
    badgeBn: 'বাবা',
    badgeEn: 'YABA',
    accent: 'bg-rose-400',
    banter:
      'ফয়েলের নিচে লাইটারের আগুন ঠিক বড়িটার নিচে ধরে রাখুন — ধোঁয়া যেন নষ্ট না হয়!',
  },
  phensedyl: {
    badgeBn: 'ফেনসিডিল',
    badgeEn: 'PHENSEDYL',
    accent: 'bg-red-500',
    banter:
      'ছিপিটা ঘুরিয়ে খুলে তারপর ধীরে ঢালুন — বেশি কাত করলে গলায় আটকে যাবে!',
  },
};

const BANTER_COUGH =
  'হক্ক-হক্ক! আস্তে মামা! পাশের গলিতে পুলিশ টহল দিচ্ছে, আওয়াজ করবেন না!';
const BANTER_WIN =
  'চোখ লাল, মাথা ঝিমঝিম! বস্তির আড্ডা কমপ্লিট — এবার চুপচাপ সরে পড়ুন! 😵‍💫💨';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  color: string,
  rot: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.6;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLighter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  lit: boolean,
  timeSec: number,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Flame
  if (lit) {
    const flicker = Math.sin(timeSec * 34) * 2.2;
    ctx.beginPath();
    ctx.moveTo(-7, -26);
    ctx.quadraticCurveTo(-8, -46, flicker, -58);
    ctx.quadraticCurveTo(8, -46, 7, -26);
    ctx.closePath();
    ctx.fillStyle = '#fb923c';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.5;
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-3.5, -28);
    ctx.quadraticCurveTo(0, -44, 3.5, -28);
    ctx.closePath();
    ctx.fillStyle = '#fef08a';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, -29, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
  }

  // Metal hood
  drawRoundedRect(ctx, -10, -27, 20, 14, 3);
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.fill();
  ctx.stroke();

  // Flint wheel
  ctx.beginPath();
  ctx.arc(7, -22, 4.2, 0, Math.PI * 2);
  ctx.fillStyle = '#64748b';
  ctx.fill();
  ctx.stroke();

  // Red plastic body
  drawRoundedRect(ctx, -11, -14, 22, 44, 5);
  ctx.fillStyle = '#e11d48';
  ctx.fill();
  ctx.stroke();

  // Highlight stripe
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(-7, -10, 4, 34);

  ctx.restore();
}

function drawShantyBackground(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  dizzy: number,
): void {
  // Base corrugated-tin shanty wall (#242228)
  ctx.fillStyle = '#242228';
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Corrugated vertical tin ribs
  for (let x = 0; x < SCENE_W; x += 26) {
    ctx.fillStyle = x % 52 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 0, 12, 232);
  }

  // Wooden alley bench/crate surface
  ctx.fillStyle = '#3e2d22';
  ctx.fillRect(0, 232, SCENE_W, SCENE_H - 232);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 232);
  ctx.lineTo(SCENE_W, 232);
  ctx.stroke();

  // Plank lines
  ctx.strokeStyle = 'rgba(9,13,22,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 268);
  ctx.lineTo(SCENE_W, 268);
  ctx.moveTo(0, 304);
  ctx.lineTo(SCENE_W, 304);
  ctx.stroke();

  // Hanging tungsten bulb cord + warm flickering pool
  const bulbFlicker = 0.88 + Math.sin(timeSec * 19) * 0.05 + Math.sin(timeSec * 7.3) * 0.04;
  const grad = ctx.createRadialGradient(260, 28, 10, 260, 150, 270);
  grad.addColorStop(0, `rgba(254, 240, 138, ${0.34 * bulbFlicker})`);
  grad.addColorStop(0.55, `rgba(245, 158, 11, ${0.12 * bulbFlicker})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(260, 0);
  ctx.lineTo(260, 22);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(260, 29, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#fef9c3';
  ctx.fill();
  ctx.stroke();

  // Subtle chalk wall graffiti doodle in background
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
  ctx.fillText('টঙ্গী বস্তি · সাবধান', 22, 42);
  ctx.restore();

  // Subtle trippy neon-amber corner glow when dizzy builds
  if (dizzy > 0.05) {
    const vig = ctx.createRadialGradient(
      SCENE_W / 2,
      SCENE_H / 2,
      120,
      SCENE_W / 2,
      SCENE_H / 2,
      320,
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(
      1,
      `rgba(251, 191, 36, ${Math.min(0.28, dizzy * 0.28)})`,
    );
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  }
}

function drawDandyScene(
  ctx: CanvasRenderingContext2D,
  state: NeshaState,
  holding: boolean,
): void {
  const { dandy, elapsedSec, coughingMs } = state;

  // Cardboard mat
  drawRoundedRect(ctx, 56, 214, 340, 88, 8);
  ctx.fillStyle = '#8b6f47';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.fill();
  ctx.stroke();

  // Yellow Dandy shoe-glue tube on the left
  ctx.save();
  ctx.translate(118, 224);
  ctx.rotate(-0.22);
  drawRoundedRect(ctx, -46, -18, 84, 34, 6);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.stroke();
  // Red band
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-20, -17, 36, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DANDY', -2, -2);
  ctx.font = 'bold 9px "Hind Siliguri", sans-serif';
  ctx.fillText('জুতার আঠা', -2, 10);
  // Nozzle cap
  drawRoundedRect(ctx, 38, -8, 16, 16, 3);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Crinkled translucent polythene bag in center
  const bagScaleX = 0.72 + dandy.bagInflation * 0.34;
  const bagScaleY = holding ? 1.06 : 0.94 + dandy.bagInflation * 0.08;
  const shakeX = coughingMs > 0 ? Math.sin(elapsedSec * 55) * 7 : 0;

  ctx.save();
  ctx.translate(268 + shakeX, 178);
  ctx.scale(bagScaleX, bagScaleY);

  // Inner yellow-green glue vapor cloud
  const cloudGrad = ctx.createRadialGradient(0, 12, 6, 0, 10, 62);
  cloudGrad.addColorStop(0, `rgba(190, 242, 100, ${0.42 * dandy.fumeDensity})`);
  cloudGrad.addColorStop(0.6, `rgba(250, 204, 21, ${0.28 * dandy.fumeDensity})`);
  cloudGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = cloudGrad;
  ctx.beginPath();
  ctx.arc(0, 12, 60, 0, Math.PI * 2);
  ctx.fill();

  // Bag silhouette
  ctx.beginPath();
  ctx.moveTo(-30, -82);
  ctx.quadraticCurveTo(-68, -28, -62, 46);
  ctx.quadraticCurveTo(-56, 86, 0, 82);
  ctx.quadraticCurveTo(56, 86, 62, 46);
  ctx.quadraticCurveTo(68, -28, 30, -82);
  // Crinkled handles
  ctx.quadraticCurveTo(18, -60, 0, -64);
  ctx.quadraticCurveTo(-18, -60, -30, -82);
  ctx.closePath();
  ctx.fillStyle = 'rgba(254, 249, 195, 0.38)';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.8;
  ctx.fill();
  ctx.stroke();

  // Crinkle highlight lines
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-38, -22);
  ctx.lineTo(-22, 34);
  ctx.moveTo(26, -30);
  ctx.lineTo(36, 22);
  ctx.moveTo(-14, 48);
  ctx.lineTo(14, 52);
  ctx.stroke();

  // Bag mouth ring
  ctx.beginPath();
  ctx.ellipse(0, -72, holding ? 20 : 28, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(163, 230, 53, 0.32)';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.2;
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  // Vertical breath-zone gauge on the right
  const gx = 428;
  const gy = 58;
  const gw = 38;
  const gh = 200;
  drawRoundedRect(ctx, gx, gy, gw, gh, 10);
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.8;
  ctx.fill();
  ctx.stroke();

  // Sweet-spot emerald band [0.62, 0.96] mapped to [0..1.25]
  const mapY = (val: number) => gy + gh - (Math.min(1.25, val) / 1.25) * gh;
  const sweetTop = mapY(DANDY_SWEET_MAX);
  const sweetBot = mapY(DANDY_SWEET_MIN);
  ctx.fillStyle = 'rgba(34, 197, 94, 0.55)';
  ctx.fillRect(gx + 3, sweetTop, gw - 6, sweetBot - sweetTop);

  // Danger red band [1.05..1.25]
  const dangerBot = mapY(1.05);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.6)';
  ctx.fillRect(gx + 3, gy + 3, gw - 6, dangerBot - gy - 3);

  // Active level fill
  if (dandy.inhaleGauge > 0) {
    const curY = mapY(dandy.inhaleGauge);
    const fillColor =
      dandy.inhaleGauge > 1.05
        ? '#ef4444'
        : dandy.inhaleGauge >= DANDY_SWEET_MIN && dandy.inhaleGauge <= DANDY_SWEET_MAX
          ? '#4ade80'
          : '#facc15';
    ctx.fillStyle = fillColor;
    ctx.fillRect(gx + 7, curY, gw - 14, gy + gh - curY - 3);
  }

  // Marker ticks
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx - 3, sweetTop);
  ctx.lineTo(gx + gw + 3, sweetTop);
  ctx.moveTo(gx - 3, sweetBot);
  ctx.lineTo(gx + gw + 3, sweetBot);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 11px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('টান মিটার', gx + gw / 2, gy - 10);

  // Bottom prompt
  ctx.fillStyle = coughingMs > 0 ? '#fca5a5' : '#fef08a';
  ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    coughingMs > 0
      ? 'হক্ক-হক্ক! বেশি টেনে ফেলেছেন!'
      : holding
        ? 'সবুজ দাগে পৌঁছালে ছেড়ে দিন!'
        : `পলিথিনে চেপে ধরে রাখুন / SPACE (${dandy.puffsDone}/${DANDY_TARGET_PUFFS})`,
    240,
    314,
  );
}

function drawGanjaScene(
  ctx: CanvasRenderingContext2D,
  state: NeshaState,
  holding: boolean,
): void {
  const { ganja, elapsedSec } = state;

  // Torn newspaper sheet
  ctx.save();
  ctx.translate(NEWSPAPER_RECT.x, NEWSPAPER_RECT.y);
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(24, 0);
  ctx.lineTo(NEWSPAPER_RECT.w - 14, 4);
  ctx.lineTo(NEWSPAPER_RECT.w, 18);
  ctx.lineTo(NEWSPAPER_RECT.w - 8, NEWSPAPER_RECT.h - 10);
  ctx.lineTo(NEWSPAPER_RECT.w - 28, NEWSPAPER_RECT.h);
  ctx.lineTo(14, NEWSPAPER_RECT.h - 4);
  ctx.lineTo(0, NEWSPAPER_RECT.h - 20);
  ctx.closePath();
  ctx.fillStyle = '#e7e2d3';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.8;
  ctx.fill();
  ctx.stroke();

  // Newspaper header
  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 15px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('দৈনিক ঢাকা · ব্রেকিং নিউজ', NEWSPAPER_RECT.w / 2, 24);
  ctx.fillStyle = 'rgba(31,41,55,0.22)';
  for (let y = 36; y < NEWSPAPER_RECT.h - 14; y += 12) {
    ctx.fillRect(18, y, NEWSPAPER_RECT.w - 36, 4);
  }
  ctx.restore();

  if (ganja.stage === 'crush') {
    // Draw herb clumps and twigs
    for (const c of ganja.clumps) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      if (c.kind === 'twig') {
        drawRoundedRect(ctx, -c.radius, -3.5, c.radius * 2, 7, 3);
        ctx.fillStyle = '#78350f';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#3f6212';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2.2;
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-c.radius * 0.25, -c.radius * 0.2, c.radius * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = '#65a30d';
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `ধাপ ১/৩: কাগজের ওপর ঘষে গুঁড়া করুন (${Math.round(ganja.crushProgress * 100)}%)`,
      SCENE_W / 2,
      308,
    );
  } else if (ganja.stage === 'roll') {
    const p = ganja.rollProgress;
    const h = 58 - p * 36;
    const cy = 180;

    // Flat paper trough curling into tight cylinder
    drawRoundedRect(
      ctx,
      ROLL_STRIP_RECT.x + 16,
      cy - h / 2,
      ROLL_STRIP_RECT.w - 32,
      h,
      h / 2,
    );
    ctx.fillStyle = p > 0.6 ? '#f5f5f4' : '#fef9c3';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.8;
    ctx.fill();
    ctx.stroke();

    // Visible green strip shrinking inside as paper wraps over it
    if (p < 0.85) {
      drawRoundedRect(
        ctx,
        ROLL_STRIP_RECT.x + 36,
        cy - (h * 0.45) / 2,
        ROLL_STRIP_RECT.w - 82,
        Math.max(5, h * 0.45),
        4,
      );
      ctx.fillStyle = '#4d7c0f';
      ctx.fill();
    }

    // Cardboard filter tip on left
    drawRoundedRect(ctx, ROLL_STRIP_RECT.x + 16, cy - h / 2, 34, h, 4);
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.2;
    ctx.fill();
    ctx.stroke();

    // Animated swipe arrows
    const arrowX = 185 + ((elapsedSec * 90) % 150);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(arrowX - 24, 118);
    ctx.lineTo(arrowX + 18, 118);
    ctx.lineTo(arrowX + 8, 110);
    ctx.moveTo(arrowX + 18, 118);
    ctx.lineTo(arrowX + 8, 126);
    ctx.stroke();

    ctx.fillStyle = '#bef264';
    ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `ধাপ ২/৩: ডানে-বামে বা উপরে টেনে পেঁচান (${Math.round(p * 100)}%)`,
      SCENE_W / 2,
      308,
    );
  } else {
    // Stage 3: Light the rolled cone
    const p = ganja.lightProgress;

    // Rolled cone
    ctx.save();
    ctx.translate(250, 178);
    ctx.beginPath();
    ctx.moveTo(-98, -10);
    ctx.lineTo(94, -18);
    ctx.lineTo(94, 18);
    ctx.lineTo(-98, 10);
    ctx.closePath();
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.8;
    ctx.fill();
    ctx.stroke();

    // Filter mouthpiece
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-98, -9, 34, 18);

    // Glowing ember tip
    ctx.beginPath();
    ctx.arc(94, 0, 14 + p * 6, 0, Math.PI * 2);
    ctx.fillStyle = holding ? '#f97316' : '#7f1d1d';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.2;
    ctx.fill();
    ctx.stroke();

    if (holding || p > 0.1) {
      ctx.beginPath();
      ctx.arc(95, 0, 7 + Math.sin(elapsedSec * 25) * 2, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
    }
    ctx.restore();

    // Lighter next to tip
    drawLighter(ctx, 378, holding ? 236 : 254, holding, elapsedSec, 0.95);

    // Cartoon smoke rings
    for (const r of ganja.smokeRings) {
      const t = r.age / r.life;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t) * 0.85;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius * 1.45, r.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `ধাপ ৩/৩: চেপে ধরে / SPACE আগুন ধরান (${Math.round(p * 100)}%)`,
      SCENE_W / 2,
      308,
    );
  }
}

function drawYabaScene(
  ctx: CanvasRenderingContext2D,
  state: NeshaState,
): void {
  const { yaba, elapsedSec } = state;

  // Crinkled silver foil strip
  ctx.save();
  drawRoundedRect(ctx, FOIL_MIN_X - 8, FOIL_Y - 12, FOIL_MAX_X - FOIL_MIN_X + 16, 26, 6);
  const foilGrad = ctx.createLinearGradient(FOIL_MIN_X, FOIL_Y - 12, FOIL_MAX_X, FOIL_Y + 14);
  foilGrad.addColorStop(0, '#94a3b8');
  foilGrad.addColorStop(0.35, '#f1f5f9');
  foilGrad.addColorStop(0.65, '#cbd5e1');
  foilGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = foilGrad;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.fill();
  ctx.stroke();

  // Crinkle shimmer lines
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1.5;
  for (let x = FOIL_MIN_X + 18; x < FOIL_MAX_X - 10; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, FOIL_Y - 9);
    ctx.lineTo(x + 12, FOIL_Y + 11);
    ctx.stroke();
  }

  // Burnt caramel trail
  for (const t of yaba.burntTrail) {
    const a = Math.max(0, 1 - t.age / 2.6) * 0.72;
    ctx.fillStyle = `rgba(120, 53, 15, ${a})`;
    ctx.beginPath();
    ctx.ellipse(t.x, FOIL_Y - 3, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Alignment bracket guide on foil
  const aligned = yaba.isAligned;
  ctx.save();
  ctx.strokeStyle = aligned ? '#4ade80' : 'rgba(248, 250, 252, 0.35)';
  ctx.lineWidth = aligned ? 3 : 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(yaba.pillX - YABA_ALIGN_RADIUS_PX, FOIL_Y + 22);
  ctx.lineTo(yaba.pillX + YABA_ALIGN_RADIUS_PX, FOIL_Y + 22);
  ctx.stroke();
  ctx.restore();

  // Pink R-7 tablet gliding on foil
  ctx.save();
  ctx.translate(yaba.pillX, FOIL_Y - 12);
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 8.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = aligned ? '#fb7185' : '#e11d48';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff1f2';
  ctx.font = 'bold 7px "Space Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('R-7', 0, 2.5);
  ctx.restore();

  // Diagonal plastic straw hovering above pill
  ctx.save();
  ctx.translate(yaba.pillX + 26, 122);
  ctx.rotate(0.45);
  drawRoundedRect(ctx, -6, -72, 12, 92, 4);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.2;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Mini lighter gliding underneath foil
  drawLighter(ctx, yaba.lighterX, FOIL_Y + 58, yaba.flameActive, elapsedSec, 0.9);

  // Prompt
  ctx.fillStyle = aligned ? '#4ade80' : '#fda4af';
  ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    aligned
      ? `ধোঁয়া উঠছে! ধরে রাখুন (${Math.round(yaba.vaporProgress * 100)}%)`
      : `মাউস বা ← → দিয়ে লাইটারটা বড়িটার নিচে রাখুন (${Math.round(yaba.vaporProgress * 100)}%)`,
    SCENE_W / 2,
    314,
  );
}

function drawPhensedylScene(
  ctx: CanvasRenderingContext2D,
  state: NeshaState,
  holding: boolean,
): void {
  const { phensedyl, elapsedSec } = state;
  const cx = CAP_CENTER_X;
  const cy = 200;

  ctx.save();
  ctx.translate(cx, cy);
  if (phensedyl.stage === 'chug') {
    ctx.rotate((phensedyl.tiltDeg * Math.PI) / 180);
  }

  // Bottle body (dark amber glass)
  drawRoundedRect(ctx, -40, -40, 80, 118, 16);
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();

  // Inner draining crimson-brown syrup level
  const liquidFrac = Math.max(0.06, 1 - phensedyl.gulpProgress);
  const liquidH = 92 * liquidFrac;
  drawRoundedRect(ctx, -35, 72 - liquidH, 70, liquidH, 10);
  ctx.fillStyle = '#991b1b';
  ctx.fill();

  // Gloss highlight on glass
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  drawRoundedRect(ctx, -29, -30, 10, 96, 5);
  ctx.fill();

  // Comic label
  drawRoundedRect(ctx, -34, -8, 68, 52, 6);
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.2;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b91c1c';
  ctx.font = 'bold 12px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PHENSY', 0, 14);
  ctx.fillStyle = '#090d16';
  ctx.font = 'bold 10px "Hind Siliguri", sans-serif';
  ctx.fillText('ফেনসি ১০০ মি.লি.', 0, 32);

  // Bottle neck
  drawRoundedRect(ctx, -18, -82, 36, 46, 5);
  ctx.fillStyle = '#92400e';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.8;
  ctx.fill();
  ctx.stroke();

  // Aluminum cap while still twisting
  if (!phensedyl.capPopped) {
    ctx.save();
    ctx.translate(0, -82);
    ctx.rotate((phensedyl.capAngleVisualDeg * Math.PI) / 180);
    drawRoundedRect(ctx, -22, -16, 44, 24, 5);
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.6;
    ctx.fill();
    ctx.stroke();
    // Ridges
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    for (let rx = -14; rx <= 14; rx += 7) {
      ctx.beginPath();
      ctx.moveTo(rx, -13);
      ctx.lineTo(rx, 5);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // Popped flying cap
  if (phensedyl.capPopped && phensedyl.capPopY < SCENE_H + 40) {
    ctx.save();
    ctx.translate(phensedyl.capPopX, phensedyl.capPopY);
    ctx.rotate(phensedyl.capPopRot);
    drawRoundedRect(ctx, -20, -10, 40, 20, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.4;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (phensedyl.stage === 'twist_cap') {
    const pct = Math.min(1, phensedyl.capAngleTotalDeg / CAP_TARGET_DEG);
    // Circular twist arrows around cap
    ctx.save();
    ctx.translate(CAP_CENTER_X, CAP_CENTER_Y);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 44, -Math.PI * 0.8 + elapsedSec * 1.4, Math.PI * 0.3 + elapsedSec * 1.4);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `ধাপ ১/২: ছিপির ওপর গোল ঘোরান বা ডানে-বামে টানুন (${Math.round(pct * 100)}%)`,
      SCENE_W / 2,
      314,
    );
  } else {
    // Tilt arc gauge on right
    const ax = 428;
    const ay = 190;
    const ar = 66;
    const toRad = (deg: number) => (-90 + deg) * (Math.PI / 180);

    ctx.save();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ax, ay, ar, toRad(0), toRad(PHENSY_MAX_TILT_DEG));
    ctx.stroke();

    // Sweet spot green arc
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(ax, ay, ar, toRad(PHENSY_SWEET_MIN_DEG), toRad(PHENSY_SWEET_MAX_DEG));
    ctx.stroke();

    // Danger red arc
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(ax, ay, ar, toRad(PHENSY_OVER_TILT_DEG), toRad(PHENSY_MAX_TILT_DEG));
    ctx.stroke();

    // Needle
    const nr = toRad(phensedyl.tiltDeg);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + Math.cos(nr) * (ar + 8), ay + Math.sin(nr) * (ar + 8));
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = phensedyl.gagMs > 0 ? '#fca5a5' : holding ? '#4ade80' : '#fef08a';
    ctx.font = 'bold 13px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      phensedyl.gagMs > 0
        ? 'হক্ক! বেশি কাত হয়ে গেছে — ধীরে ঢালুন!'
        : `ধাপ ২/২: চেপে ধরে / SPACE সবুজ দাগে কাত করুন (${Math.round(phensedyl.gulpProgress * 100)}%)`,
      SCENE_W / 2,
      314,
    );
  }
}

export function TongiNeshaModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const startTask = useGameStore((s) => s.startTask);
  const completeTask = useGameStore((s) => s.completeTask);

  const [mode, setMode] = useState<NeshaMode>(() => {
    const picked = pickRandomNeshaMode(lastNeshaMode);
    lastNeshaMode = picked;
    return picked;
  });
  const [progressPct, setProgressPct] = useState(0);
  const [dizzyUi, setDizzyUi] = useState(0);
  const [banter, setBanter] = useState(() => MODE_META[mode].banter);
  const [won, setWon] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<NeshaState>(createInitialNeshaState(mode));
  const inputRef = useRef({
    holding: false,
    pointerActive: false,
    pointerX: 260,
    pointerY: 180,
    prevPointerX: 260,
    prevPointerY: 180,
    pendingDx: 0,
    pendingDy: 0,
    pendingDist: 0,
    pendingCapDeltaDeg: 0,
    arrowDir: 0 as -1 | 0 | 1,
    spaceHeld: false,
  });
  const winTimeoutRef = useRef<number | null>(null);
  const coughResetRef = useRef<number | null>(null);
  const completedEmittedRef = useRef(false);
  const uiSyncTimerRef = useRef(0);

  const resetForMode = useCallback((nextMode: NeshaMode) => {
    disposeTongiNeshaAudio();
    lastNeshaMode = nextMode;
    stateRef.current = createInitialNeshaState(nextMode);
    inputRef.current.holding = false;
    inputRef.current.pendingDx = 0;
    inputRef.current.pendingDy = 0;
    inputRef.current.pendingDist = 0;
    inputRef.current.pendingCapDeltaDeg = 0;
    setMode(nextMode);
    setProgressPct(0);
    setDizzyUi(0);
    setBanter(MODE_META[nextMode].banter);
    setWon(false);
  }, []);

  const handleReroll = useCallback(() => {
    if (completedEmittedRef.current) return;
    resetForMode(pickRandomNeshaMode(mode));
  }, [mode, resetForMode]);

  useEffect(() => {
    startTask('tongi_bosti_nesha');
    return () => {
      disposeTongiNeshaAudio();
      if (winTimeoutRef.current !== null) window.clearTimeout(winTimeoutRef.current);
      if (coughResetRef.current !== null) window.clearTimeout(coughResetRef.current);
    };
  }, [startTask]);

  useEffect(() => {
    const onBlur = () => {
      inputRef.current.holding = false;
      inputRef.current.spaceHeld = false;
      inputRef.current.arrowDir = 0;
      disposeTongiNeshaAudio();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        unlockTongiNeshaAudio();
        inputRef.current.spaceHeld = true;
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        inputRef.current.arrowDir = -1;
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        inputRef.current.arrowDir = 1;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        inputRef.current.spaceHeld = false;
      } else if (e.code === 'ArrowLeft' && inputRef.current.arrowDir === -1) {
        inputRef.current.arrowDir = 0;
      } else if (e.code === 'ArrowRight' && inputRef.current.arrowDir === 1) {
        inputRef.current.arrowDir = 0;
      }
    };

    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * SCENE_W;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * SCENE_H;
    return { x, y };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    unlockTongiNeshaAudio();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const { x, y } = toCanvasCoords(e);
    const inp = inputRef.current;
    inp.holding = true;
    inp.pointerActive = true;
    inp.pointerX = x;
    inp.pointerY = y;
    inp.prevPointerX = x;
    inp.prevPointerY = y;

    if (stateRef.current.mode === 'dandy') {
      playPlasticBagCrinkle();
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toCanvasCoords(e);
    const inp = inputRef.current;
    const dx = x - inp.prevPointerX;
    const dy = y - inp.prevPointerY;
    inp.pointerActive = true;

    if (inp.holding) {
      inp.pendingDx += dx;
      inp.pendingDy += dy;
      inp.pendingDist += Math.hypot(dx, dy);

      if (
        stateRef.current.mode === 'phensedyl' &&
        stateRef.current.phensedyl.stage === 'twist_cap'
      ) {
        const a0 = Math.atan2(
          inp.prevPointerY - CAP_CENTER_Y,
          inp.prevPointerX - CAP_CENTER_X,
        );
        const a1 = Math.atan2(y - CAP_CENTER_Y, x - CAP_CENTER_X);
        let dRad = a1 - a0;
        if (dRad > Math.PI) dRad -= Math.PI * 2;
        if (dRad < -Math.PI) dRad += Math.PI * 2;
        inp.pendingCapDeltaDeg += (dRad * 180) / Math.PI;
      }
    }

    inp.pointerX = x;
    inp.pointerY = y;
    inp.prevPointerX = x;
    inp.prevPointerY = y;
  };

  const onPointerUpOrCancel = () => {
    inputRef.current.holding = false;
  };

  const onPointerLeave = () => {
    if (!inputRef.current.holding) {
      inputRef.current.pointerActive = false;
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(SCENE_W * dpr);
    canvas.height = Math.round(SCENE_H * dpr);

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const inp = inputRef.current;
      const holding = inp.holding || inp.spaceHeld;

      const stepRes = stepNeshaSimulation(stateRef.current, dtSec, {
        holding,
        pointerActive: inp.pointerActive,
        pointerX: inp.pointerX,
        pointerY: inp.pointerY,
        dragDx: inp.pendingDx,
        dragDy: inp.pendingDy,
        dragDistPx: inp.pendingDist,
        arrowDir: inp.arrowDir,
        capDeltaDeg: inp.pendingCapDeltaDeg,
      });
      inp.pendingDx = 0;
      inp.pendingDy = 0;
      inp.pendingDist = 0;
      inp.pendingCapDeltaDeg = 0;

      stateRef.current = stepRes.state;
      const s = stepRes.state;

      // Update continuous inhale audio
      if (s.mode === 'dandy' && holding && s.coughingMs <= 0 && !s.completed) {
        startInhaleDraw();
        updateInhaleDraw(Math.min(1, s.dandy.inhaleGauge));
      } else if (s.mode === 'yaba' && s.yaba.isAligned && !s.completed) {
        startInhaleDraw();
        updateInhaleDraw(0.65);
      } else {
        stopInhaleDraw();
      }

      // Handle discrete events
      for (const ev of stepRes.events) {
        switch (ev.type) {
          case 'dandy_puff':
            playPlasticBagCrinkle();
            break;
          case 'dandy_cough':
          case 'phensedyl_gag':
            playCoughGag();
            setBanter(BANTER_COUGH);
            if (coughResetRef.current !== null) {
              window.clearTimeout(coughResetRef.current);
            }
            coughResetRef.current = window.setTimeout(() => {
              if (!completedEmittedRef.current) {
                setBanter(MODE_META[stateRef.current.mode].banter);
              }
            }, 1400);
            break;
          case 'ganja_scrub':
            playPaperCrushScrub();
            break;
          case 'ganja_stage':
            playPlasticBagCrinkle();
            break;
          case 'lighter_flick':
            playLighterFlick();
            break;
          case 'yaba_sizzle':
            playFoilSizzle(ev.active);
            break;
          case 'cap_click':
            playCapTwistClick();
            break;
          case 'cap_pop':
            playCapPop();
            break;
          case 'syrup_glug':
            playSyrupGlug();
            break;
          case 'completed':
            if (!completedEmittedRef.current) {
              completedEmittedRef.current = true;
              disposeTongiNeshaAudio();
              playNeshaCompleteChord();
              setWon(true);
              setProgressPct(100);
              setDizzyUi(1);
              setBanter(BANTER_WIN);
              winTimeoutRef.current = window.setTimeout(() => {
                completeTask('tongi_bosti_nesha');
                setActiveModal(null);
              }, 700);
            }
            break;
        }
      }

      // Sync React HUD bars at ~12 Hz
      uiSyncTimerRef.current += dtSec;
      if (uiSyncTimerRef.current >= 0.08 && !completedEmittedRef.current) {
        uiSyncTimerRef.current = 0;
        let pct = 0;
        if (s.mode === 'dandy') {
          pct = (s.dandy.puffsDone / DANDY_TARGET_PUFFS) * 100;
        } else if (s.mode === 'ganja') {
          pct =
            ((s.ganja.crushProgress +
              s.ganja.rollProgress +
              s.ganja.lightProgress) /
              3) *
            100;
        } else if (s.mode === 'yaba') {
          pct = s.yaba.vaporProgress * 100;
        } else {
          const capPct = Math.min(1, s.phensedyl.capAngleTotalDeg / CAP_TARGET_DEG);
          pct = ((capPct + s.phensedyl.gulpProgress) / 2) * 100;
        }
        setProgressPct(Math.round(pct));
        setDizzyUi(s.dizzyIntensity);
      }

      // Render DPR-scaled scene
      ctx.save();
      ctx.scale(dpr, dpr);

      if (s.dizzyIntensity > 0.25 && !s.completed) {
        const wobbleX = Math.sin(s.elapsedSec * 3.1) * s.dizzyIntensity * 2.2;
        const wobbleY = Math.cos(s.elapsedSec * 2.6) * s.dizzyIntensity * 1.4;
        ctx.translate(wobbleX, wobbleY);
      }

      drawShantyBackground(ctx, s.elapsedSec, s.dizzyIntensity);

      if (s.mode === 'dandy') {
        drawDandyScene(ctx, s, holding);
      } else if (s.mode === 'ganja') {
        drawGanjaScene(ctx, s, holding);
      } else if (s.mode === 'yaba') {
        drawYabaScene(ctx, s);
      } else {
        drawPhensedylScene(ctx, s, holding);
      }

      // Shared vapor/smoke/splash particles
      for (const p of s.particles) {
        const t = p.age / p.life;
        ctx.save();
        ctx.globalAlpha = Math.max(0, (1 - t) * p.alpha);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }

      // Trippy dizzy corner stars
      if (s.dizzyIntensity > 0.22) {
        const a = Math.min(0.9, s.dizzyIntensity);
        ctx.save();
        ctx.globalAlpha = a;
        drawStar(ctx, 42, 66, 10, 4, '#fde047', s.elapsedSec * 1.8);
        drawStar(ctx, 478, 52, 9, 3.8, '#bef264', -s.elapsedSec * 1.5);
        drawStar(ctx, 474, 246, 11, 4.5, '#fb7185', s.elapsedSec * 2.1);
        ctx.restore();
      }

      // Victory overlay stamp
      if (s.completed) {
        ctx.save();
        ctx.fillStyle = 'rgba(9,13,22,0.45)';
        ctx.fillRect(0, 0, SCENE_W, SCENE_H);
        drawRoundedRect(ctx, 112, 116, 296, 86, 18);
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 4;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#090d16';
        ctx.font = 'bold 28px "Hind Siliguri", "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('জমে গেছে! 😵‍💫💨', SCENE_W / 2, 168);
        ctx.restore();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [completeTask, setActiveModal]);

  const meta = MODE_META[mode];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tongi Bosti Addakhana"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/75 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        className="w-full max-w-xl overflow-hidden rounded-3xl border-[3px] border-outline bg-[#E9E5DA] text-outline shadow-[0_8px_0_0_#090d16]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-[3px] border-outline bg-[#dfd9c8] px-3 py-2.5 sm:px-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border-2 border-outline px-2.5 py-0.5 font-bangla text-xs font-extrabold text-outline shadow-[0_2px_0_0_#090d16] ${meta.accent}`}
            >
              {meta.badgeBn} · {meta.badgeEn}
            </span>
            <div>
              <h2 className="font-bangla text-sm font-extrabold leading-tight text-outline sm:text-base">
                টঙ্গী বস্তির আড্ডাখানা
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!won && (
              <button
                type="button"
                onClick={handleReroll}
                title="রোল পাল্টান"
                className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-amber-300 text-outline shadow-[0_3px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-0.5"
              >
                <RefreshCw className="h-4 w-4 stroke-3" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Close"
              className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-panic text-white shadow-[0_3px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-0.5"
            >
              <X className="h-5 w-5 stroke-3" />
            </button>
          </div>
        </div>

        {/* Banter strip */}
        <div className="flex items-center gap-2 border-b-[3px] border-outline bg-amber-100 px-3 py-2 sm:px-4">
          <span className="shrink-0 rounded-lg border-2 border-outline bg-amber-300 px-2 py-0.5 font-bangla text-[11px] font-extrabold text-outline">
            বস্তির পাহারাদার
          </span>
          <p className="font-bangla text-xs font-bold leading-snug text-outline sm:text-[13px]">
            {banter}
          </p>
        </div>

        {/* Interactive Canvas */}
        <div className="bg-[#242228] p-2.5 sm:p-3">
          <div
            className="relative mx-auto overflow-hidden rounded-2xl border-[3px] border-outline bg-[#242228]"
            style={{
              boxShadow:
                dizzyUi > 0.2
                  ? `0 0 ${Math.round(dizzyUi * 18)}px rgba(251, 191, 36, ${Math.min(0.65, dizzyUi * 0.65)})`
                  : undefined,
            }}
          >
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUpOrCancel}
              onPointerCancel={onPointerUpOrCancel}
              onPointerLeave={onPointerLeave}
              className="block aspect-520/330 w-full cursor-pointer touch-none select-none"
            />
          </div>

          {/* Progress Bar */}
          <div className="mt-2.5 flex items-center gap-2.5">
            <span className="shrink-0 font-mono text-[11px] font-bold text-amber-200">
              {progressPct}%
            </span>
            <div className="h-3.5 flex-1 overflow-hidden rounded-full border-2 border-outline bg-slate-900">
              <div
                className="h-full bg-civic transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="shrink-0 font-mono text-[10px] font-bold uppercase text-slate-300">
              {won ? 'DONE' : mode === 'yaba' ? 'MOUSE / ←→' : 'HOLD / DRAG'}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
