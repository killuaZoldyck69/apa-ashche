import {
  ROLE_METADATA,
  ROLE_REVEAL_DURATION_MS,
  isImpostorRole,
  type FactionId,
  type HatId,
  type RoleId,
  type RoleRevealPayload,
} from '@apa-ashche/shared';
import { Crown, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { playRoleRevealCue } from '../utils/soundboard';
import { BeanAvatarSvg } from './BeanAvatarSvg';
import './roleRevealAnimations.css';

const FACTION_THEME: Record<
  FactionId,
  { bg: string; accent: string; banner: string; pill: (impCount: number) => string }
> = {
  coalition: {
    bg: '#79A3B8',
    accent: '#22c55e',
    banner: 'নাগরিক জোট · COALITION',
    pill: (impCount) => `শহরে ${impCount} জন গুপ্তচর লুকিয়ে আছে`,
  },
  underground: {
    bg: '#C84B3B',
    accent: '#ef4444',
    banner: 'গুপ্তচর জোট · IMPOSTOR',
    pill: () => 'সবাইকে গুম করুন অথবা প্যানিক ১০০% করুন',
  },
  syndicate: {
    bg: '#E5A93B',
    accent: '#f59e0b',
    banner: 'চাঁদাবাজ সিন্ডিকেট · SYNDICATE',
    pill: () => 'টার্গেট চাঁদা তুলে একাই জিতুন',
  },
};

const ROLE_HOTKEYS: Record<RoleId, readonly string[]> = {
  citizen: ['[Space] Tasks', '[R] Report', '[Tab] Map'],
  db_inspector: ['[Space] CCTV/Audio', '[R] Report', '[Tab] Map'],
  journalist: ['[Q] Fact-Check', '[Space] Tasks', '[R] Report'],
  student_lead: ['[Q] Civic Rally', '[Space] Tasks', '[R] Report'],
  sheikh_hasina: ['[E] Kill', '[Q] Sabotage', '[F] Directive', '[V] Vent'],
  chhatra_league: ['[E] Kill', '[Q] Sabotage', '[F] Obrodh', '[V] Vent'],
  pm_modi: ['[E] Kill', '[Q] Wire', '[F] Leverage', '[V] Vent'],
  muscle: ['[E] Chada', '[Space] Fake', '[R] Report'],
};

interface Props {
  previewMode?: boolean;
  onPreviewDone?: () => void;
}

export function RoleRevealOverlay({ previewMode = false, onPreviewDone }: Props) {
  const phase = useGameStore((s) => s.phase);
  const myRole = useGameStore((s) => s.myRole);
  const myColor = useGameStore((s) => s.myColor);
  const myHat = useGameStore((s) => s.myHat);
  const mySessionId = useGameStore((s) => s.mySessionId);
  const playerName = useGameStore((s) => s.playerName);
  const impostorCount = useGameStore((s) => s.impostorCount);
  const roleRevealPayload = useGameStore((s) => s.roleRevealPayload);

  const [elapsedMs, setElapsedMs] = useState(0);
  const curtainPlayedRef = useRef(false);
  const factionPlayedRef = useRef(false);

  const active = previewMode
    ? Boolean(roleRevealPayload)
    : phase === 'role_reveal' && Boolean(roleRevealPayload || myRole);

  // Build fallback payload if ROLE_ASSIGNED arrived just ahead of ROLE_REVEAL_PAYLOAD
  const payload: RoleRevealPayload | null = roleRevealPayload
    ? roleRevealPayload
    : myRole
      ? {
          myRole,
          myFaction: ROLE_METADATA[myRole].faction,
          impostorCount,
          durationMs: ROLE_REVEAL_DURATION_MS,
          lineup: [
            {
              sessionId: mySessionId || 'self',
              name: playerName || 'You',
              color: myColor,
              hatId: myHat,
              ...(isImpostorRole(myRole) ? { role: myRole } : {}),
            },
          ],
        }
      : null;

  useEffect(() => {
    if (!active || !payload) {
      curtainPlayedRef.current = false;
      factionPlayedRef.current = false;
      setElapsedMs(0);
      return;
    }

    const startAt = performance.now();
    curtainPlayedRef.current = true;
    factionPlayedRef.current = false;
    setElapsedMs(0);
    playRoleRevealCue('curtain');

    let rafId = 0;
    const tick = (now: number) => {
      const next = now - startAt;
      setElapsedMs(next);
      if (next >= 1300 && !factionPlayedRef.current) {
        factionPlayedRef.current = true;
        playRoleRevealCue(payload.myFaction);
      }
      if (previewMode && next >= payload.durationMs) {
        onPreviewDone?.();
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, payload?.myRole, payload?.durationMs, previewMode, onPreviewDone]);

  if (!active || !payload) {
    return null;
  }

  const totalMs = payload.durationMs || ROLE_REVEAL_DURATION_MS;
  const stage: 1 | 2 | 3 = elapsedMs < 1300 ? 1 : elapsedMs < 3300 ? 2 : 3;
  const isExiting = elapsedMs >= totalMs - 450;
  const theme = FACTION_THEME[payload.myFaction];
  const roleMeta = ROLE_METADATA[payload.myRole];
  const isImp = isImpostorRole(payload.myRole);
  const progressPct = Math.max(0, Math.min(100, (elapsedMs / totalMs) * 100));

  // Arrange V-formation: local player (index 0) centered front, rest fanning left/right behind
  const viewer = payload.lineup[0];
  const others = payload.lineup.slice(1);
  const leftWing = others.filter((_, i) => i % 2 === 0);
  const rightWing = others.filter((_, i) => i % 2 === 1);
  const vOrder = [...leftWing.reverse(), viewer, ...rightWing].filter(Boolean);
  const centerIdx = leftWing.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Role Reveal Cutscene"
      className={`pointer-events-auto fixed inset-0 z-40 flex items-center justify-center overflow-hidden select-none ${
        isExiting ? 'rr-wipe-exit' : ''
      }`}
      style={{
        backgroundColor: stage === 1 ? '#090d16' : theme.bg,
        transition: 'background-color 320ms ease',
      }}
    >
      {/* Rotating radial spotlight rays + halftone overlay */}
      <div className="rr-rays pointer-events-none absolute -inset-[40%]" />
      {stage !== 1 && (
        <div className="rr-halftone pointer-events-none absolute inset-0 opacity-70" />
      )}

      {/* Stage 1: "চুপ!" Curtain */}
      {stage === 1 && (
        <div className="relative z-10 flex flex-col items-center px-6 text-center text-white">
          <div className="rr-curtain-sil mb-3">
            <svg
              width="148"
              height="168"
              viewBox="0 0 148 168"
              aria-hidden="true"
            >
              {/* Stylized cartoon silhouette raising finger to lips */}
              <ellipse cx="74" cy="154" rx="46" ry="10" fill="#1e293b" />
              <path
                d="M 28 152 C 28 106, 48 92, 74 92 C 100 92, 120 106, 120 152 Z"
                fill="#1e293b"
                stroke="#f8fafc"
                strokeWidth="3.5"
              />
              <circle
                cx="74"
                cy="58"
                r="34"
                fill="#1e293b"
                stroke="#f8fafc"
                strokeWidth="3.5"
              />
              {/* Expressive squinted cartoon eyes */}
              <rect x="56" y="49" width="12" height="5" rx="2.5" fill="#fef08a" />
              <rect x="80" y="49" width="12" height="5" rx="2.5" fill="#fef08a" />
              {/* Raised shushing finger */}
              <rect
                x="68"
                y="62"
                width="12"
                height="44"
                rx="6"
                fill="#f8fafc"
                stroke="#090d16"
                strokeWidth="3.5"
              />
              <circle
                cx="74"
                cy="104"
                r="11"
                fill="#f8fafc"
                stroke="#090d16"
                strokeWidth="3.5"
              />
            </svg>
          </div>

          <h1
            className="rr-shhh-text font-bangla text-6xl font-extrabold tracking-tight text-yellow-300 sm:text-8xl"
            style={{
              textShadow: '0 6px 0 #090d16, 4px 0 0 #090d16, -4px 0 0 #090d16',
            }}
          >
            চুপ!
          </h1>
          <div className="mt-2 rounded-full border-[3px] border-outline bg-amber-50 px-5 py-1.5 font-mono text-xs font-extrabold tracking-widest text-outline uppercase shadow-[0_4px_0_0_#090d16] sm:text-sm">
            SHHH! · <span className="font-bangla">খেলা শুরু হচ্ছে...</span>
          </div>
        </div>
      )}

      {/* Stage 2: Faction Spotlight & V-Formation Lineup */}
      {stage === 2 && (
        <div className="relative z-10 flex w-full max-w-5xl flex-col items-center px-4 text-center">
          <div className="rr-banner-in mb-2 inline-flex items-center gap-2 rounded-2xl border-[4px] border-outline bg-[#090d16] px-6 py-2 shadow-[0_6px_0_0_rgba(9,13,22,0.45)]">
            <h1 className="font-bangla text-2xl font-extrabold tracking-wide text-white sm:text-4xl">
              {theme.banner}
            </h1>
          </div>
          <div className="rr-banner-in mb-6 rounded-full border-[3px] border-outline bg-amber-50 px-4 py-1 font-bangla text-xs font-bold text-outline shadow-[0_4px_0_0_#090d16] sm:text-sm">
            {theme.pill(payload.impostorCount)}
          </div>

          {/* V-Formation Avatar Row */}
          <div className="flex max-w-full flex-wrap items-end justify-center gap-1 sm:flex-nowrap sm:gap-2">
            {vOrder.map((member, idx) => {
              const dist = Math.abs(idx - centerIdx);
              const isSelf = idx === centerIdx;
              const size = isSelf ? 124 : Math.max(66, 98 - dist * 10);
              const translateY = dist * 12;
              const mRoleMeta = member.role ? ROLE_METADATA[member.role] : null;
              return (
                <div
                  key={member.sessionId}
                  className="rr-avatar-in relative flex flex-col items-center"
                  style={{
                    animationDelay: `${Math.min(dist * 60, 420)}ms`,
                    marginBottom: `${Math.max(0, 42 - translateY)}px`,
                    zIndex: 20 - dist,
                  }}
                >
                  {isSelf && (
                    <div className="mb-1 flex items-center gap-1 rounded-full border-2 border-outline bg-yellow-300 px-2 py-0.5 font-mono text-[9px] font-extrabold text-outline shadow-[0_2px_0_0_#090d16]">
                      <Crown className="h-3 w-3" />
                      <span>YOU</span>
                    </div>
                  )}
                  <div
                    className={
                      isSelf
                        ? 'rounded-full ring-4 ring-yellow-300/90 drop-shadow-[0_8px_0_#090d16]'
                        : ''
                    }
                  >
                    <BeanAvatarSvg
                      color={member.color}
                      hat={(member.hatId as HatId) || 'none'}
                      size={size}
                    />
                  </div>
                  <span className="mt-1 max-w-[96px] truncate rounded-lg border-2 border-outline bg-amber-50 px-2 py-0.5 font-display text-[10px] font-bold text-outline shadow-[0_2px_0_0_#090d16] sm:text-xs">
                    {member.name}
                  </span>
                  {isImp && mRoleMeta && (
                    <span
                      className="mt-0.5 rounded-md border border-outline px-1.5 py-[1px] font-bangla text-[9px] font-extrabold text-white"
                      style={{ backgroundColor: mRoleMeta.color }}
                    >
                      {mRoleMeta.banglaTitle}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Stage 3: Comic Parchment Role Brief Card */}
      {stage === 3 && (
        <div className="relative z-10 flex w-full max-w-lg flex-col items-center px-4 text-center">
          <div className="rr-card-in w-full rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-5 text-outline shadow-[0_10px_0_0_#090d16] sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full border-2 border-outline px-3 py-0.5 font-mono text-[10px] font-extrabold uppercase text-white shadow-[0_2px_0_0_#090d16]"
                style={{ backgroundColor: theme.accent }}
              >
                <Sparkles className="h-3 w-3" />
                <span>{payload.myFaction}</span>
              </span>
              <span className="rounded-full border-2 border-outline bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold text-outline">
                {payload.impostorCount} IMPOSTOR{payload.impostorCount === 1 ? '' : 'S'}
              </span>
            </div>

            <div className="mx-auto mb-2 flex h-28 w-28 items-center justify-center rounded-full border-[3px] border-outline bg-white shadow-[0_5px_0_0_#090d16]">
              <BeanAvatarSvg color={viewer?.color ?? myColor} hat={(viewer?.hatId as HatId) || myHat} size={96} />
            </div>

            <h2
              className="font-display text-3xl font-extrabold uppercase leading-tight sm:text-4xl"
              style={{ color: roleMeta.color, textShadow: '0 2px 0 #090d16' }}
            >
              {roleMeta.title}
            </h2>
            <p className="font-bangla mt-0.5 text-xl font-bold text-slate-900">
              {roleMeta.banglaTitle}
            </p>

            <p className="mt-3 rounded-2xl border-2 border-outline bg-white px-4 py-2.5 font-display text-sm font-bold leading-snug text-slate-800">
              {roleMeta.objective}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {ROLE_HOTKEYS[payload.myRole].map((chip) => (
                <span
                  key={chip}
                  className="rounded-xl border-2 border-outline bg-yellow-300 px-2.5 py-1 font-mono text-[10px] font-extrabold text-outline shadow-[0_2px_0_0_#090d16]"
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-5 w-full max-w-xs">
            <div className="h-3.5 w-full overflow-hidden rounded-full border-[3px] border-outline bg-[#090d16]">
              <div
                className="h-full transition-[width] duration-75"
                style={{ width: `${progressPct}%`, backgroundColor: theme.accent }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
