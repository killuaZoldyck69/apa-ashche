import { MessageSquareWarning, X } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskSuccess } from '../../utils/soundboard';

const CLUES = [
  { id: 'c1', code: '৭০২', text: 'রাত ১১টায় তুরাগ ঘাট' },
  { id: 'c2', code: '৪১৯', text: 'মাজারের পূর্ব গেট' },
  { id: 'c3', code: '৮৮৫', text: 'টংয়ের পাশে লাল লাইট' },
] as const;

export function TongiInformantModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [verified, setVerified] = useState(0);
  const [done, setDone] = useState(false);

  const verifyNext = (idx: number) => {
    if (done || idx !== verified) return;
    const next = verified + 1;
    setVerified(next);
    if (next >= CLUES.length) {
      setDone(true);
      playTaskSuccess();
      completeTask('tongi_informant_tip');
      window.setTimeout(() => setActiveModal(null), 550);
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
        aria-label="Gather Street Intel"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-rose-100 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquareWarning className="h-6 w-6 text-rose-700" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                Gather Street Intel
              </h2>
              <p className="font-bangla text-xs font-bold text-rose-900">
                বস্তির গোপন তথ্য ({verified}/{CLUES.length})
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

        <div className="mb-3 space-y-2.5">
          {CLUES.map((c, idx) => {
            const isDone = idx < verified;
            const isActive = idx === verified && !done;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => verifyNext(idx)}
                disabled={!isActive}
                className={`flex min-h-[54px] w-full cursor-pointer items-center justify-between rounded-2xl border-[3px] border-outline px-4 py-2 text-left shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:cursor-default ${
                  isDone
                    ? 'bg-emerald-300 text-outline'
                    : isActive
                      ? 'bg-white text-outline hover:bg-rose-50'
                      : 'bg-slate-200 text-slate-600 opacity-75'
                }`}
              >
                <span className="font-bangla text-sm font-bold">{c.text}</span>
                <span className="rounded-xl border-2 border-outline bg-amber-300 px-2.5 py-0.5 font-mono text-xs font-bold">
                  {isDone ? 'OK ✓' : `#${c.code}`}
                </span>
              </button>
            );
          })}
        </div>

        <p className="rounded-2xl border-[3px] border-outline bg-white px-3 py-2 text-center font-bangla text-sm font-bold text-outline">
          {done
            ? 'গোপন তথ্য নোটবুকে সংরক্ষিত! ✓'
            : 'ক্রম মেনে ৩টি গোপন সংকেত মিলিয়ে নিন'}
        </p>
      </section>
    </div>
  );
}
