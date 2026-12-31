import type { TaskDefinition } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../../store/useGameStore';
import { playTaskError, playTaskSuccess } from '../../../utils/soundboard';
import type { ToggleGridConfig } from './satireTaskConfigs';

export function ToggleGridTemplate({
  def,
  config,
}: {
  def: TaskDefinition;
  config: ToggleGridConfig;
}) {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [selected, setSelected] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const [stamps, setStamps] = useState(0);
  const [activePopup, setActivePopup] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const finish = () => {
    if (done) return;
    setDone(true);
    playTaskSuccess();
    completeTask(def.id);
    window.setTimeout(() => setActiveModal(null), 500);
  };

  const targetCount = (config.tiles ?? []).filter((t) => t.isTarget).length;

  const handleTileClick = (tile: NonNullable<ToggleGridConfig['tiles']>[number]) => {
    if (done) return;
    if (config.mode === 'match_targets') {
      if (selected.includes(tile.id)) return;
      if (!tile.isTarget) {
        playTaskError();
        return;
      }
      const next = [...selected, tile.id];
      setSelected(next);
      if (next.length >= targetCount) {
        finish();
      }
    } else if (config.mode === 'ordered_steps') {
      if (tile.order === step + 1) {
        const nextStep = step + 1;
        setStep(nextStep);
        setSelected((prev) => [...prev, tile.id]);
        if (nextStep >= (config.tiles?.length ?? 0)) {
          finish();
        }
      } else {
        playTaskError();
      }
    }
  };

  const handlePopupStamp = () => {
    if (done || activePopup) return;
    const next = stamps + 1;
    setStamps(next);
    if (next >= 3) {
      finish();
      return;
    }
    const popups = config.popups ?? ['⚠️ সার্ভার ডাউন!'];
    setActivePopup(popups[(next - 1) % popups.length]);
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
              {def.banglaLabel}{' '}
              {config.mode === 'match_targets'
                ? `• ${selected.length}/${targetCount}`
                : config.mode === 'ordered_steps'
                  ? `• Step ${step}/${config.tiles?.length ?? 0}`
                  : `• ${stamps}/3`}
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

        {config.mode === 'popup_stamp' ? (
          <div className="relative flex flex-col items-center gap-3 rounded-2xl border-[3px] border-outline bg-white p-5">
            <div className="font-mono text-sm font-bold text-slate-700">
              {done ? 'GD FILED! ✓' : `Progress: ${stamps} / 3 Stamps`}
            </div>
            <button
              type="button"
              disabled={done || activePopup !== null}
              onClick={handlePopupStamp}
              className="min-h-[56px] w-full cursor-pointer rounded-2xl border-[3px] border-outline bg-civic px-4 py-3 font-display text-base font-bold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:opacity-50"
            >
              {done ? 'DONE! ✓' : config.stampLabel ?? 'STAMP GD'}
            </button>
            {activePopup && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl border-[3px] border-outline bg-yellow-200/95 p-4 text-center">
                <div className="font-bangla text-base font-extrabold text-red-900">
                  {activePopup}
                </div>
                <button
                  type="button"
                  onClick={() => setActivePopup(null)}
                  className="min-h-[44px] cursor-pointer rounded-xl border-[3px] border-outline bg-panic px-4 py-1.5 font-display text-xs font-bold uppercase text-white shadow-[0_3px_0_0_#090d16]"
                >
                  DISMISS POPUP
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {(config.tiles ?? []).map((tile) => {
              const isDone = selected.includes(tile.id);
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={isDone || done}
                  onClick={() => handleTileClick(tile)}
                  className={`flex min-h-[68px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline p-2 text-center shadow-[0_3px_0_0_#090d16] active:translate-y-[1px] ${
                    isDone ? 'bg-civic text-outline' : 'bg-white text-outline hover:bg-amber-50'
                  }`}
                >
                  <span className="text-xl">{isDone ? '✓' : tile.emoji}</span>
                  <span className="font-display text-xs font-bold leading-tight">
                    {config.mode === 'ordered_steps' && tile.order
                      ? `${tile.order}. ${tile.label}`
                      : tile.label}
                  </span>
                  <span className="font-bangla text-[10px] font-semibold text-slate-600">
                    {tile.banglaLabel}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
