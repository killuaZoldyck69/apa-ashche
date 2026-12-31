import { SABOTAGE_CONFIG } from '@apa-ashche/shared';
import { Radiation, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskSuccess } from '../../utils/soundboard';

interface Props {
  side: 'left' | 'right';
}

export function RooppurGridTripModal({ side }: Props) {
  const activeSabotage = useGameStore((s) => s.activeSabotage);
  const leftUntil = useGameStore((s) => s.rooppurLeftLatchUntilMs);
  const rightUntil = useGameStore((s) => s.rooppurRightLatchUntilMs);
  const latchRooppurConsole = useGameStore((s) => s.latchRooppurConsole);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const startRef = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 120);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (activeSabotage !== 'rooppur_grid_trip') {
      setActiveModal(null);
    }
  }, [activeSabotage, setActiveModal]);

  const mySideUntil = side === 'left' ? leftUntil : rightUntil;
  const mySideActive = mySideUntil > nowTs;
  const leftPct = Math.max(
    0,
    Math.min(100, ((leftUntil - nowTs) / SABOTAGE_CONFIG.ROOPPUR_LATCH_HOLD_MS) * 100),
  );
  const rightPct = Math.max(
    0,
    Math.min(100, ((rightUntil - nowTs) / SABOTAGE_CONFIG.ROOPPUR_LATCH_HOLD_MS) * 100),
  );
  const leftSec = Math.max(0, Math.ceil((leftUntil - nowTs) / 1000));
  const rightSec = Math.max(0, Math.ceil((rightUntil - nowTs) / 1000));

  useEffect(() => {
    if (!holding || submitted || mySideActive) return;
    startRef.current =
      performance.now() - (progress / 100) * SABOTAGE_CONFIG.ROOPPUR_LATCH_DURATION_MS;

    const tick = (now: number) => {
      const pct = Math.min(
        100,
        ((now - startRef.current) / SABOTAGE_CONFIG.ROOPPUR_LATCH_DURATION_MS) * 100,
      );
      setProgress(pct);
      if (pct >= 100) {
        playTaskSuccess();
        setSubmitted(true);
        setHolding(false);
        latchRooppurConsole(side);
        window.setTimeout(() => setActiveModal(null), 500);
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [holding, submitted, mySideActive, latchRooppurConsole, side, setActiveModal]);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Rooppur Dual-Console Grid Trip"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-cyan-50 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-[3px] border-outline bg-cyan-400 text-outline">
              <Radiation className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold leading-none text-slate-900 sm:text-xl">
                Rooppur {side === 'left' ? 'WEST (L)' : 'EAST (R)'} Console
              </h2>
              <p className="font-bangla text-xs font-bold text-cyan-800">
                রূপপুর ডুয়াল কনসোল — দুজনকে একসাথে ল্যাচ করতে হবে!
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

        {/* Live dual-console latch status bars */}
        <div className="mb-4 grid grid-cols-2 gap-2.5">
          <div className={`rounded-2xl border-[3px] border-outline p-2.5 ${leftPct > 0 ? 'bg-emerald-100' : 'bg-white'}`}>
            <div className="mb-1 flex items-center justify-between font-mono text-[10px] font-bold">
              <span>WEST (L)</span>
              <span>{leftSec > 0 ? `${leftSec}s` : 'OPEN'}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-lg border-2 border-outline bg-slate-800">
              <div
                className="h-full bg-emerald-400 transition-[width] duration-75"
                style={{ width: `${leftPct}%` }}
              />
            </div>
          </div>

          <div className={`rounded-2xl border-[3px] border-outline p-2.5 ${rightPct > 0 ? 'bg-emerald-100' : 'bg-white'}`}>
            <div className="mb-1 flex items-center justify-between font-mono text-[10px] font-bold">
              <span>EAST (R)</span>
              <span>{rightSec > 0 ? `${rightSec}s` : 'OPEN'}</span>
            </div>
            <div className="h-3 overflow-hidden rounded-lg border-2 border-outline bg-slate-800">
              <div
                className="h-full bg-emerald-400 transition-[width] duration-75"
                style={{ width: `${rightPct}%` }}
              />
            </div>
          </div>
        </div>

        <p className="mb-3 rounded-xl border-2 border-cyan-400 bg-cyan-100/80 px-3 py-2 text-center text-xs font-bold text-slate-800">
          Hold to latch this breaker for <strong>8s</strong>. A second alive player
          must latch the opposite console before it expires!
        </p>

        <div className="mb-3 h-6 w-full overflow-hidden rounded-2xl border-[3px] border-outline bg-slate-800">
          <div
            className="h-full bg-cyan-400 transition-[width] duration-75"
            style={{ width: `${mySideActive ? 100 : progress}%` }}
          />
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            if (submitted || mySideActive) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setHolding(true);
          }}
          onPointerUp={() => setHolding(false)}
          onPointerCancel={() => setHolding(false)}
          onLostPointerCapture={() => setHolding(false)}
          disabled={submitted || mySideActive}
          className="min-h-[56px] w-full cursor-pointer touch-none rounded-2xl border-[3px] border-outline bg-cyan-500 px-4 py-3 font-display text-base font-bold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:cursor-not-allowed disabled:bg-emerald-400"
        >
          {mySideActive
            ? `BREAKER LATCHED (${side === 'left' ? leftSec : rightSec}s) ✓`
            : submitted
              ? 'LATCHING... ✓'
              : `HOLD TO ENGAGE BREAKER (${Math.round(progress)}%)`}
        </button>
      </section>
    </div>
  );
}
