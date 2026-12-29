import { Flame, X } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskSuccess } from '../../utils/soundboard';

const CANDLES = ['ক', 'খ', 'গ'] as const;

export function TongiMazarCandleModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [lit, setLit] = useState<boolean[]>([false, false, false]);
  const [done, setDone] = useState(false);

  const lightCandle = (idx: number) => {
    if (done || lit[idx]) return;
    const next = [...lit];
    next[idx] = true;
    setLit(next);
    if (next.every(Boolean)) {
      setDone(true);
      playTaskSuccess();
      completeTask('tongi_mazar_candle');
      window.setTimeout(() => setActiveModal(null), 550);
    }
  };

  const count = lit.filter(Boolean).length;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Light Mazar Lamps"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-emerald-100 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="h-6 w-6 text-amber-600" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                Light Mazar Lamps
              </h2>
              <p className="font-bangla text-xs font-bold text-emerald-900">
                মাজারে মোমবাতি জ্বালানো ({count}/{CANDLES.length})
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

        <div className="mb-3 grid grid-cols-3 gap-3 rounded-2xl border-[3px] border-outline bg-emerald-900/15 p-4">
          {CANDLES.map((lbl, idx) => {
            const isLit = lit[idx];
            return (
              <button
                key={lbl}
                type="button"
                onClick={() => lightCandle(idx)}
                disabled={isLit || done}
                className={`flex min-h-[96px] cursor-pointer flex-col items-center justify-end gap-1 rounded-2xl border-[3px] border-outline p-3 shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] ${
                  isLit ? 'bg-amber-200' : 'bg-white hover:bg-amber-50'
                }`}
              >
                <span className={`text-2xl ${isLit ? 'animate-pulse' : 'opacity-25'}`}>
                  🕯️
                </span>
                <span className="font-bangla text-xs font-extrabold text-outline">
                  {isLit ? 'প্রজ্বলিত ✓' : `মোম ${lbl}`}
                </span>
              </button>
            );
          })}
        </div>

        <p className="rounded-2xl border-[3px] border-outline bg-white px-3 py-2 text-center font-bangla text-sm font-bold text-outline">
          {done
            ? 'মাজার প্রাঙ্গণ আলোকিত! ✓'
            : 'তিনটি মোমবাতিতে ট্যাপ করে আলো জ্বালান'}
        </p>
      </section>
    </div>
  );
}
