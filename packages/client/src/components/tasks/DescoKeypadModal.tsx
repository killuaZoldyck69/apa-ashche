import { Delete, X, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  playKeypadBeep,
  playTaskError,
  playTaskSuccess,
} from '../../utils/soundboard';

export function DescoKeypadModal({ mode = 'task' }: { mode?: 'task' | 'blackout' }) {
  const activeTaskToken = useGameStore((s) => s.activeTaskToken);
  const activeSabotageToken = useGameStore((s) => s.activeSabotageToken);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);
  const resolveSabotage = useGameStore((s) => s.resolveSabotage);

  const isBlackout = mode === 'blackout';
  const fallbackToken = useMemo(
    () => String(Math.floor(100000 + Math.random() * 900000)),
    [],
  );
  const targetToken = isBlackout
    ? activeSabotageToken ?? fallbackToken
    : activeTaskToken ?? fallbackToken;

  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [success, setSuccess] = useState(false);

  const submitToken = (value: string) => {
    if (success) return;
    if (value === targetToken) {
      playTaskSuccess();
      setSuccess(true);
      setError(false);
      if (isBlackout) {
        resolveSabotage('desco_blackout', value);
      } else {
        completeTask('desco_recharge', value);
      }
      window.setTimeout(() => setActiveModal(null), 500);
    } else {
      playTaskError();
      setError(true);
      setInput('');
    }
  };

  const pressDigit = (d: string) => {
    if (success || input.length >= 6) return;
    playKeypadBeep();
    setError(false);
    setInput((prev) => prev + d);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        setInput((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter') {
        submitToken(input);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="DESCO Prepaid Keypad"
        className="max-h-[92dvh] w-full max-w-sm overflow-y-auto rounded-3xl border-[4px] border-outline bg-yellow-400 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="h-6 w-6 fill-current" />
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                {isBlackout ? 'DESCO Master Breaker' : 'DESCO Prepaid Meter'}
              </h2>
              <p className="font-bangla text-xs font-bold">
                {isBlackout ? 'ডেসকো মেইন ব্রেকার রিসেট' : 'ডেসকো প্রিপেইড মিটার'}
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

        {isBlackout && (
          <div className="mb-3 animate-pulse rounded-xl border-[3px] border-outline bg-panic px-3 py-1.5 text-center text-xs font-extrabold uppercase text-white">
            ⚡ Emergency Blackout Restore
          </div>
        )}

        {/* Taped Sticky Note */}
        <div className="mb-3 -rotate-1 rounded-xl border-[3px] border-outline bg-amber-100 px-4 py-2 text-center shadow-[0_3px_0_0_#090d16]">
          <div className="text-[10px] font-extrabold uppercase text-slate-600">
            Token Code
          </div>
          <div className="font-mono text-2xl font-bold tracking-[0.25em] text-outline">
            {targetToken.split('').join(' ')}
          </div>
        </div>

        {/* LCD Display */}
        <div
          className={`mb-3 flex min-h-[52px] items-center justify-center rounded-2xl border-[3px] border-outline px-4 font-mono text-2xl font-bold tracking-[0.25em] ${
            success
              ? 'bg-emerald-950 text-emerald-300'
              : error
                ? 'bg-red-950 text-red-300'
                : 'bg-slate-900 text-lime-300'
          }`}
        >
          {success
            ? 'POWER ON!'
            : error
              ? 'BAD CODE'
              : input.padEnd(6, '_').split('').join(' ')}
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => pressDigit(digit)}
              className="min-h-[44px] cursor-pointer rounded-xl border-[3px] border-outline bg-amber-50 font-mono text-lg font-bold text-outline shadow-[0_3px_0_0_#090d16] active:translate-y-[2px] sm:min-h-[48px]"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              playKeypadBeep();
              setError(false);
              setInput('');
            }}
            className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-slate-300 font-mono text-xs font-bold text-outline shadow-[0_3px_0_0_#090d16] active:translate-y-[2px] sm:min-h-[48px]"
          >
            <Delete className="mr-1 h-4 w-4" />
            CLR
          </button>
          <button
            type="button"
            onClick={() => pressDigit('0')}
            className="min-h-[44px] cursor-pointer rounded-xl border-[3px] border-outline bg-amber-50 font-mono text-lg font-bold text-outline shadow-[0_3px_0_0_#090d16] active:translate-y-[2px] sm:min-h-[48px]"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => submitToken(input)}
            className="min-h-[44px] cursor-pointer rounded-xl border-[3px] border-outline bg-civic font-mono text-xs font-bold text-outline shadow-[0_3px_0_0_#090d16] active:translate-y-[2px] sm:min-h-[48px]"
          >
            ENTER
          </button>
        </div>
      </section>
    </div>
  );
}
