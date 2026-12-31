import { PM_MODI_CONFIG } from '@apa-ashche/shared';
import { Flame, Send, Smartphone, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { BeanAvatarSvg } from './BeanAvatarSvg';

export function BkashBribeModal() {
  const phase = useGameStore((s) => s.phase);
  const myRole = useGameStore((s) => s.myRole);
  const mySessionId = useGameStore((s) => s.mySessionId);
  const roster = useGameStore((s) => s.roster);
  const teammates = useGameStore((s) => s.teammates);
  const modiFunds = useGameStore((s) => s.modiFunds);
  const fastTrackUsesLeft = useGameStore((s) => s.fastTrackUsesLeft);
  const bribeReadyAt = useGameStore((s) => s.bribeReadyAt);
  const pendingBribeTargetId = useGameStore((s) => s.pendingBribeTargetId);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const sendBkashBribe = useGameStore((s) => s.sendBkashBribe);

  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  if (phase !== 'street' || myRole !== 'pm_modi') {
    return null;
  }

  const teammateIds = new Set(teammates.map((t) => t.sessionId));
  const waitSec = Math.max(0, Math.ceil((bribeReadyAt - nowTs) / 1000));
  const isBusy = waitSec > 0 || pendingBribeTargetId !== null;
  const targets = roster.filter(
    (p) =>
      p.sessionId !== mySessionId &&
      !p.isDetained &&
      !p.isKilled &&
      !p.isDisconnected,
  );

  const allTeammatesDown =
    teammates.length > 0 &&
    teammates.every((t) => {
      const p = roster.find((r) => r.sessionId === t.sessionId);
      return !p || p.isDetained || p.isKilled || p.isDisconnected;
    });

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-3 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Backchannel Wire Phone"
        className="cctv-scroll max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border-[4px] border-outline bg-slate-900 p-3 text-white shadow-[0_8px_0_0_#090d16] sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border-[3px] border-outline bg-[#e2136e] px-3.5 py-2.5 shadow-[0_3px_0_0_#090d16]">
          <div className="flex items-center gap-2">
            <Smartphone className="h-6 w-6 shrink-0 text-white" />
            <div>
              <h2 className="font-display text-lg font-bold leading-none text-white">
                Backchannel Wire
              </h2>
              <p className="font-bangla text-[11px] font-bold text-pink-100">
                দিল্লির বিশেষ দূত ফান্ড ট্রান্সফার
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close backchannel phone"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-slate-900 text-white shadow-[0_3px_0_0_#090d16] active:translate-y-[1px]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[3px] border-outline bg-pink-50 px-3.5 py-2 text-outline">
          <div>
            <div className="text-[10px] font-extrabold uppercase text-pink-800">
              Backchannel Fund
            </div>
            <div className="font-mono text-lg font-bold leading-none">
              ৳{Math.round(modiFunds).toLocaleString()}
            </div>
          </div>
          <div className="flex items-center gap-2 text-right font-mono text-[11px] font-bold">
            <span className="rounded-lg border-2 border-outline bg-red-100 px-2 py-1 text-red-900">
              BOOST: {fastTrackUsesLeft}/{PM_MODI_CONFIG.FAST_TRACK_MAX_USES}
            </span>
            {pendingBribeTargetId !== null ? (
              <span className="rounded-lg border-2 border-outline bg-amber-300 px-2 py-1 text-outline">
                PENDING...
              </span>
            ) : waitSec > 0 ? (
              <span className="rounded-lg border-2 border-outline bg-slate-200 px-2 py-1 text-slate-700">
                CD: {waitSec}s
              </span>
            ) : (
              <span className="rounded-lg border-2 border-outline bg-civic px-2 py-1 text-outline">
                READY
              </span>
            )}
          </div>
        </div>

        {allTeammatesDown && (
          <button
            type="button"
            onClick={() => setActiveModal('sabotage_menu')}
            className="mb-3 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-[3px] border-outline bg-panic px-3 py-2 font-display text-xs font-bold uppercase text-white shadow-[0_3px_0_0_#090d16] active:translate-y-[1px]"
          >
            <Flame className="h-4 w-4" />
            <span>Open Crisis Sabotage Menu (All 4 Unlocked)</span>
          </button>
        )}

        {targets.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-600 bg-slate-800 p-4 text-center text-xs font-bold text-slate-300">
            No active targets available right now.
          </div>
        ) : (
          <div className="space-y-2">
            {targets.map((p) => {
              const isTeammate = teammateIds.has(p.sessionId);
              const canAfford = isTeammate
                ? fastTrackUsesLeft > 0 &&
                  modiFunds >= PM_MODI_CONFIG.FAST_TRACK_COST_TK
                : modiFunds >= PM_MODI_CONFIG.BRIBE_AMOUNT_TK;
              const disabled = isBusy || !canAfford;

              return (
                <div
                  key={p.sessionId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[3px] border-outline bg-slate-800 p-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BeanAvatarSvg color={p.color} hat={p.hat} size={46} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-display text-sm font-bold text-white">
                          {p.name}
                        </span>
                        {isTeammate && (
                          <span className="rounded border border-outline bg-red-500 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                            ALLY
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] font-bold text-amber-300">
                        ৳{Math.round(p.walletTk)}
                      </span>
                    </div>
                  </div>

                  {isTeammate ? (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        sendBkashBribe(p.sessionId);
                        setActiveModal(null);
                      }}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border-[3px] border-outline bg-red-600 px-3 py-1.5 font-display text-[11px] font-bold uppercase text-white shadow-[0_3px_0_0_#090d16] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Zap className="h-4 w-4 shrink-0" />
                      <span>
                        FAST-TRACK ALLY (৳{PM_MODI_CONFIG.FAST_TRACK_COST_TK})
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        sendBkashBribe(p.sessionId);
                        setActiveModal(null);
                      }}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border-[3px] border-outline bg-[#e2136e] px-3 py-1.5 font-display text-[11px] font-bold uppercase text-white shadow-[0_3px_0_0_#090d16] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Send className="h-4 w-4 shrink-0" />
                      <span>
                        BILATERAL GRANT (৳{PM_MODI_CONFIG.BRIBE_AMOUNT_TK})
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
