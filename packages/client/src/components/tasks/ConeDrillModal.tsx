import { Flag, X } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskSuccess } from '../../utils/soundboard';

const CONES = [
  { num: 1, bn: '১', x: 14, y: 74 },
  { num: 2, bn: '২', x: 32, y: 34 },
  { num: 3, bn: '৩', x: 50, y: 66 },
  { num: 4, bn: '৪', x: 68, y: 30 },
  { num: 5, bn: '৫', x: 86, y: 70 },
] as const;

export function ConeDrillModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [hint, setHint] = useState('ক্রম মেনে ১ → ২ → ৩ → ৪ → ৫ কোণে ট্যাপ করুন');

  const handleConeClick = (num: number) => {
    if (done) return;
    if (num === step + 1) {
      const nextStep = step + 1;
      setStep(nextStep);
      if (nextStep >= CONES.length) {
        setDone(true);
        setHint('মাঠ ম্যাচের জন্য রেডি! ✓');
        playTaskSuccess();
        completeTask('milon_cone_drill');
        window.setTimeout(() => setActiveModal(null), 650);
      } else {
        setHint(`চমৎকার! এবার ${CONES[nextStep].bn} নম্বর কোণে ট্যাপ করুন`);
      }
    } else {
      setHint(`ভুল ক্রম! আগে ${CONES[step].bn} নম্বর কোণে ট্যাপ করুন`);
    }
  };

  const activeCone = CONES[Math.max(0, step - 1)];

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Cone and Chalk Line Prep"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-orange-100 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flag className="h-6 w-6 text-orange-600" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                Cone &amp; Chalk Line Prep
              </h2>
              <p className="font-bangla text-xs font-bold text-orange-900">
                কোণ ড্রিল ও চুন মার্কিং ({step}/{CONES.length})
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

        <div className="relative mb-3 h-48 w-full overflow-hidden rounded-2xl border-[3px] border-outline bg-emerald-600">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {/* Faded chalk guide line */}
            <polyline
              fill="none"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="2.5"
              strokeDasharray="4 3"
              points={CONES.map((c) => `${c.x},${c.y}`).join(' ')}
            />
            {/* Freshly painted crisp white chalk line */}
            {step >= 2 && (
              <polyline
                fill="none"
                stroke="#ffffff"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={CONES.slice(0, step)
                  .map((c) => `${c.x},${c.y}`)
                  .join(' ')}
              />
            )}
          </svg>

          {/* Moving mini chalk cart marker */}
          {step >= 1 && (
            <div
              className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-outline bg-white text-center text-xs leading-5 shadow-[0_2px_0_0_#090d16] transition-all duration-300"
              style={{ left: `${activeCone.x}%`, top: `${activeCone.y - 16}%` }}
            >
              🛒
            </div>
          )}

          {CONES.map((c) => {
            const marked = c.num <= step;
            const isNext = c.num === step + 1 && !done;
            return (
              <button
                key={c.num}
                type="button"
                onClick={() => handleConeClick(c.num)}
                className={`absolute flex h-11 w-11 min-h-[44px] min-w-[44px] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline font-bangla text-lg font-extrabold shadow-[0_3px_0_0_#090d16] transition-transform active:translate-y-[-40%] ${
                  marked
                    ? 'bg-white text-emerald-700'
                    : isNext
                      ? 'animate-bounce bg-orange-400 text-outline'
                      : 'bg-orange-500 text-white'
                }`}
                style={{ left: `${c.x}%`, top: `${c.y}%` }}
              >
                {marked ? '✓' : c.bn}
              </button>
            );
          })}
        </div>

        <p className="rounded-2xl border-[3px] border-outline bg-white px-3 py-2 text-center font-bangla text-sm font-bold text-outline">
          {hint}
        </p>
      </section>
    </div>
  );
}
