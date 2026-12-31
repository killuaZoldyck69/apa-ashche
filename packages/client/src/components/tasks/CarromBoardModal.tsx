import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  playCarromClack,
  playCarromFoul,
  playCarromPocket,
  playCarromRailBounce,
  unlockCarromAudio,
} from './carrom/carromAudio';
import {
  BASELINE_MAX_X,
  BASELINE_MIN_X,
  BASELINE_Y,
  BOARD_SIZE,
  FRAME_WIDTH,
  MAX_LAUNCH_SPEED,
  PLAY_MAX,
  PLAY_MIN,
  POCKETS,
  POCKET_RADIUS,
  PULL_CANCEL_DEADZONE,
  PULL_MAX,
  QUEEN_HOME_X,
  QUEEN_HOME_Y,
  STRIKER_RADIUS,
  areAllPiecesSettled,
  clampBaselineX,
  computeAimPreview,
  createInitialCarromState,
  findClearBaselineX,
  findClearBoardSpot,
  getStriker,
  isBaselinePositionClear,
  stepCarromPhysics,
  type CarromPiece,
  type CarromState,
} from './carrom/carromPhysics';

type BoardPhase = 'ready' | 'pulling' | 'simulating' | 'won';
type DragMode = 'none' | 'slide' | 'pull';

interface PowderParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
  life: number;
}

interface TurnTracking {
  shotNumber: number;
  strikerPocketed: boolean;
  queenPocketed: boolean;
  coinPocketed: boolean;
  maxImpactSpeed: number;
  queenNearMiss: boolean;
}

const CALLOUT_START = 'সানোয়ার চাচা: লাল রানীটা পকেট করো তো ভাই!';
const CALLOUT_NEAR_MISS = 'আড্ডাবাজ: ওরে শট! আরেকটু হলেই ঢুকতো!';
const CALLOUT_COIN = 'সাবাস! রাস্তা পরিষ্কার — এবার রানীটা মারো!';
const CALLOUT_FOUL = 'হায় হায়! ফাউল! স্ট্রাইকার পকেটে — আবার শট দিন!';
const CALLOUT_FOUL_QUEEN = 'ফাউল! স্ট্রাইকার পকেটে — রানী বোর্ডে ফেরত!';
const CALLOUT_WIN = 'আরে বাহ! সানোয়ার চাচা খুশি — এক কাপ মালাই চা ফ্রি!';
const CALLOUT_OVERLAP = 'জায়গা পরিষ্কার নয়';
const CALLOUT_DEADZONE = 'টেনে ছাড়ুন (বাতিল করতে কাছে আনুন)';

function drawRoundedRectPath(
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
  outerR: number,
  innerR: number,
  points: number,
): void {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function renderStaticBoard(dpr: number): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.round(BOARD_SIZE * dpr);
  off.height = Math.round(BOARD_SIZE * dpr);
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.scale(dpr, dpr);

  // Outer hardwood teak/mahogany frame
  const frameGrad = ctx.createLinearGradient(0, 0, BOARD_SIZE, BOARD_SIZE);
  frameGrad.addColorStop(0, '#7a4427');
  frameGrad.addColorStop(0.5, '#66381f');
  frameGrad.addColorStop(1, '#522c18');
  drawRoundedRectPath(ctx, 2, 2, BOARD_SIZE - 4, BOARD_SIZE - 4, 24);
  ctx.fillStyle = frameGrad;
  ctx.fill();

  // Subtle wood highlight bevel on frame
  ctx.save();
  drawRoundedRectPath(ctx, 5, 5, BOARD_SIZE - 10, BOARD_SIZE - 10, 21);
  ctx.strokeStyle = 'rgba(255, 224, 178, 0.24)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Subtle corner miter seams
  ctx.save();
  ctx.strokeStyle = 'rgba(9, 13, 22, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(6, 6);
  ctx.lineTo(PLAY_MIN, PLAY_MIN);
  ctx.moveTo(BOARD_SIZE - 6, 6);
  ctx.lineTo(PLAY_MAX, PLAY_MIN);
  ctx.moveTo(6, BOARD_SIZE - 6);
  ctx.lineTo(PLAY_MIN, PLAY_MAX);
  ctx.moveTo(BOARD_SIZE - 6, BOARD_SIZE - 6);
  ctx.lineTo(PLAY_MAX, PLAY_MAX);
  ctx.stroke();
  ctx.restore();

  // Crisp comic border around outer frame
  drawRoundedRectPath(ctx, 2, 2, BOARD_SIZE - 4, BOARD_SIZE - 4, 24);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner birch plywood playing surface
  const playW = PLAY_MAX - PLAY_MIN;
  const playGrad = ctx.createRadialGradient(
    BOARD_SIZE / 2,
    BOARD_SIZE / 2,
    30,
    BOARD_SIZE / 2,
    BOARD_SIZE / 2,
    275,
  );
  playGrad.addColorStop(0, '#f6e6ca');
  playGrad.addColorStop(0.75, '#f2dfc1');
  playGrad.addColorStop(1, '#dfc39b');

  drawRoundedRectPath(ctx, PLAY_MIN, PLAY_MIN, playW, playW, 8);
  ctx.fillStyle = playGrad;
  ctx.fill();

  // Subtle plywood grain lines & deterministic boric-powder dust speckles
  ctx.save();
  drawRoundedRectPath(ctx, PLAY_MIN, PLAY_MIN, playW, playW, 8);
  ctx.clip();

  ctx.strokeStyle = 'rgba(138, 92, 48, 0.055)';
  ctx.lineWidth = 1;
  for (let y = PLAY_MIN + 6; y < PLAY_MAX; y += 9) {
    ctx.beginPath();
    ctx.moveTo(PLAY_MIN, y);
    ctx.bezierCurveTo(
      BOARD_SIZE * 0.35,
      y + Math.sin(y * 0.1) * 2.5,
      BOARD_SIZE * 0.65,
      y - Math.cos(y * 0.08) * 2.5,
      PLAY_MAX,
      y,
    );
    ctx.stroke();
  }

  let seed = 13379;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  ctx.fillStyle = 'rgba(255, 252, 244, 0.55)';
  for (let i = 0; i < 140; i++) {
    const px = PLAY_MIN + nextRand() * playW;
    const py = PLAY_MIN + nextRand() * playW;
    const pr = 0.6 + nextRand() * 1.4;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Traditional red & black carrom board markings
  const cx = BOARD_SIZE / 2;
  const cy = BOARD_SIZE / 2;

  // Center circle & 8-point compass rose
  ctx.strokeStyle = '#c84b3b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#1b1d24';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 41, 0, Math.PI * 2);
  ctx.stroke();

  // 8-point decorative compass star
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -39);
    ctx.lineTo(5.5, -10);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#c84b3b' : '#1f232c';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -39);
    ctx.lineTo(-5.5, -10);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? '#8c2d21' : '#3a404f';
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#c84b3b';
  ctx.fill();
  ctx.strokeStyle = '#1b1d24';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f6e6ca';
  ctx.fill();

  // 4 double baselines with red end-circles
  const drawBaseline = (rotRad: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotRad);
    const by = BASELINE_Y - cy;
    const minBx = BASELINE_MIN_X - cx;
    const maxBx = BASELINE_MAX_X - cx;
    const halfGap = 11;

    // Subtle shaded guide lane
    ctx.fillStyle = 'rgba(200, 75, 59, 0.06)';
    ctx.fillRect(minBx, by - halfGap, maxBx - minBx, halfGap * 2);

    ctx.strokeStyle = '#1f232c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(minBx, by - halfGap);
    ctx.lineTo(maxBx, by - halfGap);
    ctx.moveTo(minBx, by + halfGap);
    ctx.lineTo(maxBx, by + halfGap);
    ctx.stroke();

    for (const ex of [minBx, maxBx]) {
      ctx.beginPath();
      ctx.arc(ex, by, halfGap, 0, Math.PI * 2);
      ctx.fillStyle = '#c84b3b';
      ctx.fill();
      ctx.strokeStyle = '#1f232c';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ex, by, halfGap * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#f6e6ca';
      ctx.fill();
    }
    ctx.restore();
  };

  drawBaseline(0);
  drawBaseline(Math.PI / 2);
  drawBaseline(Math.PI);
  drawBaseline((3 * Math.PI) / 2);

  // 4 diagonal corner arrows with curved decorative arcs
  for (let i = 0; i < 4; i++) {
    const pocket = POCKETS[i];
    const dirX = pocket.x < cx ? -1 : 1;
    const dirY = pocket.y < cy ? -1 : 1;
    const startX = cx + dirX * 72;
    const startY = cy + dirY * 72;
    const endX = pocket.x - dirX * 36;
    const endY = pocket.y - dirY * 36;
    const angle = Math.atan2(endY - startY, endX - startX);

    ctx.strokeStyle = '#1f232c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Arrowhead pointing to pocket
    ctx.save();
    ctx.translate(endX, endY);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-4, -5.5);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-4, 5.5);
    ctx.closePath();
    ctx.fillStyle = '#1f232c';
    ctx.fill();
    ctx.restore();

    // Decorative curved arc crossing the arrow tail
    ctx.save();
    ctx.translate(cx + dirX * 102, cy + dirY * 102);
    ctx.rotate(angle);
    ctx.strokeStyle = '#c84b3b';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, 26, Math.PI - 0.95, Math.PI + 0.95);
    ctx.stroke();
    ctx.restore();
  }

  // Subtle inner rail drop shadow
  ctx.strokeStyle = 'rgba(9, 13, 22, 0.25)';
  ctx.lineWidth = 6;
  drawRoundedRectPath(ctx, PLAY_MIN - 1, PLAY_MIN - 1, playW + 2, playW + 2, 8);
  ctx.stroke();

  // 4 recessed corner pockets
  for (const pocket of POCKETS) {
    ctx.beginPath();
    ctx.arc(pocket.x, pocket.y, POCKET_RADIUS + 3, 0, Math.PI * 2);
    ctx.fillStyle = '#3b2114';
    ctx.fill();

    const pGrad = ctx.createRadialGradient(
      pocket.x - 3,
      pocket.y - 3,
      2,
      pocket.x,
      pocket.y,
      POCKET_RADIUS,
    );
    pGrad.addColorStop(0, '#07090f');
    pGrad.addColorStop(0.75, '#111520');
    pGrad.addColorStop(1, '#261b15');
    ctx.beginPath();
    ctx.arc(pocket.x, pocket.y, POCKET_RADIUS, 0, Math.PI * 2);
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.restore();

  // Inner hardwood frame border crisp ink line
  drawRoundedRectPath(ctx, PLAY_MIN, PLAY_MIN, playW, playW, 8);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Brass corner rivets on the teak frame
  const rivets = [
    [FRAME_WIDTH / 2, FRAME_WIDTH / 2],
    [BOARD_SIZE - FRAME_WIDTH / 2, FRAME_WIDTH / 2],
    [FRAME_WIDTH / 2, BOARD_SIZE - FRAME_WIDTH / 2],
    [BOARD_SIZE - FRAME_WIDTH / 2, BOARD_SIZE - FRAME_WIDTH / 2],
  ];
  for (const [rx, ry] of rivets) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#d4a65a';
    ctx.fill();
    ctx.strokeStyle = '#3b2114';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  return off;
}

function drawPiece(
  ctx: CanvasRenderingContext2D,
  piece: CarromPiece,
  timeSec: number,
  isOverlapInvalid: boolean,
): void {
  if (piece.pocketed) return;

  const sinkT = piece.sinking ? piece.sinkProgress : 0;
  const scale = piece.sinking ? 1 - 0.8 * sinkT : 1;
  const alpha = piece.sinking ? Math.max(0, 1 - sinkT) : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(piece.x, piece.y);
  ctx.scale(scale, scale);

  // Subtle pulsing halo around the Red Queen so the target is unmistakable
  if (piece.type === 'queen' && !piece.sinking) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.5);
    ctx.beginPath();
    ctx.arc(0, 0, piece.r + 3.5 + pulse * 3.5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(214, 48, 49, ${0.28 + pulse * 0.3})`;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // Offset soft ground drop shadow
  if (!piece.sinking) {
    ctx.beginPath();
    ctx.arc(1.8, 3.2, piece.r + 0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9, 13, 22, 0.32)';
    ctx.fill();
  }

  if (piece.type === 'queen') {
    const qGrad = ctx.createRadialGradient(-4, -4, 1.5, 0, 0, piece.r);
    qGrad.addColorStop(0, '#ff7675');
    qGrad.addColorStop(0.45, '#d63031');
    qGrad.addColorStop(1, '#8b1517');
    ctx.beginPath();
    ctx.arc(0, 0, piece.r, 0, Math.PI * 2);
    ctx.fillStyle = qGrad;
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner bevel groove
    ctx.beginPath();
    ctx.arc(0, 0, piece.r * 0.76, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 226, 178, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Gold 5-point star crown motif
    drawStar(ctx, 0, 0, piece.r * 0.52, piece.r * 0.24, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.strokeStyle = '#6b1d0c';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  } else if (piece.type === 'white') {
    const wGrad = ctx.createRadialGradient(-3.5, -3.5, 1.5, 0, 0, piece.r);
    wGrad.addColorStop(0, '#fffaf0');
    wGrad.addColorStop(0.65, '#f6ead4');
    wGrad.addColorStop(1, '#ccb794');
    ctx.beginPath();
    ctx.arc(0, 0, piece.r, 0, Math.PI * 2);
    ctx.fillStyle = wGrad;
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Turned wooden concentric groove rings
    ctx.strokeStyle = 'rgba(138, 102, 62, 0.48)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, piece.r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, piece.r * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (piece.type === 'black') {
    const bGrad = ctx.createRadialGradient(-3.5, -3.5, 1.5, 0, 0, piece.r);
    bGrad.addColorStop(0, '#4c5468');
    bGrad.addColorStop(0.55, '#262a34');
    bGrad.addColorStop(1, '#11141a');
    ctx.beginPath();
    ctx.arc(0, 0, piece.r, 0, Math.PI * 2);
    ctx.fillStyle = bGrad;
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.9;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(203, 213, 225, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, piece.r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, piece.r * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Pearl-ivory striker with bold teal & crimson rings
    const sGrad = ctx.createRadialGradient(-5, -5, 2, 0, 0, piece.r);
    sGrad.addColorStop(0, '#ffffff');
    sGrad.addColorStop(0.6, '#fff8e7');
    sGrad.addColorStop(1, '#d8ccb2');
    ctx.beginPath();
    ctx.arc(0, 0, piece.r, 0, Math.PI * 2);
    ctx.fillStyle = sGrad;
    ctx.fill();
    ctx.strokeStyle = isOverlapInvalid ? '#dc2626' : '#090d16';
    ctx.lineWidth = isOverlapInvalid ? 3 : 2.3;
    ctx.stroke();

    // Outer teal ring
    ctx.beginPath();
    ctx.arc(0, 0, piece.r * 0.74, 0, Math.PI * 2);
    ctx.strokeStyle = isOverlapInvalid ? '#ef4444' : '#2c6e8a';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Inner crimson ring
    ctx.beginPath();
    ctx.arc(0, 0, piece.r * 0.42, 0, Math.PI * 2);
    ctx.strokeStyle = '#c84b3b';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = isOverlapInvalid ? '#dc2626' : '#2c6e8a';
    ctx.fill();

    if (isOverlapInvalid) {
      ctx.beginPath();
      ctx.arc(0, 0, piece.r + 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.fill();
    }
  }

  ctx.restore();
}

export function CarromBoardModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticBoardRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<CarromState>(createInitialCarromState());
  const particlesRef = useRef<PowderParticle[]>([]);
  const phaseRef = useRef<BoardPhase>('ready');
  const dragModeRef = useRef<DragMode>('none');
  const activePointerIdRef = useRef<number | null>(null);
  const pullVecRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const winTimeRef = useRef<number>(0);
  const completeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);
  const turnRef = useRef<TurnTracking>({
    shotNumber: 0,
    strikerPocketed: false,
    queenPocketed: false,
    coinPocketed: false,
    maxImpactSpeed: 0,
    queenNearMiss: false,
  });

  const [uiPhase, setUiPhase] = useState<BoardPhase>('ready');
  const [sliderX, setSliderX] = useState<number>(QUEEN_HOME_X);
  const [overlapInvalid, setOverlapInvalid] = useState<boolean>(false);
  const [callout, setCallout] = useState<string>(CALLOUT_START);
  const [shotsTaken, setShotsTaken] = useState<number>(0);
  const [pullHint, setPullHint] = useState<string | null>(null);

  const setPhaseSync = useCallback((next: BoardPhase) => {
    phaseRef.current = next;
    setUiPhase(next);
  }, []);

  const toLogicalCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: QUEEN_HOME_X, y: BASELINE_Y };
    const rect = canvas.getBoundingClientRect();
    const scaleX = BOARD_SIZE / Math.max(1, rect.width);
    const scaleY = BOARD_SIZE / Math.max(1, rect.height);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }, []);

  const applyBaselineX = useCallback((targetX: number) => {
    if (phaseRef.current !== 'ready') return;
    const clamped = clampBaselineX(targetX);
    const striker = getStriker(stateRef.current);
    striker.x = clamped;
    striker.y = BASELINE_Y;
    setSliderX(Math.round(clamped));
    const clear = isBaselinePositionClear(clamped, stateRef.current.pieces);
    setOverlapInvalid(!clear);
  }, []);

  const spawnPowderBurst = useCallback((x: number, y: number, impactSpeed: number) => {
    if (impactSpeed <= 240) return;
    const count = Math.min(8, Math.max(4, Math.round((impactSpeed - 180) / 140)));
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const spd = 28 + Math.random() * 68;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        r: 2.2 + Math.random() * 2.8,
        age: 0,
        life: 0.28,
      });
    }
  }, []);

  const handleTurnSettled = useCallback(() => {
    const state = stateRef.current;
    const turn = turnRef.current;
    const striker = getStriker(state);
    const queen = state.pieces.find((p) => p.type === 'queen');

    // Legal Red Queen pocket -> WIN!
    if (turn.queenPocketed && !turn.strikerPocketed) {
      setCallout(CALLOUT_WIN);
      setPhaseSync('won');
      winTimeRef.current = performance.now();
      completeTimerRef.current = window.setTimeout(() => {
        completeTask('tong_carrom_board');
        setActiveModal(null);
      }, 750);
      return;
    }

    // Striker foul handling
    if (turn.strikerPocketed) {
      playCarromFoul();
      if (turn.queenPocketed && queen) {
        const spot = findClearBoardSpot(
          QUEEN_HOME_X,
          QUEEN_HOME_Y,
          queen.r,
          state.pieces,
          queen.id,
        );
        queen.pocketed = false;
        queen.sinking = false;
        queen.sinkProgress = 0;
        queen.vx = 0;
        queen.vy = 0;
        queen.x = spot.x;
        queen.y = spot.y;
        setCallout(CALLOUT_FOUL_QUEEN);
      } else {
        setCallout(CALLOUT_FOUL);
      }
    } else if (turn.coinPocketed) {
      setCallout(CALLOUT_COIN);
    } else if (turn.queenNearMiss || turn.maxImpactSpeed > 520) {
      setCallout(CALLOUT_NEAR_MISS);
    } else {
      setCallout(CALLOUT_START);
    }

    // Return striker to baseline and auto-nudge clear of resting coins
    striker.pocketed = false;
    striker.sinking = false;
    striker.sinkProgress = 0;
    striker.vx = 0;
    striker.vy = 0;
    const clearX = findClearBaselineX(QUEEN_HOME_X, state.pieces);
    striker.x = clearX;
    striker.y = BASELINE_Y;
    setSliderX(Math.round(clearX));
    setOverlapInvalid(!isBaselinePositionClear(clearX, state.pieces));
    setPullHint(null);
    setPhaseSync('ready');
  }, [completeTask, setActiveModal, setPhaseSync]);

  // Main DPR canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(BOARD_SIZE * dpr);
    canvas.height = Math.round(BOARD_SIZE * dpr);
    staticBoardRef.current = renderStaticBoard(dpr);

    lastFrameRef.current = performance.now();

    const frame = (now: number) => {
      const dtSec = Math.min(Math.max((now - lastFrameRef.current) / 1000, 0), 0.033);
      lastFrameRef.current = now;
      const timeSec = now / 1000;

      // Physics update during active shot
      if (phaseRef.current === 'simulating') {
        const events = stepCarromPhysics(stateRef.current, dtSec);
        const turn = turnRef.current;

        if (events.collisions.length > 0) {
          let strongest = 0;
          for (const col of events.collisions) {
            if (col.impactSpeed > strongest) strongest = col.impactSpeed;
            if (col.impactSpeed > turn.maxImpactSpeed) turn.maxImpactSpeed = col.impactSpeed;
            spawnPowderBurst(col.x, col.y, col.impactSpeed);
          }
          if (strongest > 18) {
            playCarromClack(strongest);
          }
        }

        if (events.railHits.length > 0) {
          let strongestRail = 0;
          for (const rh of events.railHits) {
            if (rh.speed > strongestRail) strongestRail = rh.speed;
          }
          playCarromRailBounce(strongestRail);
        }

        for (const pkt of events.pockets) {
          if (pkt.pieceType === 'striker') {
            turn.strikerPocketed = true;
          } else if (pkt.pieceType === 'queen') {
            turn.queenPocketed = true;
            playCarromPocket(true);
          } else {
            turn.coinPocketed = true;
            playCarromPocket(false);
          }
        }

        // Detect exciting near-miss when the Queen approaches any corner pocket
        const queen = stateRef.current.pieces.find((p) => p.type === 'queen');
        if (queen && !queen.pocketed && !queen.sinking) {
          for (const p of POCKETS) {
            if (Math.hypot(queen.x - p.x, queen.y - p.y) < POCKET_RADIUS + 34) {
              turn.queenNearMiss = true;
              break;
            }
          }
        }

        if (areAllPiecesSettled(stateRef.current)) {
          handleTurnSettled();
        }
      }

      // Advance boric-powder particles
      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.age += dtSec;
        if (pt.age >= pt.life) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dtSec;
        pt.y += pt.vy * dtSec;
        pt.vx *= 0.92;
        pt.vy *= 0.92;
      }

      // Draw frame
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, BOARD_SIZE, BOARD_SIZE);

      if (staticBoardRef.current) {
        ctx.drawImage(staticBoardRef.current, 0, 0, BOARD_SIZE, BOARD_SIZE);
      }

      const striker = getStriker(stateRef.current);
      const invalidNow =
        phaseRef.current === 'ready' &&
        !isBaselinePositionClear(striker.x, stateRef.current.pieces);

      // Slingshot aim preview & elastic pull indicator
      if (phaseRef.current === 'pulling') {
        const { dx, dy } = pullVecRef.current;
        const pullDist = Math.hypot(dx, dy);
        const clampedPull = Math.min(pullDist, PULL_MAX);
        const powerRatio = clampedPull / PULL_MAX;

        // Power ring color: green -> amber -> crimson
        const ringColor =
          powerRatio < 0.45 ? '#22c55e' : powerRatio < 0.78 ? '#f59e0b' : '#ef4444';

        if (pullDist >= PULL_CANCEL_DEADZONE) {
          const aimX = -dx;
          const aimY = -dy;
          const preview = computeAimPreview(
            striker.x,
            striker.y,
            aimX,
            aimY,
            stateRef.current.pieces,
          );

          // Dotted forward predictive aim ray
          ctx.save();
          ctx.strokeStyle = 'rgba(9, 13, 22, 0.72)';
          ctx.lineWidth = 2.6;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(striker.x, striker.y);
          ctx.lineTo(preview.endX, preview.endY);
          ctx.stroke();

          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(striker.x, striker.y);
          ctx.lineTo(preview.endX, preview.endY);
          ctx.stroke();

          // Ghost impact circle
          if (preview.hitType !== 'none') {
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(preview.endX, preview.endY, STRIKER_RADIUS, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
            ctx.lineWidth = 1.6;
            ctx.stroke();
          }

          // 55px post-bounce or coin-deflection stub
          if (
            preview.stubStartX !== undefined &&
            preview.stubStartY !== undefined &&
            preview.stubEndX !== undefined &&
            preview.stubEndY !== undefined
          ) {
            ctx.strokeStyle =
              preview.hitType === 'coin'
                ? 'rgba(214, 48, 49, 0.85)'
                : 'rgba(44, 110, 138, 0.85)';
            ctx.lineWidth = 2.2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(preview.stubStartX, preview.stubStartY);
            ctx.lineTo(preview.stubEndX, preview.stubEndY);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Taut elastic slingshot pull-back band
        const dirLen = Math.max(pullDist, 1e-6);
        const handleX = striker.x + (dx / dirLen) * clampedPull;
        const handleY = striker.y + (dy / dirLen) * clampedPull;

        ctx.save();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(striker.x, striker.y);
        ctx.lineTo(handleX, handleY);
        ctx.stroke();

        ctx.strokeStyle = pullDist < PULL_CANCEL_DEADZONE ? '#94a3b8' : ringColor;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(striker.x, striker.y);
        ctx.lineTo(handleX, handleY);
        ctx.stroke();

        // Pull knob
        ctx.beginPath();
        ctx.arc(handleX, handleY, 7, 0, Math.PI * 2);
        ctx.fillStyle = pullDist < PULL_CANCEL_DEADZONE ? '#e2e8f0' : ringColor;
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Circular power meter ring around striker
        const meterR = STRIKER_RADIUS + 8;
        ctx.beginPath();
        ctx.arc(striker.x, striker.y, meterR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(9, 13, 22, 0.25)';
        ctx.lineWidth = 4;
        ctx.stroke();

        if (pullDist >= PULL_CANCEL_DEADZONE) {
          ctx.beginPath();
          ctx.arc(
            striker.x,
            striker.y,
            meterR,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * powerRatio,
          );
          ctx.strokeStyle = ringColor;
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw all pieces (sinking first, striker last for crisp layering)
      for (const piece of stateRef.current.pieces) {
        if (piece.type === 'striker') continue;
        drawPiece(ctx, piece, timeSec, false);
      }
      drawPiece(ctx, striker, timeSec, invalidNow);

      // Draw boric-powder chalk impact bursts
      for (const pt of particles) {
        const lifeT = pt.age / pt.life;
        const alpha = 0.7 * (1 - lifeT);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * (1 + lifeT * 0.6), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 253, 245, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      // Subtle victory golden shimmer on board
      if (phaseRef.current === 'won') {
        const elapsed = (now - winTimeRef.current) / 750;
        const shimmerAlpha = Math.max(0, 0.32 * (1 - Math.abs(elapsed * 2 - 1)));
        ctx.save();
        drawRoundedRectPath(
          ctx,
          PLAY_MIN,
          PLAY_MIN,
          PLAY_MAX - PLAY_MIN,
          PLAY_MAX - PLAY_MIN,
          8,
        );
        ctx.fillStyle = `rgba(255, 225, 110, ${shimmerAlpha.toFixed(3)})`;
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafRef.current);
      if (completeTimerRef.current !== null) {
        window.clearTimeout(completeTimerRef.current);
        completeTimerRef.current = null;
      }
    };
  }, [handleTurnSettled, spawnPowderBurst]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      unlockCarromAudio();
      if (phaseRef.current !== 'ready') return;
      const pt = toLogicalCoords(e.clientX, e.clientY);
      const striker = getStriker(stateRef.current);
      const distToStriker = Math.hypot(pt.x - striker.x, pt.y - striker.y);

      if (distToStriker <= 48) {
        if (!isBaselinePositionClear(striker.x, stateRef.current.pieces)) {
          setOverlapInvalid(true);
          setCallout(CALLOUT_OVERLAP);
          // Still let player slide horizontally off the overlapping coin
          dragModeRef.current = 'slide';
          activePointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          return;
        }
        dragModeRef.current = 'pull';
        activePointerIdRef.current = e.pointerId;
        pullVecRef.current = { dx: pt.x - striker.x, dy: pt.y - striker.y };
        setPullHint(CALLOUT_DEADZONE);
        setPhaseSync('pulling');
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }

      // Pressing anywhere along the baseline band slides the striker horizontally
      if (Math.abs(pt.y - BASELINE_Y) <= 28 && pt.x >= PLAY_MIN && pt.x <= PLAY_MAX) {
        dragModeRef.current = 'slide';
        activePointerIdRef.current = e.pointerId;
        applyBaselineX(pt.x);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    },
    [applyBaselineX, setPhaseSync, toLogicalCoords],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      const pt = toLogicalCoords(e.clientX, e.clientY);

      if (dragModeRef.current === 'slide') {
        applyBaselineX(pt.x);
        return;
      }

      if (dragModeRef.current === 'pull' && phaseRef.current === 'pulling') {
        const striker = getStriker(stateRef.current);
        const dx = pt.x - striker.x;
        const dy = pt.y - striker.y;
        pullVecRef.current = { dx, dy };
        const dist = Math.hypot(dx, dy);
        if (dist < PULL_CANCEL_DEADZONE) {
          setPullHint(CALLOUT_DEADZONE);
        } else {
          const pct = Math.min(100, Math.round((Math.min(dist, PULL_MAX) / PULL_MAX) * 100));
          setPullHint(`শক্তি: ${pct}% — ছাড়ুন শট করতে`);
        }
      }
    },
    [applyBaselineX, toLogicalCoords],
  );

  const handlePointerUpOrCancel = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      const mode = dragModeRef.current;
      dragModeRef.current = 'none';
      activePointerIdRef.current = null;

      if (mode !== 'pull' || phaseRef.current !== 'pulling') return;

      const { dx, dy } = pullVecRef.current;
      const pullDist = Math.hypot(dx, dy);
      setPullHint(null);

      if (pullDist < PULL_CANCEL_DEADZONE || e.type === 'pointercancel') {
        pullVecRef.current = { dx: 0, dy: 0 };
        setPhaseSync('ready');
        return;
      }

      const striker = getStriker(stateRef.current);
      if (!isBaselinePositionClear(striker.x, stateRef.current.pieces)) {
        setOverlapInvalid(true);
        setCallout(CALLOUT_OVERLAP);
        setPhaseSync('ready');
        return;
      }

      const clampedPull = Math.min(pullDist, PULL_MAX);
      const launchSpeed = (clampedPull / PULL_MAX) * MAX_LAUNCH_SPEED;
      const ux = -dx / pullDist;
      const uy = -dy / pullDist;
      striker.vx = ux * launchSpeed;
      striker.vy = uy * launchSpeed;

      turnRef.current = {
        shotNumber: turnRef.current.shotNumber + 1,
        strikerPocketed: false,
        queenPocketed: false,
        coinPocketed: false,
        maxImpactSpeed: 0,
        queenNearMiss: false,
      };
      setShotsTaken(turnRef.current.shotNumber);
      playCarromClack(launchSpeed * 0.48);
      setPhaseSync('simulating');
    },
    [setPhaseSync],
  );

  const controlsLocked = uiPhase === 'simulating' || uiPhase === 'won';

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Sanoar Tong Carrom Board"
        className="flex max-h-[96dvh] w-full max-w-[500px] flex-col gap-2 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
              Sanoar Tong Carrom Board
            </h2>
            <p className="font-bangla text-xs font-bold text-[#66381f]">
              ক্যারমের রেড কুইন পকেট করুন • শট: <span className="font-mono">{shotsTaken}</span>
            </p>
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

        {/* Sanoar Tong Spectator Adda Banner */}
        <div
          className={`flex min-h-[38px] items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            uiPhase === 'won'
              ? 'bg-emerald-300'
              : overlapInvalid
                ? 'bg-rose-200'
                : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {pullHint ?? (overlapInvalid ? CALLOUT_OVERLAP : callout)}
          </p>
        </div>

        {/* Responsive DPR-crisp Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{
              width: 'min(420px, calc(100dvh - 235px), calc(100vw - 48px))',
              height: 'min(420px, calc(100dvh - 235px), calc(100vw - 48px))',
              touchAction: 'none',
            }}
            className={`block rounded-2xl ${
              controlsLocked
                ? 'cursor-wait'
                : uiPhase === 'pulling'
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
            }`}
          />
        </div>

        {/* Baseline Slider */}
        <div className="rounded-2xl border-[3px] border-outline bg-[#f6efe2] px-3 py-2 shadow-[0_3px_0_0_#090d16]">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
            <span className="font-bangla text-[#5b321c]">স্ট্রাইকার বেসলাইন স্লাইডার</span>
            <span
              className={`font-bangla ${
                overlapInvalid ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {overlapInvalid
                ? CALLOUT_OVERLAP
                : controlsLocked
                  ? 'অপেক্ষা করুন...'
                  : 'স্ট্রাইকার টেনে ছাড়ুন'}
            </span>
          </div>
          <input
            type="range"
            min={BASELINE_MIN_X}
            max={BASELINE_MAX_X}
            value={sliderX}
            disabled={controlsLocked}
            onChange={(e) => {
              unlockCarromAudio();
              applyBaselineX(Number(e.target.value));
            }}
            aria-label="Striker Baseline Position"
            className="h-3 w-full cursor-pointer appearance-none rounded-full border-2 border-outline bg-amber-200 accent-[#c84b3b] disabled:cursor-not-allowed disabled:opacity-55"
          />
        </div>
      </section>
    </div>
  );
}
