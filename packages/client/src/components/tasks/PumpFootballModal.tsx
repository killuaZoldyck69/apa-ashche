import { Gauge, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskSuccess } from '../../utils/soundboard';

const BALLS_NEEDED = 2;
const TARGET_MIN = 9;
const TARGET_MAX = 11;
const OVER_PSI = 13;

export function PumpFootballModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [ballsDone, setBallsDone] = useState(0);
  const [psi, setPsi] = useState(3);
  const [holding, setHolding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!holding || done) return;
    const id = window.setInterval(() => {
      setPsi((prev) => {
        const next = Number((prev + 0.45).toFixed(2));
        if (next > OVER_PSI) {
          setHolding(false);
          setNotice('ফুঁউউস! বেশি বাতাস হয়ে গেছে (৪ PSI)');
          return 4;
        }
        return next;
      });
    }, 65);
    return () => window.clearInterval(id);
  }, [holding, done]);

  const lockBall = () => {
    if (done) return;
    if (psi >= TARGET_MIN && psi <= TARGET_MAX) {
      const nextDone = ballsDone + 1;
      setBallsDone(nextDone);
      playTaskSuccess();
      if (nextDone >= BALLS_NEEDED) {
        setDone(true);
        setNotice('সব ম্যাচ বল রেডি! ✓');
        completeTask('milon_pump_football');
        window.setTimeout(() => setActiveModal(null), 550);
      } else {
        setNotice('পারফেক্ট! পরের বলটি পাম্প করুন');
        setPsi(3);
      }
    } else if (psi < TARGET_MIN) {
      setNotice('আরেকটু পাম্প দিন! সবুজ জোনে (৯–১১ PSI) আনুন');
    } else {
      setNotice('বেশি চাপ! ৪ PSI-এ নামানো হলো');
      setPsi(4);
    }
  };

  const pct = Math.min(100, (psi / 15) * 100);
  const ballScale = 0.72 + (psi / 15) * 0.46;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Inflate Match Footballs"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-sky-100 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Gauge className="h-6 w-6 text-sky-700" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                Inflate Match Footballs
              </h2>
              <p className="font-bangla text-xs font-bold text-sky-900">
                বল পাম্প করা • সম্পন্ন: {ballsDone}/{BALLS_NEEDED}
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

        <div className="mb-3 flex flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-white py-5">
          <div
            className="text-6xl transition-transform duration-100 select-none"
            style={{ transform: `scale(${ballScale})` }}
          >
            ⚽
          </div>
          <span className="mt-2 font-mono text-lg font-bold text-slate-900">
            {psi.toFixed(1)} PSI
          </span>
          {notice && (
            <span className="mt-1 rounded-xl border-2 border-outline bg-amber-200 px-3 py-0.5 font-bangla text-xs font-bold text-outline">
              {notice}
            </span>
          )}
        </div>

        {/* 0..15 PSI gauge with 9..11 green target band */}
        <div className="relative mb-4 h-7 w-full overflow-hidden rounded-2xl border-[3px] border-outline bg-slate-800">
          <div
            className="absolute inset-y-0 bg-emerald-400/80"
            style={{
              left: `${(TARGET_MIN / 15) * 100}%`,
              width: `${((TARGET_MAX - TARGET_MIN) / 15) * 100}%`,
            }}
          />
          <div
            className={`absolute inset-y-0 left-0 transition-[width] duration-75 ${
              psi >= TARGET_MIN && psi <= TARGET_MAX
                ? 'bg-emerald-500/85'
                : psi > TARGET_MAX
                  ? 'bg-rose-500/85'
                  : 'bg-sky-400/85'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              setHolding(true);
            }}
            onPointerUp={() => setHolding(false)}
            onPointerCancel={() => setHolding(false)}
            onLostPointerCapture={() => setHolding(false)}
            onClick={() => {
              if (!done) {
                setPsi((prev) => {
                  const next = Number((prev + 0.7).toFixed(2));
                  if (next > OVER_PSI) {
                    setNotice('ফুঁউউস! বেশি বাতাস হয়ে গেছে (৪ PSI)');
                    return 4;
                  }
                  return next;
                });
              }
            }}
            disabled={done}
            className="min-h-[52px] cursor-pointer touch-none rounded-2xl border-[3px] border-outline bg-sky-400 px-3 py-2 font-bangla text-base font-extrabold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]"
          >
            পাম্প দিন
          </button>
          <button
            type="button"
            onClick={lockBall}
            disabled={done}
            className="min-h-[52px] cursor-pointer rounded-2xl border-[3px] border-outline bg-emerald-400 px-3 py-2 font-bangla text-base font-extrabold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]"
          >
            লক করুন
          </button>
        </div>
      </section>
    </div>
  );
}
