import type { TaskId } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposePenaltyKickAudio,
  playBootKick,
  playGoalNetSwish,
  playKeeperSave,
  playMissSigh,
  playPenaltyVictoryWhistle,
  playWoodworkClang,
  unlockPenaltyKickAudio,
} from './penaltyKick/penaltyKickAudio';
import {
  BALL_BASE_R,
  GOAL_BOTTOM,
  GOAL_LEFT,
  GOAL_RIGHT,
  GOAL_TOP,
  SCENE_H,
  SCENE_W,
  SPOT_X,
  SPOT_Y,
  TARGET_GOALS,
  computeShotFromSwipe,
  createInitialPenaltyState,
  launchPenaltyShot,
  stepPenaltySimulation,
  type ComputedShot,
  type GoalkeeperState,
  type PenaltyKickState,
  type SwipeSample,
} from './penaltyKick/penaltyKickLogic';

const BANTER_START =
  'মাঠের দর্শক: বলটা টেনে গোলের দিকে সোয়াইপ করুন — বাঁকিয়ে মারলে কিপার বোকা বনবে!';
const BANTER_TOP_CORNER = 'ওরে রকেট শট! টপ কর্নারে জাল ছিঁড়ে গেছে! ⚽🔥';
const BANTER_GOAL = 'গোল!! দারুণ শট মামা — আর মাত্র ১টা গোল দিন!';
const BANTER_WOODWORK = 'ঠং! ক্রসবারে লেগে ফিরলো — অল্পের জন্য মিস!';
const BANTER_SAVE =
  'রফিক কিপার: হেহে, ওই কোণা আমি আগেই বুঝে গেছি! আবার মারেন!';
const BANTER_OVER_BAR =
  'বল তো সানোয়ার চাচার টংয়ের চালে উঠে গেল! একটু নিচে মারুন!';
const BANTER_WIDE = 'বাইরে চলে গেছে! পোস্টের ভেতরে মারুন মামা!';
const BANTER_WIN = 'মিলন মাঠ চ্যাম্পিয়ন! ২-০ গোলে ম্যাচ জয়! 🏆⚽';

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

function drawMilonBackdrop(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  windX: number,
): void {
  // Warm afternoon Dhaka sky
  const sky = ctx.createLinearGradient(0, 0, 0, 148);
  sky.addColorStop(0, '#60a5fa');
  sky.addColorStop(0.65, '#bae6fd');
  sky.addColorStop(1, '#fef3c7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SCENE_W, 148);

  // Soft warm afternoon sun
  ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
  ctx.beginPath();
  ctx.arc(465, 38, 22, 0, Math.PI * 2);
  ctx.fill();

  // Distant banyan tree crowns
  ctx.fillStyle = '#166534';
  for (const [tx, ty, tr] of [
    [42, 128, 38],
    [82, 134, 28],
    [452, 130, 34],
    [496, 126, 40],
  ]) {
    ctx.beginPath();
    ctx.arc(tx, ty, tr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant silhouette of সানোয়ার চাচার চায়ের টং tin roof on right
  ctx.fillStyle = '#78350f';
  ctx.fillRect(436, 122, 62, 28);
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(428, 124);
  ctx.lineTo(467, 108);
  ctx.lineTo(506, 124);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Fluttering neighborhood tournament bunting flags along fence
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.quadraticCurveTo(SCENE_W / 2, 72, SCENE_W, 56);
  ctx.stroke();
  const buntingColors = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899'];
  for (let i = 0; i < 16; i++) {
    const t = (i + 0.5) / 16;
    const bx = t * SCENE_W;
    const by = 56 + Math.sin(t * Math.PI) * 16;
    const flutter = Math.sin(timeSec * 5 + i) * 2 + (windX / 18) * 3;
    ctx.fillStyle = buntingColors[i % buntingColors.length];
    ctx.beginPath();
    ctx.moveTo(bx - 7, by);
    ctx.lineTo(bx + 7, by);
    ctx.lineTo(bx + flutter, by + 13);
    ctx.closePath();
    ctx.fill();
  }

  // Distant fence strip
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, 144, SCENE_W, 12);

  // Patchy lush-green & dusty-brown Milon Ground turf
  const turf = ctx.createLinearGradient(0, 152, 0, SCENE_H);
  turf.addColorStop(0, '#16a34a');
  turf.addColorStop(0.55, '#15803d');
  turf.addColorStop(1, '#166534');
  ctx.fillStyle = turf;
  ctx.fillRect(0, 152, SCENE_W, SCENE_H - 152);

  // Alternating mowing stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  for (let s = 0; s < 5; s++) {
    if (s % 2 === 0) {
      ctx.fillRect(0, 152 + s * 38, SCENE_W, 38);
    }
  }

  // Authentic dusty brown Dhaka goal-mouth patch
  ctx.fillStyle = 'rgba(161, 98, 7, 0.24)';
  ctx.beginPath();
  ctx.ellipse(SPOT_X, GOAL_BOTTOM + 6, 98, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(SPOT_X, SPOT_Y + 4, 34, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp white lime penalty box perspective lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, GOAL_BOTTOM);
  ctx.lineTo(SCENE_W, GOAL_BOTTOM);
  // Perspective box edges
  ctx.moveTo(86, GOAL_BOTTOM);
  ctx.lineTo(26, SCENE_H);
  ctx.moveTo(454, GOAL_BOTTOM);
  ctx.lineTo(514, SCENE_H);
  ctx.stroke();

  // Penalty spot dot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(SPOT_X, SPOT_Y + 2, 11, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawGoalAndNet(ctx: CanvasRenderingContext2D, state: PenaltyKickState): void {
  const { netRipple } = state;

  // Inner dark depth stanchion backdrop
  ctx.fillStyle = 'rgba(9, 13, 22, 0.14)';
  ctx.fillRect(GOAL_LEFT, GOAL_TOP, GOAL_RIGHT - GOAL_LEFT, GOAL_BOTTOM - GOAL_TOP);

  // Spring-rippling diamond-mesh goal net
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.62)';
  ctx.lineWidth = 1.2;

  const cols = 14;
  const rows = 6;
  const dx = (GOAL_RIGHT - GOAL_LEFT) / cols;
  const dy = (GOAL_BOTTOM - GOAL_TOP) / rows;

  const displace = (vx: number, vy: number): { x: number; y: number } => {
    if (!netRipple.active || netRipple.amp <= 0.2) return { x: vx, y: vy };
    const dist = Math.hypot(vx - netRipple.x, vy - netRipple.y);
    const falloff = Math.exp(-dist / 78);
    const wave = Math.sin(netRipple.phase - dist * 0.08) * netRipple.amp * falloff;
    return { x: vx + wave * 0.55, y: vy - wave * 0.4 };
  };

  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    for (let c = 0; c <= cols; c++) {
      const p = displace(GOAL_LEFT + c * dx, GOAL_TOP + r * dy);
      if (c === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  for (let c = 0; c <= cols; c++) {
    ctx.beginPath();
    for (let r = 0; r <= rows; r++) {
      const p = displace(GOAL_LEFT + c * dx, GOAL_TOP + r * dy);
      if (r === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Inner side depth support bars
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(GOAL_LEFT, GOAL_TOP);
  ctx.lineTo(GOAL_LEFT + 14, GOAL_TOP + 18);
  ctx.lineTo(GOAL_LEFT + 14, GOAL_BOTTOM);
  ctx.moveTo(GOAL_RIGHT, GOAL_TOP);
  ctx.lineTo(GOAL_RIGHT - 14, GOAL_TOP + 18);
  ctx.lineTo(GOAL_RIGHT - 14, GOAL_BOTTOM);
  ctx.stroke();

  // White-painted steel posts & crossbar with #090d16 comic outline
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(GOAL_LEFT, GOAL_BOTTOM);
  ctx.lineTo(GOAL_LEFT, GOAL_TOP);
  ctx.lineTo(GOAL_RIGHT, GOAL_TOP);
  ctx.lineTo(GOAL_RIGHT, GOAL_BOTTOM);
  ctx.stroke();

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(GOAL_LEFT, GOAL_BOTTOM);
  ctx.lineTo(GOAL_LEFT, GOAL_TOP);
  ctx.lineTo(GOAL_RIGHT, GOAL_TOP);
  ctx.lineTo(GOAL_RIGHT, GOAL_BOTTOM);
  ctx.stroke();
  ctx.restore();
}

function drawGoalkeeper(
  ctx: CanvasRenderingContext2D,
  k: GoalkeeperState,
  timeSec: number,
): void {
  ctx.save();

  // Turf shadow under keeper
  ctx.fillStyle = 'rgba(9, 13, 22, 0.28)';
  ctx.beginPath();
  ctx.ellipse(k.x, GOAL_BOTTOM - 2, k.pose === 'diving' ? 32 : 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(k.x, k.y);
  if (k.pose === 'diving') {
    ctx.rotate(k.diveDir * (0.65 * k.diveProgress));
  } else if (k.pose === 'beaten') {
    ctx.translate(0, 14);
    ctx.rotate(k.diveDir * 0.95);
  } else if (k.pose === 'idle') {
    ctx.translate(0, Math.sin(timeSec * 6) * 2.2);
  }

  // Shorts
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, -14, 10, 28, 16, 4);
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Legs
  ctx.strokeStyle = '#f5d0a9';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, 24);
  ctx.lineTo(k.pose === 'diving' ? -18 : -10, 38);
  ctx.moveTo(7, 24);
  ctx.lineTo(k.pose === 'diving' ? 18 : 10, 38);
  ctx.stroke();

  // Bright yellow-and-black jersey
  drawRoundedRect(ctx, -16, -16, 32, 28, 8);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-5, -15, 10, 26);

  // Arms & oversized padded keeper gloves
  const armLift = k.pose === 'caught' ? -28 : k.pose === 'diving' ? -16 : -6;
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(-30, armLift);
  ctx.moveTo(14, -8);
  ctx.lineTo(30, armLift);
  ctx.stroke();

  for (const gx of [-32, 32]) {
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(gx, armLift, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Head + headband
  ctx.fillStyle = '#e0ac69';
  ctx.beginPath();
  ctx.arc(0, -28, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Headband
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-11, -35, 22, 4.5);

  // Eyes / expression
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(-4, -27, 1.8, 0, Math.PI * 2);
  ctx.arc(4, -27, 1.8, 0, Math.PI * 2);
  ctx.fill();
  if (k.pose === 'beaten') {
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -21, 3.5, Math.PI, 0);
    ctx.stroke();
  } else if (k.pose === 'caught') {
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -23, 3.5, 0, Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}

function drawFootball(
  ctx: CanvasRenderingContext2D,
  state: PenaltyKickState,
): void {
  const b = state.ball;
  const r = BALL_BASE_R * b.scale;

  // Decoupled ground shadow stays on turf plane
  const groundY = SPOT_Y + (GOAL_BOTTOM - SPOT_Y) * Math.min(1, b.z) + 10 * b.scale;
  ctx.save();
  ctx.fillStyle = 'rgba(9, 13, 22, 0.32)';
  ctx.beginPath();
  ctx.ellipse(b.x, Math.max(b.y + r * 0.65, groundY), r * 0.95, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 3D-shaded black-and-white pentagon football
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.spinRollRad);

  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.15, 0, 0, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.75, '#e2e8f0');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Center pentagon
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const px = Math.cos(a) * r * 0.38;
    const py = Math.sin(a) * r * 0.38;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  // Surrounding panel seams
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38);
    ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSwipePreview(
  ctx: CanvasRenderingContext2D,
  shot: ComputedShot | null,
): void {
  if (!shot || !shot.valid || shot.previewPoints.length < 2) return;

  const ribbonColor =
    shot.power >= 0.8 ? '#ef4444' : shot.power >= 0.58 ? '#f59e0b' : '#22c55e';

  ctx.save();
  ctx.strokeStyle = ribbonColor;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(SPOT_X, SPOT_Y);
  for (const pt of shot.previewPoints) {
    ctx.lineTo(pt.x, pt.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Aim arrowhead at tip
  const last = shot.previewPoints[shot.previewPoints.length - 1];
  ctx.fillStyle = ribbonColor;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(last.x, last.y, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Curve badge when banana spin is imparted
  if (Math.abs(shot.spinCurveX) >= 45) {
    const label = shot.spinCurveX < 0 ? 'কার্ভ! ↩' : 'কার্ভ! ↪';
    drawRoundedRect(ctx, last.x - 30, last.y - 28, 60, 18, 6);
    ctx.fillStyle = '#090d16';
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.font = '800 9.5px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, last.x, last.y - 19);
  }

  ctx.restore();
}

function drawPenaltyScene(
  ctx: CanvasRenderingContext2D,
  state: PenaltyKickState,
  previewShot: ComputedShot | null,
): void {
  drawMilonBackdrop(ctx, state.elapsedSec, state.windX);
  drawGoalAndNet(ctx, state);
  drawGoalkeeper(ctx, state.keeper, state.elapsedSec);

  if (state.phase === 'aiming') {
    drawSwipePreview(ctx, previewShot);
  }

  // Turf divot specks
  for (const p of state.turfDivots) {
    const alpha = Math.max(0, 1 - p.ageSec / p.maxAgeSec);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawFootball(ctx, state);

  // Subtle upward cue right under ball when aiming idle
  if (state.phase === 'aiming' && !previewShot?.valid) {
    const bob = Math.sin(state.elapsedSec * 5) * 3;
    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 22, 0.72)';
    drawRoundedRect(ctx, SPOT_X - 58, SPOT_Y + 24 + bob * 0.3, 116, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 9.5px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('↑ টেনে গোলে সোয়াইপ করুন', SPOT_X, SPOT_Y + 33 + bob * 0.3);
    ctx.restore();
  }

  // Victory confetti
  for (const c of state.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angleRad);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
    ctx.restore();
  }

  // Victory stamp
  if (state.completed) {
    ctx.save();
    drawRoundedRect(ctx, 118, 128, 304, 58, 14);
    ctx.fillStyle = 'rgba(254, 249, 195, 0.96)';
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#047857';
    ctx.font = '800 20px "Hind Siliguri", sans-serif';
    ctx.fillText('গোল! চ্যাম্পিয়ন! ⚽', SCENE_W / 2, 157);
    ctx.restore();
  }
}

export function PenaltyKickModal() {
  const taskId: TaskId = 'milon_penalty_kick';
  const startTask = useGameStore((s) => s.startTask);
  const completeTask = useGameStore((s) => s.completeTask);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<PenaltyKickState>(createInitialPenaltyState());
  const swipeSamplesRef = useRef<SwipeSample[]>([]);
  const previewShotRef = useRef<ComputedShot | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const winTimerRef = useRef<number | null>(null);
  const isWinningRef = useRef<boolean>(false);

  const [goalsScored, setGoalsScored] = useState(0);
  const [windX, setWindX] = useState(() => stateRef.current.windX);
  const [banter, setBanter] = useState(BANTER_START);
  const [isWinning, setIsWinning] = useState(false);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: SPOT_X, y: SPOT_Y };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / (rect.width || 1)) * SCENE_W,
      y: ((clientY - rect.top) / (rect.height || 1)) * SCENE_H,
    };
  }, []);

  useEffect(() => {
    startTask(taskId);
    unlockPenaltyKickAudio();
    setWindX(stateRef.current.windX);

    const onBlur = () => {
      swipeSamplesRef.current = [];
      previewShotRef.current = null;
      pointerIdRef.current = null;
      disposePenaltyKickAudio();
    };
    window.addEventListener('blur', onBlur);

    let lastTime = performance.now();

    const frame = (now: number) => {
      const dtSec = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const sim = stateRef.current;
      const events = stepPenaltySimulation(sim, dtSec);

      for (const ev of events) {
        if (ev.type === 'woodwork_hit') {
          playWoodworkClang();
          setBanter(BANTER_WOODWORK);
        } else if (ev.type === 'shot_saved') {
          playKeeperSave();
          setBanter(BANTER_SAVE);
        } else if (ev.type === 'shot_missed') {
          playMissSigh();
          setBanter(ev.overBar ? BANTER_OVER_BAR : BANTER_WIDE);
        } else if (ev.type === 'goal_scored') {
          playGoalNetSwish(ev.isTopCorner);
          setGoalsScored(ev.goalsScored);
          if (ev.goalsScored < TARGET_GOALS) {
            setBanter(ev.isTopCorner ? BANTER_TOP_CORNER : BANTER_GOAL);
          }
        } else if (ev.type === 'match_won') {
          if (!isWinningRef.current) {
            isWinningRef.current = true;
            setIsWinning(true);
            setBanter(BANTER_WIN);
            playPenaltyVictoryWhistle();
            winTimerRef.current = window.setTimeout(() => {
              completeTask(taskId);
            }, 750);
          }
        }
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
          drawPenaltyScene(ctx, sim, previewShotRef.current);
        }
      }

      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('blur', onBlur);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      disposePenaltyKickAudio();
    };
  }, [completeTask, startTask]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (stateRef.current.phase !== 'aiming' || isWinningRef.current) return;
      unlockPenaltyKickAudio();
      const pt = toLogical(e.clientX, e.clientY);
      pointerIdRef.current = e.pointerId;
      swipeSamplesRef.current = [{ x: pt.x, y: pt.y, tMs: performance.now() }];
      previewShotRef.current = null;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [toLogical],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointerIdRef.current !== e.pointerId) return;
      const pt = toLogical(e.clientX, e.clientY);
      swipeSamplesRef.current.push({ x: pt.x, y: pt.y, tMs: performance.now() });
      if (swipeSamplesRef.current.length > 24) {
        // Keep anchor sample + recent points
        swipeSamplesRef.current = [
          swipeSamplesRef.current[0],
          ...swipeSamplesRef.current.slice(-22),
        ];
      }
      previewShotRef.current = computeShotFromSwipe(swipeSamplesRef.current);
    },
    [toLogical],
  );

  const handlePointerUpOrCancel = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointerIdRef.current !== e.pointerId) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      pointerIdRef.current = null;
      const shot = computeShotFromSwipe(swipeSamplesRef.current);
      swipeSamplesRef.current = [];
      previewShotRef.current = null;
      if (shot.valid && stateRef.current.phase === 'aiming') {
        launchPenaltyShot(stateRef.current, shot);
        playBootKick(shot.power, Math.abs(shot.spinCurveX) >= 45);
      }
    },
    [],
  );

  const windDirLabel =
    Math.abs(windX) < 3 ? 'শান্ত' : windX > 0 ? `→ ${Math.round(windX)}` : `← ${Math.round(Math.abs(windX))}`;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Milon Ground Penalty Kick"
        className="flex max-h-[96dvh] w-full max-w-150 flex-col gap-2 rounded-3xl border-4 border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Scoreboard Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
                Milon Penalty Shootout
              </h2>
              <span className="rounded-full border-2 border-outline bg-sky-200 px-2 py-0.5 font-bangla text-[11px] font-extrabold">
                বাতাস: {windDirLabel}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
              <span className="font-bangla text-slate-800">
                গোল: {goalsScored} / {TARGET_GOALS}
              </span>
              <div className="flex items-center gap-1">
                {Array.from({ length: TARGET_GOALS }).map((_, idx) => {
                  const scored = idx < goalsScored;
                  return (
                    <span
                      key={idx}
                      aria-hidden="true"
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-md border-2 border-outline text-[10px] font-bold transition-colors ${
                        scored
                          ? 'bg-civic text-outline shadow-[0_2px_0_0_#090d16]'
                          : 'bg-white text-slate-400'
                      }`}
                    >
                      {scored ? '⚽' : '○'}
                    </span>
                  );
                })}
              </div>
            </div>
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

        {/* Dynamic Milon Ground Crowd Banter */}
        <div
          className={`flex min-h-9 items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isWinning ? 'bg-emerald-300' : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Scaled Milon Ground 2.5D Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{ touchAction: 'none' }}
            className="aspect-540/340 w-full max-w-140 cursor-crosshair rounded-2xl border-4 border-outline bg-[#15803d] shadow-[0_6px_0_0_#090d16]"
          />
        </div>

        <p className="font-bangla text-center text-[11px] font-bold text-slate-700">
          বল থেকে উপরের দিকে সোয়াইপ করে শট মারুন — ডানে বা বামে বাঁকিয়ে মারলে কার্ভ শট হবে!
        </p>
      </section>
    </div>
  );
}
