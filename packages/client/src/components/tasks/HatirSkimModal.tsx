import type { TaskId } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeHatirSkimAudio,
  playBasketDump,
  playDuckQuack,
  playLakeCleanVictory,
  playTrashScoop,
  startWaterSwish,
  stopWaterSwish,
  unlockHatirSkimAudio,
  updateWaterSwish,
} from './hatirSkim/hatirSkimAudio';
import {
  BASKET_X,
  NET_CAPACITY,
  NET_DUMP_ANIM_SEC,
  NET_RADIUS_PX,
  SCENE_H,
  SCENE_W,
  TARGET_COLLECT,
  createInitialSkimState,
  getBasketY,
  stepSkimSimulation,
  type HatirSkimState,
  type LakeDuck,
  type LakeTrashItem,
} from './hatirSkim/hatirSkimLogic';

const TOUCH_NET_OFFSET_Y = -26;

const BANTER_START =
  'হাতিরঝিল গার্ড: বোট ছাড়ার আগে জাল ঘুরিয়ে ভাসমান বোতল আর চিপসের প্যাকেট ঝুড়িতে তুলুন!';
const BANTER_NET_FULL =
  'জাল ভরে গেছে! ডানের ভাসমান ঝুড়ির ওপর নিয়ে ঢেলে দিন →';
const BANTER_DUCK =
  'প্যাক-প্যাক! আরে মামা, হাঁসটাকে নয় — প্লাস্টিক বোতল তুলুন!';
const BANTER_WIN =
  'বাহ! হাতিরঝিলের পানি এখন টলটলে নীল — বাতাসও পরিষ্কার! 🌊✨';

interface HatirSkimModalProps {
  taskId?: TaskId;
  subtitleBn?: string;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * Math.min(Math.max(t, 0), 1));
}

function lerpWaterColor(purity: number): string {
  // Murky algal olive-green #4f6d4a (79,109,74) -> clear teal-blue #3898b8 (56,152,184)
  const r = lerpChannel(79, 56, purity);
  const g = lerpChannel(109, 152, purity);
  const b = lerpChannel(74, 184, purity);
  return `rgb(${r}, ${g}, ${b})`;
}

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

function drawLakeBackdrop(
  ctx: CanvasRenderingContext2D,
  state: HatirSkimState,
): void {
  const p = state.waterPurity;

  // Dynamic color-transitioning water surface
  ctx.fillStyle = lerpWaterColor(p);
  ctx.fillRect(0, 28, SCENE_W, SCENE_H - 28);

  // Subtle depth shading toward bottom edge
  const depthGrad = ctx.createLinearGradient(0, 28, 0, SCENE_H);
  depthGrad.addColorStop(0, `rgba(255,255,255,${(0.1 + p * 0.14).toFixed(2)})`);
  depthGrad.addColorStop(1, 'rgba(9, 13, 22, 0.22)');
  ctx.fillStyle = depthGrad;
  ctx.fillRect(0, 28, SCENE_W, SCENE_H - 28);

  // Faint reflection of Hatirjheel's iconic white curved arch bridge along upper shoreline
  ctx.save();
  ctx.strokeStyle = `rgba(241, 245, 249, ${(0.18 + p * 0.16).toFixed(2)})`;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(26, 48);
  ctx.quadraticCurveTo(212, 102, 398, 48);
  ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const px = 64 + i * 42;
    ctx.beginPath();
    ctx.moveTo(px, 34);
    ctx.lineTo(px, 74 - Math.abs(i - 3.5) * 6);
    ctx.stroke();
  }
  ctx.restore();

  // Animated horizontal specular wave glints
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.12 + p * 0.22).toFixed(2)})`;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const wx = ((i * 73 + state.elapsedSec * (14 + (i % 3) * 4)) % 390) + 18;
    const wy = 58 + (i % 6) * 42 + Math.sin(state.elapsedSec * 2 + i) * 3;
    const len = 18 + (i % 3) * 10;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + len, wy);
    ctx.stroke();
  }
  ctx.restore();

  // Top curved concrete Hatirjheel lakeside walkway promenade
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, SCENE_W, 30);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 26, SCENE_W, 6);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.lineTo(SCENE_W, 32);
  ctx.stroke();

  // Tiny lakeside railing posts
  for (let rx = 20; rx < 410; rx += 46) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(rx, 8, 6, 16);
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(rx, 8, 6, 16);
  }

  // Right floating wooden collection pontoon margin
  ctx.fillStyle = '#8b5e34';
  ctx.fillRect(512, 32, 28, SCENE_H - 32);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(512, 32);
  ctx.lineTo(512, SCENE_H);
  ctx.stroke();
  for (let py = 54; py < SCENE_H; py += 26) {
    ctx.strokeStyle = 'rgba(9, 13, 22, 0.3)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(512, py);
    ctx.lineTo(540, py);
    ctx.stroke();
  }

  // Bottom shoreline concrete curb
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 314, 512, 16);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 314);
  ctx.lineTo(512, 314);
  ctx.stroke();

  // Left edge subtle boundary curb
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 32, 12, 282);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, 32);
  ctx.lineTo(12, 314);
  ctx.stroke();
}

function drawTrashItem(
  ctx: CanvasRenderingContext2D,
  item: LakeTrashItem,
  timeSec: number,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(item.x, item.y + (item.status === 'floating' ? Math.sin(timeSec * 3.1 + item.bobPhase) * 2 : 0));
  ctx.rotate(item.angleRad);
  ctx.scale(scale, scale);

  // Soft water-reflection halo rim for floating items
  if (item.status === 'floating') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, item.radius, item.radius * 0.65, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2;

  if (item.kind === 'plastic_bottle') {
    // Crushed translucent blue-clear PET bottle with red cap
    drawRoundedRect(ctx, -12, -6, 20, 12, 4);
    ctx.fillStyle = 'rgba(147, 197, 253, 0.9)';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(-5, -5.5, 6, 11);
    ctx.fillStyle = '#dc2626';
    drawRoundedRect(ctx, 8, -3.5, 5, 7, 1.5);
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'chips_packet') {
    // Bright yellow/crimson crinkled আলু চিপস foil pouch
    drawRoundedRect(ctx, -11, -12, 22, 24, 3);
    ctx.fillStyle = '#facc15';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-9, -4, 18, 8);
    ctx.fillStyle = '#fef9c3';
    ctx.font = '800 5.5px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('চিপস', 0, 0.5);
  } else if (item.kind === 'polythene_bag') {
    // Billowing pale-pink/white Dhaka market polythene bag
    ctx.beginPath();
    ctx.moveTo(-8, -11);
    ctx.lineTo(-4, -14);
    ctx.lineTo(-2, -8);
    ctx.lineTo(2, -8);
    ctx.lineTo(4, -14);
    ctx.lineTo(8, -11);
    ctx.quadraticCurveTo(14, 2, 10, 11);
    ctx.quadraticCurveTo(0, 14, -10, 11);
    ctx.quadraticCurveTo(-14, 2, -8, -11);
    ctx.closePath();
    ctx.fillStyle = 'rgba(251, 207, 232, 0.88)';
    ctx.fill();
    ctx.stroke();
  } else if (item.kind === 'foam_cup') {
    // Tipped white-and-red disposable tea cup
    ctx.beginPath();
    ctx.moveTo(-9, -8);
    ctx.lineTo(9, -6);
    ctx.lineTo(7, 8);
    ctx.lineTo(-7, 6);
    ctx.closePath();
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-6, -1.5, 12, 3);
  } else {
    // Crushed emerald/crimson beverage can
    drawRoundedRect(ctx, -10, -6.5, 20, 13, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-10, -5.5, 3, 11);
    ctx.fillRect(7, -5.5, 3, 11);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -3);
    ctx.lineTo(4, 3);
    ctx.stroke();
  }

  ctx.restore();
}

function drawDuck(
  ctx: CanvasRenderingContext2D,
  duck: LakeDuck,
  celebrating: boolean,
): void {
  const hopLift =
    duck.hopTimerSec > 0 ? Math.sin((duck.hopTimerSec / 0.65) * Math.PI) * 14 : 0;

  ctx.save();
  ctx.translate(duck.x, duck.y - hopLift);

  // Twin V-wake ripples behind paddling duck
  const wakeDir = duck.facingLeft ? 1 : -1;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(wakeDir * 10, 4);
  ctx.lineTo(wakeDir * 24, 12);
  ctx.moveTo(wakeDir * 10, 4);
  ctx.lineTo(wakeDir * 24, -4);
  ctx.stroke();

  if (duck.facingLeft) ctx.scale(-1, 1);

  // Body
  ctx.fillStyle = '#fef9c3';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wing accent
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  ctx.ellipse(-2, 2, 6, 4, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.arc(9, -7, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Orange beak
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.moveTo(15, -7);
  ctx.lineTo(22, -5.5);
  ctx.lineTo(15, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cute eye
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(11, -8.5, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Floating heart bubble on victory
  if (celebrating) {
    ctx.save();
    ctx.translate(duck.x + 12, duck.y - 26 - Math.sin(duck.bobPhase * 1.5) * 3);
    ctx.fillStyle = '#fb7185';
    ctx.font = '700 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('❤', 0, 0);
    ctx.restore();
  }
}

function drawBambooBasket(
  ctx: CanvasRenderingContext2D,
  state: HatirSkimState,
): void {
  const basketY = getBasketY(state.elapsedSec);
  const inNetCount = state.items.filter((i) => i.status === 'in_net').length;

  // Short rope tying basket to right wooden pontoon cleat
  ctx.strokeStyle = '#d6b485';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(BASKET_X + 34, basketY);
  ctx.lineTo(520, basketY - 4);
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(522, basketY - 4, 4, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing emerald target halo when player carries trash
  if (inNetCount > 0) {
    const pulse = 0.25 + Math.sin(state.elapsedSec * 9) * 0.14;
    ctx.save();
    ctx.fillStyle = `rgba(34, 197, 94, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(BASKET_X, basketY, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 4]);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#ecfdf5';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3;
    ctx.font = '800 10.5px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeText(`এখানে ঢালুন! (${inNetCount})`, BASKET_X - 4, basketY - 50);
    ctx.fillText(`এখানে ঢালুন! (${inNetCount})`, BASKET_X - 4, basketY - 50);
  }

  // Basket dark interior
  ctx.fillStyle = '#422c14';
  ctx.beginPath();
  ctx.arc(BASKET_X, basketY, 36, 0, Math.PI * 2);
  ctx.fill();

  // Piled collected trash visible inside basket
  ctx.save();
  ctx.beginPath();
  ctx.arc(BASKET_X, basketY, 30, 0, Math.PI * 2);
  ctx.clip();
  for (const item of state.items) {
    if (item.status === 'collected') {
      drawTrashItem(ctx, item, state.elapsedSec, 0.72);
    }
  }
  ctx.restore();

  // Woven warm-bamboo circular rim
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(BASKET_X, basketY, 35, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#c79a56';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.arc(BASKET_X, basketY, 35, 0, Math.PI * 2);
  ctx.stroke();

  // Woven cross-ticks around rim
  ctx.strokeStyle = '#8f6730';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI * 2) / 14;
    ctx.beginPath();
    ctx.moveTo(BASKET_X + Math.cos(a) * 32, basketY + Math.sin(a) * 32);
    ctx.lineTo(BASKET_X + Math.cos(a + 0.14) * 38, basketY + Math.sin(a + 0.14) * 38);
    ctx.stroke();
  }

  // Basket label underneath
  ctx.fillStyle = '#fef3c7';
  drawRoundedRect(ctx, BASKET_X - 38, basketY + 42, 76, 17, 5);
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#090d16';
  ctx.font = '800 9.5px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('সংগ্রহ ঝুড়ি', BASKET_X, basketY + 50.5);
}

function drawSkimmingNet(
  ctx: CanvasRenderingContext2D,
  state: HatirSkimState,
): void {
  const { netX: nx, netY: ny, netVx, netVy, netAngleRad, netDumpAnimSec } = state;
  const inNet = state.items.filter((i) => i.status === 'in_net');
  const dumpTilt =
    netDumpAnimSec > 0 ? Math.sin((netDumpAnimSec / NET_DUMP_ANIM_SEC) * Math.PI) * 0.45 : 0;

  // Handle extending diagonally down-left from hoop
  ctx.save();
  ctx.translate(nx, ny);
  ctx.rotate(netAngleRad + dumpTilt);

  ctx.save();
  ctx.rotate(Math.PI * 0.72);
  drawRoundedRect(ctx, NET_RADIUS_PX - 2, -4.5, 68, 9, 4);
  ctx.fillStyle = '#d4a359';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  // Aluminum ferrule collar
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(NET_RADIUS_PX - 2, -5, 10, 10);
  ctx.strokeRect(NET_RADIUS_PX - 2, -5, 10, 10);
  ctx.restore();

  // Translucent sagging woven nylon mesh pocket
  const lagX = Math.max(-9, Math.min(9, -netVx * 0.018));
  const lagY = Math.max(-9, Math.min(9, -netVy * 0.018));
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, NET_RADIUS_PX - 1, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = 'rgba(245, 245, 240, 0.32)';
  ctx.fillRect(-NET_RADIUS_PX, -NET_RADIUS_PX, NET_RADIUS_PX * 2, NET_RADIUS_PX * 2);

  // Diagonal criss-cross mesh lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1;
  for (let d = -NET_RADIUS_PX * 2; d <= NET_RADIUS_PX * 2; d += 9) {
    ctx.beginPath();
    ctx.moveTo(d + lagX, -NET_RADIUS_PX);
    ctx.lineTo(d + NET_RADIUS_PX + lagX, NET_RADIUS_PX + lagY);
    ctx.moveTo(d + lagX, NET_RADIUS_PX);
    ctx.lineTo(d + NET_RADIUS_PX + lagX, -NET_RADIUS_PX + lagY);
    ctx.stroke();
  }
  ctx.restore();

  // Circular metal hoop rim
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, NET_RADIUS_PX, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = inNet.length >= NET_CAPACITY ? '#facc15' : '#e2e8f0';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, NET_RADIUS_PX, 0, Math.PI * 2);
  ctx.stroke();

  // Compact fill pill tucked neatly on rim edge
  if (inNet.length > 0) {
    const label = inNet.length >= NET_CAPACITY ? 'FULL!' : `${inNet.length}/${NET_CAPACITY}`;
    drawRoundedRect(ctx, -18, -NET_RADIUS_PX - 15, 36, 14, 5);
    ctx.fillStyle = inNet.length >= NET_CAPACITY ? '#facc15' : '#22c55e';
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#090d16';
    ctx.font = '800 8px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -NET_RADIUS_PX - 8);
  }

  ctx.restore();

  // Caught items bouncing inside the mesh pocket
  for (const item of inNet) {
    drawTrashItem(ctx, item, state.elapsedSec, 0.9);
  }
}

function drawSkimScene(
  ctx: CanvasRenderingContext2D,
  state: HatirSkimState,
): void {
  drawLakeBackdrop(ctx, state);

  // Expanding concentric wake ripples
  for (const r of state.ripples) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0, r.alpha).toFixed(2)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Floating trash items
  for (const item of state.items) {
    if (item.status === 'floating') {
      drawTrashItem(ctx, item, state.elapsedSec);
    }
  }

  // Adorable Hatirjheel duck
  drawDuck(ctx, state.duck, state.completed);

  // Bobbing floating bamboo collection basket
  drawBambooBasket(ctx, state);

  // Tumbling parabolic items arcing into basket
  for (const item of state.items) {
    if (item.status === 'tumbling_to_basket') {
      drawTrashItem(ctx, item, state.elapsedSec, 0.95);
    }
  }

  // Fading green wavy stink wisps (vanish as water clears!)
  const stinkAlphaScale = 1 - state.waterPurity;
  for (const w of state.stinkWisps) {
    const life = 1 - w.ageSec / w.maxAgeSec;
    const alpha = Math.max(0, life * stinkAlphaScale * 0.55);
    if (alpha <= 0.02) continue;
    ctx.save();
    ctx.strokeStyle = `rgba(132, 204, 22, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let s = 0; s <= 3; s++) {
      const sy = w.y - s * 7;
      const sx = w.x + Math.sin(state.elapsedSec * 5 + w.phase + s) * 4;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Water splash droplets
  for (const d of state.droplets) {
    const alpha = Math.max(0, 1 - d.ageSec / d.maxAgeSec);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Live pointer skimming net
  drawSkimmingNet(ctx, state);

  // Floating combo pops (+2!, +3 কম্বো!)
  for (const pop of state.comboPops) {
    const alpha = Math.max(0, 1 - pop.ageSec / pop.maxAgeSec);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 15px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.5;
    ctx.strokeText(pop.text, pop.x, pop.y);
    ctx.fillStyle = '#fde047';
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  // Victory sparkle stars + banner
  if (state.completed) {
    ctx.save();
    for (let i = 0; i < 10; i++) {
      const sx = 55 + ((i * 79) % 340);
      const sy = 64 + ((i * 53) % 210);
      const pulse = 0.5 + Math.sin(state.elapsedSec * 8 + i) * 0.5;
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.45 + pulse * 0.55).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + pulse * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawRoundedRect(ctx, 108, 128, 324, 62, 14);
    ctx.fillStyle = 'rgba(236, 253, 245, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#047857';
    ctx.font = '800 20px "Hind Siliguri", sans-serif';
    ctx.fillText('হাতিরঝিল পরিষ্কার! 🌊✨', SCENE_W / 2, 159);
    ctx.restore();
  }
}

export function HatirSkimModal({
  taskId = 'hatir_lake_skim',
  subtitleBn,
}: HatirSkimModalProps) {
  const startTask = useGameStore((s) => s.startTask);
  const completeTask = useGameStore((s) => s.completeTask);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<HatirSkimState>(createInitialSkimState());
  const pointerRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 220,
    y: 175,
  });
  const rafRef = useRef<number>(0);
  const winTimerRef = useRef<number | null>(null);
  const isWinningRef = useRef<boolean>(false);

  const [collectedCount, setCollectedCount] = useState(0);
  const [waterPurity, setWaterPurity] = useState(0);
  const [banter, setBanter] = useState(BANTER_START);
  const [isWinning, setIsWinning] = useState(false);
  const [cursorHidden, setCursorHidden] = useState(false);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 220, y: 175 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || 1)) * SCENE_W,
      y: ((clientY - rect.top) / (rect.height || 1)) * SCENE_H,
    };
  }, []);

  useEffect(() => {
    startTask(taskId);
    unlockHatirSkimAudio();
    startWaterSwish();

    const onBlur = () => {
      pointerRef.current.active = false;
      stopWaterSwish();
    };
    const onFocus = () => {
      if (!isWinningRef.current) startWaterSwish();
    };

    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);

    let lastTime = performance.now();
    let prevPurityUi = 0;

    const frame = (now: number) => {
      const dtSec = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = stateRef.current;
      const events = stepSkimSimulation(sim, dtSec, pointerRef.current);

      const speed = Math.hypot(sim.netVx, sim.netVy);
      updateWaterSwish(speed, !sim.completed && sim.netX < 412 && pointerRef.current.active);

      for (const ev of events) {
        if (ev.type === 'trash_scooped') {
          playTrashScoop(ev.netCount);
        } else if (ev.type === 'net_full') {
          setBanter(BANTER_NET_FULL);
        } else if (ev.type === 'dump_started') {
          playBasketDump(ev.count);
          if (ev.count >= 2) {
            setBanter(`দারুণ! এক টানেই ${ev.count}টা আবর্জনা সাফ — গন্ধ কমতে শুরু করেছে!`);
          }
        } else if (ev.type === 'trash_collected') {
          setCollectedCount(ev.collectedCount);
        } else if (ev.type === 'duck_bumped') {
          playDuckQuack();
          setBanter(BANTER_DUCK);
        } else if (ev.type === 'lake_cleaned') {
          if (!isWinningRef.current) {
            isWinningRef.current = true;
            setIsWinning(true);
            setBanter(BANTER_WIN);
            stopWaterSwish();
            playLakeCleanVictory();
            winTimerRef.current = window.setTimeout(() => {
              completeTask(taskId);
            }, 750);
          }
        }
      }

      if (Math.abs(sim.waterPurity - prevPurityUi) >= 0.02 || sim.waterPurity === 1) {
        prevPurityUi = sim.waterPurity;
        setWaterPurity(sim.waterPurity);
      }

      // DPR-scaled render
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(SCENE_W * dpr);
        const targetH = Math.round(SCENE_H * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawSkimScene(ctx, sim);
        }
      }

      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      disposeHatirSkimAudio();
    };
  }, [completeTask, startTask, taskId]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const pt = toLogical(e.clientX, e.clientY);
      const yOffset = e.pointerType === 'touch' ? TOUCH_NET_OFFSET_Y : 0;
      pointerRef.current = { active: true, x: pt.x, y: pt.y + yOffset };
      if (e.pointerType === 'mouse' && !isWinningRef.current) {
        setCursorHidden(true);
      }
    },
    [toLogical],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      unlockHatirSkimAudio();
      startWaterSwish();
      const pt = toLogical(e.clientX, e.clientY);
      const yOffset = e.pointerType === 'touch' ? TOUCH_NET_OFFSET_Y : 0;
      pointerRef.current = { active: true, x: pt.x, y: pt.y + yOffset };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [toLogical],
  );

  const handlePointerUpOrCancel = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      if (e.pointerType === 'touch') {
        pointerRef.current.active = false;
      }
    },
    [],
  );

  const handlePointerLeave = useCallback(() => {
    pointerRef.current.active = false;
    setCursorHidden(false);
  }, []);

  const purityPct = Math.round(waterPurity * 100);
  const odorLabel =
    waterPurity >= 0.8
      ? 'স্বচ্ছ হাতিরঝিল!'
      : waterPurity >= 0.35
        ? 'মোটামুটি'
        : 'দুর্গন্ধ! AQI-Red';

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Hatirjheel Lake Skimming Net"
        className="flex max-h-[96dvh] w-full max-w-150 flex-col gap-2 rounded-3xl border-4 border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hatirjheel Purity & Odor Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
                Hatirjheel Lake Skim
              </h2>
              <span className="rounded-full border-2 border-outline bg-sky-200 px-2 py-0.5 font-bangla text-[11px] font-extrabold">
                প্লাস্টিক সংগ্রহ: {collectedCount} / {TARGET_COLLECT}
              </span>
            </div>
            {/* Live Water Quality Bar */}
            <div className="mt-1 flex items-center gap-2">
              <span className="shrink-0 font-bangla text-[11px] font-extrabold text-slate-800">
                পানির মান:
              </span>
              <div className="relative h-3.5 max-w-44 flex-1 overflow-hidden rounded-full border-2 border-outline bg-slate-800">
                <div
                  className={`h-full transition-all duration-150 ${
                    waterPurity >= 0.8
                      ? 'bg-emerald-400'
                      : waterPurity >= 0.35
                        ? 'bg-amber-400'
                        : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.max(12, purityPct)}%` }}
                />
              </div>
              <span className="font-bangla text-[10px] font-extrabold text-slate-700">
                {odorLabel}
              </span>
            </div>
            {subtitleBn && (
              <p className="mt-0.5 font-bangla text-[11px] font-bold text-slate-700">
                {subtitleBn}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close"
            className="flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16]"
          >
            <X className="h-5 w-5 stroke-3" />
          </button>
        </div>

        {/* Dynamic Lakeside Banter Strip */}
        <div
          className={`flex min-h-9 items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isWinning ? 'bg-emerald-300' : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Scaled Rippling Hatirjheel Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            onPointerLeave={handlePointerLeave}
            style={{ touchAction: 'none' }}
            className={`aspect-540/330 w-full max-w-140 rounded-2xl border-4 border-outline bg-[#4f6d4a] shadow-[0_6px_0_0_#090d16] ${
              cursorHidden ? 'cursor-none' : 'cursor-crosshair'
            }`}
          />
        </div>

        <p className="font-bangla text-center text-[11px] font-bold text-slate-700">
          জাল ঘুরিয়ে ভাসমান প্লাস্টিক তুলুন (একবারে ৩টি পর্যন্ত) এবং ডানের ভাসমান ঝুড়িতে ঢেলে দিন
        </p>
      </section>
    </div>
  );
}
