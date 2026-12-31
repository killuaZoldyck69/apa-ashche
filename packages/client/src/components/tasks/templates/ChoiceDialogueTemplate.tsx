import type { TaskDefinition } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../../store/useGameStore';
import { playTaskError, playTaskSuccess } from '../../../utils/soundboard';
import type { ChoiceDialogueConfig } from './satireTaskConfigs';

export function ChoiceDialogueTemplate({
  def,
  config,
}: {
  def: TaskDefinition;
  config: ChoiceDialogueConfig;
}) {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [step, setStep] = useState(0);
  const [roast, setRoast] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const scenario = config.scenarios[step] ?? config.scenarios[config.scenarios.length - 1];

  const pick = (isCorrect: boolean, roastText?: string) => {
    if (done) return;
    if (isCorrect) {
      setRoast(null);
      const next = step + 1;
      if (next >= config.scenarios.length) {
        setDone(true);
        playTaskSuccess();
        completeTask(def.id);
        window.setTimeout(() => setActiveModal(null), 500);
      } else {
        setStep(next);
      }
    } else {
      playTaskError();
      setRoast(roastText ?? 'Wrong comeback! Try again.');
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
              {def.banglaLabel} • {Math.min(step + (done ? 1 : 0), config.scenarios.length)}/{config.scenarios.length}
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

        <div className="mb-3 rounded-2xl border-[3px] border-outline bg-white p-3.5 shadow-[0_3px_0_0_#090d16]">
          <div className="font-bangla text-[11px] font-extrabold uppercase text-amber-700">
            {config.speaker}
          </div>
          <div className="font-display text-sm font-bold text-outline">
            {done ? 'Argument won! ✓' : scenario.prompt}
          </div>
          <div className="font-bangla mt-1 text-xs font-bold text-slate-600">
            {done ? 'জিতে গেছেন!' : scenario.banglaPrompt}
          </div>
        </div>

        {roast && (
          <div className="mb-3 rounded-xl border-2 border-outline bg-rose-200 px-3 py-1.5 text-center text-xs font-bold text-rose-900">
            {roast}
          </div>
        )}

        <div className="space-y-2">
          {scenario.choices.map((c) => (
            <button
              key={c.label}
              type="button"
              disabled={done}
              onClick={() => pick(c.isCorrect, c.roast)}
              className="min-h-[48px] w-full cursor-pointer rounded-2xl border-[3px] border-outline bg-amber-100 px-3.5 py-2 text-left font-display text-xs font-bold text-outline shadow-[0_3px_0_0_#090d16] hover:bg-yellow-200 active:translate-y-[1px] disabled:opacity-50 sm:text-sm"
            >
              {c.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
