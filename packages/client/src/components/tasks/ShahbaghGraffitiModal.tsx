import {
  GRAFFITI_PALETTE,
  MAX_GRAFFITI_STAMPS,
  MAX_GRAFFITI_STROKES,
  MAX_POINTS_PER_STROKE,
  computeArtworkEffortRatio,
  sanitizeGraffitiArtwork,
  type GraffitiArtworkPayload,
  type GraffitiStampId,
  type GraffitiStroke,
} from '@apa-ashche/shared';
import { Trash2, Undo2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { renderGraffitiArtworkToContext } from '../../game/vfx/renderGraffitiArtwork';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeGraffitiAudio,
  modulateSprayHiss,
  playCanRattle,
  playDripBloop,
  playStampPffsh,
  playStencilPeelVictory,
  startSprayHiss,
  stopSprayHiss,
  unlockGraffitiAudio,
} from './graffiti/graffitiAudio';

const WALL_W = 520;
const WALL_H = 300;

const BG_TINTS: readonly { idx: 0 | 1 | 2; labelBn: string; swatch: string }[] = [
  { idx: 0, labelBn: 'লাল ইট', swatch: '#9e4b3a' },
  { idx: 1, labelBn: 'চুনকাম', swatch: '#eae3d3' },
  { idx: 2, labelBn: 'সিমেন্ট', swatch: '#90969c' },
];

const STAMP_CHIPS: readonly { id: GraffitiStampId; labelBn: string }[] = [
  { id: 'fist', labelBn: '✊ মুষ্টি' },
  { id: 'megaphone', labelBn: '📢 মাইক' },
  { id: 'teacup', labelBn: '☕ চা' },
  { id: 'rickshaw_flower', labelBn: '🪷 রিকশা ফুল' },
  { id: 'slogan_syndicate', labelBn: 'সিন্ডিকেট ভাঙো!' },
  { id: 'slogan_rasta', labelBn: 'রাস্তা আমাদের!' },
  { id: 'slogan_chada', labelBn: 'চাঁদা নয়, চা দিন!' },
  { id: 'slogan_apa', labelBn: 'আপা আসছে!' },
];

const SIZE_OPTIONS: readonly { idx: 0 | 1 | 2; label: string }[] = [
  { idx: 0, label: 'S' },
  { idx: 1, label: 'M' },
  { idx: 2, label: 'L' },
];

interface PaintDripAnim {
  x: number;
  y: number;
  color: string;
  vy: number;
  traveled: number;
  maxTravel: number;
  radius: number;
}

function quantizeX(px: number): number {
  return Math.min(255, Math.max(0, Math.round((px / WALL_W) * 255)));
}

function quantizeY(py: number): number {
  return Math.min(255, Math.max(0, Math.round((py / WALL_H) * 255)));
}

export function ShahbaghGraffitiModal() {
  const startTask = useGameStore((s) => s.startTask);
  const completeTask = useGameStore((s) => s.completeTask);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dripsRef = useRef<PaintDripAnim[]>([]);
  const drawingRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);
  const lastMoveRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const dwellMsRef = useRef(0);
  const cursorRef = useRef<{ inside: boolean; x: number; y: number }>({
    inside: false,
    x: WALL_W / 2,
    y: WALL_H / 2,
  });
  const historyRef = useRef<Array<'stroke' | 'stamp'>>([]);
  const rafRef = useRef(0);
  const postTimerRef = useRef<number | null>(null);

  const [bgTintIndex, setBgTintIndex] = useState<0 | 1 | 2>(0);
  const [colorIndex, setColorIndex] = useState(0);
  const [sizeIndex, setSizeIndex] = useState<0 | 1 | 2>(1);
  const [mode, setMode] = useState<'spray' | 'marker'>('spray');
  const [activeStamp, setActiveStamp] = useState<GraffitiStampId | null>(null);
  const [strokes, setStrokes] = useState<GraffitiStroke[]>([]);
  const [stamps, setStamps] = useState<GraffitiArtworkPayload['stamps']>([]);
  const [posted, setPosted] = useState(false);
  const [cursorUi, setCursorUi] = useState<{ visible: boolean; x: number; y: number }>({
    visible: false,
    x: 0,
    y: 0,
  });

  const artwork: GraffitiArtworkPayload = useMemo(
    () => ({
      version: 1,
      bgTintIndex,
      strokes,
      stamps,
    }),
    [bgTintIndex, strokes, stamps],
  );

  const artworkRef = useRef(artwork);
  artworkRef.current = artwork;

  const effortRatio = useMemo(() => computeArtworkEffortRatio(artwork), [artwork]);
  const effortPct = Math.min(100, Math.round(effortRatio * 100));
  const canPost = effortRatio >= 1.0 && !posted;

  const banter = posted
    ? 'শাহবাগের দেয়ালে প্রকাশিত! 🎨'
    : effortRatio >= 1.0
      ? "রেডি! এবার 'দেয়ালে প্রকাশ করুন' চেপে মেইন ম্যাপে টাঙিয়ে দিন!"
      : activeStamp
        ? 'দেয়ালের যেকোনো জায়গায় ট্যাপ করে স্ট্যাম্প বসান!'
        : effortRatio >= 0.35
          ? 'একটু লাল রং মারলে আরও ফুটে উঠবে!'
          : 'শাহবাগের পথচারী: বাহ! দারুণ আঁকছেন তো ভাই!';

  useEffect(() => {
    startTask('shahbagh_graffiti');
    unlockGraffitiAudio();

    const onBlur = () => {
      drawingRef.current = false;
      pointerIdRef.current = null;
      stopSprayHiss();
    };
    window.addEventListener('blur', onBlur);

    let lastTime = performance.now();
    const renderLoop = (now: number) => {
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      // Advance live gravity paint drips while nozzle holds steady
      const drips = dripsRef.current;
      for (let i = drips.length - 1; i >= 0; i--) {
        const d = drips[i];
        d.traveled += d.vy * dt;
        d.y += d.vy * dt;
        d.vy = Math.max(8, d.vy - 12 * dt);
        d.radius = Math.max(1.2, d.radius - 0.9 * dt);
        if (d.traveled >= d.maxTravel) {
          drips.splice(i, 1);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(WALL_W * dpr);
        const targetH = Math.round(WALL_H * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderGraffitiArtworkToContext(ctx, WALL_W, WALL_H, artworkRef.current, {
            includeWallBackdrop: true,
            wallBlendAlpha: 1,
          });
          // Overlay live gravity paint drips
          for (const d of drips) {
            ctx.fillStyle = d.color;
            ctx.beginPath();
            ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      rafRef.current = window.requestAnimationFrame(renderLoop);
    };
    rafRef.current = window.requestAnimationFrame(renderLoop);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('blur', onBlur);
      if (postTimerRef.current !== null) window.clearTimeout(postTimerRef.current);
      disposeGraffitiAudio();
    };
  }, [startTask]);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: WALL_W / 2, y: WALL_H / 2 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.min(WALL_W, Math.max(0, ((clientX - rect.left) / (rect.width || 1)) * WALL_W)),
      y: Math.min(WALL_H, Math.max(0, ((clientY - rect.top) / (rect.height || 1)) * WALL_H)),
    };
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (posted) return;
      unlockGraffitiAudio();
      const pt = toLogical(e.clientX, e.clientY);

      if (activeStamp) {
        if (stamps.length >= MAX_GRAFFITI_STAMPS) {
          setActiveStamp(null);
          return;
        }
        const tilt = Number(((Math.random() * 2 - 1) * 12).toFixed(1));
        setStamps((prev) => [
          ...prev.slice(0, MAX_GRAFFITI_STAMPS - 1),
          {
            stampId: activeStamp,
            colorIndex,
            x: quantizeX(pt.x),
            y: quantizeY(pt.y),
            scale: 1.0,
            rotationDeg: tilt,
          },
        ]);
        historyRef.current.push('stamp');
        setActiveStamp(null);
        playStampPffsh();
        return;
      }

      if (strokes.length >= MAX_GRAFFITI_STROKES) return;
      drawingRef.current = true;
      pointerIdRef.current = e.pointerId;
      dwellMsRef.current = 0;
      lastMoveRef.current = { x: pt.x, y: pt.y, t: performance.now() };
      e.currentTarget.setPointerCapture(e.pointerId);

      const qx = quantizeX(pt.x);
      const qy = quantizeY(pt.y);
      setStrokes((prev) => [
        ...prev,
        { colorIndex, sizeIndex, mode, points: [qx, qy] },
      ]);
      historyRef.current.push('stroke');
      if (mode === 'spray') {
        startSprayHiss();
      }
    },
    [activeStamp, colorIndex, mode, posted, sizeIndex, stamps.length, strokes.length, toLogical],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const pt = toLogical(e.clientX, e.clientY);
      cursorRef.current = { inside: true, x: pt.x, y: pt.y };
      if (e.pointerType === 'mouse' && !posted) {
        setCursorUi({ visible: true, x: (pt.x / WALL_W) * 100, y: (pt.y / WALL_H) * 100 });
      }

      if (!drawingRef.current || pointerIdRef.current !== e.pointerId || posted) {
        return;
      }

      const now = performance.now();
      const prev = lastMoveRef.current;
      const dist = prev ? Math.hypot(pt.x - prev.x, pt.y - prev.y) : 99;
      const dtMs = prev ? Math.max(8, now - prev.t) : 16;
      const speed = (dist / dtMs) * 1000;

      if (mode === 'spray') {
        modulateSprayHiss(speed);
        if (dist < 6) {
          dwellMsRef.current += dtMs;
          if (dwellMsRef.current > 240 && dripsRef.current.length < 18) {
            dwellMsRef.current = 0;
            dripsRef.current.push({
              x: pt.x + (Math.random() - 0.5) * 8,
              y: pt.y + 4,
              color: GRAFFITI_PALETTE[colorIndex] ?? GRAFFITI_PALETTE[0],
              vy: 28 + Math.random() * 20,
              traveled: 0,
              maxTravel: 22 + Math.random() * 44,
              radius: 2.8 + Math.random() * 1.2,
            });
            playDripBloop();
          }
        } else {
          dwellMsRef.current = 0;
        }
      }

      // Decimate dense points cleanly
      if (dist >= 6) {
        lastMoveRef.current = { x: pt.x, y: pt.y, t: now };
        const qx = quantizeX(pt.x);
        const qy = quantizeY(pt.y);
        setStrokes((prevStrokes) => {
          if (prevStrokes.length === 0) return prevStrokes;
          const last = prevStrokes[prevStrokes.length - 1];
          if (last.points.length >= MAX_POINTS_PER_STROKE) return prevStrokes;
          const lx = last.points[last.points.length - 2];
          const ly = last.points[last.points.length - 1];
          if (Math.hypot(qx - lx, qy - ly) < 3) return prevStrokes;
          const updated = [...prevStrokes];
          updated[updated.length - 1] = {
            ...last,
            points: [...last.points, qx, qy],
          };
          return updated;
        });
      }
    },
    [colorIndex, mode, posted, toLogical],
  );

  const handlePointerUpOrCancel = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    drawingRef.current = false;
    pointerIdRef.current = null;
    lastMoveRef.current = null;
    stopSprayHiss();
  }, []);

  const handlePointerLeave = useCallback(() => {
    cursorRef.current.inside = false;
    setCursorUi((prev) => ({ ...prev, visible: false }));
    if (!drawingRef.current) stopSprayHiss();
  }, []);

  const handleUndo = () => {
    const lastKind = historyRef.current.pop();
    if (!lastKind) {
      if (strokes.length > 0) setStrokes((p) => p.slice(0, -1));
      else if (stamps.length > 0) setStamps((p) => p.slice(0, -1));
      return;
    }
    if (lastKind === 'stroke') setStrokes((p) => p.slice(0, -1));
    else setStamps((p) => p.slice(0, -1));
  };

  const handleClear = () => {
    setStrokes([]);
    setStamps([]);
    dripsRef.current = [];
    historyRef.current = [];
    setActiveStamp(null);
  };

  const handlePost = () => {
    if (!canPost) return;
    const clean = sanitizeGraffitiArtwork(artworkRef.current);
    if (!clean) return;

    stopSprayHiss();
    disposeGraffitiAudio();
    playStencilPeelVictory();
    setPosted(true);

    postTimerRef.current = window.setTimeout(() => {
      completeTask('shahbagh_graffiti', undefined, clean);
    }, 550);
  };

  const activeColor = GRAFFITI_PALETTE[colorIndex] ?? GRAFFITI_PALETTE[0];

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-3"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Shahbagh Protest Wall Art Studio"
        className="flex max-h-[96dvh] w-full max-w-150 flex-col gap-1.5 overflow-y-auto rounded-3xl border-4 border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2 sm:p-3.5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Studio Header + Effort Bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold leading-tight sm:text-lg">
                Shahbagh Wall Art Studio
              </h2>
              <span className="rounded-full border-2 border-outline bg-amber-300 px-2 py-0.5 font-mono text-[10px] font-bold">
                {strokes.length}/{MAX_GRAFFITI_STROKES} · {stamps.length}/{MAX_GRAFFITI_STAMPS}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="shrink-0 font-bangla text-[11px] font-extrabold text-slate-800">
                শিল্পকর্ম: {effortPct}%
              </span>
              <div className="relative h-3 max-w-44 flex-1 overflow-hidden rounded-full border-2 border-outline bg-slate-800">
                <div
                  className={`h-full transition-all duration-150 ${
                    effortPct >= 100 ? 'bg-civic' : 'bg-amber-400'
                  }`}
                  style={{ width: `${effortPct}%` }}
                />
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

        {/* Cheeky Passerby Banter */}
        <div
          className={`flex min-h-8 items-center justify-center rounded-xl border-2 border-outline px-2.5 py-0.5 text-center shadow-[0_2px_0_0_#090d16] transition-colors ${
            posted || effortPct >= 100 ? 'bg-emerald-300' : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline">
            {banter}
          </p>
        </div>

        {/* Compact Top Toolbar: Wall Tint · Brush Mode · Nozzle Size · Palette · Undo/Clear */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border-2 border-outline bg-white/85 px-2 py-1.5">
          {/* Wall Tints */}
          <div className="flex items-center gap-1">
            {BG_TINTS.map((t) => (
              <button
                key={t.idx}
                type="button"
                title={t.labelBn}
                onClick={() => setBgTintIndex(t.idx)}
                className={`h-6 w-6 cursor-pointer rounded-md border-2 border-outline transition-transform ${
                  bgTintIndex === t.idx ? 'scale-110 ring-2 ring-amber-400' : 'opacity-80'
                }`}
                style={{ backgroundColor: t.swatch }}
              />
            ))}
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setMode('spray');
                setActiveStamp(null);
              }}
              className={`cursor-pointer rounded-lg border-2 border-outline px-2 py-0.5 font-bangla text-[10px] font-extrabold ${
                mode === 'spray' && !activeStamp ? 'bg-amber-300' : 'bg-slate-100'
              }`}
            >
              স্প্রে ক্যান
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('marker');
                setActiveStamp(null);
              }}
              className={`cursor-pointer rounded-lg border-2 border-outline px-2 py-0.5 font-bangla text-[10px] font-extrabold ${
                mode === 'marker' && !activeStamp ? 'bg-amber-300' : 'bg-slate-100'
              }`}
            >
              মার্কার
            </button>
          </div>

          {/* Nozzle Sizes */}
          <div className="flex items-center gap-0.5">
            {SIZE_OPTIONS.map((sz) => (
              <button
                key={sz.idx}
                type="button"
                onClick={() => setSizeIndex(sz.idx)}
                className={`h-6 w-6 cursor-pointer rounded-md border-2 border-outline font-mono text-[10px] font-bold ${
                  sizeIndex === sz.idx ? 'bg-outline text-white' : 'bg-slate-100 text-outline'
                }`}
              >
                {sz.label}
              </button>
            ))}
          </div>

          {/* 6 Street-Art Colors */}
          <div className="flex items-center gap-1">
            {GRAFFITI_PALETTE.map((hex, idx) => (
              <button
                key={hex}
                type="button"
                aria-label={`Color ${idx + 1}`}
                onClick={() => {
                  setColorIndex(idx);
                  playCanRattle();
                }}
                className={`h-6 w-6 cursor-pointer rounded-full border-2 border-outline transition-transform ${
                  colorIndex === idx ? 'scale-115 ring-2 ring-sky-400' : ''
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          {/* Undo & Clear */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleUndo}
              aria-label="Undo"
              title="আনডু"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border-2 border-outline bg-slate-100 active:translate-y-px"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear"
              title="মুছুন"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border-2 border-outline bg-rose-100 text-rose-700 active:translate-y-px"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 520x300 Freehand Protest Brick Wall Canvas */}
        <div className="relative mx-auto w-full max-w-135">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            onPointerLeave={handlePointerLeave}
            style={{ touchAction: 'none' }}
            className={`aspect-520/300 w-full rounded-2xl border-4 border-outline bg-[#8b8378] shadow-[0_6px_0_0_#090d16] ${
              activeStamp ? 'cursor-cell' : cursorUi.visible ? 'cursor-none' : 'cursor-crosshair'
            }`}
          />

          {/* Shaking Tilted SVG Spray-Can Cursor */}
          {cursorUi.visible && !activeStamp && !posted && (
            <div
              className="pointer-events-none absolute -translate-x-1/4 -translate-y-1/4"
              style={{ left: `${cursorUi.x}%`, top: `${cursorUi.y}%` }}
            >
              <svg width="28" height="36" viewBox="0 0 28 36" fill="none">
                <rect x="6" y="10" width="16" height="22" rx="3" fill={activeColor} stroke="#090d16" strokeWidth="2.5" />
                <rect x="9" y="5" width="10" height="5" rx="1.5" fill="#e2e8f0" stroke="#090d16" strokeWidth="2" />
                <circle cx="14" cy="3" r="2.2" fill="#090d16" />
              </svg>
            </div>
          )}
        </div>

        {/* Quick Dhaka Art Stamps Drawer */}
        <div className="flex flex-wrap items-center justify-center gap-1">
          {STAMP_CHIPS.map((st) => {
            const active = activeStamp === st.id;
            return (
              <button
                key={st.id}
                type="button"
                disabled={posted || stamps.length >= MAX_GRAFFITI_STAMPS}
                onClick={() => setActiveStamp(active ? null : st.id)}
                className={`cursor-pointer rounded-xl border-2 border-outline px-2 py-0.5 font-bangla text-[10.5px] font-extrabold transition-transform active:translate-y-px disabled:opacity-45 ${
                  active ? 'scale-105 bg-amber-300' : 'bg-white hover:bg-amber-50'
                }`}
              >
                {st.labelBn}
              </button>
            );
          })}
        </div>

        {/* Post to Shahbagh Wall CTA */}
        <button
          type="button"
          disabled={!canPost}
          onClick={handlePost}
          className={`min-h-11 w-full cursor-pointer rounded-2xl border-[3px] border-outline px-4 py-2 font-bangla text-sm font-extrabold shadow-[0_4px_0_0_#090d16] transition-all active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:cursor-not-allowed disabled:opacity-60 ${
            posted
              ? 'bg-emerald-400 text-outline'
              : canPost
                ? 'animate-pulse bg-civic text-outline'
                : 'bg-slate-200 text-slate-600'
          }`}
        >
          {posted
            ? 'শাহবাগের দেয়ালে প্রকাশিত! 🎨'
            : canPost
              ? 'দেয়ালে প্রকাশ করুন! (Post to Shahbagh Wall)'
              : `আরও একটু আঁকুন... (${effortPct}%)`}
        </button>
      </section>
    </div>
  );
}
