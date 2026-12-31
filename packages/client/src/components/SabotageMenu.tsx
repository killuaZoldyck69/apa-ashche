import {
  SABOTAGE_DEFINITIONS,
  getZoneMeta,
  type SabotageKind,
} from '@apa-ashche/shared';
import { Droplets, Flame, Radiation, X, Zap } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function SabotageMenu() {
  const myRole = useGameStore((s) => s.myRole);
  const teammates = useGameStore((s) => s.teammates);
  const roster = useGameStore((s) => s.roster);
  const activeSabotage = useGameStore((s) => s.activeSabotage);
  const sabotageReadyAt = useGameStore((s) => s.sabotageReadyAt);
  const sabotageGraceUntilMs = useGameStore((s) => s.sabotageGraceUntilMs);
  const matchSettings = useGameStore((s) => s.matchSettings);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const triggerSabotage = useGameStore((s) => s.triggerSabotage);

  const now = Date.now();
  const waitSec = Math.max(0, Math.ceil((sabotageReadyAt - now) / 1000));
  const graceSec = Math.max(0, Math.ceil((sabotageGraceUntilMs - now) / 1000));
  const disabled = activeSabotage !== '' || waitSec > 0 || graceSec > 0;

  const hasinaTeammate = teammates.find((t) => t.name.toLowerCase().includes('hasina'));
  const hasinaDown =
    myRole === 'chhatra_league' &&
    teammates.length > 0 &&
    teammates.some((t) => {
      if (hasinaTeammate && t.sessionId !== hasinaTeammate.sessionId) return false;
      const p = roster.find((r) => r.sessionId === t.sessionId);
      return !p || p.isDetained || p.isKilled || p.isDisconnected;
    });
  const allTeammatesDown =
    teammates.length > 0 &&
    teammates.every((t) => {
      const p = roster.find((r) => r.sessionId === t.sessionId);
      return !p || p.isDetained || p.isKilled || p.isDisconnected;
    });

  const canGridSabotage =
    myRole === 'sheikh_hasina' ||
    (myRole === 'chhatra_league' && hasinaDown) ||
    (myRole === 'pm_modi' && allTeammatesDown);
  const canStreetSabotage =
    myRole === 'sheikh_hasina' ||
    myRole === 'chhatra_league' ||
    (myRole === 'pm_modi' && allTeammatesDown);

  const isTurbo = matchSettings.preset === 'turbo';
  const cards: Array<{
    kind: SabotageKind;
    allowed: boolean;
    bg: string;
    text: string;
    sub: string;
    desc: string;
    icon: React.ReactNode;
  }> = [
    {
      kind: 'desco_blackout',
      allowed: canGridSabotage,
      bg: 'bg-yellow-300',
      text: 'text-outline',
      sub: 'text-slate-800',
      desc: 'Adds +8% Panic, sets Grid 0%, halts MRT-6, kicks CCTV/Radar. Fix at DESCO HQ Master Breaker.',
      icon: <Zap className="mt-0.5 h-6 w-6 shrink-0 fill-current text-outline" />,
    },
    {
      kind: 'bus_arson',
      allowed: canStreetSabotage,
      bg: 'bg-panic',
      text: 'text-white',
      sub: 'text-red-100',
      desc: `${Math.round((isTurbo ? SABOTAGE_DEFINITIONS.bus_arson.turboDurationMs : SABOTAGE_DEFINITIONS.bus_arson.durationMs) / 1000)}s timer — deals +30% Panic on expiry & deploys Army Patrol.`,
      icon: <Flame className="mt-0.5 h-6 w-6 shrink-0" />,
    },
    {
      kind: 'rooppur_grid_trip',
      allowed: canGridSabotage,
      bg: 'bg-cyan-400',
      text: 'text-outline',
      sub: 'text-cyan-950',
      desc: `${Math.round((isTurbo ? SABOTAGE_DEFINITIONS.rooppur_grid_trip.turboDurationMs : SABOTAGE_DEFINITIONS.rooppur_grid_trip.durationMs) / 1000)}s dual-console crisis! 2 players must latch both Rooppur consoles (+35% Panic & 0% Grid on expiry).`,
      icon: <Radiation className="mt-0.5 h-6 w-6 shrink-0 text-outline" />,
    },
    {
      kind: 'wasa_flood',
      allowed: canStreetSabotage,
      bg: 'bg-sky-500',
      text: 'text-white',
      sub: 'text-sky-100',
      desc: 'Adds +5% Panic, slows low-lying zones (0.78×), creates wet footprints & floods ALL Storm Vents until drained at WASA HQ!',
      icon: <Droplets className="mt-0.5 h-6 w-6 shrink-0" />,
    },
  ];

  const visibleCards = cards.filter((c) => c.allowed);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/60 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Impostor Sabotage Menu"
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border-[4px] border-outline bg-red-50 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold leading-none text-red-900">
              Trigger Sabotage
            </h2>
            <p className="font-bangla text-xs font-bold text-red-700">
              {activeSabotage
                ? 'একটি স্যাবোটাজ ইতিমধ্যে চলছে!'
                : graceSec > 0
                  ? `Post-sabotage grace: ${graceSec}s`
                  : waitSec > 0
                    ? `Cooldown: ${waitSec}s`
                    : 'Choose a Ward 10 / Mega-Dhaka crisis'}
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

        <div className="space-y-2.5">
          {visibleCards.map((c) => {
            const def = SABOTAGE_DEFINITIONS[c.kind];
            const fixZone = getZoneMeta(def.fixZoneId);
            return (
              <button
                key={c.kind}
                type="button"
                disabled={disabled}
                onClick={() => triggerSabotage(c.kind)}
                className={`flex w-full cursor-pointer items-start gap-3 rounded-2xl border-[3px] border-outline ${c.bg} ${c.text} p-3.5 text-left shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-55`}
              >
                {c.icon}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span className="font-display text-base font-bold leading-tight">
                      {def.label}
                    </span>
                    <span className="rounded-md border border-outline bg-white/85 px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-outline uppercase">
                      Fix: {fixZone.label.split(' & ')[0]}
                    </span>
                  </div>
                  <div className={`font-bangla text-xs font-bold ${c.sub}`}>
                    {def.banglaLabel}
                  </div>
                  <div className={`mt-1 text-[11px] font-bold leading-snug ${c.sub}`}>
                    {c.desc}
                  </div>
                </div>
              </button>
            );
          })}

          {visibleCards.length === 0 && (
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
