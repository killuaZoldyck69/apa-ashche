import { ROLE_METADATA, type ImpostorRoleId } from '@apa-ashche/shared';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { playKillCutsceneSfx } from '../utils/soundboard';
import { BeanAvatarSvg } from './BeanAvatarSvg';
import './killCutsceneAnimations.css';

const CUTSCENE_DURATION_MS = 2200;

const ROLE_CAPTION: Record<ImpostorRoleId, { titleBn: string; stampText: string }> = {
  sheikh_hasina: {
    titleBn: 'আয়নাঘরে গুম!',
    stampText: 'গুম!',
  },
  chhatra_league: {
    titleBn: 'হেলমেট হামলা!',
    stampText: 'ধুম!',
  },
  pm_modi: {
    titleBn: 'কূটনৈতিক সিলগালা!',
    stampText: 'সিলগালা',
  },
};

export function KillCutsceneOverlay() {
  const phase = useGameStore((s) => s.phase);
  const killCutscene = useGameStore((s) => s.killCutscene);
  const clearKillCutscene = useGameStore((s) => s.clearKillCutscene);
  const [canSkip, setCanSkip] = useState(false);

  // Auto-cancel cleanly if phase leaves 'street'
  useEffect(() => {
    if (!killCutscene) return;
    if (phase === 'boithok' || phase === 'ejection' || phase === 'ended' || phase === 'lobby') {
      clearKillCutscene();
    }
  }, [phase, killCutscene, clearKillCutscene]);

  useEffect(() => {
    if (!killCutscene) {
      setCanSkip(false);
      return;
    }
    setCanSkip(false);
    playKillCutsceneSfx(killCutscene.killerRole);

    const skipTimer = window.setTimeout(() => setCanSkip(true), 800);
    const doneTimer = window.setTimeout(() => clearKillCutscene(), CUTSCENE_DURATION_MS);
    return () => {
      window.clearTimeout(skipTimer);
      window.clearTimeout(doneTimer);
    };
  }, [killCutscene, clearKillCutscene]);

  useEffect(() => {
    if (!killCutscene || !canSkip) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        clearKillCutscene();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [killCutscene, canSkip, clearKillCutscene]);

  if (!killCutscene) {
    return null;
  }

  const meta = ROLE_CAPTION[killCutscene.killerRole];
  const roleMeta = ROLE_METADATA[killCutscene.killerRole];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Eliminated Cutscene"
      onClick={() => {
        if (canSkip) clearKillCutscene();
      }}
      className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#090d16] text-white select-none"
    >
      {/* Letterbox bars */}
      <div className="kc-bar-top pointer-events-none absolute top-0 right-0 left-0 h-14 bg-[#090d16] border-b-[3px] border-amber-400/50 sm:h-16" />
      <div className="kc-bar-bottom pointer-events-none absolute right-0 bottom-0 left-0 h-14 bg-[#090d16] border-t-[3px] border-amber-400/50 sm:h-16" />

      {/* Center comic split-panel stage */}
      <div className="kc-stage-shake relative flex h-[320px] w-full max-w-2xl items-center justify-center overflow-hidden rounded-3xl border-[4px] border-outline bg-[#C84B3B] shadow-[0_10px_0_0_rgba(0,0,0,0.6)] sm:h-[360px]">
        <div className="kc-speedlines pointer-events-none absolute inset-0" />
        <div className="kc-flash-overlay pointer-events-none absolute inset-0 bg-amber-200" />

        {/* Scene title pill */}
        <div className="absolute top-3 left-1/2 z-30 -translate-x-1/2 rounded-full border-[3px] border-outline bg-yellow-300 px-4 py-1 font-bangla text-sm font-extrabold text-outline shadow-[0_3px_0_0_#090d16] sm:text-base">
          {meta.titleBn}
        </div>

        {/* Variant 1: Sheikh Hasina — Microbus shutter doors slam + spinning sandals */}
        {killCutscene.killerRole === 'sheikh_hasina' && (
          <div className="relative flex h-full w-full items-center justify-center">
            <div className="relative z-10">
              <BeanAvatarSvg color={killCutscene.victimColor} size={136} />
            </div>

            {/* Black tinted microbus sliding doors */}
            <div className="kc-door-l absolute inset-y-0 left-0 z-20 flex w-1/2 items-center justify-end border-r-[5px] border-outline bg-[#111827] pr-3">
              <div className="h-24 w-24 rounded-xl border-[3px] border-slate-700 bg-slate-900/90" />
            </div>
            <div className="kc-door-r absolute inset-y-0 right-0 z-20 flex w-1/2 items-center justify-start border-l-[5px] border-outline bg-[#111827] pl-3">
              <div className="h-24 w-24 rounded-xl border-[3px] border-slate-700 bg-slate-900/90" />
            </div>

            {/* Comic starburst "গুম!" */}
            <div className="kc-burst pointer-events-none absolute z-30 flex items-center justify-center">
              <svg width="160" height="120" viewBox="0 0 160 120" aria-hidden="true">
                <polygon
                  points="80,4 98,34 134,16 118,50 156,60 118,74 136,108 98,90 80,116 62,90 24,108 42,74 4,60 42,50 26,16 62,34"
                  fill="#facc15"
                  stroke="#090d16"
                  strokeWidth="5"
                />
                <text
                  x="80"
                  y="70"
                  textAnchor="middle"
                  fill="#090d16"
                  fontFamily="Hind Siliguri, sans-serif"
                  fontSize="36"
                  fontWeight="800"
                >
                  গুম!
                </text>
              </svg>
            </div>

            {/* Spinning dropped cartoon sandals */}
            <div className="kc-sandal pointer-events-none absolute bottom-10 z-30">
              <svg width="78" height="44" viewBox="0 0 78 44" aria-hidden="true">
                <ellipse cx="22" cy="22" rx="16" ry="8" fill="#E9E5DA" stroke="#090d16" strokeWidth="3.5" />
                <path d="M 14 20 Q 22 10 30 20" fill="none" stroke="#ef4444" strokeWidth="3.5" />
                <ellipse cx="56" cy="22" rx="16" ry="8" fill="#E9E5DA" stroke="#090d16" strokeWidth="3.5" transform="rotate(20 56 22)" />
                <path d="M 48 20 Q 56 10 64 20" fill="none" stroke="#ef4444" strokeWidth="3.5" transform="rotate(20 56 22)" />
              </svg>
            </div>
          </div>
        )}

        {/* Variant 2: Chhatra League — Helmet dash + "ধুম!" starburst + dizzy stars */}
        {killCutscene.killerRole === 'chhatra_league' && (
          <div className="relative flex h-full w-full items-center justify-center">
            {/* Victim */}
            <div className="kc-bonk relative z-10 ml-20">
              <BeanAvatarSvg color={killCutscene.victimColor} size={128} />
              {/* Orbiting dizzy cartoon stars */}
              <svg
                className="kc-stars pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2"
                width="96"
                height="48"
                viewBox="0 0 96 48"
                aria-hidden="true"
              >
                <polygon points="18,6 22,16 32,16 24,22 27,32 18,26 9,32 12,22 4,16 14,16" fill="#facc15" stroke="#090d16" strokeWidth="2.5" />
                <polygon points="78,10 81,18 89,18 83,23 85,31 78,26 71,31 73,23 67,18 75,18" fill="#fef08a" stroke="#090d16" strokeWidth="2.5" />
                <polygon points="48,2 51,10 59,10 53,15 55,23 48,18 41,23 43,15 37,10 45,10" fill="#fb923c" stroke="#090d16" strokeWidth="2.5" />
              </svg>
            </div>

            {/* Red-helmeted dashing killer */}
            <div className="kc-dasher absolute z-20 -ml-28">
              <div className="relative">
                <BeanAvatarSvg color={killCutscene.killerColor} size={128} />
                <svg
                  className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2"
                  width="82"
                  height="52"
                  viewBox="0 0 82 52"
                  aria-hidden="true"
                >
                  <path
                    d="M 10 38 C 10 8, 72 8, 72 38 Z"
                    fill="#dc2626"
                    stroke="#090d16"
                    strokeWidth="4.5"
                  />
                  <rect x="44" y="24" width="28" height="12" rx="4" fill="#090d16" />
                </svg>
              </div>
            </div>

            {/* Impact starburst "ধুম!" */}
            <div className="kc-burst pointer-events-none absolute z-30">
              <svg width="170" height="130" viewBox="0 0 170 130" aria-hidden="true">
                <polygon
                  points="85,4 104,36 144,18 126,54 166,65 126,80 144,114 104,96 85,126 66,96 26,114 44,80 4,65 44,54 26,18 66,36"
                  fill="#fef08a"
                  stroke="#090d16"
                  strokeWidth="5"
                />
                <text
                  x="85"
                  y="75"
                  textAnchor="middle"
                  fill="#dc2626"
                  fontFamily="Hind Siliguri, sans-serif"
                  fontSize="38"
                  fontWeight="800"
                >
                  ধুম!
                </text>
              </svg>
            </div>
          </div>
        )}

        {/* Variant 3: PM Modi — Spotlight + wax-seal EXILED stamp slamming onto victim */}
        {killCutscene.killerRole === 'pm_modi' && (
          <div className="relative flex h-full w-full items-center justify-center bg-slate-950">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(254,240,138,0.42) 0%, rgba(15,23,42,0.92) 60%)',
              }}
            />
            <div className="kc-flatten relative z-10 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-4 shadow-[0_6px_0_0_#090d16]">
              <BeanAvatarSvg color={killCutscene.victimColor} size={132} />
            </div>

            {/* Wax-seal rubber stamp */}
            <div className="kc-stamp pointer-events-none absolute z-30 flex flex-col items-center">
              <div className="rounded-2xl border-[5px] border-red-950 bg-red-600/95 px-6 py-3 text-center shadow-[0_8px_0_0_#090d16]">
                <div className="font-mono text-2xl font-extrabold tracking-widest text-amber-100 sm:text-3xl">
                  EXILED
                </div>
                <div className="font-bangla text-lg font-extrabold text-yellow-300">
                  সিলগালা
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom comic caption */}
      <div className="relative z-30 mt-4 w-full max-w-xl px-4 text-center">
        <div className="rounded-2xl border-[3px] border-outline bg-[#E9E5DA] px-5 py-3 text-outline shadow-[0_6px_0_0_rgba(0,0,0,0.6)]">
          <div className="flex flex-wrap items-center justify-center gap-2 font-display text-lg font-extrabold sm:text-xl">
            <span
              className="inline-block h-4 w-4 rounded-full border-2 border-outline"
              style={{ backgroundColor: killCutscene.killerColor }}
            />
            <span>{killCutscene.killerName}</span>
            <span
              className="rounded-md border border-outline px-2 py-0.5 font-bangla text-xs font-extrabold text-white"
              style={{ backgroundColor: roleMeta.color }}
            >
              {roleMeta.banglaTitle}
            </span>
            <span className="font-bangla text-red-700">— আপনাকে সরিয়ে দিয়েছে!</span>
          </div>
          <p className="font-bangla mt-1 text-xs font-bold text-slate-700 sm:text-sm">
            আপনি এখন <strong className="font-mono text-cyan-700">OSD Ghost</strong> — দেয়াল ভেদ করে টাস্ক শেষ করতে পারবেন
          </p>
        </div>
      </div>

      {canSkip && (
        <div className="pointer-events-none absolute right-4 bottom-4 z-40 rounded-full border border-slate-500 bg-slate-900/90 px-3 py-1 font-mono text-[10px] font-bold text-slate-200">
          [Click / Esc to skip]
        </div>
      )}
    </div>
  );
}
