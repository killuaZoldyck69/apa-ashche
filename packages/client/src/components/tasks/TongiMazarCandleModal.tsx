import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeMazarCandleAudio,
  playCandleLit,
  playFlameBlowout,
  playMatchStrike,
  playMazarVictory,
  startFlameLoop,
  stopFlameLoop,
  unlockMazarAudio,
  updateFlameLoop,
} from './mazarCandle/mazarCandleAudio';
import {
  MATCHBOX_RECT,
  SCENE_H,
  SCENE_W,
  STRIKE_STRIP_RECT,
  beginMatchGrab,
  createInitialMazarState,
  stepMazarSimulation,
  type MazarState,
} from './mazarCandle/mazarCandleLogic';

const BANTER_START =
  'খাদেম সাহেব: দেশলাইয়ের কাঠিটা জোরে ঘষে জ্বালান — তারপর আস্তে করে মোমবাতিতে নিন!';
const BANTER_WEAK_SCRAPE =
  'আরেকটু জোরে ঘষুন ভাই! দেশলাইটা একটু স্যাঁতসেঁতে!';
const BANTER_IGNITED =
  'আগুন ধরেছে! খুব আস্তে হাত চালান — বেশি জোরে নিলে নিভে যাবে!';
const BANTER_BLOWN_OUT =
  'উফ! বাতাসে নিভে গেল — নতুন কাঠি নিয়ে আবার চেষ্টা করুন!';
const BANTER_BURNED_OUT =
  'হায় হায়, কাঠি পুড়ে আঙুলে ছ্যাঁকা! নতুন কাঠি নিন!';
const BANTER_WIN =
  'পুরো মাজার আলোয় ভরে গেছে! শান্তি ও বরকত নামুক! 🕯️✨';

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

function drawSwayingFlame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tiltRad: number,
  lengthScale: number,
  timeSec: number,
  sizeScale = 1,
): void {
  const flicker = 1 + Math.sin(timeSec * 19) * 0.08 + Math.cos(timeSec * 31) * 0.05;
  const h = 30 * lengthScale * sizeScale * flicker;
  const w = 11 * sizeScale;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tiltRad);

  // Soft warm radial glow halo
  const halo = ctx.createRadialGradient(0, -h * 0.45, 2, 0, -h * 0.45, 42 * sizeScale);
  halo.addColorStop(0, 'rgba(255, 200, 80, 0.55)');
  halo.addColorStop(0.5, 'rgba(255, 130, 30, 0.22)');
  halo.addColorStop(1, 'rgba(255, 90, 10, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -h * 0.45, 42 * sizeScale, 0, Math.PI * 2);
  ctx.fill();

  // Outer deep-orange teardrop tongue
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.quadraticCurveTo(w, -h * 0.3, 0, -h);
  ctx.quadraticCurveTo(-w, -h * 0.3, 0, 2);
  ctx.closePath();
  ctx.fillStyle = '#ff6a00';
  ctx.fill();

  // Bright golden mid-flame
  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.quadraticCurveTo(w * 0.65, -h * 0.28, 0, -h * 0.78);
  ctx.quadraticCurveTo(-w * 0.65, -h * 0.28, 0, 1);
  ctx.closePath();
  ctx.fillStyle = '#ffd13b';
  ctx.fill();

  // Crisp pale-white hot core
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(w * 0.34, -h * 0.22, 0, -h * 0.46);
  ctx.quadraticCurveTo(-w * 0.34, -h * 0.22, 0, 0);
  ctx.closePath();
  ctx.fillStyle = '#fffbe0';
  ctx.fill();

  ctx.restore();
}

export function TongiMazarCandleModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [litCount, setLitCount] = useState(0);
  const [banter, setBanter] = useState(BANTER_START);
  const [isWinning, setIsWinning] = useState(false);
  const [holdingMatch, setHoldingMatch] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<MazarState>(createInitialMazarState());
  const pointerRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });
  const pointerIdRef = useRef<number | null>(null);
  const winTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  const toLogical = useCallback((clientX: number, clientY: number, isTouch: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / Math.max(1, rect.width)) * SCENE_W;
    const rawY = ((clientY - rect.top) / Math.max(1, rect.height)) * SCENE_H;
    // Offset match tip 24px above finger on touch screens
    return { x, y: isTouch ? rawY - 24 : rawY };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(SCENE_W * dpr);
    canvas.height = Math.round(SCENE_H * dpr);

    const onBlur = () => {
      pointerRef.current.active = false;
      pointerIdRef.current = null;
      setHoldingMatch(false);
      stopFlameLoop();
    };
    window.addEventListener('blur', onBlur);

    let lastTime = performance.now();

    const frame = (now: number) => {
      const dtSec = Math.min(Math.max((now - lastTime) / 1000, 0), 0.033);
      lastTime = now;
      const timeSec = now / 1000;
      const s = stateRef.current;

      if (!s.completed) {
        const events = stepMazarSimulation(s, dtSec, pointerRef.current);

        for (const ev of events) {
          switch (ev.type) {
            case 'match_ignited':
              playMatchStrike(true);
              startFlameLoop();
              setBanter(BANTER_IGNITED);
              break;
            case 'weak_scrape':
              playMatchStrike(false);
              setBanter(BANTER_WEAK_SCRAPE);
              break;
            case 'flame_blown_out':
              stopFlameLoop();
              playFlameBlowout();
              setHoldingMatch(false);
              setBanter(BANTER_BLOWN_OUT);
              break;
            case 'match_burned_out':
              stopFlameLoop();
              playFlameBlowout();
              setHoldingMatch(false);
              setBanter(BANTER_BURNED_OUT);
              break;
            case 'candle_lit':
              playCandleLit(ev.litCount as 1 | 2 | 3);
              setLitCount(ev.litCount);
              if (ev.litCount < 3) {
                setBanter(
                  `মাশাআল্লাহ! আরও ${3 - ev.litCount}টা মোমবাতি বাকি — সাবধানে নিন!`,
                );
              }
              break;
            case 'all_candles_lit':
              stopFlameLoop();
              setHoldingMatch(false);
              setIsWinning(true);
              setBanter(BANTER_WIN);
              playMazarVictory();
              winTimerRef.current = window.setTimeout(() => {
                completeTask('tongi_mazar_candle');
                setActiveModal(null);
              }, 750);
              break;
          }
        }

        if (s.matchStatus === 'lit_held') {
          updateFlameLoop(s.blowoutStress);
        }
      } else {
        for (const c of s.candles) {
          c.flamePhase += dtSec * 7.5;
        }
      }

      // === Render 520x330 Dusk Shrine Altar ===
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep twilight indigo/emerald shrine alcove
      const bgGrad = ctx.createLinearGradient(0, 0, 0, SCENE_H);
      bgGrad.addColorStop(0, '#141f27');
      bgGrad.addColorStop(0.65, '#1d3138');
      bgGrad.addColorStop(1, '#152429');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);

      // Subtle arched shrine alcove outline
      ctx.strokeStyle = 'rgba(212, 166, 90, 0.24)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(190, 260);
      ctx.lineTo(190, 120);
      ctx.quadraticCurveTo(338, 12, 486, 120);
      ctx.lineTo(486, 260);
      ctx.stroke();

      // Background drifting translucent loban incense wisps
      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.08)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const ix = 260 + i * 78;
        ctx.beginPath();
        ctx.moveTo(ix, 260);
        ctx.bezierCurveTo(
          ix + Math.sin(timeSec + i) * 18,
          190,
          ix - Math.cos(timeSec * 0.8 + i) * 20,
          110,
          ix + Math.sin(timeSec * 0.5 + i) * 14,
          30,
        );
        ctx.stroke();
      }
      ctx.restore();

      // Green embroidered mazar chador cloth draping the altar
      ctx.fillStyle = '#1f5c44';
      ctx.fillRect(0, 250, SCENE_W, SCENE_H - 250);
      ctx.strokeStyle = '#d4a65a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 256);
      ctx.lineTo(SCENE_W, 256);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(212, 166, 90, 0.32)';
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(0, 266);
      ctx.lineTo(SCENE_W, 266);
      ctx.stroke();
      ctx.setLineDash([]);

      // Progressive golden candlelight wash across the shrine
      const litCandles = s.candles.filter((c) => c.lit).length;
      const ambientAlpha =
        litCandles * 0.14 + (s.matchStatus === 'lit_held' ? 0.12 : 0);
      if (ambientAlpha > 0) {
        const wash = ctx.createRadialGradient(338, 175, 20, 338, 175, 260);
        wash.addColorStop(0, `rgba(255, 195, 78, ${Math.min(0.65, ambientAlpha).toFixed(2)})`);
        wash.addColorStop(1, 'rgba(255, 140, 30, 0)');
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      }

      // Carved brass offering tray under the 3 candles
      ctx.fillStyle = '#9c7129';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(338, 272, 142, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c89b44';
      ctx.beginPath();
      ctx.ellipse(338, 268, 128, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Gentle horizontal Turag breeze ribbons when wind is active
      if (Math.abs(s.activeWindGustX) > 10) {
        ctx.save();
        const wa = Math.min(0.28, Math.abs(s.activeWindGustX) / 260);
        ctx.strokeStyle = `rgba(203, 213, 225, ${wa.toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        const dir = Math.sign(s.activeWindGustX);
        for (let i = 0; i < 3; i++) {
          const bx = ((timeSec * 150 * dir + i * 190) % (SCENE_W + 80) + (SCENE_W + 80)) % (SCENE_W + 80) - 40;
          const by = 86 + i * 52;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + 42 * dir, by + Math.sin(timeSec * 4 + i) * 3);
          ctx.stroke();
        }
        ctx.restore();
      }

      // === Draw the 3 Ornate Shrine Candles ===
      for (const c of s.candles) {
        // Candle wax cylinder
        drawRoundedRect(
          ctx,
          c.baseX - c.bodyW / 2,
          c.baseY - c.bodyH,
          c.bodyW,
          c.bodyH,
          6,
        );
        ctx.fillStyle = c.color;
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Decorative gold band for center shrine candle
        if (c.id === 'candle_center') {
          ctx.fillStyle = '#e8b931';
          ctx.fillRect(c.baseX - c.bodyW / 2 + 2, c.baseY - 46, c.bodyW - 4, 8);
          ctx.fillRect(c.baseX - c.bodyW / 2 + 2, c.baseY - 30, c.bodyW - 4, 4);
        }

        // Melted wax teardrop drips
        ctx.fillStyle = 'rgba(255, 250, 238, 0.55)';
        ctx.beginPath();
        ctx.roundRect(c.baseX - c.bodyW / 2 + 5, c.baseY - c.bodyH + 2, 5, 20, 3);
        ctx.roundRect(c.baseX + c.bodyW / 2 - 11, c.baseY - c.bodyH + 2, 5, 13, 3);
        ctx.fill();

        // Curved braided wick
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(c.baseX, c.baseY - c.bodyH);
        ctx.quadraticCurveTo(c.baseX + 2, c.wickY + 4, c.wickX, c.wickY);
        ctx.stroke();

        // Circular heat shimmer while hovering match over unlit wick
        if (!c.lit && c.igniteHeat > 0) {
          ctx.beginPath();
          ctx.arc(c.wickX, c.wickY, 10 + c.igniteHeat * 8, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(251, 191, 36, ${(0.35 + c.igniteHeat * 0.55).toFixed(2)})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Live lit candle flame
        if (c.lit) {
          const sway =
            Math.sin(c.flamePhase) * 0.08 + s.activeWindGustX * 0.0022;
          drawSwayingFlame(ctx, c.wickX, c.wickY, sway, 1.0, timeSec + c.flamePhase * 0.1, 0.95);
        }
      }

      // === Iconic Bangladeshi "তারা মার্কা" Matchbox ===
      const mb = MATCHBOX_RECT;
      // Half-open wooden inner drawer peeking right
      drawRoundedRect(ctx, mb.x + 16, mb.y + 8, mb.w - 10, mb.h - 14, 6);
      ctx.fillStyle = '#d4a36a';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Matchstick heads peeking from tray
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(mb.x + mb.w - 8, mb.y + 22 + i * 13, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Outer yellow & crimson sleeve
      drawRoundedRect(ctx, mb.x, mb.y, mb.w - 14, mb.h, 8);
      ctx.fillStyle = '#e8b931';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Crimson inner label panel
      drawRoundedRect(ctx, mb.x + 10, mb.y + 26, mb.w - 34, 42, 6);
      ctx.fillStyle = '#c84b3b';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '900 13px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ তারা মার্কা ★', mb.x + (mb.w - 14) / 2, mb.y + 47);

      // Textured dark-rust phosphorus strike strip along top edge
      const st = STRIKE_STRIP_RECT;
      drawRoundedRect(ctx, st.x, st.y, st.w - 14, 14, 3);
      ctx.fillStyle = '#5c2c1c';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Animated swipe arrow hint while match needs striking
      if (!s.completed && (s.matchStatus === 'ready_in_box' || s.matchStatus === 'unlit_held')) {
        const pulse = 0.55 + 0.45 * Math.sin(timeSec * 8);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#fef08a';
        ctx.font = '900 11px "Hind Siliguri", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('জোরে ঘষুন →', st.x + (st.w - 14) / 2, st.y - 12);
        ctx.restore();
      }

      // === Interactive Wooden Matchstick ===
      if (!s.completed && s.matchStatus !== 'blown_out' && s.matchStatus !== 'burned_out') {
        const angle = s.matchStatus === 'ready_in_box' ? 0.15 : 0.56; // ~32 deg when held
        ctx.save();
        ctx.translate(s.tipX, s.tipY);
        ctx.rotate(angle);

        // Wooden stick length shortens slightly as it chars
        const stickLen = 78;
        ctx.fillStyle = '#e5be8a';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1.8;
        ctx.fillRect(0, -3.5, stickLen, 7);
        ctx.strokeRect(0, -3.5, stickLen, 7);

        // Creeping charred black wood along stick as burnLife decreases
        if (s.matchStatus === 'lit_held') {
          const charLen = Math.max(4, (1 - s.burnLife) * (stickLen * 0.72));
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(0, -3.4, charLen, 6.8);
        }

        // Red phosphorus match head
        ctx.beginPath();
        ctx.ellipse(-2, 0, 7, 5, 0, 0, Math.PI * 2);
        ctx.fillStyle = s.matchStatus === 'lit_held' ? '#1e293b' : '#b91c1c';
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Live swaying teardrop flame on match tip
        if (s.matchStatus === 'lit_held') {
          drawSwayingFlame(
            ctx,
            s.tipX - 2,
            s.tipY - 2,
            s.flameTiltRad,
            s.flameLengthScale,
            timeSec,
            1.05,
          );

          // Subtle "আস্তে!" warning arc when blowing out
          if (s.blowoutStress > 0.35) {
            ctx.save();
            ctx.strokeStyle = `rgba(248, 113, 113, ${(0.5 + s.blowoutStress * 0.5).toFixed(2)})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(s.tipX, s.tipY - 12, 22, Math.PI * 1.15, Math.PI * 1.85);
            ctx.stroke();
            ctx.fillStyle = '#fca5a5';
            ctx.font = '900 10px "Hind Siliguri", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('আস্তে!', s.tipX, s.tipY - 38);
            ctx.restore();
          }
        }
      }

      // Draw sparks
      for (const sp of s.sparks) {
        const a = Math.max(0, 1 - sp.age / sp.life);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw curling gray smoke puffs
      for (const sm of s.smokePuffs) {
        const a = Math.max(0, 0.45 * (1 - sm.age / sm.life));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Victory Stamp
      if (s.completed) {
        ctx.save();
        ctx.translate(SCENE_W / 2, 74);
        ctx.rotate(-0.05);
        drawRoundedRect(ctx, -108, -24, 216, 48, 12);
        ctx.fillStyle = '#fde047';
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#090d16';
        ctx.font = '900 20px "Hind Siliguri", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('মাজার আলোকিত! 🕯️', 0, 1);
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
      disposeMazarCandleAudio();
    };
  }, [completeTask, setActiveModal]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (stateRef.current.completed) return;
      unlockMazarAudio();
      const pt = toLogical(e.clientX, e.clientY, e.pointerType === 'touch');
      const grabbed = beginMatchGrab(stateRef.current, pt.x, pt.y);
      if (grabbed) {
        pointerIdRef.current = e.pointerId;
        pointerRef.current = { active: true, x: pt.x, y: pt.y };
        setHoldingMatch(true);
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    },
    [toLogical],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointerIdRef.current !== e.pointerId) return;
      const pt = toLogical(e.clientX, e.clientY, e.pointerType === 'touch');
      pointerRef.current.x = pt.x;
      pointerRef.current.y = pt.y;
    },
    [toLogical],
  );

  const handlePointerUpOrCancel = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    pointerIdRef.current = null;
    pointerRef.current.active = false;
    setHoldingMatch(false);
  }, []);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Tongi Mazar Candle Lighting"
        className="flex max-h-[96dvh] w-full max-w-[580px] flex-col gap-2 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Shrine Header & 3 Glowing Candle Pips */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
              Shona Banu Mazar Lamps
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <span className="font-bangla text-xs font-bold text-[#1f5c44]">
                মোমবাতি জ্বালানো: {litCount}/3
              </span>
              <div className="flex items-center gap-1" aria-label={`Candles lit: ${litCount}`}>
                {[0, 1, 2].map((idx) => {
                  const isLit = idx < litCount;
                  return (
                    <span
                      key={idx}
                      className={`inline-flex h-4 w-5 items-center justify-center rounded-md border-2 border-outline text-[10px] transition-all ${
                        isLit
                          ? 'scale-110 bg-amber-300 shadow-[0_2px_0_0_#090d16]'
                          : 'bg-slate-300/70 opacity-60'
                      }`}
                    >
                      🕯️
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
            className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {/* Khadim Banter Strip */}
        <div
          className={`flex min-h-[38px] items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isWinning ? 'bg-amber-300' : 'bg-emerald-100'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Scaled Dusk Shrine Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{ touchAction: 'none' }}
            className={`aspect-[520/330] w-full max-w-[540px] rounded-2xl border-[4px] border-outline bg-[#141f27] shadow-[0_6px_0_0_#090d16] ${
              isWinning ? 'cursor-default' : holdingMatch ? 'cursor-none' : 'cursor-grab'
            }`}
          />
        </div>

        {/* Compact Helper Bar */}
        <p className="rounded-2xl border-[3px] border-outline bg-white px-3 py-1.5 text-center font-bangla text-xs font-bold text-outline">
          কাঠি টেনে দেশলাইয়ের গায়ে জোরে ঘষে জ্বালান — তারপর আস্তে করে ৩টি মোমবাতিতে ধরুন
        </p>
      </section>
    </div>
  );
}
