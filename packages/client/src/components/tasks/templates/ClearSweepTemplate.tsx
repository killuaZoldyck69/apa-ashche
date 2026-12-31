import type { TaskDefinition } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../../store/useGameStore';
import { playTaskSuccess } from '../../../utils/soundboard';
import type { ClearSweepConfig } from './satireTaskConfigs';

export function ClearSweepTemplate({
  def,
  config,
}: {
  def: TaskDefinition;
  config: ClearSweepConfig;
}) {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [cleared, setCleared] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  const total = config.props.length;
  const pct = Math.round((cleared.length / total) * 100);

  const clearItem = (id: string) => {
    if (done || cleared.includes(id)) return;
    const next = [...cleared, id];
    setCleared(next);
    if (next.length >= total) {
      setDone(true);
      playTaskSuccess();
      completeTask(def.id);
      window.setTimeout(() => setActiveModal(null), 500);
    }
  };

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
              {def.banglaLabel} • {cleared.length}/{total}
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

        <div className="mb-2 flex items-center justify-between font-mono text-[11px] font-bold">
          <span>{config.gaugeLabel}</span>
          <span>{pct}%</span>
        </div>
        <div className="mb-3 h-4 w-full overflow-hidden rounded-xl border-[3px] border-outline bg-slate-800">
          <div className="h-full bg-civic transition-all duration-150" style={{ width: `${pct}%` }} />
        </div>

        <div className={`relative h-52 w-full overflow-hidden rounded-2xl border-[3px] border-outline ${config.sceneBg}`}>
          {config.props.map((p) => {
            const isGone = cleared.includes(p.id);
            if (isGone) return null;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => clearItem(p.id)}
                className="absolute flex min-h-[54px] min-w-[54px] -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-amber-50 px-2 py-1 text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:scale-105 active:scale-95"
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
              >
                <span className="text-2xl leading-none">{p.emoji}</span>
                <span className="font-bangla text-[10px] font-extrabold leading-tight">
                  {p.label}
                </span>
              </button>
            );
          })}
          {done && (
            <div className="absolute inset-0 flex items-center justify-center bg-outline/50">
              <span className="rounded-2xl border-[3px] border-outline bg-civic px-4 py-2 font-display text-lg font-bold text-outline shadow-[0_4px_0_0_#090d16]">
                ALL CLEAR! ✓
              </span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
