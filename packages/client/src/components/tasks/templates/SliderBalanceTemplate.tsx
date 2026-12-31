import type { TaskDefinition } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../../../store/useGameStore';
import { playTaskSuccess } from '../../../utils/soundboard';
import type { SliderBalanceConfig } from './satireTaskConfigs';

export function SliderBalanceTemplate({
  def,
  config,
}: {
  def: TaskDefinition;
  config: SliderBalanceConfig;
}) {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [values, setValues] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const s of config.sliders) {
      init[s.id] = s.initial;
    }
    return init;
  });
  const [holdMs, setHoldMs] = useState(0);
  const [done, setDone] = useState(false);

  const allInZone = config.sliders.every((s) => {
    const v = values[s.id] ?? s.initial;
    return v >= s.targetMin && v <= s.targetMax;
  });

  useEffect(() => {
    if (!allInZone || done) {
      setHoldMs(0);
      return;
    }
    const start = performance.now();
    const id = window.setInterval(() => {
      const elapsed = performance.now() - start;
      setHoldMs(Math.min(config.holdMs, elapsed));
      if (elapsed >= config.holdMs) {
        window.clearInterval(id);
        setDone(true);
        playTaskSuccess();
        completeTask(def.id);
        window.setTimeout(() => setActiveModal(null), 500);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [allInZone, done, config.holdMs, completeTask, def.id, setActiveModal]);

  const holdPct = Math.min(100, (holdMs / config.holdMs) * 100);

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
              {def.banglaLabel} • সবগুলো সবুজ জোনে ১.২ সেকেন্ড রাখুন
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

        <div className="mb-4 space-y-3 rounded-2xl border-[3px] border-outline bg-white p-3.5">
          {config.sliders.map((s) => {
            const v = values[s.id] ?? s.initial;
            const inGreen = v >= s.targetMin && v <= s.targetMax;
            const leftPct = ((s.targetMin - s.min) / (s.max - s.min)) * 100;
            const widthPct = ((s.targetMax - s.targetMin) / (s.max - s.min)) * 100;
            return (
              <div key={s.id}>
                <div className="mb-1 flex items-center justify-between text-xs font-bold">
                  <span>
                    {s.label} <span className="font-bangla text-slate-500">({s.banglaLabel})</span>
                  </span>
                  <span
                    className={`rounded-md border border-outline px-1.5 py-0.5 font-mono text-[10px] ${
                      inGreen ? 'bg-civic text-outline' : 'bg-amber-100 text-slate-800'
                    }`}
                  >
                    {v}{s.unit} {inGreen ? '✓' : `(${s.targetMin}–${s.targetMax})`}
                  </span>
                </div>
                <div className="relative h-7 rounded-xl border-2 border-outline bg-slate-800 px-1">
                  <div
                    className="pointer-events-none absolute inset-y-0 rounded-md bg-emerald-400/70"
                    style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  />
                  <input
                    type="range"
                    min={s.min}
                    max={s.max}
                    value={v}
                    disabled={done}
                    aria-label={s.label}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [s.id]: Number(e.target.value),
                      }))
                    }
                    className="relative z-10 h-full w-full cursor-pointer accent-white"
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mb-2 flex items-center justify-between font-mono text-[11px] font-bold">
          <span>{done ? 'BALANCED! ✓' : allInZone ? 'HOLDING STEADY...' : 'ALIGN ALL SLIDERS'}</span>
          <span>{Math.round(holdPct)}%</span>
        </div>
        <div className="h-5 w-full overflow-hidden rounded-xl border-[3px] border-outline bg-slate-800">
          <div
            className={`h-full transition-[width] duration-75 ${done || allInZone ? 'bg-civic' : 'bg-amber-400'}`}
            style={{ width: `${done ? 100 : holdPct}%` }}
          />
        </div>
      </section>
    </div>
  );
}
