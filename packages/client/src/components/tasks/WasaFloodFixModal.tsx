import { Droplets, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskSuccess } from '../../utils/soundboard';

const HOLD_DURATION_MS = 2500;

export function WasaFloodFixModal() {
  const activeSabotage = useGameStore((s) => s.activeSabotage);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const resolveSabotage = useGameStore((s) => s.resolveSabotage);

  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [done, setDone] = useState(false);
  const startRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    if (activeSabotage !== 'wasa_flood' && !done) {
      setActiveModal(null);
    }
  }, [activeSabotage, done, setActiveModal]);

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
        resolveSabotage('wasa_flood');
        window.setTimeout(() => setActiveModal(null), 400);
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [holding, done, resolveSabotage, setActiveModal]);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Drain WASA Urban Flood"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-sky-100 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-[3px] border-outline bg-sky-500 text-white">
              <Droplets className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-none text-sky-950">
                WASA Flood Relief Valve
              </h2>
              <p className="font-bangla text-xs font-bold text-sky-800">
                ওয়াসার ড্রেন ভালভ খুলুন — জলাবদ্ধতা দূর করুন!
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

        <p className="mb-3 rounded-xl border-2 border-sky-400 bg-white/80 px-3 py-2 text-center text-xs font-bold text-slate-700">
          Waterlogging slows low-lying Dhaka zones (0.78×) and floods all Storm Vents.
          Hold to crank the main sluice valve open!
        </p>

        <div className="mb-4 h-7 w-full overflow-hidden rounded-2xl border-[3px] border-outline bg-slate-800">
          <div
            className="h-full bg-sky-400 transition-[width] duration-75"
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
          className="min-h-[56px] w-full cursor-pointer touch-none rounded-2xl border-[3px] border-outline bg-sky-500 px-4 py-3 font-display text-base font-bold text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:bg-emerald-500"
        >
          {done
            ? 'FLOOD DRAINED! ✓'
            : `HOLD TO TURN RELIEF VALVE (${Math.round(progress)}%)`}
        </button>
      </section>
    </div>
  );
}
