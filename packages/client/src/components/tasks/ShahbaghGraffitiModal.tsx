import { Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeGraffitiAudio,
  modulateSprayHiss,
  playCanRattle,
  playDripBloop,
  playStencilPeelVictory,
  startSprayHiss,
  stopSprayHiss,
  unlockGraffitiAudio,
} from './graffiti/graffitiAudio';
import {
  DEFAULT_BRUSH_RADIUS,
  GRAFFITI_COLORS,
  TARGET_RAW_COVERAGE,
  WALL_H,
  WALL_W,
  applySprayStamp,
  buildStencilGridFromAlpha,
  createGraffitiCoverageState,
  createPaintDrip,
  interpolateStrokePoints,
  pickRandomStencil,
  stepPaintDrips,
  type GraffitiCoverageState,
  type GraffitiIconKind,
  type GraffitiStencilPreset,
  type PaintDrip,
} from './graffiti/graffitiLogic';

let lastStencilId: string | undefined;

const BYSTANDER_START = 'একটু বামে মারো মামা!';
const BYSTANDER_MID = 'বাহ, দারুণ ফুটে উঠছে!';
const BYSTANDER_HIGH = 'পুলিশ আসার আগেই শেষ করো!';
const BYSTANDER_WIN = 'দেয়াল লিখন সম্পন্ন! 🔥';

function seededRng(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function drawBrickWall(canvas: HTMLCanvasElement, dpr: number): void {
  canvas.width = Math.round(WALL_W * dpr);
  canvas.height = Math.round(WALL_H * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(dpr, dpr);
  const rng = seededRng(90210);

  // Mortar base
  ctx.fillStyle = '#8b8378';
  ctx.fillRect(0, 0, WALL_W, WALL_H);

  // Warm Dhaka terracotta brick courses
  const brickH = 22;
  const brickW = 48;
  const mortar = 3;
  const brickPalette = ['#9e4b3a', '#ad5642', '#8d3f31', '#a44f3d', '#964436'];

  for (let row = 0; row * brickH < WALL_H + brickH; row++) {
    const y = row * brickH;
    const offset = row % 2 === 0 ? 0 : -brickW / 2;
    for (let x = offset; x < WALL_W + brickW; x += brickW) {
      const shade = brickPalette[Math.floor(rng() * brickPalette.length)];
      ctx.fillStyle = shade;
      ctx.fillRect(x + mortar / 2, y + mortar / 2, brickW - mortar, brickH - mortar);

      // Subtle weathered highlight/grain on each brick
      ctx.fillStyle =
        rng() > 0.5 ? 'rgba(255,225,195,0.08)' : 'rgba(20,10,8,0.12)';
      ctx.fillRect(
        x + mortar / 2 + 2,
        y + mortar / 2 + 2,
        brickW - mortar - 4,
        (brickH - mortar) * (0.3 + rng() * 0.3),
      );

      // Tiny pits
      for (let d = 0; d < 3; d++) {
        ctx.fillStyle = 'rgba(28,16,12,0.18)';
        ctx.fillRect(
          x + 4 + rng() * (brickW - 10),
          y + 4 + rng() * (brickH - 8),
          1.5 + rng() * 2,
          1.5,
        );
      }
    }
  }

  // Subtle plaster cracks
  ctx.strokeStyle = 'rgba(28, 18, 15, 0.34)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(64, 18);
  ctx.lineTo(74, 42);
  ctx.lineTo(68, 66);
  ctx.lineTo(82, 92);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(432, 165);
  ctx.lineTo(421, 198);
  ctx.lineTo(428, 224);
  ctx.stroke();

  // Weathered damp moss patches along bottom edge
  const mossGrad = ctx.createLinearGradient(0, WALL_H - 58, 0, WALL_H);
  mossGrad.addColorStop(0, 'rgba(34, 62, 36, 0)');
  mossGrad.addColorStop(0.55, 'rgba(36, 68, 38, 0.32)');
  mossGrad.addColorStop(1, 'rgba(22, 46, 26, 0.62)');
  ctx.fillStyle = mossGrad;
  ctx.fillRect(0, WALL_H - 58, WALL_W, 58);

  // Decorative tiny torn vintage wall-poster scrap (bottom-right corner)
  ctx.save();
  ctx.translate(WALL_W - 62, WALL_H - 54);
  ctx.rotate(0.08);
  ctx.fillStyle = '#ddd3bd';
  ctx.strokeStyle = 'rgba(9,13,22,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(46, 0);
  ctx.lineTo(48, 38);
  ctx.lineTo(36, 33);
  ctx.lineTo(24, 42);
  ctx.lineTo(12, 31);
  ctx.lineTo(2, 37);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(120,60,40,0.45)';
  ctx.fillRect(7, 9, 32, 4);
  ctx.fillRect(7, 17, 22, 3);
  ctx.restore();

  // Soft perimeter vignette
  const vig = ctx.createRadialGradient(
    WALL_W / 2,
    WALL_H / 2,
    120,
    WALL_W / 2,
    WALL_H / 2,
    330,
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(12,8,8,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, WALL_W, WALL_H);
}

function drawStencilVectorIcon(
  ctx: CanvasRenderingContext2D,
  kind: GraffitiIconKind,
  cx: number,
  cy: number,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (kind) {
    case 'chain_onion': {
      // Cracked onion/chain silhouette (bold solid cutouts)
      ctx.beginPath();
      ctx.arc(0, 8, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.quadraticCurveTo(-4, -36, 0, -40);
      ctx.quadraticCurveTo(4, -36, 12, -14);
      ctx.closePath();
      ctx.fill();
      // Left & right chain links
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(-44, 6, 14, 9, -0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(44, 6, 14, 9, 0.3, 0, Math.PI * 2);
      ctx.stroke();
      // Lightning crack cut out
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-2, -18);
      ctx.lineTo(8, -2);
      ctx.lineTo(-6, 12);
      ctx.lineTo(4, 34);
      ctx.stroke();
      break;
    }
    case 'teacup': {
      // Steaming clay matir cup
      ctx.beginPath();
      ctx.moveTo(-26, -6);
      ctx.lineTo(26, -6);
      ctx.lineTo(18, 28);
      ctx.lineTo(-18, 28);
      ctx.closePath();
      ctx.fill();
      // Saucer
      ctx.beginPath();
      ctx.ellipse(0, 32, 30, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Handle
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(24, 9, 11, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      // 3 bold steam curls
      ctx.lineWidth = 5.5;
      for (const sx of [-13, 0, 13]) {
        ctx.beginPath();
        ctx.moveTo(sx, -14);
        ctx.quadraticCurveTo(sx - 6, -24, sx + 4, -34);
        ctx.stroke();
      }
      break;
    }
    case 'megaphone': {
      // Cartoon megaphone horn
      ctx.beginPath();
      ctx.moveTo(-34, -4);
      ctx.lineTo(22, -30);
      ctx.lineTo(22, 26);
      ctx.lineTo(-34, 8);
      ctx.closePath();
      ctx.fill();
      // Mouthpiece
      ctx.fillRect(-46, -6, 14, 16);
      // Grip handle
      ctx.beginPath();
      ctx.moveTo(-16, 12);
      ctx.lineTo(-8, 36);
      ctx.lineTo(2, 34);
      ctx.lineTo(-5, 12);
      ctx.closePath();
      ctx.fill();
      // Sound burst rays
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(32, -16);
      ctx.lineTo(48, -24);
      ctx.moveTo(34, -1);
      ctx.lineTo(52, -1);
      ctx.moveTo(32, 14);
      ctx.lineTo(48, 22);
      ctx.stroke();
      break;
    }
    case 'warning_eye': {
      // Bold alert eye inside starburst
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 32, Math.sin(a) * 20);
        ctx.lineTo(Math.cos(a) * 46, Math.sin(a) * 34);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-42, 0);
      ctx.quadraticCurveTo(0, -34, 42, 0);
      ctx.quadraticCurveTo(0, 34, -42, 0);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'fist_torch': {
      // Bold raised fist holding flame/torch
      ctx.beginPath();
      ctx.roundRect(-24, -10, 48, 36, 9);
      ctx.fill();
      // Wrist
      ctx.fillRect(-14, 22, 28, 18);
      // Flame crown above fist
      ctx.beginPath();
      ctx.moveTo(0, -44);
      ctx.quadraticCurveTo(18, -26, 12, -10);
      ctx.lineTo(-12, -10);
      ctx.quadraticCurveTo(-18, -26, 0, -44);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.lineTo(-12, 12);
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 12);
      ctx.moveTo(12, -10);
      ctx.lineTo(12, 12);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function buildStencilMaskCanvas(stencil: GraffitiStencilPreset): HTMLCanvasElement {
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = WALL_W;
  maskCanvas.height = WALL_H;
  const ctx = maskCanvas.getContext('2d');
  if (!ctx) return maskCanvas;

  ctx.clearRect(0, 0, WALL_W, WALL_H);

  // Generous vector stencil icon near top-center
  drawStencilVectorIcon(ctx, stencil.iconKind, WALL_W / 2, 82);

  // Bold Bangla slogan (generous stroke + fill for smooth spray feel)
  ctx.fillStyle = '#000000';
  ctx.strokeStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const textLen = stencil.textBn.length;
  const fontSize = textLen > 16 ? 48 : textLen > 13 ? 54 : 60;
  ctx.font = `900 ${fontSize}px "Hind Siliguri", "Fredoka", sans-serif`;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeText(stencil.textBn, WALL_W / 2, 186);
  ctx.fillText(stencil.textBn, WALL_W / 2, 186);

  // Crisp English stencil subtitle band
  ctx.font = '900 22px "Fredoka", "Space Mono", sans-serif';
  ctx.lineWidth = 2.5;
  ctx.strokeText(stencil.subtitleEn, WALL_W / 2, 248);
  ctx.fillText(stencil.subtitleEn, WALL_W / 2, 248);

  return maskCanvas;
}

function drawCardboardOverlay(
  canvas: HTMLCanvasElement,
  maskCanvas: HTMLCanvasElement,
  dpr: number,
): void {
  canvas.width = Math.round(WALL_W * dpr);
  canvas.height = Math.round(WALL_H * dpr);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(dpr, dpr);

  // Warm corrugated craft-cardboard base sheet
  ctx.fillStyle = 'rgba(201, 173, 130, 0.80)';
  ctx.fillRect(0, 0, WALL_W, WALL_H);

  // Subtle diagonal cardboard ribbing
  ctx.strokeStyle = 'rgba(130, 98, 56, 0.14)';
  ctx.lineWidth = 2;
  for (let x = -WALL_H; x < WALL_W + WALL_H; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + WALL_H * 0.45, WALL_H);
    ctx.stroke();
  }

  // Thin darker cardboard frame border
  ctx.strokeStyle = 'rgba(9, 13, 22, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, WALL_W - 4, WALL_H - 4);

  // Punch crisp stencil holes out of the cardboard
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.drawImage(maskCanvas, 0, 0, WALL_W, WALL_H);
  ctx.restore();
}

function CartoonSprayCanCursor({
  color,
  spraying,
  shaking,
  x,
  y,
  visible,
}: {
  color: string;
  spraying: boolean;
  shaking: boolean;
  x: number;
  y: number;
  visible: boolean;
}) {
  if (!visible) return null;

  return (
    <div
      className="pointer-events-none absolute z-30 select-none"
      style={{
        left: x,
        top: y,
        transform: 'translate(-12px, -6px)',
      }}
    >
      <div
        style={{
          transformOrigin: '12px 6px',
          animation: shaking
            ? 'graffiti-can-shake 320ms ease-in-out'
            : spraying
              ? 'graffiti-can-spray 90ms linear infinite'
              : 'graffiti-can-idle 2.2s ease-in-out infinite',
        }}
      >
        <svg width="56" height="78" viewBox="0 0 56 78" className="overflow-visible">
          {/* Spray mist cone when active */}
          {spraying && (
            <g>
              <polygon
                points="12,6 -10,-12 6,-22"
                fill={color}
                opacity="0.32"
              />
              <circle cx="-1" cy="-9" r="5" fill={color} opacity="0.28" />
            </g>
          )}
          <g transform="rotate(-24 12 6)">
            {/* Plastic nozzle button */}
            <rect
              x="7"
              y={spraying ? 3 : 0}
              width="10"
              height="8"
              rx="2"
              fill="#f8fafc"
              stroke="#090d16"
              strokeWidth="2.2"
            />
            <circle cx="9" cy={spraying ? 6 : 3.5} r="1.4" fill="#090d16" />
            {/* Metallic dome */}
            <path
              d="M2,19 Q12,6 22,19 Z"
              fill="#cbd5e1"
              stroke="#090d16"
              strokeWidth="2.4"
            />
            {/* Colored aerosol body */}
            <rect
              x="1"
              y="18"
              width="22"
              height="42"
              rx="4"
              fill={color}
              stroke="#090d16"
              strokeWidth="2.6"
            />
            {/* White comic highlight stripe */}
            <rect x="5" y="22" width="4" height="34" rx="2" fill="rgba(255,255,255,0.4)" />
            {/* Bottom rim */}
            <rect
              x="1"
              y="56"
              width="22"
              height="6"
              rx="2"
              fill="#94a3b8"
              stroke="#090d16"
              strokeWidth="2.2"
            />
          </g>
        </svg>
      </div>
    </div>
  );
}

export function ShahbaghGraffitiModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const stencil = useMemo<GraffitiStencilPreset>(() => {
    const picked = pickRandomStencil(lastStencilId);
    lastStencilId = picked.id;
    return picked;
  }, []);

  const [activeColor, setActiveColor] = useState<string>(stencil.recommendedColor);
  const [displayPct, setDisplayPct] = useState<number>(0);
  const [callout, setCallout] = useState<string>(BYSTANDER_START);
  const [isWinning, setIsWinning] = useState<boolean>(false);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [pressureBoostPct, setPressureBoostPct] = useState<number>(0);
  const [cursorState, setCursorState] = useState({
    x: 0,
    y: 0,
    visible: false,
    spraying: false,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const wallCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardboardCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const oversprayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rawPaintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverageRef = useRef<GraffitiCoverageState | null>(null);
  const dripsRef = useRef<PaintDrip[]>([]);
  const nextDripIdRef = useRef<number>(1);
  const paintDirtyRef = useRef<boolean>(false);

  const sprayingRef = useRef<boolean>(false);
  const pointerIdRef = useRef<number | null>(null);
  const lastLogicalRef = useRef<{ x: number; y: number; timeMs: number } | null>(null);
  const activeColorRef = useRef<string>(activeColor);
  activeColorRef.current = activeColor;
  const boostUntilRef = useRef<number>(0);
  const isWinningRef = useRef<boolean>(false);
  const rafRef = useRef<number>(0);
  const winTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const el = stageRef.current;
    if (!el) return { lx: 0, ly: 0, px: 0, py: 0 };
    const rect = el.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    return {
      lx: (px / Math.max(1, rect.width)) * WALL_W,
      ly: (py / Math.max(1, rect.height)) * WALL_H,
      px,
      py,
    };
  }, []);

  const triggerShake = useCallback(() => {
    if (isWinningRef.current) return;
    unlockGraffitiAudio();
    playCanRattle();
    setIsShaking(true);
    boostUntilRef.current = performance.now() + 4_000;
    setPressureBoostPct(100);
    if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = window.setTimeout(() => {
      setIsShaking(false);
    }, 320);
  }, []);

  const handleVictory = useCallback(() => {
    if (isWinningRef.current) return;
    isWinningRef.current = true;
    sprayingRef.current = false;
    stopSprayHiss();
    setIsWinning(true);
    setDisplayPct(100);
    setCallout(BYSTANDER_WIN);
    setCursorState((c) => ({ ...c, spraying: false, visible: false }));
    playStencilPeelVictory();

    winTimerRef.current = window.setTimeout(() => {
      completeTask('shahbagh_graffiti');
      setActiveModal(null);
    }, 850);
  }, [completeTask, setActiveModal]);

  const stampSprayAt = useCallback(
    (lx: number, ly: number) => {
      const rawCanvas = rawPaintCanvasRef.current;
      const cov = coverageRef.current;
      if (!rawCanvas || !cov || isWinningRef.current) return;

      const rawCtx = rawCanvas.getContext('2d');
      if (!rawCtx) return;

      const boosted = performance.now() < boostUntilRef.current;
      const radius = boosted ? DEFAULT_BRUSH_RADIUS * 1.25 : DEFAULT_BRUSH_RADIUS;
      const satBoost = boosted ? 1.28 : 1.0;
      const color = activeColorRef.current;

      // Soft radial mist core
      rawCtx.save();
      rawCtx.globalAlpha = 0.14;
      const grad = rawCtx.createRadialGradient(lx, ly, 1, lx, ly, radius);
      grad.addColorStop(0, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      rawCtx.fillStyle = grad;
      rawCtx.beginPath();
      rawCtx.arc(lx, ly, radius, 0, Math.PI * 2);
      rawCtx.fill();

      // Scatter 34–46 Gaussian-biased micro-droplets
      const dots = 34 + Math.floor(Math.random() * 13);
      rawCtx.fillStyle = color;
      for (let i = 0; i < dots; i++) {
        const angle = Math.random() * Math.PI * 2;
        const rBias = Math.pow(Math.random(), 1.5) * radius;
        const dx = lx + Math.cos(angle) * rBias;
        const dy = ly + Math.sin(angle) * rBias;
        const dotR = 0.8 + Math.random() * 1.8;
        rawCtx.globalAlpha = 0.55 + Math.random() * 0.4;
        rawCtx.beginPath();
        rawCtx.arc(dx, dy, dotR, 0, Math.PI * 2);
        rawCtx.fill();
      }
      rawCtx.restore();

      // Subtle overspray mist bleed on cardboard overlay (~12% opacity)
      const overCanvas = oversprayCanvasRef.current;
      if (overCanvas) {
        const oCtx = overCanvas.getContext('2d');
        if (oCtx) {
          oCtx.save();
          oCtx.globalAlpha = 0.045;
          oCtx.fillStyle = color;
          oCtx.beginPath();
          oCtx.arc(lx, ly, radius * 1.12, 0, Math.PI * 2);
          oCtx.fill();
          oCtx.restore();
        }
      }

      paintDirtyRef.current = true;

      // Update O(1) coverage grid & spawn gravity drips when oversaturated
      const result = applySprayStamp(cov, lx, ly, radius, satBoost);
      if (result.oversaturatedPoint && dripsRef.current.length < 18) {
        dripsRef.current.push(
          createPaintDrip(
            nextDripIdRef.current++,
            result.oversaturatedPoint.x,
            result.oversaturatedPoint.y,
            color,
          ),
        );
        playDripBloop();
      }

      if (result.newlyCoveredCount > 0) {
        setDisplayPct(result.displayPct);
        if (result.displayPct >= 70) {
          setCallout(BYSTANDER_HIGH);
        } else if (result.displayPct >= 30) {
          setCallout(BYSTANDER_MID);
        }
      }

      if (result.rawCoverage >= TARGET_RAW_COVERAGE) {
        handleVictory();
      }
    },
    [handleVictory],
  );

  // Initialize wall, stencil mask (awaiting fonts), paint buffer, and cardboard overlay
  useEffect(() => {
    let cancelled = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (wallCanvasRef.current) {
      drawBrickWall(wallCanvasRef.current, dpr);
    }

    const rawCanvas = document.createElement('canvas');
    rawCanvas.width = WALL_W;
    rawCanvas.height = WALL_H;
    rawPaintCanvasRef.current = rawCanvas;

    if (paintCanvasRef.current) {
      paintCanvasRef.current.width = Math.round(WALL_W * dpr);
      paintCanvasRef.current.height = Math.round(WALL_H * dpr);
    }
    if (oversprayCanvasRef.current) {
      oversprayCanvasRef.current.width = WALL_W;
      oversprayCanvasRef.current.height = WALL_H;
    }

    const initStencil = async () => {
      try {
        if (document.fonts && document.fonts.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise((res) => window.setTimeout(res, 250)),
          ]);
        }
      } catch {
        // Proceed with fallback font rendering
      }
      if (cancelled) return;

      const maskCanvas = buildStencilMaskCanvas(stencil);
      maskCanvasRef.current = maskCanvas;
      const mCtx = maskCanvas.getContext('2d');
      if (mCtx) {
        const imgData = mCtx.getImageData(0, 0, WALL_W, WALL_H);
        const { stencilMask, totalStencilCells } = buildStencilGridFromAlpha(
          imgData.data,
          WALL_W,
          WALL_H,
        );
        coverageRef.current = createGraffitiCoverageState(
          stencilMask,
          totalStencilCells,
        );
      }

      if (cardboardCanvasRef.current) {
        drawCardboardOverlay(cardboardCanvasRef.current, maskCanvas, dpr);
      }

      playCanRattle();
    };

    void initStencil();

    // Global blur safety to stop hiss immediately
    const onBlur = () => {
      sprayingRef.current = false;
      stopSprayHiss();
      setCursorState((c) => ({ ...c, spraying: false }));
    };
    window.addEventListener('blur', onBlur);

    // Space key shakes the can for pressure boost
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) triggerShake();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    // Animation loop: advance live gravity paint drips & composite masked paint canvas
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dtSec = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;

      // Update pressure boost gauge
      if (boostUntilRef.current > now) {
        const pct = Math.round(((boostUntilRef.current - now) / 4_000) * 100);
        setPressureBoostPct(Math.max(0, Math.min(100, pct)));
      } else {
        setPressureBoostPct((prev) => (prev === 0 ? 0 : 0));
      }

      // Advance gravity paint drips and bake streaks onto raw paint canvas
      if (dripsRef.current.length > 0 && rawPaintCanvasRef.current) {
        const rawCtx = rawPaintCanvasRef.current.getContext('2d');
        const nextDrips = stepPaintDrips(dripsRef.current, dtSec);
        if (rawCtx) {
          for (const d of nextDrips) {
            rawCtx.save();
            rawCtx.fillStyle = d.color;
            rawCtx.strokeStyle = d.color;
            rawCtx.lineWidth = d.radius * 2;
            rawCtx.lineCap = 'round';
            rawCtx.beginPath();
            rawCtx.moveTo(d.x, d.prevY);
            rawCtx.lineTo(d.x, d.y);
            rawCtx.stroke();

            // Glossy teardrop head
            rawCtx.beginPath();
            rawCtx.arc(d.x, d.y, d.radius * 1.15, 0, Math.PI * 2);
            rawCtx.fill();

            // Tiny white wet specular highlight
            rawCtx.fillStyle = 'rgba(255,255,255,0.45)';
            rawCtx.beginPath();
            rawCtx.arc(d.x - d.radius * 0.3, d.y - d.radius * 0.25, 0.9, 0, Math.PI * 2);
            rawCtx.fill();
            rawCtx.restore();
          }
          paintDirtyRef.current = true;
        }
        dripsRef.current = nextDrips;
      }

      // Composite Raw Paint clipped strictly by Stencil Mask onto visible Paint Canvas
      if (paintDirtyRef.current && paintCanvasRef.current && rawPaintCanvasRef.current && maskCanvasRef.current) {
        const pCanvas = paintCanvasRef.current;
        const pCtx = pCanvas.getContext('2d');
        if (pCtx) {
          pCtx.save();
          pCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          pCtx.clearRect(0, 0, WALL_W, WALL_H);
          pCtx.drawImage(rawPaintCanvasRef.current, 0, 0, WALL_W, WALL_H);
          pCtx.globalCompositeOperation = 'destination-in';
          pCtx.drawImage(maskCanvasRef.current, 0, 0, WALL_W, WALL_H);
          pCtx.restore();
        }
        paintDirtyRef.current = false;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKeyDown);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      disposeGraffitiAudio();
    };
  }, [stencil, triggerShake]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isWinningRef.current) return;
      unlockGraffitiAudio();
      e.currentTarget.setPointerCapture(e.pointerId);
      pointerIdRef.current = e.pointerId;
      sprayingRef.current = true;

      const { lx, ly, px, py } = toLogical(e.clientX, e.clientY);
      lastLogicalRef.current = { x: lx, y: ly, timeMs: performance.now() };
      setCursorState({ x: px, y: py, visible: e.pointerType === 'mouse', spraying: true });
      startSprayHiss();
      stampSprayAt(lx, ly);
    },
    [stampSprayAt, toLogical],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const { lx, ly, px, py } = toLogical(e.clientX, e.clientY);
      setCursorState({
        x: px,
        y: py,
        visible: e.pointerType === 'mouse' && !isWinningRef.current,
        spraying: sprayingRef.current,
      });

      if (!sprayingRef.current || pointerIdRef.current !== e.pointerId || isWinningRef.current) {
        return;
      }

      const now = performance.now();
      const prev = lastLogicalRef.current;
      if (prev) {
        const dtSec = Math.max(0.008, (now - prev.timeMs) / 1000);
        const dist = Math.hypot(lx - prev.x, ly - prev.y);
        modulateSprayHiss(dist / dtSec);

        const pts = interpolateStrokePoints(prev.x, prev.y, lx, ly, 7);
        for (const pt of pts) {
          stampSprayAt(pt.x, pt.y);
          if (isWinningRef.current) break;
        }
      } else {
        stampSprayAt(lx, ly);
      }

      lastLogicalRef.current = { x: lx, y: ly, timeMs: now };
    },
    [stampSprayAt, toLogical],
  );

  const handlePointerUpOrCancel = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current === e.pointerId) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      pointerIdRef.current = null;
    }
    sprayingRef.current = false;
    lastLogicalRef.current = null;
    stopSprayHiss();
    setCursorState((c) => ({ ...c, spraying: false }));
  }, []);

  const handleColorPick = useCallback((hex: string) => {
    if (isWinningRef.current) return;
    unlockGraffitiAudio();
    setActiveColor(hex);
    playCanRattle();
  }, []);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <style>{`
        @keyframes graffiti-can-idle {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2.5px); }
        }
        @keyframes graffiti-can-spray {
          0% { transform: translate(-1px, 0.5px); }
          50% { transform: translate(1.5px, -1px); }
          100% { transform: translate(-1px, 0.5px); }
        }
        @keyframes graffiti-can-shake {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          20% { transform: translateY(-14px) rotate(-10deg); }
          45% { transform: translateY(10px) rotate(8deg); }
          70% { transform: translateY(-10px) rotate(-6deg); }
        }
      `}</style>

      <section
        role="dialog"
        aria-modal="true"
        aria-label="Shahbagh Protest Wall Graffiti"
        className="flex max-h-[96dvh] w-full max-w-[600px] flex-col gap-2.5 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header HUD */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
              Shahbagh Wall Graffiti
            </h2>
            <p className="font-bangla text-xs font-bold text-[#6e2a20]">
              {stencil.textBn} • রং কভারেজ:{' '}
              <span className="font-mono font-extrabold text-outline">{displayPct}%</span>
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

        {/* Coverage Meter + Bystander Banter */}
        <div className="flex flex-col gap-1.5">
          <div className="relative h-5 w-full overflow-hidden rounded-full border-[3px] border-outline bg-slate-800 shadow-[0_3px_0_0_#090d16]">
            <div
              className="h-full transition-[width] duration-100"
              style={{
                width: `${displayPct}%`,
                backgroundColor: isWinning ? '#22c55e' : activeColor,
              }}
            />
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-bangla text-[11px] font-extrabold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
              {callout}
            </span>
          </div>
        </div>

        {/* Framed Multi-Layer Brick Wall Canvas */}
        <div className="flex items-center justify-center">
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            onPointerLeave={() => {
              if (!sprayingRef.current) {
                setCursorState((c) => ({ ...c, visible: false }));
              }
            }}
            style={{ touchAction: 'none' }}
            className={`relative aspect-[520/300] w-full max-w-[560px] overflow-hidden rounded-2xl border-[4px] border-outline bg-[#8d3f31] shadow-[0_6px_0_0_#090d16] ${
              isWinning ? 'cursor-default' : 'cursor-none'
            }`}
          >
            {/* Layer 1: Cached Dhaka Brick Wall */}
            <canvas
              ref={wallCanvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            {/* Layer 2: Live Spray Paint & Gravity Drips (Clipped to Stencil) */}
            <canvas
              ref={paintCanvasRef}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />

            {/* Layer 3: Taped Cardboard Stencil + Faint Overspray (Peels Off on Win) */}
            <div
              className="pointer-events-none absolute inset-0 origin-top-left"
              style={{
                transform: isWinning
                  ? 'translate(95px, 125px) rotate(14deg) skewX(-8deg)'
                  : 'translate(0, 0) rotate(0deg)',
                opacity: isWinning ? 0 : 1,
                transition: 'transform 650ms cubic-bezier(0.32, 0, 0.25, 1), opacity 650ms ease-out',
              }}
            >
              <canvas
                ref={cardboardCanvasRef}
                className="absolute inset-0 h-full w-full"
              />
              {/* Faint 12% overspray bleed onto cardboard */}
              <canvas
                ref={oversprayCanvasRef}
                className="absolute inset-0 h-full w-full opacity-90"
              />

              {/* 4 Angled Pale-Yellow Masking Tape Strips */}
              <div className="absolute -left-2 top-3 h-5 w-14 -rotate-35 border border-outline/45 bg-amber-100/90 shadow-sm" />
              <div className="absolute -right-2 top-3 h-5 w-14 rotate-35 border border-outline/45 bg-amber-100/90 shadow-sm" />
              <div className="absolute -left-2 bottom-3 h-5 w-14 rotate-35 border border-outline/45 bg-amber-100/90 shadow-sm" />
              <div className="absolute -right-2 bottom-3 h-5 w-14 -rotate-35 border border-outline/45 bg-amber-100/90 shadow-sm" />
            </div>

            {/* Celebratory Victory Badge */}
            {isWinning && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="rounded-2xl border-[4px] border-outline bg-amber-300 px-5 py-2 font-bangla text-xl font-black text-outline shadow-[0_6px_0_0_#090d16]">
                  {BYSTANDER_WIN}
                </div>
              </div>
            )}

            {/* Custom SVG Spray Can Cursor */}
            <CartoonSprayCanCursor
              color={activeColor}
              spraying={cursorState.spraying}
              shaking={isShaking}
              x={cursorState.x}
              y={cursorState.y}
              visible={cursorState.visible}
            />
          </div>
        </div>

        {/* Bottom Controls: 5 Color Swatches + Shake Can Pressure Boost */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {GRAFFITI_COLORS.map((swatch) => {
              const selected = activeColor === swatch.hex;
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  disabled={isWinning}
                  onClick={() => handleColorPick(swatch.hex)}
                  aria-label={`Spray color ${swatch.nameBn}`}
                  style={{ backgroundColor: swatch.hex }}
                  className={`min-h-[44px] min-w-[44px] cursor-pointer rounded-2xl border-[3px] border-outline transition-transform disabled:opacity-50 ${
                    selected
                      ? '-translate-y-0.5 ring-3 ring-amber-300 shadow-[0_5px_0_0_#090d16]'
                      : 'shadow-[0_3px_0_0_#090d16] hover:-translate-y-0.5'
                  }`}
                />
              );
            })}
          </div>

          <button
            type="button"
            disabled={isWinning}
            onClick={triggerShake}
            className="relative flex min-h-[44px] cursor-pointer items-center gap-1.5 overflow-hidden rounded-2xl border-[3px] border-outline bg-amber-300 px-3.5 py-2 text-xs font-extrabold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:opacity-55 sm:text-sm"
          >
            {pressureBoostPct > 0 && (
              <div
                className="pointer-events-none absolute inset-y-0 left-0 bg-emerald-400/55 transition-[width] duration-75"
                style={{ width: `${pressureBoostPct}%` }}
              />
            )}
            <Sparkles className="relative h-4 w-4 stroke-[2.8]" />
            <span className="relative font-bangla">
              {pressureBoostPct > 0 ? 'চাপ বেশি!' : 'ক্যান ঝাঁকান (Space)'}
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
