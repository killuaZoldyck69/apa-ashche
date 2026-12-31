import { Flame, X, Zap } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function SabotageMenu() {
  const myRole = useGameStore((s) => s.myRole);
  const teammates = useGameStore((s) => s.teammates);
  const roster = useGameStore((s) => s.roster);
  const activeSabotage = useGameStore((s) => s.activeSabotage);
  const sabotageReadyAt = useGameStore((s) => s.sabotageReadyAt);
  const sabotageGraceUntilMs = useGameStore((s) => s.sabotageGraceUntilMs);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const triggerSabotage = useGameStore((s) => s.triggerSabotage);

  const now = Date.now();
  const waitSec = Math.max(0, Math.ceil((sabotageReadyAt - now) / 1000));
  const graceSec = Math.max(0, Math.ceil((sabotageGraceUntilMs - now) / 1000));
  const disabled = activeSabotage !== '' || waitSec > 0 || graceSec > 0;

  const anyTeammateDown = teammates.some((t) => {
    const p = roster.find((r) => r.sessionId === t.sessionId);
    return !p || p.isDetained || p.isKilled || p.isDisconnected;
  });
  const allTeammatesDown =
    teammates.length > 0 &&
    teammates.every((t) => {
      const p = roster.find((r) => r.sessionId === t.sessionId);
      return !p || p.isDetained || p.isKilled || p.isDisconnected;
    });

  const showBlackout =
    myRole === 'sheikh_hasina' ||
    (myRole === 'chhatra_league' && anyTeammateDown) ||
    (myRole === 'pm_modi' && allTeammatesDown);
  const showArson =
    myRole === 'sheikh_hasina' ||
    myRole === 'chhatra_league' ||
    (myRole === 'pm_modi' && allTeammatesDown);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/60 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Impostor Sabotage Menu"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-red-50 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold leading-none text-red-900">
              Trigger Sabotage
            </h2>
            <p className="font-bangla text-xs font-bold text-red-700">
              {activeSabotage
                ? 'A sabotage is already active!'
                : graceSec > 0
                  ? `Post-sabotage grace: ${graceSec}s`
                  : waitSec > 0
                    ? `Cooldown: ${waitSec}s`
                    : 'Choose a Ward 10 crisis'}
            </p>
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

        <div className="space-y-3">
          {showBlackout && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => triggerSabotage('desco_blackout')}
              className="flex w-full cursor-pointer items-start gap-3 rounded-2xl border-[3px] border-outline bg-yellow-300 p-4 text-left shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Zap className="mt-0.5 h-6 w-6 shrink-0 fill-current text-outline" />
              <div>
                <div className="font-display text-base font-bold">
                  ⚡ DESCO Prepaid Blackout
                </div>
                <div className="text-xs font-bold text-slate-800">
                  Dims Ward 10 vision until restored at Karwan Bazar DESCO Meter.
                  Adds +8% Return Panic.
                </div>
              </div>
            </button>
          )}

          {showArson && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => triggerSabotage('bus_arson')}
              className="flex w-full cursor-pointer items-start gap-3 rounded-2xl border-[3px] border-outline bg-panic p-4 text-left text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Flame className="mt-0.5 h-6 w-6 shrink-0" />
              <div>
                <div className="font-display text-base font-bold">
                  🔥 Bus Stand Cocktail Arson
                </div>
                <div className="text-xs font-bold text-red-100">
                  35s crisis timer — deals +30% Return Panic if not defused at Bus
                  Stand!
                </div>
              </div>
            </button>
          )}

          {!showBlackout && !showArson && (
            <div className="rounded-2xl border-2 border-dashed border-red-300 bg-white p-4 text-center text-xs font-bold text-red-800">
              Sabotage unlocks automatically if higher-ranking Impostor teammates
              are eliminated.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
