import { Trophy, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskSuccess } from '../../utils/soundboard';

const GOALS_NEEDED = 2;
const SWEET_MIN = 32;
const SWEET_MAX = 68;
const KEEPER_HALF_WIDTH = 12;

export function PenaltyKickModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [goals, setGoals] = useState(0);
  const [aim, setAim] = useState(50);
  const [keeper, setKeeper] = useState(50);
  const [banner, setBanner] = useState<string | null>(null);
  const [kicking, setKicking] = useState(false);
  const [done, setDone] = useState(false);

  const aimRef = useRef(50);
  const keeperRef = useRef(50);
  const rafRef = useRef(0);
  const startRef = useRef(performance.now());

  useEffect(() => {
    if (done) return;
    const tick = (now: number) => {
      const t = (now - startRef.current) / 1000;
      const nextAim = 50 + Math.sin(t * 2.8) * 44;
      const nextKeeper = 50 + Math.sin(t * 1.9 + 1.1) * 34;
      aimRef.current = nextAim;
      keeperRef.current = nextKeeper;
      setAim(nextAim);
      setKeeper(nextKeeper);
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafRef.current);
  }, [done]);

  const shoot = useCallback(() => {
    if (kicking || done) return;
    setKicking(true);
    const shotX = aimRef.current;
    const gloveX = keeperRef.current;
    const inGreen = shotX >= SWEET_MIN && shotX <= SWEET_MAX;
    const saved = Math.abs(shotX - gloveX) <= KEEPER_HALF_WIDTH;

    if (inGreen && !saved) {
      const nextGoals = goals + 1;
      setGoals(nextGoals);
      setBanner('গোল!! ⚽');
      playTaskSuccess();
      if (nextGoals >= GOALS_NEEDED) {
        setDone(true);
        completeTask('milon_penalty_kick');
        window.setTimeout(() => setActiveModal(null), 650);
        return;
      }
    } else if (saved) {
      setBanner('গোলকিপার সেভ করেছে! আবার চেষ্টা করুন');
    } else {
      setBanner('বাইরে চলে গেছে! সবুজ জোনে মারুন');
    }

    window.setTimeout(() => {
      setBanner(null);
      setKicking(false);
    }, 650);
  }, [kicking, done, goals, completeTask, setActiveModal]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        shoot();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shoot]);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Penalty Shootout"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-emerald-100 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="h-6 w-6 text-emerald-700" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                Penalty Shootout
              </h2>
              <p className="font-bangla text-xs font-bold text-emerald-900">
                পেনাল্টি কিক • গোল: {goals}/{GOALS_NEEDED}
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

        {/* Cartoon goal frame + patrolling goalkeeper glove */}
        <div className="relative mb-4 h-36 w-full overflow-hidden rounded-2xl border-[3px] border-outline bg-emerald-600 p-3">
          <div className="relative h-full w-full rounded-t-xl border-x-[6px] border-t-[6px] border-white bg-emerald-700/70">
            <div
              className="pointer-events-none absolute inset-y-0 border-x-2 border-dashed border-lime-300/80 bg-lime-400/20"
              style={{ left: `${SWEET_MIN}%`, width: `${SWEET_MAX - SWEET_MIN}%` }}
            />
            <div
              className="absolute top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-outline bg-amber-300 text-xl shadow-[0_3px_0_0_#090d16]"
              style={{ left: `${keeper}%` }}
            >
              🧤
            </div>
            <div
              className="absolute bottom-1 h-6 w-6 -translate-x-1/2 rounded-full border-[2px] border-outline bg-white text-center text-xs leading-5"
              style={{ left: `${aim}%` }}
            >
              ⚽
            </div>
          </div>
          {banner && (
            <div className="absolute inset-0 flex items-center justify-center bg-outline/55">
              <span className="rounded-2xl border-[3px] border-outline bg-yellow-300 px-4 py-1.5 font-bangla text-lg font-extrabold text-outline shadow-[0_4px_0_0_#090d16]">
                {banner}
              </span>
            </div>
          )}
        </div>

        {/* Oscillating aim meter */}
        <div className="relative mb-4 h-7 w-full overflow-hidden rounded-2xl border-[3px] border-outline bg-slate-800">
          <div
            className="absolute inset-y-0 bg-emerald-500"
            style={{ left: `${SWEET_MIN}%`, width: `${SWEET_MAX - SWEET_MIN}%` }}
          />
          <div
            className="absolute inset-y-0 w-2.5 -translate-x-1/2 border-x-2 border-outline bg-white"
            style={{ left: `${aim}%` }}
          />
        </div>

        <button
          type="button"
          onClick={shoot}
          disabled={kicking || done}
          className="min-h-[56px] w-full cursor-pointer rounded-2xl border-[3px] border-outline bg-chada px-4 py-3 font-bangla text-lg font-extrabold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:opacity-60"
        >
          {done ? 'জিতেছেন! ✓' : 'শট নিন! (Space)'}
        </button>
      </section>
    </div>
  );
}
