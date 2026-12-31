import { X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeTeaPourAudio,
  playOverflowSplash,
  playSpoonClink,
  playStageLockChime,
  playTeaServedVictory,
  playVesselSwap,
  startPourAudio,
  stopPourAudio,
  unlockTeaPourAudio,
  updatePourAudio,
} from './teaPour/teaPourAudio';
import {
  COUNTER_Y,
  CUP_BOT_W,
  CUP_HEIGHT,
  CUP_TOP_W,
  CUP_X,
  MAX_TILT_DEG,
  POUR_THRESHOLD_DEG,
  SCENE_H,
  SCENE_W,
  SPLASH_THRESHOLD_DEG,
  STIR_TARGET_CLINKS,
  SWAP_VESSEL_MS,
  SWEET_SPOT_MAX_DEG,
  SWEET_SPOT_MIN_DEG,
  VESSEL_PIVOT_X,
  VESSEL_PIVOT_Y,
  applySpoonStirInput,
  createInitialTeaState,
  pickRandomTeaOrder,
  stepTeaPourSimulation,
  type TeaOrderPreset,
  type TeaPourStage,
  type TeaPourState,
} from './teaPour/teaPourLogic';

let lastTeaOrderId: string | undefined;

interface FloatingPop {
  x: number;
  y: number;
  text: string;
  age: number;
  life: number;
}

const BANTER_START =
  'সানোয়ার চাচা: চেপে ধরে কেটলি কাত করুন — দাগের ভেতর লিকার ঢালুন!';
const BANTER_SPLASH =
  'আড্ডাবাজ: আরে মামা! আস্তে ঢালেন — গরম চা ছিটে পড়লো তো!';
const BANTER_LIQUOR_LOCKED =
  'বাহ! খাঁটি রং চা হয়েছে — এবার ঘন কনডেন্সড মিল্ক ঢালুন!';
const BANTER_STIR =
  'এবার চামচটা ডানে-বামে নেড়ে "টিং-টিং" করে মালাই মেশান!';
const BANTER_OVERFLOW =
  'বেশি পড়ে উপচে গেছে! দাঁড়ান, নতুন কাঁচের কাপ দিচ্ছি!';
const BANTER_WIN = 'উফ! জমে গেছে সানোয়ার চাচার স্পেশাল মালাই চা! ☕🔥';

function lerpColor(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const rr = Math.round(ar + (br - ar) * c);
  const rg = Math.round(ag + (bg - ag) * c);
  const rb = Math.round(ab + (bb - ab) * c);
  return `rgb(${rr},${rg},${rb})`;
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

export function TeaPourModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const order = useMemo<TeaOrderPreset>(() => {
    const picked = pickRandomTeaOrder(lastTeaOrderId);
    lastTeaOrderId = picked.id;
    return picked;
  }, []);

  const [stage, setStage] = useState<TeaPourStage>('pour_liquor');
  const [banter, setBanter] = useState(BANTER_START);
  const [holdingUi, setHoldingUi] = useState(false);
  const [stirClinks, setStirClinks] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<TeaPourState>(createInitialTeaState(order));
  const popsRef = useRef<FloatingPop[]>([]);
  const holdingRef = useRef<boolean>(false);
  const stirringRef = useRef<boolean>(false);
  const pointerIdRef = useRef<number | null>(null);
  const winTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  const setHold = useCallback((next: boolean) => {
    holdingRef.current = next;
    setHoldingUi(next);
  }, []);

  const finishVictory = useCallback(() => {
    stopPourAudio();
    setStage('served');
    setStirClinks(STIR_TARGET_CLINKS);
    setBanter(BANTER_WIN);
    playTeaServedVictory();
    if (winTimerRef.current === null) {
      winTimerRef.current = window.setTimeout(() => {
        completeTask('tong_brew_tea');
        setActiveModal(null);
      }, 750);
    }
  }, [completeTask, setActiveModal]);

  const handleManualStirTap = useCallback(() => {
    unlockTeaPourAudio();
    const s = stateRef.current;
    if (s.stage !== 'stir_malai') return;
    const nextNorm = s.lastStirSide === 'left' ? 0.85 : -0.85;
    const res = applySpoonStirInput(s, nextNorm);
    if (res.clinked) {
      playSpoonClink(s.stirClinks);
      setStirClinks(s.stirClinks);
      popsRef.current.push({
        x: CUP_X + nextNorm * 34,
        y: COUNTER_Y - CUP_HEIGHT + 24,
        text: 'টিং!',
        age: 0,
        life: 0.55,
      });
    }
    if (res.completed) {
      finishVictory();
    }
  }, [finishVictory]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(SCENE_W * dpr);
    canvas.height = Math.round(SCENE_H * dpr);

    startPourAudio();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        unlockTeaPourAudio();
        const curStage = stateRef.current.stage;
        if (curStage === 'stir_malai') {
          if (!e.repeat) handleManualStirTap();
        } else if (curStage === 'pour_liquor' || curStage === 'pour_milk') {
          setHold(true);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        setHold(false);
      }
    };
    const onBlur = () => {
      setHold(false);
      stirringRef.current = false;
      stopPourAudio();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let lastTime = performance.now();

    const frame = (now: number) => {
      const dtSec = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;
      const s = stateRef.current;
      const prevStage = s.stage;

      const events = stepTeaPourSimulation(s, dtSec, holdingRef.current);

      for (const ev of events) {
        switch (ev.type) {
          case 'over_tilt_splash':
            setBanter(BANTER_SPLASH);
            break;
          case 'liquor_locked':
            setHold(false);
            playStageLockChime();
            playVesselSwap();
            setBanter(BANTER_LIQUOR_LOCKED);
            break;
          case 'milk_locked':
            setHold(false);
            playStageLockChime();
            setBanter(BANTER_STIR);
            break;
          case 'cup_overflowed':
            setHold(false);
            playOverflowSplash();
            setBanter(BANTER_OVERFLOW);
            break;
          case 'cup_reset_done':
            setBanter(BANTER_START);
            break;
        }
      }

      if (s.stage !== prevStage) {
        setStage(s.stage);
      }

      // Live pour audio resonance
      updatePourAudio(
        s.activeFlowRate,
        s.liquorFill + s.milkFill,
        s.stage === 'pour_milk',
        s.isSplashing,
      );

      // Advance floating "টিং!" pops
      for (let i = popsRef.current.length - 1; i >= 0; i--) {
        const p = popsRef.current[i];
        p.age += dtSec;
        p.y -= 28 * dtSec;
        if (p.age >= p.life) popsRef.current.splice(i, 1);
      }

      // === Render 500x330 Dhaka Tong Scene ===
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Warm tiled stall wall backdrop
      const wallGrad = ctx.createLinearGradient(0, 0, 0, COUNTER_Y);
      wallGrad.addColorStop(0, '#5a3b28');
      wallGrad.addColorStop(1, '#3b2517');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, SCENE_W, COUNTER_Y);

      // Subtle ceramic wall tile grid
      ctx.strokeStyle = 'rgba(255,220,180,0.08)';
      ctx.lineWidth = 1.5;
      for (let x = 0; x < SCENE_W; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, COUNTER_Y);
        ctx.stroke();
      }
      for (let y = 0; y < COUNTER_Y; y += 44) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(SCENE_W, y);
        ctx.stroke();
      }

      // Warm overhead hanging lamp glow
      const glow = ctx.createRadialGradient(CUP_X, 60, 10, CUP_X, 140, 220);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
      glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, SCENE_W, COUNTER_Y);

      // Softly decorative biscuit/toast jar silhouettes on far right
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = '#d4a65a';
      drawRoundedRect(ctx, 412, 168, 56, 78, 12);
      ctx.fill();
      ctx.fillStyle = '#8b4513';
      drawRoundedRect(ctx, 420, 156, 40, 14, 4);
      ctx.fill();
      ctx.restore();

      // Weathered wooden plank countertop
      const woodGrad = ctx.createLinearGradient(0, COUNTER_Y, 0, SCENE_H);
      woodGrad.addColorStop(0, '#8f5932');
      woodGrad.addColorStop(1, '#5e361a');
      ctx.fillStyle = woodGrad;
      ctx.fillRect(0, COUNTER_Y, SCENE_W, SCENE_H - COUNTER_Y);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, COUNTER_Y);
      ctx.lineTo(SCENE_W, COUNTER_Y);
      ctx.stroke();

      // Wet spill puddles widening on wood
      if (s.puddleAmount > 0.02) {
        const pw = 58 + s.puddleAmount * 120;
        ctx.beginPath();
        ctx.ellipse(CUP_X, COUNTER_Y + 12, pw, 9 + s.puddleAmount * 4, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(130, 42, 16, 0.55)';
        ctx.fill();
      }

      // Compute cup horizontal slide offset during overflow reset
      const cupOffsetX =
        s.stage === 'resetting_cup'
          ? Math.sin((s.stageTimerMs / 650) * Math.PI) * 190
          : 0;
      const cupCenterX = CUP_X + cupOffsetX;
      const cupTopY = COUNTER_Y - CUP_HEIGHT;
      const halfTop = CUP_TOP_W / 2;
      const halfBot = CUP_BOT_W / 2;

      // === Parabolic Liquid Pour Stream ===
      const rad = (s.tiltDeg * Math.PI) / 180;
      const isMilkVessel =
        s.stage === 'pour_milk' ||
        (s.stage === 'swap_vessel' && s.stageTimerMs >= SWAP_VESSEL_MS / 2);

      // Compute spout tip in world space
      const localSpoutX = isMilkVessel ? 34 : 58;
      const localSpoutY = isMilkVessel ? -26 : -14;
      const spoutX =
        VESSEL_PIVOT_X + localSpoutX * Math.cos(rad) - localSpoutY * Math.sin(rad);
      const spoutY =
        VESSEL_PIVOT_Y + localSpoutX * Math.sin(rad) + localSpoutY * Math.cos(rad);

      const totalFill = Math.min(1, s.liquorFill + s.milkFill);
      const surfaceY = COUNTER_Y - Math.max(0.03, totalFill) * (CUP_HEIGHT - 10);

      if (s.activeFlowRate > 0 && (s.stage === 'pour_liquor' || s.stage === 'pour_milk')) {
        const streamColor = isMilkVessel ? '#fff6e3' : '#b83518';
        const streamHighlight = isMilkVessel ? '#ffffff' : '#f59e0b';
        const streamWidth = isMilkVessel
          ? 7 + s.activeFlowRate * 18
          : 5 + s.activeFlowRate * 16;
        const wobble = s.isSplashing ? Math.sin(now * 0.05) * 6 : Math.sin(now * 0.02) * 1.5;

        ctx.save();
        ctx.strokeStyle = streamColor;
        ctx.lineWidth = streamWidth;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(spoutX, spoutY);
        ctx.quadraticCurveTo(
          spoutX + 42 + wobble,
          spoutY + 24,
          cupCenterX + wobble * 0.6,
          surfaceY + 4,
        );
        ctx.stroke();

        ctx.strokeStyle = streamHighlight;
        ctx.lineWidth = Math.max(1.8, streamWidth * 0.3);
        ctx.beginPath();
        ctx.moveTo(spoutX, spoutY);
        ctx.quadraticCurveTo(
          spoutX + 42 + wobble,
          spoutY + 24,
          cupCenterX + wobble * 0.6,
          surfaceY + 4,
        );
        ctx.stroke();
        ctx.restore();
      }

      // === Tapered Dhaka Glass Teacup + Layered Swirling Liquid ===
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cupCenterX - halfTop, cupTopY);
      ctx.lineTo(cupCenterX + halfTop, cupTopY);
      ctx.lineTo(cupCenterX + halfBot, COUNTER_Y);
      ctx.lineTo(cupCenterX - halfBot, COUNTER_Y);
      ctx.closePath();

      // Subtle glass interior tint
      ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
      ctx.fill();

      ctx.save();
      ctx.clip();

      const innerH = CUP_HEIGHT - 10;
      const liqH = Math.min(1, s.liquorFill) * innerH;
      const milkH = Math.min(1, s.milkFill) * innerH;
      const liqTop = COUNTER_Y - 6 - liqH;
      const totalTop = COUNTER_Y - 6 - (liqH + milkH);

      const drawWaveFill = (topY: number, color: string) => {
        ctx.beginPath();
        ctx.moveTo(cupCenterX - halfTop - 6, COUNTER_Y + 6);
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          const wx = cupCenterX - halfTop - 4 + t * (CUP_TOP_W + 8);
          const wy = topY + Math.sin(s.wavePhase + t * Math.PI * 2.5) * s.waveAmp;
          ctx.lineTo(wx, wy);
        }
        ctx.lineTo(cupCenterX + halfTop + 6, COUNTER_Y + 6);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      };

      const blendedColor = lerpColor('#a62c17', '#c77c3c', s.blendRatio);
      const blendedTopColor = lerpColor('#fff6e3', '#e8b87d', s.blendRatio);

      if (milkH > 0.5) {
        drawWaveFill(totalTop, blendedTopColor);
      }
      if (liqH > 0.5) {
        drawWaveFill(
          s.blendRatio > 0.5 ? totalTop + 6 : liqTop,
          blendedColor,
        );
      }

      // Thick creamy frothy malai crown when stirred or milk poured
      if (milkH > 4) {
        const crownY = totalTop;
        ctx.fillStyle = 'rgba(255, 250, 238, 0.88)';
        for (let bx = -halfTop + 14; bx <= halfTop - 14; bx += 14) {
          ctx.beginPath();
          ctx.ellipse(
            cupCenterX + bx,
            crownY + Math.sin(s.wavePhase + bx * 0.1) * s.waveAmp * 0.5,
            10,
            4.5,
            0,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
      ctx.restore();

      // Thick glass base & crisp outline
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(cupCenterX - halfBot + 3, COUNTER_Y - 8, CUP_BOT_W - 6, 6);

      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cupCenterX - halfTop, cupTopY);
      ctx.lineTo(cupCenterX + halfTop, cupTopY);
      ctx.lineTo(cupCenterX + halfBot, COUNTER_Y);
      ctx.lineTo(cupCenterX - halfBot, COUNTER_Y);
      ctx.closePath();
      ctx.stroke();

      // Specular vertical glass streak
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cupCenterX - halfTop + 11, cupTopY + 12);
      ctx.lineTo(cupCenterX - halfBot + 10, COUNTER_Y - 16);
      ctx.stroke();
      ctx.restore();

      // === Target Band Bracket Markings beside Cup ===
      if (s.stage === 'pour_liquor' || s.stage === 'pour_milk') {
        const isLiq = s.stage === 'pour_liquor';
        const minF = isLiq ? order.liquorMin : order.totalMin;
        const maxF = isLiq ? order.liquorMax : order.totalMax;
        const curF = isLiq ? s.liquorFill : s.liquorFill + s.milkFill;
        const inZone = curF >= minF && curF <= maxF;

        const yTop = COUNTER_Y - 6 - maxF * (CUP_HEIGHT - 10);
        const yBot = COUNTER_Y - 6 - minF * (CUP_HEIGHT - 10);
        const bx = cupCenterX + halfTop + 10;

        ctx.fillStyle = inZone ? 'rgba(34,197,94,0.32)' : 'rgba(250,204,21,0.22)';
        ctx.fillRect(bx, yTop, 14, yBot - yTop);
        ctx.strokeStyle = inZone ? '#22c55e' : isLiq ? '#f59e0b' : '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bx + 14, yTop);
        ctx.lineTo(bx, yTop);
        ctx.lineTo(bx, yBot);
        ctx.lineTo(bx + 14, yBot);
        ctx.stroke();

        ctx.fillStyle = inZone ? '#4ade80' : '#fef08a';
        ctx.font = '800 10.5px "Hind Siliguri", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(inZone ? '✓ ছেড়ে দিন!' : isLiq ? 'লিকার' : 'মালাই', bx + 20, (yTop + yBot) / 2);
      }

      // === Steel Teaspoon during stir_malai ===
      if (s.stage === 'stir_malai') {
        const sx = cupCenterX + s.spoonX * 26;
        ctx.save();
        ctx.translate(sx, COUNTER_Y - 26);
        ctx.rotate(s.spoonX * 0.2);
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-3.5, -135, 7, 130, 3);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // === Vessel (Brass Tong Kettle or Condensed Milk Tin) ===
      if (s.stage !== 'stir_malai' && s.stage !== 'served') {
        const swapSlide =
          s.stage === 'swap_vessel'
            ? s.stageTimerMs < SWAP_VESSEL_MS / 2
              ? -((s.stageTimerMs / (SWAP_VESSEL_MS / 2)) * 180)
              : -((1 - (s.stageTimerMs - SWAP_VESSEL_MS / 2) / (SWAP_VESSEL_MS / 2)) * 180)
            : 0;

        ctx.save();
        ctx.translate(VESSEL_PIVOT_X + swapSlide, VESSEL_PIVOT_Y);
        ctx.rotate(rad);

        if (!isMilkVessel) {
          // Battered Brass Aluminum Tong Kettle
          ctx.fillStyle = '#b57f2d';
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 2.6;
          // Handle
          ctx.beginPath();
          ctx.arc(-32, -8, 18, Math.PI * 0.55, Math.PI * 1.45);
          ctx.lineWidth = 8;
          ctx.strokeStyle = '#090d16';
          ctx.stroke();
          ctx.lineWidth = 4;
          ctx.strokeStyle = '#292524';
          ctx.stroke();

          // Gooseneck spout
          ctx.fillStyle = '#d4a24c';
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(22, 8);
          ctx.quadraticCurveTo(46, 6, 58, -14);
          ctx.lineTo(50, -18);
          ctx.quadraticCurveTo(38, -2, 20, -4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Kettle body
          const kGrad = ctx.createLinearGradient(-30, 0, 30, 0);
          kGrad.addColorStop(0, '#9a6820');
          kGrad.addColorStop(0.5, '#e8bc66');
          kGrad.addColorStop(1, '#a97428');
          ctx.fillStyle = kGrad;
          drawRoundedRect(ctx, -30, -24, 58, 50, 14);
          ctx.fill();
          ctx.stroke();

          // Charred soot base
          ctx.fillStyle = 'rgba(20,16,12,0.52)';
          ctx.fillRect(-24, 18, 46, 7);

          // Rattling lid
          const lidBob = s.isSplashing ? Math.sin(now * 0.08) * 2 : 0;
          drawRoundedRect(ctx, -22, -31 + lidBob, 42, 9, 4);
          ctx.fillStyle = '#d4a24c';
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(-1, -35 + lidBob, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#292524';
          ctx.fill();
          ctx.stroke();
        } else {
          // Red & Cream Condensed Milk Tin (মালাই দুধ)
          ctx.fillStyle = '#c84b3b';
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 2.6;
          drawRoundedRect(ctx, -26, -32, 60, 62, 6);
          ctx.fill();
          ctx.stroke();

          // Cream label band
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(-24, -12, 56, 26);
          ctx.strokeRect(-24, -12, 56, 26);
          ctx.fillStyle = '#991b1b';
          ctx.font = '800 10px "Hind Siliguri", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('মালাই দুধ', 4, 1);

          // Metal rim + cream drip
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(-26, -32, 60, 8);
          ctx.strokeRect(-26, -32, 60, 8);
          ctx.fillStyle = '#fff6e3';
          ctx.beginPath();
          ctx.arc(34, -26, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Compact curved Tilt Arc Indicator
        const arcR = 54;
        ctx.save();
        ctx.translate(VESSEL_PIVOT_X - 42, VESSEL_PIVOT_Y + 42);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, arcR, -Math.PI * 0.9, -Math.PI * 0.45);
        ctx.stroke();

        // Sweet spot green segment
        const toArcRad = (deg: number) =>
          -Math.PI * 0.9 + (deg / MAX_TILT_DEG) * (Math.PI * 0.45);
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, arcR, toArcRad(SWEET_SPOT_MIN_DEG), toArcRad(SWEET_SPOT_MAX_DEG));
        ctx.stroke();

        // Current tilt dot
        const curArc = toArcRad(s.tiltDeg);
        ctx.beginPath();
        ctx.arc(Math.cos(curArc) * arcR, Math.sin(curArc) * arcR, 5.5, 0, Math.PI * 2);
        ctx.fillStyle =
          s.tiltDeg > SPLASH_THRESHOLD_DEG
            ? '#ef4444'
            : s.tiltDeg >= POUR_THRESHOLD_DEG
              ? '#4ade80'
              : '#f8fafc';
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (s.tiltDeg > SPLASH_THRESHOLD_DEG) {
          ctx.fillStyle = '#fca5a5';
          ctx.font = '800 9.5px "Hind Siliguri", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('বেশি কাত!', -10, -arcR - 10);
        }
        ctx.restore();
      }

      // Splash droplets
      for (const d of s.spillDrops) {
        const a = Math.max(0, 1 - d.age / d.life);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Rising translucent steam puffs
      for (const p of s.steamPuffs) {
        const a = Math.max(0, 0.34 * (1 - p.age / p.life));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = '#fffaf0';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating "টিং!" pops
      for (const p of popsRef.current) {
        const a = Math.max(0, 1 - p.age / p.life);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.font = '900 18px "Hind Siliguri", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#090d16';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = '#fde047';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      // Served victory stamp
      if (s.stage === 'served') {
        ctx.save();
        ctx.translate(SCENE_W / 2, 74);
        ctx.rotate(-0.06);
        drawRoundedRect(ctx, -104, -24, 208, 48, 12);
        ctx.fillStyle = '#4ade80';
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 3.6;
        ctx.stroke();
        ctx.fillStyle = '#090d16';
        ctx.font = '900 20px "Hind Siliguri", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('পারফেক্ট চা! ☕', 0, 1);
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
      disposeTeaPourAudio();
    };
  }, [handleManualStirTap, order, setHold]);

  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      unlockTeaPourAudio();
      const s = stateRef.current;
      e.currentTarget.setPointerCapture(e.pointerId);
      pointerIdRef.current = e.pointerId;

      if (s.stage === 'stir_malai') {
        stirringRef.current = true;
        const rect = e.currentTarget.getBoundingClientRect();
        const lx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * SCENE_W;
        const normX = (lx - CUP_X) / (CUP_TOP_W * 0.45);
        const res = applySpoonStirInput(s, normX);
        if (res.clinked) {
          playSpoonClink(s.stirClinks);
          setStirClinks(s.stirClinks);
        }
        if (res.completed) finishVictory();
      } else if (s.stage === 'pour_liquor' || s.stage === 'pour_milk') {
        setHold(true);
      }
    },
    [finishVictory, setHold],
  );

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!stirringRef.current || pointerIdRef.current !== e.pointerId) return;
      const s = stateRef.current;
      if (s.stage !== 'stir_malai') return;
      const rect = e.currentTarget.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * SCENE_W;
      const normX = (lx - CUP_X) / (CUP_TOP_W * 0.45);
      const res = applySpoonStirInput(s, normX);
      if (res.clinked) {
        playSpoonClink(s.stirClinks);
        setStirClinks(s.stirClinks);
        popsRef.current.push({
          x: lx,
          y: COUNTER_Y - CUP_HEIGHT + 24,
          text: 'টিং!',
          age: 0,
          life: 0.55,
        });
      }
      if (res.completed) finishVictory();
    },
    [finishVictory],
  );

  const handleCanvasPointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointerIdRef.current === e.pointerId) {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        pointerIdRef.current = null;
      }
      stirringRef.current = false;
      setHold(false);
    },
    [setHold],
  );

  const isStirStage = stage === 'stir_malai';
  const isDone = stage === 'served';

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Sanoar Chacha Malai Cha"
        className="flex max-h-[96dvh] w-full max-w-[560px] flex-col gap-2 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hanging Tong Order Slip */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
                Sanoar Chacha&apos;s Tong
              </h2>
              <span className="rounded-full border-2 border-outline bg-amber-300 px-2 py-0.5 font-bangla text-[11px] font-extrabold">
                {order.labelBn}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
              <span
                className={`rounded-full border-2 border-outline px-2 py-0.5 font-bangla ${
                  stage === 'pour_liquor' ? 'bg-orange-300' : 'bg-emerald-300'
                }`}
              >
                ১. লিকার
              </span>
              <span
                className={`rounded-full border-2 border-outline px-2 py-0.5 font-bangla ${
                  stage === 'pour_milk'
                    ? 'bg-yellow-200'
                    : stage === 'stir_malai' || stage === 'served'
                      ? 'bg-emerald-300'
                      : 'bg-slate-200'
                }`}
              >
                ২. মালাই দুধ
              </span>
              <span
                className={`rounded-full border-2 border-outline px-2 py-0.5 font-bangla ${
                  stage === 'stir_malai'
                    ? 'bg-sky-200'
                    : stage === 'served'
                      ? 'bg-emerald-300'
                      : 'bg-slate-200'
                }`}
              >
                ৩. চামচ নাড়ুন ({stirClinks}/{STIR_TARGET_CLINKS})
              </span>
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

        {/* Sanoar Chacha Banter Strip */}
        <div
          className={`flex min-h-[36px] items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isDone ? 'bg-emerald-300' : isStirStage ? 'bg-sky-100' : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Scaled Tea Stall Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            style={{ touchAction: 'none' }}
            className={`aspect-[500/330] w-full max-w-[520px] rounded-2xl border-[4px] border-outline bg-[#3b2517] shadow-[0_6px_0_0_#090d16] ${
              isStirStage ? 'cursor-ew-resize' : isDone ? 'cursor-default' : 'cursor-pointer'
            }`}
          />
        </div>

        {/* Tactile Bottom Action Button */}
        {isStirStage ? (
          <button
            type="button"
            onClick={handleManualStirTap}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-sky-300 px-4 py-2 font-bangla text-sm font-black text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16]"
          >
            ← চামচ ডানে-বামে নাড়ুন → (অথবা ক্লিক / Space)
          </button>
        ) : (
          <button
            type="button"
            disabled={isDone || stage === 'swap_vessel' || stage === 'resetting_cup'}
            onPointerDown={(e) => {
              unlockTeaPourAudio();
              e.currentTarget.setPointerCapture(e.pointerId);
              setHold(true);
            }}
            onPointerUp={() => setHold(false)}
            onPointerCancel={() => setHold(false)}
            className={`flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline px-4 py-2 font-bangla text-sm font-black text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:opacity-55 ${
              holdingUi ? 'bg-amber-400' : 'bg-[#f6efe2]'
            }`}
          >
            চেপে ধরে ঢালুন (HOLD / Space)
          </button>
        )}
      </section>
    </div>
  );
}
