import type { TaskDefinition } from '@apa-ashche/shared';
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../../store/useGameStore';
import { playTaskError, playTaskSuccess } from '../../../utils/soundboard';
import type { AuditStampConfig } from './satireTaskConfigs';

export function AuditStampTemplate({
  def,
  config,
}: {
  def: TaskDefinition;
  config: AuditStampConfig;
}) {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [index, setIndex] = useState(0);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [done, setDone] = useState(false);

  const item = config.items[index] ?? config.items[config.items.length - 1];

  const handleDecision = (approve: boolean) => {
    if (done || wrongFlash) return;
    if (approve === item.shouldApprove) {
      const next = index + 1;
      if (next >= config.items.length) {
        setDone(true);
        playTaskSuccess();
        completeTask(def.id);
        window.setTimeout(() => setActiveModal(null), 500);
      } else {
        setIndex(next);
      }
    } else {
      playTaskError();
      setWrongFlash(true);
      window.setTimeout(() => setWrongFlash(false), 450);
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
              {def.banglaLabel} • {Math.min(index + (done ? 1 : 0), config.items.length)}/{config.items.length}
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

        <div
          className={`mb-4 rounded-2xl border-[3px] border-outline p-4 text-center shadow-[0_4px_0_0_#090d16] transition-transform ${
            wrongFlash ? 'translate-x-1 bg-rose-200' : 'bg-white'
          }`}
        >
          <div className="mb-2 text-5xl select-none">{done ? '✅' : item.emoji}</div>
          <div className="font-display text-base font-bold">
            {done ? 'AUDIT COMPLETE!' : item.title}
          </div>
          <div className="font-bangla mt-0.5 text-sm font-bold text-slate-700">
            {done ? 'সব ফাইল যাচাই সম্পন্ন!' : item.banglaTitle}
          </div>
          {!done && (
            <div className="mt-2 rounded-xl border-2 border-outline/20 bg-amber-50 px-3 py-1.5 text-xs font-bold text-slate-800">
              {wrongFlash ? 'ভুল সিদ্ধান্ত! আরেকবার দেখে স্ট্যাম্প দিন!' : item.detail}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={done}
            onClick={() => handleDecision(true)}
            className="flex min-h-[52px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-[3px] border-outline bg-civic px-3 py-2 font-display text-sm font-bold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:opacity-50"
          >
            <Check className="h-5 w-5 stroke-[3]" />
            <span>{item.approveLabel}</span>
          </button>
          <button
            type="button"
            disabled={done}
            onClick={() => handleDecision(false)}
            className="flex min-h-[52px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-[3px] border-outline bg-panic px-3 py-2 font-display text-sm font-bold text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:opacity-50"
          >
            <X className="h-5 w-5 stroke-[3]" />
            <span>{item.rejectLabel}</span>
          </button>
        </div>
      </section>
    </div>
  );
}
