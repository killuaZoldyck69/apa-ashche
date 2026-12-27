import { Flame, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskSuccess } from '../../utils/soundboard';

const HOLD_DURATION_MS = 2500;

export function TcbOilModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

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
        completeTask('deliver_tcb_oil');
        window.setTimeout(() => setActiveModal(null), 450);
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [holding, done, completeTask, setActiveModal]);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Inspect LPG and Load TCB Oil"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-orange-100 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-6 w-6 text-orange-600" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                LPG Cage &amp; TCB Oil
              </h2>
              <p className="font-bangla text-xs font-bold text-orange-900">
                সিলিন্ডার চেক ও তেল লোড করুন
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

        <div className="mb-4 h-7 w-full overflow-hidden rounded-2xl border-[3px] border-outline bg-slate-800">
          <div
            className="h-full bg-civic transition-[width] duration-75"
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
          className="min-h-[56px] w-full cursor-pointer touch-none rounded-2xl border-[3px] border-outline bg-chada px-4 py-3 font-display text-base font-bold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]"
        >
          {done
            ? 'INSPECTED & LOADED! ✓'
            : `HOLD TO INSPECT LPG & LOAD TCB OIL (${Math.round(progress)}%)`}
        </button>
      </section>
    </div>
  );
}
