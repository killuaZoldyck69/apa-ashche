import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeDescoBreakerAudio,
  playDragSparkTick,
  playMasterLeverVictory,
  playPlugSnapSuccess,
  playVipYankSpark,
  playVoltageShortBuzz,
  setHumLoad,
  startSubstationHum,
  stopSubstationHum,
  unlockDescoBreakerAudio,
} from './descoBreaker/descoBreakerAudio';
import {
  GRID_LINES,
  LEVER_BOTTOM_Y,
  LEVER_CHANNEL,
  LEVER_ENGAGE_THRESHOLD,
  LEVER_TOP_Y,
  PANEL_H,
  PANEL_W,
  RIGHT_SOCKET_X,
  computeCableBezier,
  createInitialBreakerState,
  evaluatePlugDrop,
  hitTestPlugHandle,
  pickupCable,
  spawnSparkBurst,
  stepSparks,
  type BreakerCable,
  type DescoBreakerState,
  type GridSymbol,
  type SparkParticle,
} from './descoBreaker/descoBreakerLogic';

const BANTER_START =
  'ডেসকো ইঞ্জিনিয়ার: ভিআইপি লাইন খুলে আগে আবাসিক এলাকায় কারেন্ট দিন!';
const BANTER_VIP_UNPLUGGED =
  'ভিআইপি বাংলো: হ্যালো? আমার ৪০ টন এসি বন্ধ হলো কেন?!';
const BANTER_WRONG_VOLTAGE =
  'সতর্কতা! ভুল ভোল্টেজ — ট্রান্সফরমার পুড়ে যাবে তো!';
const BANTER_ALL_WIRED =
  'সব লাইন রেডি! এবার ডানের মেইন সুইচটা নিচে নামান!';
const BANTER_WIN = 'লোডশেডিং শেষ! পুরো ঢাকা এখন আলোকিত! ⚡';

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

function drawSymbol(
  ctx: CanvasRenderingContext2D,
  symbol: GridSymbol,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  if (symbol === 'triangle') {
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy + r * 0.85);
    ctx.lineTo(cx - r, cy + r * 0.85);
    ctx.closePath();
  } else if (symbol === 'circle') {
    ctx.arc(cx, cy, r * 0.85, 0, Math.PI * 2);
  } else if (symbol === 'diamond') {
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
  } else {
    ctx.rect(cx - r * 0.78, cy - r * 0.78, r * 1.56, r * 1.56);
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMiniHouseIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  powered: boolean,
): void {
  ctx.save();
  if (powered) {
    ctx.shadowColor = '#fde047';
    ctx.shadowBlur = 10;
  }
  ctx.fillStyle = powered ? '#fef08a' : '#475569';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 8);
  ctx.lineTo(cx + 8, cy - 1);
  ctx.lineTo(cx + 6, cy - 1);
  ctx.lineTo(cx + 6, cy + 7);
  ctx.lineTo(cx - 6, cy + 7);
  ctx.lineTo(cx - 6, cy - 1);
  ctx.lineTo(cx - 8, cy - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Tiny glowing window
  ctx.fillStyle = powered ? '#f59e0b' : '#1e293b';
  ctx.fillRect(cx - 2.5, cy + 1, 5, 4);
  ctx.restore();
}

function SubstationLoadGauge({
  matched,
  vipCount,
  engaged,
}: {
  matched: number;
  vipCount: number;
  engaged: boolean;
}) {
  // Needle angle: -68deg (overload) -> 0deg (balancing) -> +68deg (stable)
  const angle = engaged
    ? 68
    : Math.max(-68, Math.min(68, -42 + matched * 24 - vipCount * 18));
  const statusColor = engaged
    ? '#22c55e'
    : vipCount > 0
      ? '#ef4444'
      : matched === 4
        ? '#eab308'
        : '#f59e0b';

  return (
    <div className="flex shrink-0 items-center gap-1.5 rounded-2xl border-[3px] border-outline bg-[#1c232d] px-2 py-1 shadow-[0_3px_0_0_#090d16]">
      <svg width="58" height="34" viewBox="0 0 58 34" className="block">
        <path
          d="M 7 29 A 22 22 0 0 1 20 9"
          fill="none"
          stroke="#ef4444"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M 22 8.2 A 22 22 0 0 1 36 8.2"
          fill="none"
          stroke="#f59e0b"
          strokeWidth="5"
        />
        <path
          d="M 38 9 A 22 22 0 0 1 51 29"
          fill="none"
          stroke="#22c55e"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <g
          style={{
            transformOrigin: '29px 29px',
            transform: `rotate(${angle}deg)`,
            transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <line
            x1="29"
            y1="29"
            x2="29"
            y2="9"
            stroke="#f8fafc"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
        <circle cx="29" cy="29" r="3.8" fill={statusColor} stroke="#090d16" strokeWidth="1.2" />
      </svg>
      <span className="font-mono text-[10px] font-bold uppercase leading-tight text-slate-200">
        {engaged ? 'STABLE' : vipCount > 0 ? 'VIP LOAD' : matched === 4 ? 'READY' : 'BALANCE'}
      </span>
    </div>
  );
}

export function DescoBreakerModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [matchedWards, setMatchedWards] = useState(0);
  const [vipCount, setVipCount] = useState(2);
  const [leverUnlocked, setLeverUnlocked] = useState(false);
  const [isWinning, setIsWinning] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [banter, setBanter] = useState(BANTER_START);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<DescoBreakerState>(createInitialBreakerState());
  const sparksRef = useRef<SparkParticle[]>([]);
  const draggingCableIdRef = useRef<string | null>(null);
  const draggingLeverRef = useRef<boolean>(false);
  const pointerIdRef = useRef<number | null>(null);
  const flashWrongRef = useRef<{ socketId: string; untilMs: number } | null>(null);
  const isWinningRef = useRef<boolean>(false);
  const rafRef = useRef<number>(0);
  const winTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const autoLeverRef = useRef<boolean>(false);

  const syncHudFromState = useCallback(() => {
    const s = stateRef.current;
    setMatchedWards(s.matchedWardsCount);
    setVipCount(s.vipPluggedCount);
    setLeverUnlocked(s.leverUnlocked);
    setHumLoad(s.matchedWardsCount, s.vipPluggedCount);
  }, []);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * PANEL_W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * PANEL_H,
    };
  }, []);

  const engageMasterLever = useCallback(() => {
    if (isWinningRef.current) return;
    isWinningRef.current = true;
    stateRef.current.leverProgress = 1;
    stopSubstationHum();
    playMasterLeverVictory();
    sparksRef.current.push(
      ...spawnSparkBurst(
        LEVER_CHANNEL.x + LEVER_CHANNEL.w / 2,
        LEVER_BOTTOM_Y,
        28,
        1.2,
        'cyan_gold',
      ),
    );
    setIsWinning(true);
    setShaking(true);
    setBanter(BANTER_WIN);
    shakeTimerRef.current = window.setTimeout(() => setShaking(false), 140);
    winTimerRef.current = window.setTimeout(() => {
      completeTask('desco_master_breaker');
      setActiveModal(null);
    }, 700);
  }, [completeTask, setActiveModal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(PANEL_W * dpr);
    canvas.height = Math.round(PANEL_H * dpr);

    startSubstationHum();

    const onBlur = () => {
      stopSubstationHum();
    };
    window.addEventListener('blur', onBlur);

    let lastTime = performance.now();

    const frame = (now: number) => {
      const dtSec = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;
      const timeSec = now / 1000;
      const s = stateRef.current;

      // Accessible click-to-pull lever auto-animation
      if (autoLeverRef.current && !isWinningRef.current && s.leverUnlocked) {
        s.leverProgress = Math.min(1, s.leverProgress + dtSec * 4.5);
        if (s.leverProgress >= LEVER_ENGAGE_THRESHOLD) {
          autoLeverRef.current = false;
          engageMasterLever();
        }
      }

      // Advance incandescent sparks
      sparksRef.current = stepSparks(sparksRef.current, dtSec);

      // Render 540x320 brushed-steel DESCO cabinet
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Brushed slate-blue steel interior
      const bgGrad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
      bgGrad.addColorStop(0, '#2d3745');
      bgGrad.addColorStop(1, '#202731');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, PANEL_W, PANEL_H);

      // Subtle metallic panel seams & rivets
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      for (let y = 16; y < PANEL_H; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(PANEL_W, y);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(9,13,22,0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, 446, PANEL_H - 20);

      for (const [rx, ry] of [
        [20, 20],
        [446, 20],
        [20, PANEL_H - 20],
        [446, PANEL_H - 20],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#64748b';
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // === VIP Feeder Zone (Top-Right Caution Box) ===
      drawRoundedRect(ctx, 240, 22, 204, 104, 10);
      ctx.fillStyle = s.vipPluggedCount > 0 ? 'rgba(127, 29, 29, 0.38)' : 'rgba(30, 41, 59, 0.5)';
      ctx.fill();
      ctx.strokeStyle = s.vipPluggedCount > 0 ? '#ef4444' : '#475569';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Caution header bar
      ctx.save();
      drawRoundedRect(ctx, 242, 24, 200, 17, 6);
      ctx.clip();
      ctx.fillStyle = s.vipPluggedCount > 0 ? '#facc15' : '#334155';
      ctx.fillRect(242, 24, 200, 17);
      if (s.vipPluggedCount > 0) {
        ctx.fillStyle = '#090d16';
        for (let sx = 230; sx < 460; sx += 22) {
          ctx.beginPath();
          ctx.moveTo(sx, 41);
          ctx.lineTo(sx + 8, 41);
          ctx.lineTo(sx + 16, 24);
          ctx.lineTo(sx + 8, 24);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10.5px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#090d16';
      ctx.fillRect(284, 24, 116, 17);
      ctx.fillStyle = s.vipPluggedCount > 0 ? '#fca5a5' : '#94a3b8';
      ctx.fillText('VIP ফিডার · কাটুন!', 342, 32.5);

      // === Residential Ward Zone (Bottom-Right Teal Box) ===
      drawRoundedRect(ctx, 240, 134, 204, 168, 10);
      ctx.fillStyle = 'rgba(15, 36, 48, 0.56)';
      ctx.fill();
      ctx.strokeStyle = s.matchedWardsCount === 4 ? '#22c55e' : '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = '#7dd3fc';
      ctx.font = '800 10px "Hind Siliguri", sans-serif';
      ctx.fillText('আবাসিক এলাকা · সংযোগ দিন', 342, 144);

      const activeDragCable = s.cables.find((c) => c.id === draggingCableIdRef.current);

      // Draw all Right Sockets
      for (const sock of s.sockets) {
        const isWard = sock.kind === 'ward';
        const lineMeta = sock.lineId ? GRID_LINES[sock.lineId] : undefined;
        const powered = isWard && sock.occupiedByCableId !== null;
        const isWrongFlash =
          flashWrongRef.current &&
          flashWrongRef.current.socketId === sock.id &&
          flashWrongRef.current.untilMs > now;
        const isValidTarget =
          Boolean(activeDragCable) &&
          isWard &&
          sock.occupiedByCableId === null &&
          sock.lineId === activeDragCable?.lineId;

        // Subtle pulsing guidance ring on valid matching ward socket while dragging
        if (isValidTarget) {
          const pulse = 0.5 + 0.5 * Math.sin(timeSec * 10);
          ctx.beginPath();
          ctx.arc(sock.x, sock.y, 17 + pulse * 5, 0, Math.PI * 2);
          ctx.strokeStyle = lineMeta ? lineMeta.color : '#fde047';
          ctx.lineWidth = 2.8;
          ctx.globalAlpha = 0.45 + pulse * 0.45;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Socket housing jack ring
        ctx.beginPath();
        ctx.arc(sock.x, sock.y, 13.5, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle =
          sock.kind === 'vip'
            ? sock.occupiedByCableId
              ? '#ef4444'
              : '#64748b'
            : lineMeta?.color ?? '#94a3b8';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Inner prong holes
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(sock.x - 4, sock.y, 2.2, 0, Math.PI * 2);
        ctx.arc(sock.x + 4, sock.y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        // Shape emblem + voltage + Bangla label
        if (isWard && lineMeta) {
          drawSymbol(ctx, lineMeta.symbol, sock.x - 28, sock.y, 6.5, lineMeta.color);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '700 8.5px "Space Mono", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(lineMeta.voltage, sock.x - 40, sock.y + 0.5);

          ctx.fillStyle = powered ? '#fef08a' : '#cbd5e1';
          ctx.font = '800 11.5px "Hind Siliguri", sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(sock.labelBn, sock.x - 74, sock.y + 0.5);

          drawMiniHouseIcon(ctx, sock.x + 28, sock.y, powered || isWinningRef.current);
        } else {
          // VIP socket label
          ctx.fillStyle = sock.occupiedByCableId ? '#fca5a5' : '#94a3b8';
          ctx.font = '800 10.5px "Hind Siliguri", sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(sock.labelBn, sock.x - 22, sock.y + 0.5);
        }

        if (isWrongFlash) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(sock.x - 10, sock.y - 10);
          ctx.lineTo(sock.x + 10, sock.y + 10);
          ctx.moveTo(sock.x + 10, sock.y - 10);
          ctx.lineTo(sock.x - 10, sock.y + 10);
          ctx.stroke();
        }
      }

      // Draw Left Source Terminals
      for (const cable of s.cables) {
        const meta = GRID_LINES[cable.lineId];
        drawRoundedRect(ctx, 20, cable.originY - 19, 46, 38, 8);
        ctx.fillStyle = '#1e293b';
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Symbol & voltage label
        drawSymbol(ctx, meta.symbol, 35, cable.originY - 6, 6.2, meta.color);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 8px "Space Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(meta.voltage, 39, cable.originY + 11);

        // Live LED dot
        ctx.beginPath();
        ctx.arc(cable.originX, cable.originY, 7, 0, Math.PI * 2);
        ctx.fillStyle = meta.color;
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Helper to evaluate cubic Bezier point for animated current beads
      const bezierAt = (
        x0: number,
        y0: number,
        cp1x: number,
        cp1y: number,
        cp2x: number,
        cp2y: number,
        x1: number,
        y1: number,
        t: number,
      ) => {
        const u = 1 - t;
        return {
          x: u * u * u * x0 + 3 * u * u * t * cp1x + 3 * u * t * t * cp2x + t * t * t * x1,
          y: u * u * u * y0 + 3 * u * u * t * cp1y + 3 * u * t * t * cp2y + t * t * t * y1,
        };
      };

      // Draw Cables (dragged cable last so it stays on top)
      const orderedCables = s.cables
        .slice()
        .sort((a, b) => (a.status === 'dragging' ? 1 : b.status === 'dragging' ? -1 : 0));

      for (const cable of orderedCables) {
        const meta = GRID_LINES[cable.lineId];
        const sway =
          cable.status === 'loose'
            ? Math.sin(timeSec * 2 + cable.originY) * 2
            : 0;
        const { cp1x, cp1y, cp2x, cp2y } = computeCableBezier(
          cable.originX,
          cable.originY,
          cable.plugX,
          cable.plugY,
          cable.status === 'dragging' ? 0.55 : 1,
          sway,
        );

        // 1. Soft drop shadow
        ctx.save();
        ctx.strokeStyle = 'rgba(9,13,22,0.42)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cable.originX + 3, cable.originY + 6);
        ctx.bezierCurveTo(cp1x + 3, cp1y + 6, cp2x + 3, cp2y + 6, cable.plugX + 3, cable.plugY + 6);
        ctx.stroke();

        // 2. Dark outer rubber casing (#090d16)
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 11.5;
        ctx.beginPath();
        ctx.moveTo(cable.originX, cable.originY);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, cable.plugX, cable.plugY);
        ctx.stroke();

        // 3. Vibrant insulated core
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 7.2;
        ctx.beginPath();
        ctx.moveTo(cable.originX, cable.originY);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, cable.plugX, cable.plugY);
        ctx.stroke();

        // Glossy top cable highlight
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cable.originX, cable.originY - 1.5);
        ctx.bezierCurveTo(
          cp1x,
          cp1y - 1.5,
          cp2x,
          cp2y - 1.5,
          cable.plugX,
          cable.plugY - 1.5,
        );
        ctx.stroke();

        // Animated current flow beads on connected cables
        if (cable.status === 'vip_plugged' || cable.status === 'ward_matched') {
          const isVip = cable.status === 'vip_plugged';
          const beadColor = isVip ? '#ff4d4d' : isWinningRef.current ? '#fef08a' : '#7dd3fc';
          const speed = isVip ? 1.45 : 0.72;
          for (let k = 0; k < 3; k++) {
            const t = (timeSec * speed + k / 3) % 1;
            const pt = bezierAt(
              cable.originX,
              cable.originY,
              cp1x,
              cp1y,
              cp2x,
              cp2y,
              cable.plugX,
              cable.plugY,
              t,
            );
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, isVip ? 4 : 3.2, 0, Math.PI * 2);
            ctx.fillStyle = beadColor;
            ctx.shadowColor = beadColor;
            ctx.shadowBlur = 6;
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        }
        ctx.restore();

        // Molded Heavy Rubber Plug Handle
        ctx.save();
        ctx.translate(cable.plugX, cable.plugY);
        const isVipWiggle = cable.status === 'vip_plugged';
        if (isVipWiggle) {
          ctx.translate(Math.sin(timeSec * 9) * 1.4, 0);
        }

        // Exposed twin brass prongs when unplugged
        if (cable.status === 'loose' || cable.status === 'dragging') {
          ctx.fillStyle = '#facc15';
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 1.2;
          ctx.fillRect(10, -5, 9, 3.2);
          ctx.strokeRect(10, -5, 9, 3.2);
          ctx.fillRect(10, 1.8, 9, 3.2);
          ctx.strokeRect(10, 1.8, 9, 3.2);
        }

        drawRoundedRect(ctx, -14, -10.5, 26, 21, 5);
        ctx.fillStyle = cable.status === 'ward_matched' ? '#1e293b' : '#334155';
        ctx.fill();
        ctx.strokeStyle =
          cable.status === 'vip_plugged' ? '#ef4444' : '#090d16';
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Color & shape badge on plug grip
        drawSymbol(ctx, meta.symbol, -1, 0, 5.8, meta.color);

        // Subtle VIP yank cue arrow
        if (cable.status === 'vip_plugged') {
          ctx.fillStyle = '#fef08a';
          ctx.font = '900 9px "Hind Siliguri", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText('← খুলুন', -62, -13);
        }
        ctx.restore();
      }

      // === Far-Right Master Breaker Lever Channel ===
      const ch = LEVER_CHANNEL;
      drawRoundedRect(ctx, ch.x, ch.y, ch.w, ch.h, 12);
      ctx.fillStyle = '#141921';
      ctx.fill();
      ctx.strokeStyle = s.leverUnlocked ? '#22c55e' : '#475569';
      ctx.lineWidth = s.leverUnlocked ? 3 : 2.2;
      ctx.stroke();

      // Label at top of lever housing
      ctx.fillStyle = s.leverUnlocked ? '#86efac' : '#64748b';
      ctx.font = '800 9.5px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('গ্রিড চালু', ch.x + ch.w / 2, ch.y - 12);

      // Slotted steel track
      const cx = ch.x + ch.w / 2;
      drawRoundedRect(ctx, cx - 7, LEVER_TOP_Y - 4, 14, LEVER_BOTTOM_Y - LEVER_TOP_Y + 8, 7);
      ctx.fillStyle = '#090d16';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Glowing READY ↓ chevron once unlocked
      if (s.leverUnlocked && !isWinningRef.current) {
        const py = 148 + Math.sin(timeSec * 8) * 6;
        ctx.fillStyle = '#4ade80';
        ctx.font = '900 10px "Space Mono", monospace';
        ctx.fillText('READY', cx, py - 10);
        ctx.font = '900 18px sans-serif';
        ctx.fillText('↓', cx, py + 8);
      }

      // Chunky Red-Capped Lever Handle
      const leverY = LEVER_TOP_Y + (LEVER_BOTTOM_Y - LEVER_TOP_Y) * s.leverProgress;
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - 10, leverY - 4, 20, 8);
      drawRoundedRect(ctx, cx - 22, leverY - 14, 44, 28, 7);
      ctx.fillStyle = isWinningRef.current
        ? '#22c55e'
        : s.leverUnlocked
          ? '#ef4444'
          : '#64748b';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(cx - 16, leverY - 10, 32, 5);

      // Draw Incandescent Sparks
      for (const sp of sparksRef.current) {
        const alpha = Math.max(0, 1 - sp.age / sp.life);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.prevX, sp.prevY);
        ctx.lineTo(sp.x, sp.y);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('blur', onBlur);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      if (shakeTimerRef.current !== null) window.clearTimeout(shakeTimerRef.current);
      disposeDescoBreakerAudio();
    };
  }, [engageMasterLever]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (isWinningRef.current) return;
      unlockDescoBreakerAudio();
      const pt = toLogical(e.clientX, e.clientY);
      const s = stateRef.current;

      // Check Master Breaker Lever first when unlocked
      if (
        s.leverUnlocked &&
        pt.x >= LEVER_CHANNEL.x - 8 &&
        pt.x <= LEVER_CHANNEL.x + LEVER_CHANNEL.w + 8 &&
        pt.y >= LEVER_CHANNEL.y &&
        pt.y <= LEVER_CHANNEL.y + LEVER_CHANNEL.h
      ) {
        draggingLeverRef.current = true;
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }

      // Check plug handles (loose or VIP-plugged)
      const hitId = hitTestPlugHandle(s, pt.x, pt.y);
      if (hitId) {
        const res = pickupCable(s, hitId);
        draggingCableIdRef.current = hitId;
        pointerIdRef.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);

        const cable = s.cables.find((c) => c.id === hitId);
        if (cable) {
          cable.plugX = pt.x;
          cable.plugY = pt.y;
        }

        if (res.wasVip) {
          playVipYankSpark();
          setBanter(BANTER_VIP_UNPLUGGED);
          sparksRef.current.push(
            ...spawnSparkBurst(pt.x, pt.y, 16, 1.1, 'crimson'),
          );
        }
        syncHudFromState();
      }
    },
    [syncHudFromState, toLogical],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointerIdRef.current !== e.pointerId || isWinningRef.current) return;
      const pt = toLogical(e.clientX, e.clientY);
      const s = stateRef.current;

      if (draggingLeverRef.current) {
        const progress = Math.min(
          1,
          Math.max(0, (pt.y - LEVER_TOP_Y) / (LEVER_BOTTOM_Y - LEVER_TOP_Y)),
        );
        s.leverProgress = progress;
        if (progress >= LEVER_ENGAGE_THRESHOLD) {
          draggingLeverRef.current = false;
          pointerIdRef.current = null;
          engageMasterLever();
        }
        return;
      }

      if (draggingCableIdRef.current) {
        const cable: BreakerCable | undefined = s.cables.find(
          (c) => c.id === draggingCableIdRef.current,
        );
        if (!cable) return;
        cable.plugX = Math.min(Math.max(pt.x, 76), RIGHT_SOCKET_X + 18);
        cable.plugY = Math.min(Math.max(pt.y, 26), PANEL_H - 24);

        if (Math.random() < 0.22) {
          sparksRef.current.push(
            ...spawnSparkBurst(cable.plugX + 14, cable.plugY, 2, 0.45, 'amber'),
          );
          playDragSparkTick();
        }
      }
    },
    [engageMasterLever, toLogical],
  );

  const handlePointerUpOrCancel = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointerIdRef.current !== e.pointerId) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      const s = stateRef.current;

      if (draggingLeverRef.current) {
        draggingLeverRef.current = false;
        pointerIdRef.current = null;
        if (s.leverUnlocked && s.leverProgress < LEVER_ENGAGE_THRESHOLD) {
          // Accessible click-to-pull fallback smoothly engages the lever
          autoLeverRef.current = true;
        }
        return;
      }

      const cableId = draggingCableIdRef.current;
      draggingCableIdRef.current = null;
      pointerIdRef.current = null;
      if (!cableId) return;

      const pt = toLogical(e.clientX, e.clientY);
      const outcome = evaluatePlugDrop(s, cableId, pt.x, pt.y);
      syncHudFromState();

      if (outcome.kind === 'matched_ward') {
        playPlugSnapSuccess(s.matchedWardsCount);
        const sock = s.sockets.find((item) => item.id === outcome.socketId);
        if (sock) {
          sparksRef.current.push(
            ...spawnSparkBurst(sock.x, sock.y, 12, 0.75, 'cyan_gold'),
          );
        }
        if (s.leverUnlocked) {
          setBanter(BANTER_ALL_WIRED);
        } else {
          setBanter(`${outcome.wardLabelBn}বাসী: আলহামদুলিল্লাহ! ফ্যান ঘুরছে!`);
        }
      } else if (outcome.kind === 'wrong_voltage' || outcome.kind === 'vip_rejected') {
        playVoltageShortBuzz();
        flashWrongRef.current = {
          socketId: outcome.socketId,
          untilMs: performance.now() + 450,
        };
        const sock = s.sockets.find((item) => item.id === outcome.socketId);
        if (sock) {
          sparksRef.current.push(
            ...spawnSparkBurst(sock.x, sock.y, 18, 1.0, 'crimson'),
          );
        }
        setBanter(
          outcome.kind === 'vip_rejected'
            ? BANTER_VIP_UNPLUGGED
            : BANTER_WRONG_VOLTAGE,
        );
      }
    },
    [syncHudFromState, toLogical],
  );

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <style>{`
        @keyframes desco-shake {
          0%, 100% { transform: translate(0, 0); }
          25% { transform: translate(-4px, 2px); }
          50% { transform: translate(4px, -2px); }
          75% { transform: translate(-2px, 1px); }
        }
      `}</style>

      <section
        role="dialog"
        aria-modal="true"
        aria-label="DESCO HQ Master Breaker Panel"
        style={shaking ? { animation: 'desco-shake 140ms ease-in-out' } : undefined}
        className="flex max-h-[96dvh] w-full max-w-[600px] flex-col gap-2.5 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top DESCO Metering Strip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <SubstationLoadGauge
              matched={matchedWards}
              vipCount={vipCount}
              engaged={isWinning}
            />
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold leading-tight sm:text-lg">
                DESCO Master Breaker
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                <span className="rounded-full border-2 border-outline bg-sky-200 px-2 py-0.5 font-bangla">
                  আবাসিক সংযোগ: {matchedWards}/4
                </span>
                <span
                  className={`rounded-full border-2 border-outline px-2 py-0.5 font-bangla ${
                    vipCount > 0 ? 'bg-rose-300' : 'bg-emerald-300'
                  }`}
                >
                  VIP সংযোগ: {vipCount}
                </span>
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

        {/* Live Dhaka Banter Strip */}
        <div
          className={`flex min-h-[36px] items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isWinning
              ? 'bg-emerald-300'
              : leverUnlocked
                ? 'bg-lime-200'
                : vipCount > 0
                  ? 'bg-amber-200'
                  : 'bg-sky-100'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Crisp Patch Panel Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{ touchAction: 'none' }}
            className="aspect-[540/320] w-full max-w-[560px] cursor-grab rounded-2xl border-[4px] border-outline bg-[#28313d] shadow-[0_6px_0_0_#090d16] active:cursor-grabbing"
          />
        </div>
      </section>
    </div>
  );
}
