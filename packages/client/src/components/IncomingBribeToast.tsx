import { HANDLER_CONFIG } from '@apa-ashche/shared';
import { Check, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

export function IncomingBribeToast() {
  const offer = useGameStore((s) => s.incomingBribeOffer);
  const respondBkashBribe = useGameStore((s) => s.respondBkashBribe);
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    if (!offer) return;
    setNowTs(Date.now());
    const id = window.setInterval(() => setNowTs(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [offer?.offerId]);

  if (!offer) {
    return null;
  }

  const remainingMs = Math.max(0, offer.expiresAt - nowTs);
  const secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const pct = Math.max(
    0,
    Math.min(100, (remainingMs / HANDLER_CONFIG.OFFER_EXPIRES_MS) * 100),
  );

  return (
    <div
      role="alertdialog"
      aria-label="Incoming bKash Transfer"
      className="pointer-events-none fixed inset-x-0 bottom-[104px] z-40 flex justify-center px-3 sm:bottom-24"
    >
      <div className="pointer-events-auto w-full max-w-md overflow-hidden rounded-3xl border-[4px] border-outline bg-pink-50 text-outline shadow-[0_8px_0_0_#090d16]">
        <div className="flex items-center justify-between bg-[#e2136e] px-3.5 py-2 text-white">
          <div className="flex items-center gap-2 font-display text-sm font-bold">
            <Smartphone className="h-4 w-4" />
            <span>📱 INCOMING bKASH TRANSFER — ৳{offer.amountTk}</span>
          </div>
          <span className="rounded-lg border-2 border-outline bg-amber-300 px-1.5 py-0.5 font-mono text-[10px] font-bold text-outline">
            {secondsLeft}s
          </span>
        </div>

        <div className="h-2 w-full bg-slate-800">
          <div
            className="h-full bg-amber-400 transition-[width] duration-100"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="p-3">
          <p className="text-xs font-bold text-slate-800">
            From: <span className="text-[#e2136e]">Anonymous Offshore Account</span>{' '}
            — Accepting adds +৳{offer.amountTk} to your wallet (+
            {HANDLER_CONFIG.BRIBE_PANIC_DELTA}% Return Panic).
          </p>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() => respondBkashBribe(offer.offerId, true)}
              className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-[3px] border-outline bg-civic px-3 py-1.5 font-display text-xs font-bold uppercase text-outline shadow-[0_3px_0_0_#090d16] active:translate-y-[1px]"
            >
              <Check className="h-4 w-4 stroke-[3]" />
              <span>ACCEPT (+৳{offer.amountTk})</span>
            </button>
            <button
              type="button"
              onClick={() => respondBkashBribe(offer.offerId, false)}
              className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-[3px] border-outline bg-rose-500 px-3 py-1.5 font-display text-xs font-bold uppercase text-white shadow-[0_3px_0_0_#090d16] active:translate-y-[1px]"
            >
              <X className="h-4 w-4 stroke-[3]" />
              <span>DECLINE</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
