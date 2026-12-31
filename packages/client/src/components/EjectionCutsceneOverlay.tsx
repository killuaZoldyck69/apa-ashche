import { AlertTriangle } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { BeanAvatarSvg } from './BeanAvatarSvg';

export function EjectionCutsceneOverlay() {
  const phase = useGameStore((s) => s.phase);
  const ejectionResult = useGameStore((s) => s.ejectionResult);
  const roster = useGameStore((s) => s.roster);

  if (phase !== 'ejection' || !ejectionResult) {
    return null;
  }

  const getPlayer = (sid: string) => roster.find((p) => p.sessionId === sid);
  const tallyEntries = Object.entries(ejectionResult.tally);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="OSD Transfer Ejection Cutscene"
      className="pointer-events-auto fixed inset-0 z-40 flex flex-col items-center justify-between overflow-y-auto bg-[radial-gradient(circle_at_50%_35%,_#1e293b_0%,_#090d16_78%)] p-6 text-white select-none"
    >
      {/* Top Night Siren Accent Bars */}
      <div className="flex w-full max-w-3xl items-center justify-center gap-3">
        <div className="h-3 flex-1 animate-pulse rounded-full border-2 border-outline bg-red-500" />
        <span className="font-mono text-xs font-bold tracking-widest uppercase text-amber-200">
          DHAKA NIGHT DISPATCH
        </span>
        <div className="h-3 flex-1 animate-pulse rounded-full border-2 border-outline bg-blue-500" />
      </div>

      {/* Center Patrol Jeep + Headline */}
      <div className="my-6 flex flex-col items-center text-center">
        {ejectionResult.outcome === 'detained' ? (
          <>
            {/* Chunky 2D Olive-Green Patrol Jeep / Police Van SVG */}
            <div className="relative mb-5">
              <svg
                width="340"
                height="168"
                viewBox="0 0 340 168"
                aria-hidden="true"
              >
                {/* Ground shadow */}
                <ellipse
                  cx="170"
                  cy="148"
                  rx="145"
                  ry="14"
                  fill="#000000"
                  fillOpacity="0.45"
                />
                {/* Streetlight glow behind van */}
                <circle cx="80" cy="40" r="36" fill="#fde68a" fillOpacity="0.16" />
                <circle cx="260" cy="36" r="42" fill="#fde68a" fillOpacity="0.12" />
                {/* Siren bar */}
                <rect
                  x="130"
                  y="24"
                  width="36"
                  height="16"
                  rx="5"
                  fill="#ef4444"
                  stroke="#090d16"
                  strokeWidth="4"
                />
                <rect
                  x="166"
                  y="24"
                  width="36"
                  height="16"
                  rx="5"
                  fill="#3b82f6"
                  stroke="#090d16"
                  strokeWidth="4"
                />
                {/* Van body */}
                <rect
                  x="34"
                  y="38"
                  width="272"
                  height="90"
                  rx="20"
                  fill="#4d5d43"
                  stroke="#090d16"
                  strokeWidth="6"
                />
                {/* Lower stripe */}
                <rect
                  x="38"
                  y="98"
                  width="264"
                  height="16"
                  fill="#36412f"
                />
                {/* Window showing detained player bean */}
                <rect
                  x="76"
                  y="52"
                  width="96"
                  height="48"
                  rx="10"
                  fill="#0f172a"
                  stroke="#090d16"
                  strokeWidth="4"
                />
                {/* Front windshield */}
                <rect
                  x="212"
                  y="52"
                  width="74"
                  height="44"
                  rx="10"
                  fill="#7dd3fc"
                  stroke="#090d16"
                  strokeWidth="4"
                />
                {/* Headlight */}
                <rect
                  x="294"
                  y="94"
                  width="16"
                  height="18"
                  rx="4"
                  fill="#fef08a"
                  stroke="#090d16"
                  strokeWidth="3"
                />
                {/* Wheels */}
                <circle
                  cx="96"
                  cy="132"
                  r="22"
                  fill="#1e293b"
                  stroke="#090d16"
                  strokeWidth="6"
                />
                <circle cx="96" cy="132" r="8" fill="#94a3b8" />
                <circle
                  cx="244"
                  cy="132"
                  r="22"
                  fill="#1e293b"
                  stroke="#090d16"
                  strokeWidth="6"
                />
                <circle cx="244" cy="132" r="8" fill="#94a3b8" />
              </svg>

              {/* Bean inside the van window */}
              <div className="pointer-events-none absolute top-[54px] left-[98px]">
                <BeanAvatarSvg
                  color={ejectionResult.targetColor ?? '#3b82f6'}
                  hat={ejectionResult.targetHat}
                  size={48}
                />
              </div>

              {/* Red OSD TRANSFER rubber stamp */}
              <div className="pointer-events-none absolute right-6 bottom-8 -rotate-12 rounded-xl border-4 border-red-600 bg-red-100/95 px-3 py-1 font-mono text-sm font-extrabold text-red-700 shadow-lg">
                OSD TRANSFER
              </div>
            </div>

            <h1
              className={`font-display text-3xl font-bold tracking-tight sm:text-4xl ${
                ejectionResult.wasImpostor ? 'text-civic' : 'text-rose-400'
              }`}
              style={{ textShadow: '0 4px 0 #090d16' }}
            >
              {ejectionResult.targetName}{' '}
              {ejectionResult.wasImpostor
                ? 'was an Underground Impostor.'
                : 'was NOT an Underground Impostor.'}
            </h1>
            <p className="mt-2 font-mono text-sm font-bold text-amber-200">
              {ejectionResult.remainingImpostors} Underground Impostor
              {ejectionResult.remainingImpostors === 1 ? '' : 's'} Remain
            </p>
          </>
        ) : (
          <>
            <h1
              className="font-display text-3xl font-bold tracking-tight text-amber-200 sm:text-4xl"
              style={{ textShadow: '0 4px 0 #090d16' }}
            >
              {ejectionResult.outcome === 'skipped'
                ? 'No one was detained (Vote Skipped)'
                : 'No one was detained (Tie Vote)'}
            </h1>
            <p className="mt-2 font-mono text-sm font-bold text-slate-300">
              {ejectionResult.remainingImpostors} Underground Impostor
              {ejectionResult.remainingImpostors === 1 ? '' : 's'} Remain
            </p>
          </>
        )}

        {/* Compact Vote Tally Strip */}
        {tallyEntries.length > 0 && (
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            {tallyEntries.map(([targetId, voters]) => {
              const target = targetId === 'skip' ? null : getPlayer(targetId);
              return (
                <div
                  key={targetId}
                  className="flex items-center gap-2 rounded-2xl border-[3px] border-outline bg-amber-50/95 px-3 py-1.5 text-outline shadow-[0_3px_0_0_#090d16]"
                >
                  <span className="font-display text-xs font-bold uppercase">
                    {target ? target.name : 'SKIP'}:
                  </span>
                  <div className="flex items-center gap-1">
                    {voters.map((vid) => {
                      const v = getPlayer(vid);
                      return (
                        <span
                          key={vid}
                          title={v?.name ?? vid}
                          className="h-4 w-4 rounded-full border-2 border-outline"
                          style={{ backgroundColor: v?.color ?? '#94a3b8' }}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Quality Arrest Penalty Banner */}
      <div className="min-h-[60px] w-full max-w-3xl">
        {ejectionResult.qualityArrestTriggered && (
          <div className="flex animate-pulse items-center justify-center gap-3 rounded-2xl border-[4px] border-outline bg-yellow-300 px-5 py-3 text-center text-outline shadow-[0_6px_0_0_#090d16]">
            <AlertTriangle className="h-6 w-6 shrink-0 text-panic" />
            <span className="font-display text-sm font-bold uppercase sm:text-base">
              ⚠️ IGP Quality Arrest Violation! Innocent Citizen Detained —
              RETURN PANIC +20% ({Math.round(ejectionResult.panicBefore)}% ➔{' '}
              {Math.round(ejectionResult.panicAfter)}%)
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
