import {
  ROLE_METADATA,
  ROOM_CONSTANTS,
  getZoneMeta,
} from '@apa-ashche/shared';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  Eye,
  EyeOff,
  Flame,
  Hand,
  LogOut,
  Map as MapIcon,
  Megaphone,
  ShieldAlert,
  Users,
  Wind,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { LobbyBar } from './LobbyBar';

const STATIC_TASKS = [
  { id: 't1', label: 'Swipe Family Card', zone: 'Ward Office' },
  { id: 't2', label: 'Recharge DESCO Meter', zone: 'Karwan Bazar' },
  { id: 't3', label: 'Deliver TCB Oil', zone: 'Karwan Bazar' },
] as const;

export function WardHud() {
  const phase = useGameStore((s) => s.phase);
  const myRole = useGameStore((s) => s.myRole);
  const hideRoleBadge = useGameStore((s) => s.hideRoleBadge);
  const toggleHideRoleBadge = useGameStore((s) => s.toggleHideRoleBadge);

  const roomCode = useGameStore((s) => s.roomCode);
  const playerCount = useGameStore((s) => s.playerCount);
  const civicStability = useGameStore((s) => s.civicStability);
  const returnPanic = useGameStore((s) => s.returnPanic);
  const inflation = useGameStore((s) => s.inflation);
  const descoPower = useGameStore((s) => s.descoPower);
  const currentZone = useGameStore((s) => s.currentZone);
  const walletTk = useGameStore((s) => s.walletTk);
  const nearbyInteractable = useGameStore((s) => s.nearbyInteractable);
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const toastMessage = useGameStore((s) => s.toastMessage);
  const leaveRoom = useGameStore((s) => s.leaveRoom);
  const toggleMap = useGameStore((s) => s.toggleMap);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const showToast = useGameStore((s) => s.showToast);

  const [copied, setCopied] = useState(false);
  const [tasksExpanded, setTasksExpanded] = useState(true);

  const zoneMeta = getZoneMeta(currentZone);
  const taskPercent = Math.max(0, Math.min(100, Math.round(civicStability)));
  const panicPercent = Math.max(0, Math.min(100, Math.round(returnPanic)));
  const roleMeta = myRole ? ROLE_METADATA[myRole] : null;

  const handleUseAction = () => {
    const item = useGameStore.getState().nearbyInteractable;
    if (!item) {
      return;
    }
    showToast(`Near: ${item.label} — Mini-game wired in Milestone 4`);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      const state = useGameStore.getState();
      if (key === 'm') {
        event.preventDefault();
        toggleMap();
      } else if (key === 'escape' && state.isMapOpen) {
        event.preventDefault();
        setMapOpen(false);
      } else if (
        event.code === 'Space' &&
        !state.isMapOpen &&
        (state.phase === 'lobby' || state.phase === 'street')
      ) {
        if (state.nearbyInteractable) {
          event.preventDefault();
          showToast(
            `Near: ${state.nearbyInteractable.label} — Mini-game wired in Milestone 4`,
          );
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleMap, setMapOpen, showToast]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable on insecure origins.
    }
  };

  // Hide HUD underneath full-screen cutscenes
  if (phase === 'role_reveal' || phase === 'ended') {
    return null;
  }

  const useLabel =
    phase === 'street' && myRole === 'sleeper' ? 'FAKE' : 'USE';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4 select-none">
      {/* Top 3-Column Non-Overlapping Header Row */}
      <div className="flex items-start justify-between gap-3">
        {/* TOP-LEFT: Bars + Collapsible Task Checklist */}
        <div className="pointer-events-auto flex w-60 shrink-0 flex-col gap-2">
          <div className="rounded-2xl border-[3px] border-outline bg-amber-50/95 p-2.5 shadow-[0_4px_0_0_#090d16]">
            {/* TOTAL TASKS green segmented bar */}
            <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold tracking-wide uppercase text-outline">
              <span>Total Tasks</span>
              <span className="font-mono">{taskPercent}%</span>
            </div>
            <div className="relative h-4 w-full overflow-hidden rounded-lg border-2 border-outline bg-slate-800">
              <div
                className="h-full bg-civic transition-all duration-300"
                style={{ width: `${taskPercent}%` }}
              />
              <div className="pointer-events-none absolute inset-0 grid grid-cols-5">
                <span className="border-r border-outline/40" />
                <span className="border-r border-outline/40" />
                <span className="border-r border-outline/40" />
                <span className="border-r border-outline/40" />
              </div>
            </div>

            {/* RETURN PANIC red segmented bar */}
            <div className="mt-2 mb-1 flex items-center justify-between text-[11px] font-extrabold tracking-wide uppercase text-outline">
              <span>Return Panic</span>
              <span className="font-mono text-panic">{panicPercent}%</span>
            </div>
            <div className="relative h-4 w-full overflow-hidden rounded-lg border-2 border-outline bg-slate-800">
              <div
                className="h-full bg-panic transition-all duration-300"
                style={{ width: `${panicPercent}%` }}
              />
              <div className="pointer-events-none absolute inset-0 grid grid-cols-5">
                <span className="border-r border-outline/40" />
                <span className="border-r border-outline/40" />
                <span className="border-r border-outline/40" />
                <span className="border-r border-outline/40" />
              </div>
            </div>
          </div>

          {/* Collapsible Ward Tasks preview */}
          <div className="rounded-2xl border-[3px] border-outline bg-amber-50/85 shadow-[0_4px_0_0_#090d16] backdrop-blur-[2px]">
            <button
              type="button"
              onClick={() => setTasksExpanded((v) => !v)}
              className="flex min-h-[36px] w-full cursor-pointer items-center justify-between px-3 py-1.5 text-[11px] font-extrabold tracking-wide uppercase text-outline"
            >
              <span>Ward Tasks</span>
              {tasksExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {tasksExpanded && (
              <ul className="space-y-1 border-t-2 border-outline/20 px-3 pt-1.5 pb-2.5 text-xs font-bold text-outline">
                {STATIC_TASKS.map((task) => (
                  <li key={task.id} className="leading-snug">
                    <span className="text-slate-900">&bull; {task.label}</span>
                    <span className="block pl-2.5 text-[10px] font-semibold text-slate-600">
                      {task.zone}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* TOP-CENTER: Live Zone + Inflation + DESCO */}
        <div className="pointer-events-none flex min-w-0 flex-1 justify-center">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border-[3px] border-outline bg-amber-50/95 px-4 py-2 text-outline shadow-[0_4px_0_0_#090d16]">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold leading-none">
                {zoneMeta.label}
              </span>
              <span className="font-bangla rounded-md border-2 border-outline bg-yellow-200 px-1.5 py-0.5 text-xs font-bold leading-none">
                {zoneMeta.banglaLabel}
              </span>
            </div>
            <span className="hidden h-4 w-[2px] bg-outline/25 sm:inline-block" />
            <span className="font-mono text-xs font-bold text-amber-800">
              INFLATION: {inflation.toFixed(2)}x
            </span>
            <span className="hidden h-4 w-[2px] bg-outline/25 sm:inline-block" />
            <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-emerald-700">
              <Zap className="h-3.5 w-3.5" />
              DESCO: {Math.round(descoPower)}%
            </span>
          </div>
        </div>

        {/* TOP-RIGHT: Wallet + Room Code + MAP + LEAVE */}
        <div className="pointer-events-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
          <div className="flex min-h-[44px] items-center gap-1.5 rounded-2xl border-[3px] border-outline bg-chada px-3 py-1.5 font-mono text-sm font-bold text-outline shadow-[0_4px_0_0_#090d16]">
            <span className="font-bangla text-base leading-none">৳</span>
            <span>{Math.round(walletTk)}</span>
          </div>

          <button
            type="button"
            onClick={() => void handleCopy()}
            title="Copy room code"
            className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl border-[3px] border-outline bg-amber-50 px-3 py-1.5 font-mono text-xs font-bold text-outline shadow-[0_4px_0_0_#090d16] transition-transform active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16]"
          >
            <span>
              {roomCode} ({playerCount}/{ROOM_CONSTANTS.MAX_PLAYERS})
            </span>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-civic" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleMap}
            aria-pressed={isMapOpen}
            className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-2xl border-[3px] border-outline bg-blue-500 px-3.5 py-1.5 font-display text-sm font-bold text-white shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16]"
          >
            <MapIcon className="h-4 w-4" />
            <span>MAP [M]</span>
          </button>

          <button
            type="button"
            onClick={() => void leaveRoom()}
            className="flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-2xl border-[3px] border-outline bg-panic px-3.5 py-1.5 font-display text-sm font-bold text-white shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16]"
          >
            <LogOut className="h-4 w-4" />
            <span>LEAVE</span>
          </button>
        </div>
      </div>

      {/* Bottom Row: Secret Role Pill + Hint / Lobby Start / Toast / Role-Aware Actions */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left */}
        <div className="flex flex-col items-start gap-2">
          {phase === 'street' && roleMeta && (
            <div className="pointer-events-auto flex min-h-[44px] items-center gap-2 rounded-2xl border-[3px] border-outline bg-amber-50/95 px-3 py-1.5 text-outline shadow-[0_4px_0_0_#090d16]">
              {hideRoleBadge ? (
                <span className="font-mono text-xs font-bold uppercase text-slate-600">
                  Role Hidden
                </span>
              ) : (
                <span
                  className="rounded-lg border-2 border-outline px-2.5 py-0.5 text-xs font-extrabold uppercase text-outline"
                  style={{ backgroundColor: roleMeta.color }}
                >
                  {roleMeta.title}
                </span>
              )}
              <button
                type="button"
                onClick={toggleHideRoleBadge}
                aria-label={hideRoleBadge ? 'Show role badge' : 'Hide role badge'}
                title={hideRoleBadge ? 'Show role' : 'Hide role for streaming'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 border-outline bg-white text-outline active:translate-y-[1px]"
              >
                {hideRoleBadge ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </button>
            </div>
          )}

          <div className="pointer-events-none flex items-center gap-2">
            <div className="rounded-xl border-[3px] border-outline bg-amber-50/90 px-3 py-1.5 text-xs font-bold text-outline shadow-[0_3px_0_0_#090d16]">
              WASD / Arrows &bull; M Map &bull; Space Use
            </div>
            <div className="hidden items-center gap-1 rounded-xl border-[3px] border-outline bg-civic/90 px-2.5 py-1.5 font-mono text-xs font-bold text-outline shadow-[0_3px_0_0_#090d16] md:inline-flex">
              <Users className="h-3.5 w-3.5" />
              <span>{playerCount}</span>
            </div>
          </div>
        </div>

        {/* Bottom-Center: Toast or Host Lobby Start Bar */}
        <div className="flex flex-1 flex-col items-center gap-2">
          {toastMessage && (
            <div
              role="status"
              className="pointer-events-none rounded-2xl border-[3px] border-outline bg-yellow-300 px-4 py-2 text-center font-display text-sm font-bold text-outline shadow-[0_4px_0_0_#090d16]"
            >
              {toastMessage}
            </div>
          )}
          <LobbyBar />
        </div>

        {/* Bottom-Right Role-Aware Arcade Action Cluster */}
        <div className="pointer-events-auto grid grid-cols-2 gap-2.5">
          {phase === 'street' && myRole === 'citizen' ? (
            <>
              <div className="col-span-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled
                  title="Report wired in Milestone 4"
                  className="flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/85 p-1 text-slate-700 opacity-75 shadow-[0_4px_0_0_#090d16]"
                >
                  <Megaphone className="mb-1 h-6 w-6" />
                  <span className="text-[11px] font-extrabold leading-none">
                    REPORT
                  </span>
                  <span className="mt-0.5 font-mono text-[10px]">[R]</span>
                </button>
                <button
                  type="button"
                  onClick={handleUseAction}
                  disabled={!nearbyInteractable}
                  className={
                    nearbyInteractable
                      ? 'flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-yellow-300 p-1 text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16]'
                      : 'flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]'
                  }
                >
                  <Hand className="mb-0.5 h-6 w-6" />
                  <span className="text-[11px] font-extrabold leading-none">
                    {useLabel}
                  </span>
                  <span className="mt-0.5 max-w-full truncate px-1 text-[9px] font-bold leading-tight">
                    {nearbyInteractable ? nearbyInteractable.label : '[Space]'}
                  </span>
                </button>
              </div>
            </>
          ) : phase === 'street' && myRole === 'sleeper' ? (
            <>
              <button
                type="button"
                disabled
                title="Report wired in Milestone 4"
                className="flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/85 p-1 text-slate-700 opacity-75 shadow-[0_4px_0_0_#090d16]"
              >
                <Megaphone className="mb-1 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  REPORT
                </span>
                <span className="mt-0.5 font-mono text-[10px]">[R]</span>
              </button>
              <button
                type="button"
                disabled
                title="Sabotage wired in Milestone 4"
                className="flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-red-300/85 p-1 text-red-950 opacity-80 shadow-[0_4px_0_0_#090d16]"
              >
                <Flame className="mb-1 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  SABOTAGE
                </span>
                <span className="mt-0.5 font-mono text-[10px]">[Q]</span>
              </button>
              <button
                type="button"
                disabled
                title="Storm Vent wired in Milestone 4"
                className="flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-400/85 p-1 text-slate-900 opacity-80 shadow-[0_4px_0_0_#090d16]"
              >
                <Wind className="mb-1 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  VENT
                </span>
                <span className="mt-0.5 font-mono text-[10px]">[V]</span>
              </button>
              <button
                type="button"
                onClick={handleUseAction}
                disabled={!nearbyInteractable}
                className={
                  nearbyInteractable
                    ? 'flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-yellow-300 p-1 text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16]'
                    : 'flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]'
                }
              >
                <Hand className="mb-0.5 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  {useLabel}
                </span>
                <span className="mt-0.5 max-w-full truncate px-1 text-[9px] font-bold leading-tight">
                  {nearbyInteractable ? nearbyInteractable.label : '[Space]'}
                </span>
              </button>
            </>
          ) : phase === 'street' && myRole === 'muscle' ? (
            <>
              <div className="col-span-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled
                  title="Report wired in Milestone 4"
                  className="flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/85 p-1 text-slate-700 opacity-75 shadow-[0_4px_0_0_#090d16]"
                >
                  <Megaphone className="mb-1 h-6 w-6" />
                  <span className="text-[11px] font-extrabold leading-none">
                    REPORT
                  </span>
                  <span className="mt-0.5 font-mono text-[10px]">[R]</span>
                </button>
                <button
                  type="button"
                  disabled
                  title="Chada skim wired in Milestone 4"
                  className="flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-chada/85 p-1 text-outline opacity-80 shadow-[0_4px_0_0_#090d16]"
                >
                  <Coins className="mb-1 h-6 w-6" />
                  <span className="text-[11px] font-extrabold leading-none">
                    CHADA
                  </span>
                  <span className="mt-0.5 font-mono text-[10px]">[E]</span>
                </button>
                <button
                  type="button"
                  onClick={handleUseAction}
                  disabled={!nearbyInteractable}
                  className={
                    nearbyInteractable
                      ? 'flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-yellow-300 p-1 text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16]'
                      : 'flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]'
                  }
                >
                  <Hand className="mb-0.5 h-6 w-6" />
                  <span className="text-[11px] font-extrabold leading-none">
                    {useLabel}
                  </span>
                  <span className="mt-0.5 max-w-full truncate px-1 text-[9px] font-bold leading-tight">
                    {nearbyInteractable ? nearbyInteractable.label : '[Space]'}
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled
                title="Report wired in Milestone 4"
                className="flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]"
              >
                <Megaphone className="mb-1 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  REPORT
                </span>
                <span className="mt-0.5 font-mono text-[10px]">[R]</span>
              </button>
              <button
                type="button"
                disabled
                title="Role ability unlocked on match start"
                className="flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]"
              >
                <ShieldAlert className="mb-1 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  ABILITY
                </span>
                <span className="mt-0.5 font-mono text-[10px]">[Q]</span>
              </button>
              <button
                type="button"
                disabled
                title="Chada skim wired in Milestone 4"
                className="flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]"
              >
                <Coins className="mb-1 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  CHADA
                </span>
                <span className="mt-0.5 font-mono text-[10px]">[E]</span>
              </button>
              <button
                type="button"
                onClick={handleUseAction}
                disabled={!nearbyInteractable}
                className={
                  nearbyInteractable
                    ? 'flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-yellow-300 p-1 text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16]'
                    : 'flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]'
                }
              >
                <Hand className="mb-0.5 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  USE
                </span>
                <span className="mt-0.5 max-w-full truncate px-1 text-[9px] font-bold leading-tight">
                  {nearbyInteractable ? nearbyInteractable.label : '[Space]'}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
