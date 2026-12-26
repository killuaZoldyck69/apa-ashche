import {
  ROLE_METADATA,
  ROOM_CONSTANTS,
  TASK_DEFINITIONS,
  getTaskByInteractableId,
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
  Ghost,
  Hand,
  LogOut,
  Map as MapIcon,
  Megaphone,
  ShieldAlert,
  Users,
  Wind,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { buildInviteUrl } from '../utils/serverUrl';
import { LobbyBar } from './LobbyBar';

const TOAST_CLASSES = {
  success: 'bg-civic text-outline',
  warning: 'bg-yellow-300 text-outline',
  danger: 'bg-panic text-white',
  info: 'bg-amber-50 text-outline',
} as const;

export function WardHud() {
  const phase = useGameStore((s) => s.phase);
  const myRole = useGameStore((s) => s.myRole);
  const isDetained = useGameStore((s) => s.isDetained);
  const emergencyCallsLeft = useGameStore((s) => s.emergencyCallsLeft);
  const boithokReadyAt = useGameStore((s) => s.boithokReadyAt);
  const hideRoleBadge = useGameStore((s) => s.hideRoleBadge);
  const toggleHideRoleBadge = useGameStore((s) => s.toggleHideRoleBadge);

  const activeSabotage = useGameStore((s) => s.activeSabotage);
  const sabotageEndsAt = useGameStore((s) => s.sabotageEndsAt);
  const assignedTasks = useGameStore((s) => s.assignedTasks);
  const completedTasks = useGameStore((s) => s.completedTasks);
  const sabotageReadyAt = useGameStore((s) => s.sabotageReadyAt);
  const ventReadyAt = useGameStore((s) => s.ventReadyAt);
  const chadaReadyAt = useGameStore((s) => s.chadaReadyAt);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const useVent = useGameStore((s) => s.useVent);
  const skimChada = useGameStore((s) => s.skimChada);
  const callBoithok = useGameStore((s) => s.callBoithok);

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
  const toastTone = useGameStore((s) => s.toastTone);
  const leaveRoom = useGameStore((s) => s.leaveRoom);
  const toggleMap = useGameStore((s) => s.toggleMap);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const showToast = useGameStore((s) => s.showToast);

  const [copied, setCopied] = useState(false);
  const [tasksExpanded, setTasksExpanded] = useState(true);
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const handleUseAction = useCallback(() => {
    const state = useGameStore.getState();
    const item = state.nearbyInteractable;
    if (!item || state.phase !== 'street') {
      if (item && state.phase === 'lobby') {
        showToast(`Preview: ${item.label} (start match to interact)`, 'info');
      }
      return;
    }

    if (item.kind === 'bell' && !state.isDetained) {
      callBoithok();
      return;
    }

    if (
      !state.isDetained &&
      state.activeSabotage === 'desco_blackout' &&
      item.id === 'desco_meter'
    ) {
      setActiveModal('desco_recharge');
      return;
    }
    if (
      !state.isDetained &&
      state.activeSabotage === 'bus_arson' &&
      item.id === 'bus_chada_booth'
    ) {
      setActiveModal('defuse_arson');
      return;
    }

    const task = getTaskByInteractableId(item.id);
    if (task) {
      if (state.isDetained && state.myRole !== 'citizen') {
        return;
      }
      if (state.completedTasks.includes(task.id)) {
        showToast(`${task.label} already completed!`, 'success');
        return;
      }
      setActiveModal(task.id);
      return;
    }

    if (!state.isDetained && item.kind === 'chada' && state.myRole === 'muscle') {
      skimChada();
      return;
    }

    if (!state.isDetained && item.kind === 'vent' && state.myRole === 'sleeper') {
      useVent(item.id);
      return;
    }

    showToast(`Near: ${item.label}`, 'info');
  }, [callBoithok, setActiveModal, showToast, skimChada, useVent]);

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

      if (key === 'm' && state.activeModal === null) {
        event.preventDefault();
        toggleMap();
        return;
      }
      if (key === 'escape' && state.isMapOpen) {
        event.preventDefault();
        setMapOpen(false);
        return;
      }
      if (state.activeModal !== null || state.isMapOpen) {
        return;
      }

      if (
        event.code === 'Space' &&
        (state.phase === 'lobby' || state.phase === 'street')
      ) {
        if (state.nearbyInteractable) {
          event.preventDefault();
          handleUseAction();
        }
      } else if (key === 'r' && state.phase === 'street') {
        event.preventDefault();
        callBoithok();
      } else if (
        key === 'q' &&
        state.phase === 'street' &&
        !state.isDetained &&
        state.myRole === 'sleeper'
      ) {
        event.preventDefault();
        setActiveModal('sabotage_menu');
      } else if (
        key === 'v' &&
        state.phase === 'street' &&
        !state.isDetained &&
        state.myRole === 'sleeper' &&
        state.nearbyInteractable?.kind === 'vent'
      ) {
        event.preventDefault();
        useVent(state.nearbyInteractable.id);
      } else if (
        key === 'e' &&
        state.phase === 'street' &&
        !state.isDetained &&
        state.myRole === 'muscle'
      ) {
        event.preventDefault();
        skimChada();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    toggleMap,
    setMapOpen,
    setActiveModal,
    handleUseAction,
    callBoithok,
    useVent,
    skimChada,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        buildInviteUrl(window.location.origin, roomCode),
      );
      setCopied(true);
      showToast('Copied Invite Link!', 'success');
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable on insecure origins.
    }
  };

  if (
    phase === 'role_reveal' ||
    phase === 'boithok' ||
    phase === 'ejection' ||
    phase === 'ended'
  ) {
    return null;
  }

  const zoneMeta = getZoneMeta(currentZone);
  const taskPercent = Math.max(0, Math.min(100, Math.round(civicStability)));
  const panicPercent = Math.max(0, Math.min(100, Math.round(returnPanic)));
  const roleMeta = myRole ? ROLE_METADATA[myRole] : null;

  const sabWait = Math.max(0, Math.ceil((sabotageReadyAt - nowTs) / 1000));
  const ventWait = Math.max(0, Math.ceil((ventReadyAt - nowTs) / 1000));
  const chadaWait = Math.max(0, Math.ceil((chadaReadyAt - nowTs) / 1000));
  const bellWait = Math.max(0, Math.ceil((boithokReadyAt - nowTs) / 1000));
  const arsonLeft =
    activeSabotage === 'bus_arson' && sabotageEndsAt > 0
      ? Math.max(0, Math.ceil((sabotageEndsAt - nowTs) / 1000))
      : 0;

  const canRingBell =
    phase === 'street' &&
    !isDetained &&
    emergencyCallsLeft > 0 &&
    bellWait === 0 &&
    activeSabotage === '' &&
    nearbyInteractable?.kind === 'bell';

  const canVentHere =
    phase === 'street' &&
    !isDetained &&
    myRole === 'sleeper' &&
    nearbyInteractable?.kind === 'vent' &&
    ventWait === 0;

  const isDefuseSpot =
    phase === 'street' &&
    !isDetained &&
    ((activeSabotage === 'desco_blackout' &&
      nearbyInteractable?.id === 'desco_meter') ||
      (activeSabotage === 'bus_arson' &&
        nearbyInteractable?.id === 'bus_chada_booth'));

  const useButtonLabel = isDefuseSpot
    ? 'FIX'
    : phase === 'street' && myRole === 'sleeper'
      ? 'FAKE'
      : 'USE';

  const checklistTasks =
    phase === 'street' && assignedTasks.length > 0
      ? assignedTasks
      : (['swipe_family_card', 'desco_recharge', 'deliver_tcb_oil'] as const);

  const reportButton = (
    <button
      type="button"
      onClick={callBoithok}
      disabled={isDetained || phase !== 'street'}
      title={
        isDetained
          ? 'OSD Ghosts cannot call a Boithok'
          : canRingBell
            ? 'Ring Gol-Table Boithok Bell!'
            : bellWait > 0
              ? `Bell cooldown: ${bellWait}s`
              : emergencyCallsLeft <= 0
                ? 'No Boithok calls left'
                : 'Go to Secretariat Bell'
      }
      className={
        canRingBell
          ? 'flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-panic p-1 text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]'
          : 'flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/85 p-1 text-slate-700 opacity-75 shadow-[0_4px_0_0_#090d16] disabled:cursor-not-allowed disabled:opacity-50'
      }
    >
      <Megaphone className="mb-1 h-6 w-6" />
      <span className="text-[11px] font-extrabold leading-none">
        {bellWait > 0 && phase === 'street' ? `${bellWait}s` : 'REPORT'}
      </span>
      <span className="mt-0.5 font-mono text-[9px]">
        {canRingBell ? 'BELL!' : '[R]'}
      </span>
    </button>
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4 select-none">
      {/* Top 3-Column Non-Overlapping Header Row */}
      <div className="flex items-start justify-between gap-3">
        {/* TOP-LEFT: Bars + Live Collapsible Task Checklist */}
        <div className="pointer-events-auto flex w-60 shrink-0 flex-col gap-2">
          <div className="rounded-2xl border-[3px] border-outline bg-amber-50/95 p-2.5 shadow-[0_4px_0_0_#090d16]">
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

          <div className="rounded-2xl border-[3px] border-outline bg-amber-50/85 shadow-[0_4px_0_0_#090d16] backdrop-blur-[2px]">
            <button
              type="button"
              onClick={() => setTasksExpanded((v) => !v)}
              className="flex min-h-[36px] w-full cursor-pointer items-center justify-between px-3 py-1.5 text-[11px] font-extrabold tracking-wide uppercase text-outline"
            >
              <span>
                Ward Tasks
                {phase === 'street' && myRole !== 'citizen' ? ' (Fake)' : ''}
              </span>
              {tasksExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {tasksExpanded && (
              <ul className="space-y-1.5 border-t-2 border-outline/20 px-3 pt-1.5 pb-2.5 text-xs font-bold text-outline">
                {checklistTasks.map((taskId) => {
                  const def = TASK_DEFINITIONS[taskId];
                  const isDone = completedTasks.includes(taskId);
                  const zoneLabel = getZoneMeta(def.zoneId).label.split(' & ')[0];
                  return (
                    <li
                      key={taskId}
                      className={`flex items-start gap-1.5 leading-snug ${
                        isDone ? 'text-emerald-700 line-through opacity-80' : ''
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 border-outline ${
                          isDone ? 'bg-civic text-outline' : 'bg-white'
                        }`}
                      >
                        {isDone && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span>
                        <span className="block">{def.label}</span>
                        <span className="block text-[10px] font-semibold text-slate-600 no-underline">
                          {zoneLabel}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* TOP-CENTER: OSD Ghost badge + Live Zone + Telemetry + Sabotage Crisis Banner */}
        <div className="pointer-events-none flex min-w-0 flex-1 flex-col items-center gap-2">
          {isDetained && phase === 'street' && (
            <div className="inline-flex items-center gap-1.5 rounded-full border-[3px] border-outline bg-cyan-300 px-3.5 py-1 font-mono text-xs font-extrabold tracking-wider text-outline uppercase shadow-[0_3px_0_0_#090d16]">
              <Ghost className="h-4 w-4" />
              <span>OSD Ghost Mode</span>
            </div>
          )}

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
            <span
              className={`inline-flex items-center gap-1 font-mono text-xs font-bold ${
                descoPower === 0 ? 'text-panic' : 'text-emerald-700'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              DESCO: {Math.round(descoPower)}%
            </span>
          </div>

          {activeSabotage !== '' && (
            <div
              role="alert"
              className="animate-pulse rounded-2xl border-[3px] border-outline bg-panic px-4 py-1.5 text-center font-display text-xs font-bold tracking-wide text-white uppercase shadow-[0_4px_0_0_#090d16] sm:text-sm"
            >
              {activeSabotage === 'desco_blackout'
                ? '⚡ DESCO BLACKOUT — Recharge Meter at Karwan Bazar!'
                : `🔥 BUS ARSON — Defuse at Bus Stand in ${arsonLeft}s!`}
            </div>
          )}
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
            title="Copy shareable invite link"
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

      {/* Bottom Row */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Secret Role Pill + Hint */}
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
              WASD / Arrows &bull; M Map &bull; Space Use &bull; R Bell
            </div>
            <div className="hidden items-center gap-1 rounded-xl border-[3px] border-outline bg-civic/90 px-2.5 py-1.5 font-mono text-xs font-bold text-outline shadow-[0_3px_0_0_#090d16] md:inline-flex">
              <Users className="h-3.5 w-3.5" />
              <span>{playerCount}</span>
            </div>
          </div>
        </div>

        {/* Bottom-Center: Toast + Lobby Start Bar */}
        <div className="flex flex-1 flex-col items-center gap-2">
          {toastMessage && (
            <div
              role="status"
              className={`pointer-events-none rounded-2xl border-[3px] border-outline px-4 py-2 text-center font-display text-sm font-bold shadow-[0_4px_0_0_#090d16] ${TOAST_CLASSES[toastTone]}`}
            >
              {toastMessage}
            </div>
          )}
          <LobbyBar />
        </div>

        {/* Bottom-Right Role-Aware Arcade Action Cluster */}
        <div className="pointer-events-auto grid grid-cols-2 gap-2.5">
          {phase === 'street' && myRole === 'citizen' ? (
            <div className="col-span-2 flex justify-end gap-2.5">
              {reportButton}
              <button
                type="button"
                onClick={handleUseAction}
                disabled={!nearbyInteractable}
                className={
                  nearbyInteractable
                    ? `flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] ${
                        isDefuseSpot ? 'bg-red-400 text-white' : 'bg-yellow-300'
                      }`
                    : 'flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]'
                }
              >
                <Hand className="mb-0.5 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  {useButtonLabel}
                </span>
                <span className="mt-0.5 max-w-full truncate px-1 text-[9px] font-bold leading-tight">
                  {nearbyInteractable ? nearbyInteractable.label : '[Space]'}
                </span>
              </button>
            </div>
          ) : phase === 'street' && myRole === 'sleeper' ? (
            <>
              {reportButton}
              <button
                type="button"
                onClick={() => setActiveModal('sabotage_menu')}
                disabled={isDetained || activeSabotage !== '' || sabWait > 0}
                className={
                  !isDetained && activeSabotage === '' && sabWait === 0
                    ? 'flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-panic p-1 text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]'
                    : 'flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-red-300/80 p-1 text-red-950 opacity-75 shadow-[0_4px_0_0_#090d16]'
                }
              >
                <Flame className="mb-1 h-6 w-6" />
                <span className="text-[10px] font-extrabold leading-none">
                  {sabWait > 0 ? `${sabWait}s` : 'SABOTAGE'}
                </span>
                <span className="mt-0.5 font-mono text-[10px]">[Q]</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (nearbyInteractable?.kind === 'vent') {
                    useVent(nearbyInteractable.id);
                  }
                }}
                disabled={!canVentHere}
                className={
                  canVentHere
                    ? 'flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-700 p-1 text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]'
                    : 'flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-70 shadow-[0_4px_0_0_#090d16]'
                }
              >
                <Wind className="mb-1 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  {ventWait > 0 ? `${ventWait}s` : 'VENT'}
                </span>
                <span className="mt-0.5 font-mono text-[10px]">[V]</span>
              </button>
              <button
                type="button"
                onClick={handleUseAction}
                disabled={isDetained || !nearbyInteractable}
                className={
                  !isDetained && nearbyInteractable
                    ? `flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] ${
                        isDefuseSpot ? 'bg-red-400 text-white' : 'bg-yellow-300'
                      }`
                    : 'flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]'
                }
              >
                <Hand className="mb-0.5 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  {useButtonLabel}
                </span>
                <span className="mt-0.5 max-w-full truncate px-1 text-[9px] font-bold leading-tight">
                  {nearbyInteractable ? nearbyInteractable.label : '[Space]'}
                </span>
              </button>
            </>
          ) : phase === 'street' && myRole === 'muscle' ? (
            <div className="col-span-2 flex justify-end gap-2.5">
              {reportButton}
              <button
                type="button"
                onClick={skimChada}
                disabled={isDetained || chadaWait > 0}
                className={
                  !isDetained && chadaWait === 0
                    ? 'flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-chada p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]'
                    : 'flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-amber-200/80 p-1 text-slate-700 opacity-75 shadow-[0_4px_0_0_#090d16]'
                }
              >
                <Coins className="mb-1 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  {chadaWait > 0 ? `${chadaWait}s` : 'CHADA'}
                </span>
                <span className="mt-0.5 font-mono text-[10px]">[E]</span>
              </button>
              <button
                type="button"
                onClick={handleUseAction}
                disabled={isDetained || !nearbyInteractable}
                className={
                  !isDetained && nearbyInteractable
                    ? `flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] ${
                        isDefuseSpot ? 'bg-red-400 text-white' : 'bg-yellow-300'
                      }`
                    : 'flex h-[78px] w-[84px] cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]'
                }
              >
                <Hand className="mb-0.5 h-6 w-6" />
                <span className="text-[11px] font-extrabold leading-none">
                  {useButtonLabel}
                </span>
                <span className="mt-0.5 max-w-full truncate px-1 text-[9px] font-bold leading-tight">
                  {nearbyInteractable ? nearbyInteractable.label : '[Space]'}
                </span>
              </button>
            </div>
          ) : (
            <>
              {reportButton}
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
                title="Chada unlocked for Muscle on match start"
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
                    ? 'flex h-[78px] w-[84px] cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-yellow-300 p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]'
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
