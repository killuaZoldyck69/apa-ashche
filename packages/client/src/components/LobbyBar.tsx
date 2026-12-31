import { ROOM_CONSTANTS } from '@apa-ashche/shared';
import { Clock, Play, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function LobbyBar() {
  const phase = useGameStore((s) => s.phase);
  const isHost = useGameStore((s) => s.isHost);
  const playerCount = useGameStore((s) => s.playerCount);
  const preset = useGameStore((s) => s.matchSettings.preset);
  const startMatch = useGameStore((s) => s.startMatch);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  if (phase !== 'lobby') {
    return null;
  }

  const canStart = playerCount >= ROOM_CONSTANTS.MIN_PLAYERS;

  const rulesButton = (
    <button
      type="button"
      onClick={() => setActiveModal('match_settings')}
      className="flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-2xl border-[3px] border-outline bg-slate-700 px-3.5 py-2 font-display text-sm font-bold tracking-wide text-white shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-110 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16] sm:min-h-[52px] sm:px-4 sm:text-base"
    >
      <SlidersHorizontal className="h-4 w-4 sm:h-5 sm:w-5" />
      <span>{preset === 'standard' ? 'RULES' : `RULES · ${preset.toUpperCase()}`}</span>
    </button>
  );

  const wardrobeButton = (
    <button
      type="button"
      onClick={() => setActiveModal('wardrobe')}
      className="flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-2xl border-[3px] border-outline bg-chada px-4 py-2 font-display text-sm font-bold tracking-wide text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16] sm:min-h-[52px] sm:text-base"
    >
      <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
      <span>WARDROBE</span>
    </button>
  );

  if (!isHost) {
    return (
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
        {rulesButton}
        {wardrobeButton}
        <div className="flex min-h-[48px] items-center gap-2 rounded-2xl border-[3px] border-outline bg-amber-50/95 px-4 py-2 font-display text-xs font-bold text-outline shadow-[0_4px_0_0_#090d16] sm:text-sm">
          <Clock className="h-4 w-4 text-amber-700" />
          <span>
            Waiting for Host... ({playerCount}/{ROOM_CONSTANTS.MAX_PLAYERS})
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-1.5">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {rulesButton}
        {wardrobeButton}
        <button
          type="button"
          onClick={startMatch}
          disabled={!canStart}
          title={
            canStart
              ? 'Start match now'
              : `Need at least ${ROOM_CONSTANTS.MIN_PLAYERS} players to start`
          }
          className={
            canStart
              ? 'flex min-h-[48px] cursor-pointer items-center gap-2 rounded-2xl border-[3px] border-outline bg-civic px-5 py-2 font-display text-base font-bold tracking-wide text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16] sm:min-h-[52px] sm:px-7 sm:text-lg'
              : 'flex min-h-[48px] cursor-not-allowed items-center gap-2 rounded-2xl border-[3px] border-outline bg-slate-300 px-5 py-2 font-display text-base font-bold tracking-wide text-slate-600 opacity-80 shadow-[0_4px_0_0_#090d16] sm:min-h-[52px] sm:px-7 sm:text-lg'
          }
        >
          <Play className="h-5 w-5 fill-current" />
          <span>START MATCH</span>
        </button>
      </div>
      {!canStart && (
        <span className="rounded-lg border-2 border-outline bg-amber-50/95 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 shadow-[0_2px_0_0_#090d16]">
          Need at least {ROOM_CONSTANTS.MIN_PLAYERS} players to start
        </span>
      )}
    </div>
  );
}
