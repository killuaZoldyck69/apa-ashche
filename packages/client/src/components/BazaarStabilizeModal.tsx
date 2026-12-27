import { BAZAAR_EVENTS } from '@apa-ashche/shared';
import { ShoppingBag, Truck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { playTaskSuccess } from '../utils/soundboard';

const HOLD_DURATION_MS = 2000;

export function BazaarStabilizeModal() {
  const activeBazaarEvent = useGameStore((s) => s.activeBazaarEvent);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const stabilizeBazaar = useGameStore((s) => s.stabilizeBazaar);

  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
  const startRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!holding || done || activeBazaarEvent === '') return;
    startRef.current = performance.now() - (progress / 100) * HOLD_DURATION_MS;

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - startRef.current) / HOLD_DURATION_MS) * 100);
      setProgress(pct);
      if (pct >= 100) {
        playTaskSuccess();
        setDone(true);
        setHolding(false);
        stabilizeBazaar();
        window.setTimeout(() => setActiveModal(null), 400);
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [holding, done, activeBazaarEvent, stabilizeBazaar, setActiveModal]);

  if (activeBazaarEvent === '') {
    return null;
  }

  const meta = BAZAAR_EVENTS[activeBazaarEvent];
  const isPositive = activeBazaarEvent === 'tcb_subsidy_drop';

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={meta.label}
        className={`max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5 ${
          isPositive ? 'bg-emerald-100' : 'bg-amber-100'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isPositive ? (
              <Truck className="h-6 w-6 text-emerald-700" />
            ) : (
              <ShoppingBag className="h-6 w-6 text-amber-700" />
            )}
            <div>
              <h2 className="font-display text-lg font-bold leading-none sm:text-xl">
                {meta.label}
              </h2>
              <p className="font-bangla text-xs font-bold text-slate-700">
                {meta.banglaLabel}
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

        <div className="mb-3 flex flex-wrap gap-2 text-[11px] font-bold">
          <span className="rounded-lg border-2 border-outline bg-white px-2 py-0.5 font-mono">
            Inflation {meta.stabilizeInflationDelta.toFixed(2)}x
          </span>
          {meta.stabilizePanicDelta !== 0 && (
            <span className="rounded-lg border-2 border-outline bg-white px-2 py-0.5 font-mono">
              Panic {meta.stabilizePanicDelta}%
            </span>
          )}
          <span className="rounded-lg border-2 border-outline bg-chada px-2 py-0.5 font-mono">
            +৳{meta.rewardTk}
          </span>
        </div>

        <div className="mb-3 h-7 w-full overflow-hidden rounded-2xl border-[3px] border-outline bg-slate-800">
          <div
            className={`h-full transition-[width] duration-75 ${
              isPositive ? 'bg-civic' : 'bg-chada'
            }`}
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
          className={`min-h-[56px] w-full cursor-pointer touch-none rounded-2xl border-[3px] border-outline px-4 py-3 font-display text-sm font-bold shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] sm:text-base ${
            isPositive ? 'bg-civic text-outline' : 'bg-chada text-outline'
          }`}
        >
          {done
            ? 'STABILIZED! ✓'
            : `HOLD TO ${meta.actionLabel} (${Math.round(progress)}%)`}
        </button>
      </section>
    </div>
  );
}
