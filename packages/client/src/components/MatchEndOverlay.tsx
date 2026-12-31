import {
  ROLE_METADATA,
  type FactionId,
  type WinReason,
} from '@apa-ashche/shared';
import { Clock, RotateCcw, Trophy } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { BeanAvatarSvg } from './BeanAvatarSvg';

const FACTION_BANNER: Record<
  FactionId,
  { title: string; bangla: string; bg: string; text: string }
> = {
  coalition: {
    title: 'CITIZEN COALITION VICTORY',
    bangla: 'নাগরিক জোটের বিজয়!',
    bg: '#22c55e',
    text: '#090d16',
  },
  underground: {
    title: 'RETURN PANIC TAKEOVER',
    bangla: 'আপা আসছে! প্যানিক ১০০%!',
    bg: '#ef4444',
    text: '#ffffff',
  },
  syndicate: {
    title: 'SYNDICATE CHADA VICTORY',
    bangla: 'চাঁদাবাজ সিন্ডিকেট জিতল!',
    bg: '#f59e0b',
    text: '#090d16',
  },
};

const WIN_REASON_LABELS: Record<WinReason, string> = {
  civic_stability: 'Civic Stability reached 100% through Ward 10 tasks.',
  impostors_detained: 'All Underground Impostors were detained or fled the ward.',
  impostor_parity: 'Underground Impostors reached parity with active Coalition members.',
  return_panic: 'Return Panic surged to 100% across Dhaka Ward 10.',
  muscle_wealth: 'Stand-Baji Muscle hit their secret Taka wealth target.',
};

export function MatchEndOverlay() {
  const phase = useGameStore((s) => s.phase);
  const matchResult = useGameStore((s) => s.matchResult);
  const preset = useGameStore((s) => s.matchSettings.preset);
  const isHost = useGameStore((s) => s.isHost);
  const playAgain = useGameStore((s) => s.playAgain);

  if (phase !== 'ended' || !matchResult) {
    return null;
  }

  const banner = FACTION_BANNER[matchResult.winnerFaction];
  const activePreset = (matchResult.preset ?? preset ?? 'standard').toUpperCase();
  const topEarner = matchResult.players.reduce(
    (best, cur) => (cur.walletTk > best.walletTk ? cur : best),
    matchResult.players[0],
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Match Ended"
      className="pointer-events-auto fixed inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto bg-[radial-gradient(circle_at_50%_28%,_rgba(30,41,59,0.97)_0%,_rgba(9,13,22,0.99)_75%)] p-5 sm:p-8 select-none"
    >
      {/* Top Victory Banner */}
      <div className="flex w-full max-w-4xl flex-col items-center text-center">
        <span className="mb-2 inline-flex items-center rounded-full border-2 border-outline bg-slate-800 px-3 py-0.5 font-mono text-[11px] font-bold tracking-widest text-amber-200 uppercase shadow-[0_2px_0_0_#090d16]">
          MODE: {activePreset}
        </span>
        <div
          className="inline-flex items-center gap-3 rounded-3xl border-4 border-outline px-7 py-3 shadow-[0_6px_0_0_#090d16]"
          style={{ backgroundColor: banner.bg, color: banner.text }}
        >
          <Trophy className="h-7 w-7 shrink-0" />
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight uppercase sm:text-4xl">
              {banner.title}
            </h1>
            <p className="font-bangla text-lg font-bold leading-tight">
              {banner.bangla}
            </p>
          </div>
        </div>
        <p className="mt-3 font-display text-sm font-bold text-amber-100 sm:text-base">
          {WIN_REASON_LABELS[matchResult.winReason]}
        </p>
      </div>

      {/* Center Spotlight Roster: Name + Role badge cleanly 16px BELOW feet */}
      <div className="my-6 flex w-full max-w-5xl flex-wrap items-end justify-center gap-6">
        {matchResult.players.map((p) => {
          const roleMeta = ROLE_METADATA[p.role];
          return (
            <div key={p.sessionId} className="flex flex-col items-center">
              <BeanAvatarSvg
                color={p.color}
                hat={p.hat}
                size={92}
                dimmed={p.isDetained || Boolean(p.isKilled)}
              />
              {/* 16px gap cleanly below avatar feet */}
              <div className="mt-4 flex flex-col items-center gap-1 text-center">
                <span className="font-display text-sm font-bold text-white">
                  {p.name}
                  {p.isKilled ? ' (KILLED)' : p.isDetained ? ' (OUT)' : ''}
                </span>
                <span
                  className="rounded-xl border-2 border-outline px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-outline shadow-[0_2px_0_0_#090d16]"
                  style={{ backgroundColor: roleMeta.color }}
                >
                  {roleMeta.title}
                </span>
                <span className="font-mono text-[11px] font-bold text-amber-200">
                  ৳{Math.round(p.walletTk)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Match Awards Strip */}
      <div className="mb-3 flex w-full max-w-4xl flex-wrap items-center justify-center gap-2 rounded-2xl border-[3px] border-outline bg-slate-800/95 px-4 py-2 text-center font-display text-xs font-bold text-amber-100 shadow-[0_4px_0_0_#090d16] sm:text-sm">
        <span>
          💰 Richest Hustler:{' '}
          <span className="text-amber-300">
            {topEarner ? topEarner.name : '—'}
          </span>{' '}
          (৳{topEarner ? Math.round(topEarner.walletTk) : 0})
        </span>
        <span className="hidden text-slate-500 sm:inline">&bull;</span>
        <span>
          ⚖️ Final Inflation:{' '}
          <span className="font-mono text-emerald-300">
            {matchResult.stats.inflation.toFixed(2)}x
          </span>
        </span>
      </div>

      {/* Bottom Summary Card + Host Play Again */}
      <div className="flex w-full max-w-4xl flex-col items-stretch justify-between gap-4 sm:flex-row sm:items-end">
        <div className="grid flex-1 grid-cols-2 gap-2.5 rounded-3xl border-[3px] border-outline bg-amber-50 p-4 text-outline shadow-[0_6px_0_0_#090d16] sm:grid-cols-4">
          <div className="rounded-2xl border-2 border-outline bg-civic/20 px-3 py-2 text-center">
            <div className="font-mono text-lg font-bold">
              {Math.round(matchResult.stats.civicStability)}%
            </div>
            <div className="text-[10px] font-extrabold uppercase text-slate-700">
              Civic Stability
            </div>
          </div>
          <div className="rounded-2xl border-2 border-outline bg-panic/20 px-3 py-2 text-center">
            <div className="font-mono text-lg font-bold">
              {Math.round(matchResult.stats.returnPanic)}%
            </div>
            <div className="text-[10px] font-extrabold uppercase text-slate-700">
              Return Panic
            </div>
          </div>
          <div className="rounded-2xl border-2 border-outline bg-chada/25 px-3 py-2 text-center">
            <div className="font-mono text-lg font-bold">
              {matchResult.stats.inflation.toFixed(2)}x
            </div>
            <div className="text-[10px] font-extrabold uppercase text-slate-700">
              Bazaar Inflation
            </div>
          </div>
          <div className="rounded-2xl border-2 border-outline bg-slate-200 px-3 py-2 text-center">
            <div className="truncate font-mono text-sm font-bold">
              {topEarner ? topEarner.name : '—'}
            </div>
            <div className="text-[10px] font-extrabold uppercase text-slate-700">
              Top Taka (৳{topEarner ? Math.round(topEarner.walletTk) : 0})
            </div>
          </div>
        </div>

        <div className="flex shrink-0 justify-end">
          {isHost ? (
            <button
              type="button"
              onClick={playAgain}
              className="flex min-h-[54px] cursor-pointer items-center gap-2 rounded-2xl border-[3px] border-outline bg-civic px-6 py-3 font-display text-base font-bold tracking-wide text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16]"
            >
              <RotateCcw className="h-5 w-5" />
              <span>PLAY AGAIN (LOBBY)</span>
            </button>
          ) : (
            <div className="flex min-h-[54px] items-center gap-2 rounded-2xl border-[3px] border-outline bg-amber-50 px-5 py-3 font-display text-sm font-bold text-outline shadow-[0_4px_0_0_#090d16]">
              <Clock className="h-4 w-4 text-amber-700" />
              <span>Waiting for Host...</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
