import type { TaskDefinition } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../../store/useGameStore';
import { playTaskError, playTaskSuccess } from '../../../utils/soundboard';
import type { TimingLockConfig } from './satireTaskConfigs';

export function TimingLockTemplate({
  def,
  config,
}: {
  def: TaskDefinition;
  config: TimingLockConfig;
}) {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [pos, setPos] = useState(50);
  const [locks, setLocks] = useState(0);
  const [banner, setBanner] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const posRef = useRef(50);
  const rafRef = useRef(0);
  const startRef = useRef(performance.now());

  useEffect(() => {
    if (done) return;
    const tick = (now: number) => {
      const t = (now - startRef.current) / 1000;
      const next = 50 + Math.sin(t * config.speed) * 44;
      posRef.current = next;
      setPos(next);
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [done, config.speed]);

  const strike = useCallback(() => {
    if (done) return;
    const cur = posRef.current;
    if (cur >= config.targetMin && cur <= config.targetMax) {
      const next = locks + 1;
      setLocks(next);
      playTaskSuccess();
      if (next >= config.locksNeeded) {
        setDone(true);
        setBanner('LOCKED! ✓');
        completeTask(def.id);
        window.setTimeout(() => setActiveModal(null), 500);
        return;
      }
      setBanner(`HIT! (${next}/${config.locksNeeded})`);
    } else {
      playTaskError();
      setBanner('MISS! সবুজ জোনে চাপুন');
    }
    window.setTimeout(() => setBanner(null), 400);
  }, [done, locks, config.targetMin, config.targetMax, config.locksNeeded, completeTask, def.id, setActiveModal]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        strike();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [strike]);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={def.label}
        className={`max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline ${config.themeBg} p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
              {def.label}
            </h2>
            <p className="font-bangla text-xs font-bold text-slate-700">
              {def.banglaLabel} • {locks}/{config.locksNeeded}
            </p>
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

        <div className="relative mb-4 h-16 w-full overflow-hidden rounded-2xl border-[3px] border-outline bg-slate-900">
          <div
            className="absolute inset-y-0 border-x-2 border-dashed border-lime-200 bg-emerald-500/75"
            style={{
              left: `${config.targetMin}%`,
              width: `${config.targetMax - config.targetMin}%`,
            }}
          />
          <div
            className="absolute top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-outline bg-yellow-300 text-xl shadow-[0_3px_0_0_#090d16]"
            style={{ left: `${pos}%` }}
          >
            {config.markerEmoji}
          </div>
        </div>

        {banner && (
          <div className="mb-3 rounded-xl border-2 border-outline bg-amber-200 py-1 text-center font-bangla text-xs font-extrabold text-outline">
            {banner}
          </div>
        )}

        <button
          type="button"
          onClick={strike}
          disabled={done}
          className="min-h-[54px] w-full cursor-pointer rounded-2xl border-[3px] border-outline bg-chada px-4 py-3 font-display text-base font-bold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:opacity-50"
        >
          {done ? 'COMPLETED! ✓' : `${config.actionLabel} / ${config.banglaAction} (Space)`}
        </button>
      </section>
    </div>
  );
}
