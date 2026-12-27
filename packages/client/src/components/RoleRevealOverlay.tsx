import {
  ROLE_METADATA,
  ROLE_REVEAL_DURATION_MS,
  isUndergroundRole,
} from '@apa-ashche/shared';
import { Megaphone, Newspaper, ShieldCheck, Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { BeanAvatarSvg } from './BeanAvatarSvg';

export function RoleRevealOverlay() {
  const phase = useGameStore((s) => s.phase);
  const phaseEndsAt = useGameStore((s) => s.phaseEndsAt);
  const myRole = useGameStore((s) => s.myRole);
  const myColor = useGameStore((s) => s.myColor);
  const myHat = useGameStore((s) => s.myHat);
  const teammates = useGameStore((s) => s.teammates);
  const sleeperCount = useGameStore((s) => s.sleeperCount);
  const muscleCount = useGameStore((s) => s.muscleCount);

  const [remainingMs, setRemainingMs] = useState(ROLE_REVEAL_DURATION_MS);

  useEffect(() => {
    if (phase !== 'role_reveal') {
      return;
    }

    const update = () => {
      const target = phaseEndsAt > 0 ? phaseEndsAt : Date.now() + ROLE_REVEAL_DURATION_MS;
      setRemainingMs(Math.max(0, target - Date.now()));
    };
    update();

    const id = window.setInterval(update, 100);
    return () => window.clearInterval(id);
  }, [phase, phaseEndsAt]);

  if (phase !== 'role_reveal' || !myRole) {
    return null;
  }

  const meta = ROLE_METADATA[myRole];
  const secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const progressPct = Math.max(
    0,
    Math.min(100, (remainingMs / ROLE_REVEAL_DURATION_MS) * 100),
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Role Reveal"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[radial-gradient(circle_at_50%_40%,_rgba(30,41,59,0.96)_0%,_rgba(9,13,22,0.99)_75%)] p-6 text-white select-none"
    >
      <div className="flex w-full max-w-xl flex-col items-center text-center">
        {/* Top SHHH! warning badge */}
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border-[3px] border-outline bg-yellow-300 px-5 py-1.5 text-sm font-extrabold tracking-wide text-outline uppercase shadow-[0_4px_0_0_#090d16]">
          <span aria-hidden="true">🤫</span>
          <span>SHHH! DO NOT DISCLOSE YOUR SCREEN</span>
        </div>

        {/* Player-colored cartoon bean spotlight */}
        <div
          className="mb-4 flex h-36 w-36 items-center justify-center rounded-full border-4 border-outline shadow-[0_8px_0_0_#090d16]"
          style={{
            background: `radial-gradient(circle, ${meta.color}55 0%, ${meta.color}18 70%, transparent 100%)`,
          }}
        >
          <BeanAvatarSvg color={myColor} hat={myHat} size={118} />
        </div>

        {/* Giant Role Title */}
        <div className="flex items-center justify-center gap-2.5">
          {myRole === 'db_inspector' && (
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border-[3px] border-outline bg-blue-500 text-white shadow-[0_4px_0_0_#090d16]">
              <ShieldCheck className="h-6 w-6" />
            </span>
          )}
          {myRole === 'journalist' && (
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border-[3px] border-outline bg-sky-500 text-white shadow-[0_4px_0_0_#090d16]">
              <Newspaper className="h-6 w-6" />
            </span>
          )}
          {myRole === 'student_lead' && (
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border-[3px] border-outline bg-emerald-500 text-outline shadow-[0_4px_0_0_#090d16]">
              <Megaphone className="h-6 w-6" />
            </span>
          )}
          {myRole === 'handler' && (
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border-[3px] border-outline bg-[#e11d48] text-white shadow-[0_4px_0_0_#090d16]">
              <Smartphone className="h-6 w-6" />
            </span>
          )}
          <h1
            className="font-display text-4xl font-bold tracking-tight uppercase sm:text-5xl"
            style={{
              color: meta.color,
              textShadow: '0 4px 0 #090d16',
            }}
          >
            {meta.title}
          </h1>
        </div>
        <p className="font-bangla mt-1 text-2xl font-bold text-amber-100">
          {meta.banglaTitle}
        </p>

        {/* Objective card */}
        <div className="mt-5 w-full rounded-3xl border-[3px] border-outline bg-amber-50 p-4 text-outline shadow-[0_6px_0_0_#090d16]">
          <p className="font-display text-base font-bold leading-snug">
            {meta.objective}
          </p>
          <p className="mt-2.5 font-mono text-xs font-bold text-slate-700">
            There are {sleeperCount} Underground Agent
            {sleeperCount === 1 ? '' : 's'} and {muscleCount} Stand-Baji Muscle
            among us.
          </p>

          {isUndergroundRole(myRole) && teammates.length > 0 && (
            <div className="mt-3 rounded-2xl border-2 border-outline bg-red-100 px-3 py-2 text-xs font-bold text-red-900">
              Fellow Underground Agent{teammates.length === 1 ? '' : 's'}:{' '}
              {teammates.map((t) => t.name).join(', ')}
            </div>
          )}
        </div>

        {/* Live countdown bar */}
        <div className="mt-6 w-full max-w-sm">
          <div className="mb-1.5 font-mono text-xs font-bold text-amber-200">
            Deploying to Dhaka Ward 10 in {secondsLeft}s...
          </div>
          <div className="h-4 w-full overflow-hidden rounded-full border-[3px] border-outline bg-slate-800 shadow-[0_3px_0_0_#090d16]">
            <div
              className="h-full transition-all duration-100"
              style={{ width: `${progressPct}%`, backgroundColor: meta.color }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
