import type { TaskId } from '@apa-ashche/shared';
import { Gauge, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeCustomsXrayAudio,
  playBagPickup,
  playCustomsVictory,
  playEscapeAlarm,
  playSeizeSuccess,
  playWrongSeize,
  playXrayPing,
  setBeltHumSpeed,
  startBeltHum,
  stopBeltHum,
  unlockCustomsXrayAudio,
} from './customsXray/customsXrayAudio';
import {
  BELT_HEIGHT,
  BELT_Y,
  CHUTE_CENTER_X,
  CHUTE_CENTER_Y,
  SCENE_H,
  SCENE_W,
  SEIZE_CHUTE_RECT,
  TARGET_SEIZURES,
  TUNNEL_CENTER_X,
  TUNNEL_MAX_X,
  TUNNEL_MIN_X,
  canGrabBag,
  createInitialXrayState,
  evaluateBagRelease,
  startReturnToBelt,
  startTossToChute,
  stepConveyorSimulation,
  type LuggageBag,
  type XraySimulationState,
} from './customsXray/customsXrayLogic';

interface FloatingStamp {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  life: number;
}

interface CustomsXrayModalProps {
  taskId?: TaskId;
  subtitleBn?: string;
}

const BANTER_START = 'কাস্টমস অফিসার: স্ক্যানারে স্বর্ণের বার দেখলেই টেনে জব্দ বক্সে ফেলুন!';
const BANTER_CATCH = 'দারুণ! ভিআইপি স্যুটকেস থেকে ৪টা স্বর্ণের বার উদ্ধার!';
const BANTER_INNOCENT = 'আরে ভাই! ওটা তো প্রবাসীর পদ্মার ইলিশ — ছেড়ে দিন!';
const BANTER_ESCAPED = 'হায় হায়! গোল্ড বার গ্রিন চ্যানেল দিয়ে বেরিয়ে গেল!';
const BANTER_WIN = 'অপারেশন সফল! টার্মিনাল-৩ এ পাচারকারী ধরা পড়েছে!';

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

function drawGoldIngot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  timeSec: number,
): void {
  ctx.save();
  // Dense high-energy orange glow around contraband bullion
  ctx.shadowColor = '#ff5400';
  ctx.shadowBlur = 10;

  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#ffe066');
  grad.addColorStop(0.5, '#ffb703');
  grad.addColorStop(1, '#fb8500');
  drawRoundedRect(ctx, x, y, w, h, 3);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffedd5';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Inner bevel ingot bar
  drawRoundedRect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 1.8);
  ctx.strokeStyle = 'rgba(124, 45, 18, 0.72)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Shimmer gleam
  const glint = 0.5 + 0.5 * Math.sin(timeSec * 8 + x * 0.1);
  ctx.fillStyle = `rgba(255, 255, 255, ${(0.25 + glint * 0.45).toFixed(2)})`;
  ctx.fillRect(x + 4, y + 3, Math.max(4, w * 0.35), 2);
  ctx.restore();
}

function drawNormalBag(
  ctx: CanvasRenderingContext2D,
  bag: LuggageBag,
  elevated: boolean,
): void {
  ctx.save();
  ctx.translate(bag.x, bag.y);
  ctx.rotate(bag.angle);
  ctx.scale(bag.scale, bag.scale);

  const hw = bag.w / 2;
  const hh = bag.h / 2;

  // Belt/ground contact shadow
  ctx.beginPath();
  ctx.ellipse(elevated ? 4 : 2, elevated ? 10 : hh + 2, hw * 0.88, elevated ? 12 : 6, 0, 0, Math.PI * 2);
  ctx.fillStyle = elevated ? 'rgba(9,13,22,0.42)' : 'rgba(9,13,22,0.34)';
  ctx.fill();

  // Handle on top edge
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -hh + 1, 10, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = bag.shellType === 'briefcase' ? '#78350f' : '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -hh + 1, 10, Math.PI, 0);
  ctx.stroke();

  // Main luggage shell
  const rx = bag.shellType === 'expat_carton' ? 4 : bag.shellType === 'duffel' ? 14 : 9;
  drawRoundedRect(ctx, -hw, -hh, bag.w, bag.h, rx);
  ctx.fillStyle = bag.outerColor;
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  if (bag.shellType === 'expat_carton') {
    // Packing tape cross strips
    ctx.fillStyle = bag.stripeColor;
    ctx.fillRect(-hw + 2, -6, bag.w - 4, 12);
    ctx.fillRect(-6, -hh + 2, 12, bag.h - 4);
    ctx.strokeStyle = 'rgba(9,13,22,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-hw + 2, -6, bag.w - 4, 12);
  } else if (bag.shellType === 'hardshell') {
    // Molded suitcase ribs
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    for (const rxOff of [-22, -7, 8, 23]) {
      ctx.beginPath();
      ctx.moveTo(rxOff, -hh + 6);
      ctx.lineTo(rxOff, hh - 6);
      ctx.stroke();
    }
    ctx.fillStyle = bag.stripeColor;
    ctx.fillRect(-hw + 12, -hh + 3, 6, bag.h - 6);
    ctx.fillRect(hw - 18, -hh + 3, 6, bag.h - 6);
  } else if (bag.shellType === 'briefcase') {
    // Brass executive clasps
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-20, -hh + 3, 9, 6);
    ctx.strokeRect(-20, -hh + 3, 9, 6);
    ctx.fillRect(11, -hh + 3, 9, 6);
    ctx.strokeRect(11, -hh + 3, 9, 6);
    ctx.strokeStyle = '#573b26';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw + 6, 4);
    ctx.lineTo(hw - 6, 4);
    ctx.stroke();
  } else {
    // Duffel straps
    ctx.fillStyle = bag.stripeColor;
    ctx.fillRect(-18, -hh + 2, 7, bag.h - 4);
    ctx.fillRect(11, -hh + 2, 7, bag.h - 4);
  }

  // Airport baggage sticker tag
  if (bag.stickerText) {
    drawRoundedRect(ctx, -18, -9, 36, 18, 4);
    ctx.fillStyle = bag.stickerText === 'মিষ্টি' ? '#ffe4e6' : '#fef3c7';
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = bag.stickerText === 'মিষ্টি' ? '#be123c' : '#090d16';
    ctx.font = '800 9.5px "Hind Siliguri", "Space Mono", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bag.stickerText, 0, 0.5);
  }

  // Corner specular edge highlight
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(-hw + 6, -hh + 4, bag.w * 0.45, 3);

  ctx.restore();
}

function drawXrayBagContents(
  ctx: CanvasRenderingContext2D,
  bag: LuggageBag,
  timeSec: number,
  peekAlpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha = peekAlpha;
  ctx.translate(bag.x, bag.y);
  ctx.rotate(bag.angle);
  ctx.scale(bag.scale, bag.scale);

  const hw = bag.w / 2;
  const hh = bag.h / 2;

  // Translucent cyan X-ray wireframe bag shell
  drawRoundedRect(ctx, -hw, -hh, bag.w, bag.h, 8);
  ctx.fillStyle = 'rgba(14, 116, 144, 0.24)';
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Internal contents by archetype
  switch (bag.xrayKind) {
    case 'gold_bars': {
      // 4 blazing dense 24K Gold Bars + faint folded cloth
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.fillRect(-hw + 8, -hh + 8, 22, bag.h - 16);
      drawGoldIngot(ctx, -8, -17, 36, 13, timeSec);
      drawGoldIngot(ctx, -8, -2, 36, 13, timeSec);
      drawGoldIngot(ctx, -30, 8, 24, 11, timeSec);
      drawGoldIngot(ctx, -2, 13, 30, 10, timeSec);
      ctx.fillStyle = '#fffbeb';
      ctx.font = '900 7px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Au 999.9', 10, -10.5);
      break;
    }
    case 'sweetbox_gold': {
      // Stacked bullion biscuits inside a sweet box outline
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-hw + 7, -hh + 7, bag.w - 14, bag.h - 14);
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          drawGoldIngot(ctx, -28 + col * 19, -15 + row * 17, 17, 13, timeSec);
        }
      }
      break;
    }
    case 'offshore_cash_gold': {
      // Offshore cash stacks + 2 dense gold bars + handcuff clasp
      ctx.fillStyle = 'rgba(74, 222, 128, 0.52)';
      ctx.strokeStyle = '#bbf7d0';
      ctx.lineWidth = 1;
      for (const cy of [-16, -3, 10]) {
        ctx.fillRect(-30, cy, 28, 10);
        ctx.strokeRect(-30, cy, 28, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(-18, cy, 4, 10);
        ctx.fillStyle = 'rgba(74, 222, 128, 0.52)';
      }
      drawGoldIngot(ctx, 4, -15, 28, 13, timeSec);
      drawGoldIngot(ctx, 4, 3, 28, 13, timeSec);
      break;
    }
    case 'hilsa_fish': {
      // Unmistakable Padma Hilsa fish skeleton!
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 1.8;
      // Spine
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(18, 0);
      ctx.stroke();
      // Tail fin
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(28, -10);
      ctx.lineTo(25, 0);
      ctx.lineTo(28, 10);
      ctx.closePath();
      ctx.stroke();
      // Head
      ctx.beginPath();
      ctx.arc(-23, 0, 7, 0, Math.PI * 2);
      ctx.stroke();
      // Ribs
      for (const rx of [-12, -5, 2, 9]) {
        ctx.beginPath();
        ctx.moveTo(rx, -10);
        ctx.lineTo(rx, 10);
        ctx.stroke();
      }
      // Small pickle jar
      ctx.strokeStyle = '#86efac';
      ctx.strokeRect(-32, -19, 12, 11);
      break;
    }
    case 'laptop_kit': {
      // Laptop screen + keyboard + coiled charger
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-26, -15, 34, 22);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.fillRect(-23, -12, 28, 14);
      ctx.strokeRect(-28, 9, 38, 6);
      // Headphones ring
      ctx.strokeStyle = '#86efac';
      ctx.beginPath();
      ctx.arc(21, -2, 9, Math.PI * 0.85, Math.PI * 2.15);
      ctx.stroke();
      ctx.fillStyle = '#86efac';
      ctx.fillRect(12, 1, 4, 8);
      ctx.fillRect(26, 1, 4, 8);
      break;
    }
    case 'saree_dates': {
      // Folded Jamdani cloth waves + perfume bottle + sandals
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.8;
      for (const ry of [-12, -4, 4, 12]) {
        ctx.beginPath();
        ctx.moveTo(-30, ry);
        ctx.bezierCurveTo(-18, ry - 4, -8, ry + 4, 4, ry);
        ctx.stroke();
      }
      // Bottle silhouette
      ctx.strokeStyle = '#7dd3fc';
      ctx.strokeRect(14, -14, 12, 22);
      ctx.strokeRect(17, -19, 6, 5);
      // Date box
      ctx.fillStyle = 'rgba(74, 222, 128, 0.28)';
      ctx.fillRect(-26, 13, 30, 8);
      break;
    }
  }

  // Pulsing red [HIGH DENSITY] reticle on contraband bags centered in tunnel
  if (
    bag.isContraband &&
    bag.status === 'on_belt' &&
    Math.abs(bag.x - TUNNEL_CENTER_X) < 75
  ) {
    const pulse = 0.55 + 0.45 * Math.sin(timeSec * 12);
    ctx.strokeStyle = `rgba(248, 113, 113, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2;
    const b = 8;
    // 4 corner brackets
    ctx.beginPath();
    ctx.moveTo(-hw + 2, -hh + 2 + b);
    ctx.lineTo(-hw + 2, -hh + 2);
    ctx.lineTo(-hw + 2 + b, -hh + 2);
    ctx.moveTo(hw - 2 - b, -hh + 2);
    ctx.lineTo(hw - 2, -hh + 2);
    ctx.lineTo(hw - 2, -hh + 2 + b);
    ctx.moveTo(-hw + 2, hh - 2 - b);
    ctx.lineTo(-hw + 2, hh - 2);
    ctx.lineTo(-hw + 2 + b, hh - 2);
    ctx.moveTo(hw - 2 - b, hh - 2);
    ctx.lineTo(hw - 2, hh - 2);
    ctx.lineTo(hw - 2, hh - 2 - b);
    ctx.stroke();

    ctx.fillStyle = `rgba(248, 113, 113, ${pulse.toFixed(2)})`;
    ctx.font = '800 7px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('[HIGH DENSITY]', 0, -hh - 5);
  }

  ctx.restore();
}

export function CustomsXrayModal({
  taskId = 'hsia_customs_scan',
  subtitleBn,
}: CustomsXrayModalProps) {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [seizedCount, setSeizedCount] = useState(0);
  const [banter, setBanter] = useState(BANTER_START);
  const [slowHeld, setSlowHeld] = useState(false);
  const [isWinning, setIsWinning] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<XraySimulationState>(createInitialXrayState());
  const stampsRef = useRef<FloatingStamp[]>([]);
  const slowHeldRef = useRef(false);
  const isWinningRef = useRef(false);
  const draggingBagIdRef = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const lastDragPtRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const winTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  const setSlow = useCallback((next: boolean) => {
    slowHeldRef.current = next;
    setSlowHeld(next);
    setBeltHumSpeed(next);
  }, []);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * SCENE_W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * SCENE_H,
    };
  }, []);

  const pushStamp = useCallback((x: number, y: number, text: string, color: string) => {
    stampsRef.current.push({ x, y, text, color, age: 0, life: 0.9 });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(SCENE_W * dpr);
    canvas.height = Math.round(SCENE_H * dpr);

    startBeltHum();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (!isWinningRef.current) setSlow(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        setSlow(false);
      }
    };
    const onBlur = () => {
      setSlow(false);
      stopBeltHum();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let lastFrame = performance.now();

    const frame = (now: number) => {
      const dtSec = Math.min(Math.max((now - lastFrame) / 1000, 0), 0.05);
      lastFrame = now;
      const timeSec = now / 1000;

      if (!isWinningRef.current) {
        const events = stepConveyorSimulation(simRef.current, dtSec, slowHeldRef.current);
        for (const ev of events) {
          switch (ev.type) {
            case 'xray_ping':
              playXrayPing();
              break;
            case 'contraband_escaped':
              playEscapeAlarm();
              setBanter(BANTER_ESCAPED);
              pushStamp(SCENE_W - 76, BELT_Y - 34, 'পালিয়ে গেছে!', '#ef4444');
              break;
            case 'seized_contraband':
              playSeizeSuccess();
              setSeizedCount(simRef.current.seizedCount);
              setBanter(BANTER_CATCH);
              pushStamp(CHUTE_CENTER_X, CHUTE_CENTER_Y - 26, 'জব্দ! +১', '#fbbf24');
              if (simRef.current.seizedCount >= TARGET_SEIZURES) {
                isWinningRef.current = true;
                stopBeltHum();
                setIsWinning(true);
                setBanter(BANTER_WIN);
                playCustomsVictory();
                winTimerRef.current = window.setTimeout(() => {
                  completeTask(taskId);
                  setActiveModal(null);
                }, 700);
              }
              break;
            case 'wrong_seizure':
              playWrongSeize();
              setBanter(BANTER_INNOCENT);
              pushStamp(CHUTE_CENTER_X, CHUTE_CENTER_Y - 26, 'ভুল ব্যাগ!', '#f87171');
              break;
            case 'innocent_cleared':
              break;
          }
        }
      }

      // Advance floating comic stamps
      for (let i = stampsRef.current.length - 1; i >= 0; i--) {
        const st = stampsRef.current[i];
        st.age += dtSec;
        st.y -= 28 * dtSec;
        if (st.age >= st.life) {
          stampsRef.current.splice(i, 1);
        }
      }

      // Render 540x310 scene
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Terminal background floor
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      ctx.fillStyle = '#b9c6d6';
      for (let x = 0; x < SCENE_W; x += 60) {
        ctx.fillRect(x, 0, 2, SCENE_H);
      }

      // SEIZE Contraband Drop Chute below the belt
      const isDraggingAny = draggingBagIdRef.current !== null;
      const chute = SEIZE_CHUTE_RECT;
      drawRoundedRect(ctx, chute.x, chute.y, chute.w, chute.h, 14);
      ctx.fillStyle = isDraggingAny ? '#450a0a' : '#1f2937';
      ctx.fill();
      ctx.strokeStyle = isDraggingAny ? '#facc15' : '#090d16';
      ctx.lineWidth = isDraggingAny ? 4 : 3;
      ctx.stroke();

      // Hazard diagonal stripes along top rim of chute
      ctx.save();
      drawRoundedRect(ctx, chute.x + 4, chute.y + 4, chute.w - 8, 12, 6);
      ctx.clip();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(chute.x, chute.y, chute.w, 16);
      ctx.fillStyle = '#090d16';
      for (let sx = chute.x - 16; sx < chute.x + chute.w + 16; sx += 22) {
        ctx.beginPath();
        ctx.moveTo(sx, chute.y + 16);
        ctx.lineTo(sx + 10, chute.y + 16);
        ctx.lineTo(sx + 18, chute.y);
        ctx.lineTo(sx + 8, chute.y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      const pulseArrow = isDraggingAny ? Math.sin(timeSec * 12) * 4 : 0;
      ctx.fillStyle = isDraggingAny ? '#fef08a' : '#f87171';
      ctx.font = '800 14px "Hind Siliguri", "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('জব্দ করুন ↓', CHUTE_CENTER_X, chute.y + 48 + pulseArrow);

      // Conveyor Belt & Metal Guide Rails
      const beltTop = BELT_Y - BELT_HEIGHT / 2;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, beltTop - 8, SCENE_W, BELT_HEIGHT + 16);
      ctx.fillStyle = '#252c36';
      ctx.fillRect(0, beltTop, SCENE_W, BELT_HEIGHT);

      // Scrolling chevron tread marks
      ctx.strokeStyle = slowHeldRef.current ? 'rgba(250, 204, 21, 0.28)' : 'rgba(148, 163, 184, 0.24)';
      ctx.lineWidth = 3;
      const offset = simRef.current.treadOffset;
      for (let tx = -28 + offset; tx < SCENE_W + 28; tx += 28) {
        ctx.beginPath();
        ctx.moveTo(tx, beltTop + 6);
        ctx.lineTo(tx + 12, BELT_Y);
        ctx.lineTo(tx, beltTop + BELT_HEIGHT - 6);
        ctx.stroke();
      }

      // Silver guide rail outlines
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, beltTop - 8);
      ctx.lineTo(SCENE_W, beltTop - 8);
      ctx.moveTo(0, beltTop + BELT_HEIGHT + 8);
      ctx.lineTo(SCENE_W, beltTop + BELT_HEIGHT + 8);
      ctx.stroke();

      // Right-side green clearance exit sign
      drawRoundedRect(ctx, SCENE_W - 62, beltTop - 32, 54, 20, 6);
      ctx.fillStyle = '#22c55e';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#090d16';
      ctx.font = '800 10px "Hind Siliguri", sans-serif';
      ctx.fillText('পাস →', SCENE_W - 35, beltTop - 21.5);

      // X-Ray Scanner Tunnel Interior Screen (behind Pass 2 bags)
      ctx.fillStyle = '#061820';
      ctx.fillRect(TUNNEL_MIN_X, beltTop - 6, TUNNEL_MAX_X - TUNNEL_MIN_X, BELT_HEIGHT + 12);

      // Faint CRT scanlines
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      for (let sy = beltTop - 4; sy < beltTop + BELT_HEIGHT + 6; sy += 4) {
        ctx.fillRect(TUNNEL_MIN_X, sy, TUNNEL_MAX_X - TUNNEL_MIN_X, 1);
      }

      // Vertical cyan laser sweep line
      const laserX =
        TUNNEL_MIN_X + 20 + ((timeSec * 120) % (TUNNEL_MAX_X - TUNNEL_MIN_X - 40));
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(laserX, beltTop - 6);
      ctx.lineTo(laserX, beltTop + BELT_HEIGHT + 6);
      ctx.stroke();

      // === DUAL-PASS SPLIT-EDGE LUGGAGE RENDERING ===
      const beltAndAnimBags = simRef.current.bags.filter(
        (b) => b.status !== 'dragging',
      );

      // Pass 1: Normal cartoon exterior ONLY outside X-ray tunnel
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, TUNNEL_MIN_X, SCENE_H);
      ctx.rect(TUNNEL_MAX_X, 0, SCENE_W - TUNNEL_MAX_X, SCENE_H);
      ctx.clip();
      for (const bag of beltAndAnimBags) {
        drawNormalBag(ctx, bag, bag.status !== 'on_belt');
      }
      ctx.restore();

      // Pass 2: Glowing X-Ray interior ONLY inside tunnel [160, 380]
      ctx.save();
      ctx.beginPath();
      ctx.rect(TUNNEL_MIN_X, beltTop - 6, TUNNEL_MAX_X - TUNNEL_MIN_X, BELT_HEIGHT + 12);
      ctx.clip();
      for (const bag of beltAndAnimBags) {
        drawXrayBagContents(ctx, bag, timeSec, 1);
      }
      ctx.restore();

      // Hanging black rubber strip curtains at x = 160 and x = 380
      for (const cx of [TUNNEL_MIN_X, TUNNEL_MAX_X]) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        for (let s = 0; s < 5; s++) {
          ctx.fillRect(cx - 5, beltTop + s * 15, 10, 12);
        }
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(cx - 5, beltTop - 2, 10, BELT_HEIGHT + 4);
      }

      // Industrial Steel-Blue X-Ray Tunnel Hood Frame
      const hoodY = beltTop - 44;
      drawRoundedRect(ctx, TUNNEL_MIN_X - 8, hoodY, TUNNEL_MAX_X - TUNNEL_MIN_X + 16, 40, 10);
      ctx.fillStyle = '#3F4652';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Yellow radiation badge
      ctx.beginPath();
      ctx.arc(TUNNEL_MIN_X + 18, hoodY + 20, 10, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#090d16';
      ctx.font = '900 11px sans-serif';
      ctx.fillText('☢', TUNNEL_MIN_X + 18, hoodY + 21);

      // Machine title label
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '800 11px "Space Mono", monospace';
      ctx.fillText('HSIA TERMINAL-3 · X-RAY', TUNNEL_CENTER_X + 6, hoodY + 20);

      // Status LED
      const hasContrabandInTunnel = simRef.current.bags.some(
        (b) =>
          b.isContraband &&
          b.status === 'on_belt' &&
          b.x > TUNNEL_MIN_X &&
          b.x < TUNNEL_MAX_X,
      );
      ctx.beginPath();
      ctx.arc(TUNNEL_MAX_X - 10, hoodY + 20, 5, 0, Math.PI * 2);
      ctx.fillStyle = hasContrabandInTunnel ? '#ef4444' : '#22c55e';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Bottom rail lip under tunnel
      drawRoundedRect(ctx, TUNNEL_MIN_X - 8, beltTop + BELT_HEIGHT + 2, TUNNEL_MAX_X - TUNNEL_MIN_X + 16, 12, 4);
      ctx.fillStyle = '#3F4652';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Draw dragged suitcase ON TOP of everything with velocity tilt & brief X-ray peek
      const draggedBag = simRef.current.bags.find((b) => b.status === 'dragging');
      if (draggedBag) {
        drawNormalBag(ctx, draggedBag, true);
        const peekElapsed = now - draggedBag.grabbedAtMs;
        if (peekElapsed < 350) {
          const alpha = 0.65 * (1 - peekElapsed / 350);
          drawXrayBagContents(ctx, draggedBag, timeSec, alpha);
        }
      }

      // Draw floating comic stamps
      for (const st of stampsRef.current) {
        const alpha = Math.max(0, 1 - st.age / st.life);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '900 18px "Hind Siliguri", "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#090d16';
        ctx.strokeText(st.text, st.x, st.y);
        ctx.fillStyle = st.color;
        ctx.fillText(st.text, st.x, st.y);
        ctx.restore();
      }

      ctx.restore();
      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      disposeCustomsXrayAudio();
    };
  }, [completeTask, pushStamp, setActiveModal, setSlow, taskId]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (isWinningRef.current) return;
      unlockCustomsXrayAudio();
      const pt = toLogical(e.clientX, e.clientY);

      // Find topmost grabbable bag under pointer
      for (let i = simRef.current.bags.length - 1; i >= 0; i--) {
        const bag = simRef.current.bags[i];
        if (!canGrabBag(bag)) continue;
        if (
          Math.abs(pt.x - bag.x) <= bag.w * 0.58 &&
          Math.abs(pt.y - bag.y) <= bag.h * 0.65
        ) {
          bag.status = 'dragging';
          bag.scale = 1.08;
          bag.grabbedAtMs = performance.now();
          draggingBagIdRef.current = bag.id;
          pointerIdRef.current = e.pointerId;
          lastDragPtRef.current = { x: pt.x, y: pt.y, t: performance.now() };
          e.currentTarget.setPointerCapture(e.pointerId);
          playBagPickup(bag.isContraband);
          break;
        }
      }
    },
    [toLogical],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointerIdRef.current !== e.pointerId || draggingBagIdRef.current === null) return;
      const bag = simRef.current.bags.find((b) => b.id === draggingBagIdRef.current);
      if (!bag) return;

      const pt = toLogical(e.clientX, e.clientY);
      const now = performance.now();
      const prev = lastDragPtRef.current;
      if (prev) {
        const dt = Math.max(0.008, (now - prev.t) / 1000);
        bag.vx = (pt.x - prev.x) / dt;
        bag.vy = (pt.y - prev.y) / dt;
        bag.angle = Math.max(-0.35, Math.min(0.35, bag.vx * 0.0018));
      }
      bag.x = Math.min(Math.max(pt.x, 36), SCENE_W - 36);
      bag.y = Math.min(Math.max(pt.y, 40), SCENE_H - 30);
      lastDragPtRef.current = { x: pt.x, y: pt.y, t: now };
    },
    [toLogical],
  );

  const handlePointerUpOrCancel = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const bag = simRef.current.bags.find((b) => b.id === draggingBagIdRef.current);
    draggingBagIdRef.current = null;
    pointerIdRef.current = null;
    lastDragPtRef.current = null;

    if (!bag || bag.status !== 'dragging') return;

    const decision = evaluateBagRelease(bag, bag.vx, bag.vy);
    if (decision === 'tossing_to_chute') {
      startTossToChute(bag, bag.vx, bag.vy);
    } else {
      startReturnToBelt(bag);
    }
  }, []);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="HSIA Airport X-Ray Gold Scanner"
        className="flex max-h-[96dvh] w-full max-w-[600px] flex-col gap-2.5 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header + 3 Gold Bar Seizure Slots */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
              HSIA Terminal-3 X-Ray
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <span className="font-bangla text-xs font-bold text-[#6e410d]">
                {subtitleBn ? `${subtitleBn} • ` : ''}স্বর্ণ জব্দ: {seizedCount}/{TARGET_SEIZURES}
              </span>
              <div className="flex items-center gap-1" aria-label={`Gold bars seized: ${seizedCount}`}>
                {Array.from({ length: TARGET_SEIZURES }, (_, idx) => {
                  const filled = idx < seizedCount;
                  return (
                    <span
                      key={idx}
                      className={`inline-block h-3.5 w-7 rounded-sm border-2 border-outline transition-all ${
                        filled
                          ? 'scale-110 bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500 shadow-[0_2px_0_0_#090d16]'
                          : 'bg-slate-300/70'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close"
            className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {/* Customs Officer Banter Strip */}
        <div
          className={`flex min-h-[38px] items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isWinning ? 'bg-emerald-300' : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* Split-Edge Conveyor X-Ray Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{ touchAction: 'none' }}
            className="aspect-[540/310] w-full max-w-[560px] cursor-grab rounded-2xl border-[4px] border-outline bg-[#cbd5e1] shadow-[0_6px_0_0_#090d16] active:cursor-grabbing"
          />
        </div>

        {/* Bottom Slow Belt Brake & Micro-Instruction */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={isWinning}
            onPointerDown={(e) => {
              unlockCustomsXrayAudio();
              e.currentTarget.setPointerCapture(e.pointerId);
              setSlow(true);
            }}
            onPointerUp={() => setSlow(false)}
            onPointerCancel={() => setSlow(false)}
            className={`flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-2xl border-[3px] border-outline px-3.5 py-2 text-xs font-extrabold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:opacity-55 sm:text-sm ${
              slowHeld ? 'bg-amber-400' : 'bg-[#f6efe2]'
            }`}
          >
            <Gauge className="h-4 w-4 stroke-[2.8]" />
            <span className="font-bangla">ধীর গতি (HOLD / Space)</span>
          </button>

          <p className="font-bangla text-[11px] font-bold text-slate-700 sm:text-xs">
            স্ক্যানারের ভেতর সোনালী বার দেখলে ব্যাগটি টেনে নিচে জব্দ বক্সে ফেলুন
          </p>
        </div>
      </section>
    </div>
  );
}
