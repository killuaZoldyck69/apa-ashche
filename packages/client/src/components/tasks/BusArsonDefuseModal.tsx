import { Flame, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskSuccess } from '../../utils/soundboard';

const HOLD_DURATION_MS = 2500;

export function BusArsonDefuseModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const resolveSabotage = useGameStore((s) => s.resolveSabotage);

  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
  const startRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!holding || done) return;
    startRef.current = performance.now() - (progress / 100) * HOLD_DURATION_MS;

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - startRef.current) / HOLD_DURATION_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        playTaskSuccess();
        setDone(true);
        setHolding(false);
        resolveSabotage('bus_arson');
        window.setTimeout(() => setActiveModal(null), 400);
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [holding, done, resolveSabotage, setActiveModal]);

  const fireScale = Math.max(0.08, 1 - progress / 100);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Extinguish Bus Cocktail"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-red-100 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-6 w-6 text-panic" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none text-red-900">
                Bus Arson Emergency
              </h2>
              <p className="font-bangla text-xs font-bold text-red-800">
                ককটেল আগুন নিভান!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {/* Animated Petrol Fire + Foam Extinguisher Scene */}
        <div className="relative mb-3 flex h-36 items-end justify-center overflow-hidden rounded-2xl border-[3px] border-outline bg-gradient-to-b from-slate-900 via-slate-800 to-stone-900">
          <svg viewBox="0 0 320 140" className="block h-full w-full" aria-hidden="true">
            {/* Warm radial glow fading with progress */}
            <ellipse
              cx="160"
              cy="104"
              rx={120 * fireScale}
              ry={58 * fireScale}
              fill="#ff7a18"
              fillOpacity={done ? 0 : 0.34 * fireScale}
            />
            {/* Dark petrol slick */}
            <ellipse cx="160" cy="116" rx="92" ry="18" fill="#121318" />
            <ellipse cx="160" cy="116" rx="84" ry="14" fill="none" stroke={done ? '#475569' : '#f97316'} strokeWidth="2.5" strokeOpacity={done ? 0.45 : 0.7 * fireScale} />

            {/* Multi-layered shrinking flames */}
            {!done && (
              <g
                transform={`translate(160, 114) scale(${fireScale.toFixed(3)}) translate(-160, -114)`}
              >
                <path
                  d="M 106 114 Q 98 62 132 36 Q 146 66 160 18 Q 178 58 194 34 Q 222 66 214 114 Z"
                  fill="#b91c1c"
                />
                <path
                  d="M 120 114 Q 118 72 142 50 Q 156 76 164 38 Q 182 68 200 114 Z"
                  fill="#f97316"
                />
                <path
                  d="M 138 114 Q 142 84 160 66 Q 176 86 182 114 Z"
                  fill="#fef08a"
                />
              </g>
            )}

            {/* White foam spray particles while holding */}
            {holding && !done && (
              <g className="animate-pulse">
                <path
                  d="M 28 76 L 154 96 L 146 118 L 24 88 Z"
                  fill="#f8fafc"
                  fillOpacity="0.65"
                />
                <circle cx="118" cy="96" r="10" fill="#ffffff" fillOpacity="0.9" />
                <circle cx="142" cy="106" r="14" fill="#e2e8f0" fillOpacity="0.88" />
                <circle cx="164" cy="110" r="11" fill="#ffffff" fillOpacity="0.82" />
                <circle cx="92" cy="88" r="7" fill="#f1f5f9" fillOpacity="0.85" />
              </g>
            )}

            {/* Extinguished steam puffs */}
            {done && (
              <g className="animate-pulse">
                <circle cx="142" cy="82" r="22" fill="#e2e8f0" fillOpacity="0.55" />
                <circle cx="176" cy="70" r="26" fill="#f1f5f9" fillOpacity="0.48" />
                <circle cx="158" cy="54" r="20" fill="#cbd5e1" fillOpacity="0.4" />
              </g>
            )}
          </svg>
        </div>

        <div className="mb-4 h-7 w-full overflow-hidden rounded-2xl border-[3px] border-outline bg-slate-800">
          <div
            className="h-full bg-blue-500 transition-[width] duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setHolding(true);
          }}
          onPointerUp={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
          onLostPointerCapture={() => setHolding(false)}
          disabled={done}
          className="min-h-[56px] w-full cursor-pointer touch-none rounded-2xl border-[3px] border-outline bg-panic px-4 py-3 font-display text-base font-bold text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]"
        >
          {done
            ? 'EXTINGUISHED! ✓'
            : `HOLD TO EXTINGUISH BUS COCKTAIL (${Math.round(progress)}%)`}
        </button>
      </section>
    </div>
  );
}
