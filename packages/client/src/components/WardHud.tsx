import {
  ALL_PHASE1_TASKS,
  BAZAAR_CONFIG,
  BAZAAR_EVENTS,
  COALITION_ABILITY_CONFIG,
  HASINA_CONFIG,
  PM_MODI_CONFIG,
  ROLE_METADATA,
  ROOM_CONSTANTS,
  SABOTAGE_DEFINITIONS,
  TASK_DEFINITIONS,
  findAssignedTaskAtInteractable,
  getActiveTaskStep,
  getTaskTargetZoneId,
  getZoneMeta,
  isCoalitionRole,
  isImpostorRole,
  type TransitNetworkHint,
} from '@apa-ashche/shared';
import {
  Ban,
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
  Maximize2,
  Megaphone,
  Minimize2,
  Newspaper,
  Radio,
  ShieldAlert,
  Skull,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import {
  isCurrentlyFullscreen,
  isFullscreenSupported,
  isStandalonePwa,
  subscribeFullscreenChange,
  toggleFullscreen,
} from '../utils/fullscreen';
import { buildInviteUrl } from '../utils/serverUrl';
import { isCompactViewport, useViewportFlags } from '../utils/touchDetect';
import { LobbyBar } from './LobbyBar';
import { VentPickerPopover } from './VentPickerPopover';

const TRANSIT_HINT_TAGS: Record<TransitNetworkHint, string> = {
  mrt6: '🚇 MRT-6',
  water_taxi: '🚤 Water Taxi',
  shuttle: '🚐 Shuttle',
  walk: '',
};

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
  const isKilled = useGameStore((s) => s.isKilled);
  const isGhostLocal = isDetained || isKilled;
  const teammates = useGameStore((s) => s.teammates);
  const roster = useGameStore((s) => s.roster);
  const emergencyCallsLeft = useGameStore((s) => s.emergencyCallsLeft);
  const boithokReadyAt = useGameStore((s) => s.boithokReadyAt);
  const hideRoleBadge = useGameStore((s) => s.hideRoleBadge);
  const toggleHideRoleBadge = useGameStore((s) => s.toggleHideRoleBadge);

  const activeSabotage = useGameStore((s) => s.activeSabotage);
  const sabotageEndsAt = useGameStore((s) => s.sabotageEndsAt);
  const sabotageGraceUntilMs = useGameStore((s) => s.sabotageGraceUntilMs);
  const rooppurLeftLatchUntilMs = useGameStore((s) => s.rooppurLeftLatchUntilMs);
  const rooppurRightLatchUntilMs = useGameStore((s) => s.rooppurRightLatchUntilMs);
  const activeObrodhInteractableId = useGameStore((s) => s.activeObrodhInteractableId);
  const obrodhExpiresAtMs = useGameStore((s) => s.obrodhExpiresAtMs);
  const breakingNews = useGameStore((s) => s.breakingNews);
  const rallyZoneId = useGameStore((s) => s.rallyZoneId);
  const rallyEndsAt = useGameStore((s) => s.rallyEndsAt);
  const activeBazaarEvent = useGameStore((s) => s.activeBazaarEvent);
  const bazaarEventEndsAt = useGameStore((s) => s.bazaarEventEndsAt);
  const curfewFrozenUntil = useGameStore((s) => s.curfewFrozenUntil);
  const assignedTasks = useGameStore((s) => s.assignedTasks);
  const completedTasks = useGameStore((s) => s.completedTasks);
  const taskSteps = useGameStore((s) => s.taskSteps);
  const sabotageReadyAt = useGameStore((s) => s.sabotageReadyAt);
  const ventReadyAt = useGameStore((s) => s.ventReadyAt);
  const chadaReadyAt = useGameStore((s) => s.chadaReadyAt);
  const killReadyAtMs = useGameStore((s) => s.killReadyAtMs);
  const localKillFlashSeq = useGameStore((s) => s.localKillFlashSeq);
  const secondaryReadyAtMs = useGameStore((s) => s.secondaryReadyAtMs);
  const secondaryUsesLeft = useGameStore((s) => s.secondaryUsesLeft);
  const modiFunds = useGameStore((s) => s.modiFunds);
  const bribeReadyAt = useGameStore((s) => s.bribeReadyAt);
  const pendingBribeTargetId = useGameStore((s) => s.pendingBribeTargetId);
  const abilityReadyAt = useGameStore((s) => s.abilityReadyAt);
  const abilityUsesLeft = useGameStore((s) => s.abilityUsesLeft);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const startTask = useGameStore((s) => s.startTask);
  const startSabotageFix = useGameStore((s) => s.startSabotageFix);
  const setVentPickerOriginId = useGameStore((s) => s.setVentPickerOriginId);
  const openRadar = useGameStore((s) => s.openRadar);
  const skimChada = useGameStore((s) => s.skimChada);
  const killPlayer = useGameStore((s) => s.killPlayer);
  const reportBody = useGameStore((s) => s.reportBody);
  const useClObrodh = useGameStore((s) => s.useClObrodh);
  const inspectObrodhSlip = useGameStore((s) => s.inspectObrodhSlip);
  const useFactCheck = useGameStore((s) => s.useFactCheck);
  const useCivicRally = useGameStore((s) => s.useCivicRally);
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
  const nearbyBody = useGameStore((s) => s.nearbyBody);
  const nearbyKillTarget = useGameStore((s) => s.nearbyKillTarget);
  const nearbyObrodhSlip = useGameStore((s) => s.nearbyObrodhSlip);
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const isSoundMuted = useGameStore((s) => s.isSoundMuted);
  const toastMessage = useGameStore((s) => s.toastMessage);
  const toastTone = useGameStore((s) => s.toastTone);
  const leaveRoom = useGameStore((s) => s.leaveRoom);
  const toggleMap = useGameStore((s) => s.toggleMap);
  const toggleSoundMuted = useGameStore((s) => s.toggleSoundMuted);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const openCctv = useGameStore((s) => s.openCctv);
  const openTransitPicker = useGameStore((s) => s.openTransitPicker);
  const toggleToilet = useGameStore((s) => s.toggleToilet);
  const myHiddenInToiletId = useGameStore((s) => s.myHiddenInToiletId);
  const toiletEjectAt = useGameStore((s) => s.toiletEjectAt);
  const showToast = useGameStore((s) => s.showToast);

  const { isTouch, isCompact } = useViewportFlags();
  const [copied, setCopied] = useState(false);
  const canToggleFullscreen = isFullscreenSupported() && !isStandalonePwa();
  const [isFullscreen, setIsFullscreen] = useState(() => isCurrentlyFullscreen());
  const [tasksExpanded, setTasksExpanded] = useState(() => !isCompactViewport());
  const prevCompactRef = useRef(isCompact);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [killFlashActive, setKillFlashActive] = useState(false);

  useEffect(() => {
    if (!canToggleFullscreen) return;
    return subscribeFullscreenChange(setIsFullscreen);
  }, [canToggleFullscreen]);

  useEffect(() => {
    if (localKillFlashSeq === 0) return;
    setKillFlashActive(true);
    const id = window.setTimeout(() => setKillFlashActive(false), 320);
    return () => window.clearTimeout(id);
  }, [localKillFlashSeq]);

  useEffect(() => {
    if (isCompact && !prevCompactRef.current) {
      setTasksExpanded(false);
    }
    prevCompactRef.current = isCompact;
  }, [isCompact]);

  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const handleUseAction = useCallback(() => {
    const state = useGameStore.getState();

    // Pressing USE / Space while hidden in a Public Toilet exits immediately
    if (state.myHiddenInToiletId !== '') {
      toggleToilet(state.myHiddenInToiletId);
      return;
    }

    const ghostNow = state.isDetained || state.isKilled;

    // Inspect Obrodh Slip for alive Coalition players
    if (
      state.phase === 'street' &&
      !ghostNow &&
      state.myRole &&
      isCoalitionRole(state.myRole) &&
      state.nearbyObrodhSlip
    ) {
      inspectObrodhSlip(state.nearbyObrodhSlip.slipId);
      return;
    }

    const item = state.nearbyInteractable;
    if (!item) {
      return;
    }

    // Fast Transit & Public Toilets work in BOTH lobby (preview/playtest) and street
    if (item.kind === 'transit' && !ghostNow) {
      if (
        state.activeObrodhInteractableId === item.id &&
        state.obrodhExpiresAtMs > Date.now()
      ) {
        showToast('🚧 Station blocked by Street Obrodh barricade!', 'danger');
        return;
      }
      openTransitPicker(item.id);
      return;
    }
    if (item.kind === 'public_toilet' && !ghostNow) {
      toggleToilet(item.id);
      return;
    }

    if (state.phase !== 'street') {
      if (state.phase === 'lobby') {
        showToast(`Preview: ${item.label} (start match to interact)`, 'info');
      }
      return;
    }

    if (item.kind === 'bell' && !ghostNow) {
      callBoithok();
      return;
    }

    // Sabotage repair consoles ALWAYS take priority over any assigned task
    if (!ghostNow && state.activeSabotage !== '') {
      if (
        state.activeSabotage === 'desco_blackout' &&
        item.id === 'desco_master_breaker'
      ) {
        startSabotageFix('desco_blackout');
        return;
      }
      if (
        state.activeSabotage === 'bus_arson' &&
        item.id === 'bus_arson_spot'
      ) {
        startSabotageFix('bus_arson');
        return;
      }
      if (state.activeSabotage === 'rooppur_grid_trip') {
        if (item.id === 'rooppur_console_left') {
          startSabotageFix('rooppur_grid_trip', 'left');
          return;
        }
        if (item.id === 'rooppur_console_right') {
          startSabotageFix('rooppur_grid_trip', 'right');
          return;
        }
      }
      if (
        state.activeSabotage === 'wasa_flood' &&
        item.id === 'wasa_pressure_valve'
      ) {
        startSabotageFix('wasa_flood');
        return;
      }
    }

    if (
      !ghostNow &&
      state.activeBazaarEvent !== '' &&
      item.id === BAZAAR_EVENTS[state.activeBazaarEvent].interactableId
    ) {
      setActiveModal('bazaar_stabilize');
      return;
    }

    const task = findAssignedTaskAtInteractable(
      item.id,
      state.assignedTasks,
      state.completedTasks,
      state.taskSteps,
    );
    if (task) {
      if (ghostNow && (!state.myRole || !isCoalitionRole(state.myRole))) {
        return;
      }
      if (
        !ghostNow &&
        state.activeObrodhInteractableId === item.id &&
        state.obrodhExpiresAtMs > Date.now()
      ) {
        showToast('🚧 Blocked by Street Obrodh barricade!', 'danger');
        return;
      }
      startTask(task.id);
      return;
    }

    if (!ghostNow && item.kind === 'cctv') {
      openCctv();
      return;
    }

    if (!ghostNow && item.kind === 'radar') {
      openRadar();
      return;
    }

    if (
      !ghostNow &&
      item.id === 'bus_chada_booth' &&
      state.myRole === 'muscle'
    ) {
      skimChada();
      return;
    }

    if (
      !ghostNow &&
      item.kind === 'vent' &&
      state.myRole &&
      isImpostorRole(state.myRole)
    ) {
      if (state.activeSabotage === 'wasa_flood') {
        showToast('ড্রেন পানিতে ডুবে গেছে — ভেন্ট বন্ধ!', 'danger');
      } else {
        setVentPickerOriginId(item.id);
      }
      return;
    }

    showToast(`Near: ${item.label}`, 'info');
  }, [
    callBoithok,
    inspectObrodhSlip,
    openCctv,
    openRadar,
    openTransitPicker,
    setActiveModal,
    setVentPickerOriginId,
    showToast,
    skimChada,
    startSabotageFix,
    startTask,
    toggleToilet,
  ]);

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

      if (
        (key === 'm' || event.key === 'Tab') &&
        state.activeModal === null &&
        !state.isCctvOpen
      ) {
        event.preventDefault();
        toggleMap();
        return;
      }
      if (key === 'escape' && state.isMapOpen) {
        event.preventDefault();
        setMapOpen(false);
        return;
      }
      if (state.activeModal !== null || state.isMapOpen || state.isCctvOpen) {
        return;
      }

      const ghostNow = state.isDetained || state.isKilled;
      if (
        event.code === 'Space' &&
        (state.phase === 'lobby' || state.phase === 'street')
      ) {
        if (
          state.myHiddenInToiletId !== '' ||
          state.nearbyInteractable ||
          state.nearbyObrodhSlip
        ) {
          event.preventDefault();
          handleUseAction();
        }
      } else if (key === 'r' && state.phase === 'street' && !ghostNow) {
        event.preventDefault();
        if (state.nearbyBody) {
          reportBody(state.nearbyBody.bodyId);
        } else {
          callBoithok();
        }
      } else if (
        key === 'q' &&
        state.phase === 'street' &&
        !ghostNow &&
        (state.myRole === 'sheikh_hasina' || state.myRole === 'chhatra_league')
      ) {
        event.preventDefault();
        setActiveModal('sabotage_menu');
      } else if (
        key === 'q' &&
        state.phase === 'street' &&
        !ghostNow &&
        state.myRole === 'pm_modi'
      ) {
        event.preventDefault();
        setActiveModal('bkash_bribe');
      } else if (
        key === 'f' &&
        state.phase === 'street' &&
        !ghostNow &&
        state.myRole === 'sheikh_hasina'
      ) {
        event.preventDefault();
        setActiveModal('hasina_gaslight');
      } else if (
        key === 'f' &&
        state.phase === 'street' &&
        !ghostNow &&
        state.myRole === 'chhatra_league'
      ) {
        event.preventDefault();
        useClObrodh();
      } else if (
        key === 'f' &&
        state.phase === 'street' &&
        !ghostNow &&
        state.myRole === 'pm_modi'
      ) {
        event.preventDefault();
        setActiveModal('modi_leverage');
      } else if (
        key === 'q' &&
        state.phase === 'street' &&
        !ghostNow &&
        state.myRole === 'journalist'
      ) {
        event.preventDefault();
        useFactCheck();
      } else if (
        key === 'q' &&
        state.phase === 'street' &&
        !ghostNow &&
        state.myRole === 'student_lead'
      ) {
        event.preventDefault();
        useCivicRally();
      } else if (
        key === 'v' &&
        state.phase === 'street' &&
        !ghostNow &&
        state.myRole &&
        isImpostorRole(state.myRole) &&
        state.nearbyInteractable?.kind === 'vent'
      ) {
        event.preventDefault();
        if (state.activeSabotage === 'wasa_flood') {
          showToast('ড্রেন পানিতে ডুবে গেছে — ভেন্ট বন্ধ!', 'danger');
        } else {
          setVentPickerOriginId(
            state.ventPickerOriginId ? null : state.nearbyInteractable.id,
          );
        }
      } else if (
        key === 'e' &&
        state.phase === 'street' &&
        !ghostNow &&
        state.myRole &&
        isImpostorRole(state.myRole)
      ) {
        if (state.nearbyKillTarget) {
          event.preventDefault();
          killPlayer(state.nearbyKillTarget.sessionId);
        }
      } else if (
        key === 'e' &&
        state.phase === 'street' &&
        !ghostNow &&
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
    reportBody,
    killPlayer,
    useClObrodh,
    setVentPickerOriginId,
    skimChada,
    useFactCheck,
    useCivicRally,
    startSabotageFix,
    openRadar,
    showToast,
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
  const graceWait = Math.max(0, Math.ceil((sabotageGraceUntilMs - nowTs) / 1000));
  const effectiveSabWait = Math.max(sabWait, graceWait);
  const ventWait = Math.max(0, Math.ceil((ventReadyAt - nowTs) / 1000));
  const chadaWait = Math.max(0, Math.ceil((chadaReadyAt - nowTs) / 1000));
  const killWait = Math.max(0, Math.ceil((killReadyAtMs - nowTs) / 1000));
  const secondaryWait = Math.max(0, Math.ceil((secondaryReadyAtMs - nowTs) / 1000));
  const bribeWait = Math.max(0, Math.ceil((bribeReadyAt - nowTs) / 1000));
  const abilityWait = Math.max(0, Math.ceil((abilityReadyAt - nowTs) / 1000));
  const rallyLeft =
    rallyZoneId !== '' && rallyEndsAt > 0
      ? Math.max(0, Math.ceil((rallyEndsAt - nowTs) / 1000))
      : 0;
  const bellWait = Math.max(0, Math.ceil((boithokReadyAt - nowTs) / 1000));
  const arsonLeft =
    activeSabotage === 'bus_arson' && sabotageEndsAt > 0
      ? Math.max(0, Math.ceil((sabotageEndsAt - nowTs) / 1000))
      : 0;
  const rooppurLeft =
    activeSabotage === 'rooppur_grid_trip' && sabotageEndsAt > 0
      ? Math.max(0, Math.ceil((sabotageEndsAt - nowTs) / 1000))
      : 0;
  const rooppurLLatch = Math.max(0, Math.ceil((rooppurLeftLatchUntilMs - nowTs) / 1000));
  const rooppurRLatch = Math.max(0, Math.ceil((rooppurRightLatchUntilMs - nowTs) / 1000));

  const canReportBody =
    phase === 'street' &&
    !isGhostLocal &&
    myHiddenInToiletId === '' &&
    nearbyBody !== null;

  const canRingBell =
    phase === 'street' &&
    !isGhostLocal &&
    !canReportBody &&
    emergencyCallsLeft > 0 &&
    bellWait === 0 &&
    activeSabotage === '' &&
    !(activeObrodhInteractableId === 'boithok_bell' && obrodhExpiresAtMs > nowTs) &&
    nearbyInteractable?.kind === 'bell';

  const canVentHere =
    phase === 'street' &&
    !isGhostLocal &&
    myRole !== null &&
    isImpostorRole(myRole) &&
    nearbyInteractable?.kind === 'vent' &&
    activeSabotage !== 'wasa_flood' &&
    ventWait === 0;

  const canKillHere =
    phase === 'street' &&
    !isGhostLocal &&
    myHiddenInToiletId === '' &&
    myRole !== null &&
    isImpostorRole(myRole) &&
    killWait === 0 &&
    nearbyKillTarget !== null;

  const modiAllTeammatesDown =
    myRole === 'pm_modi' &&
    teammates.length > 0 &&
    teammates.every((t) => {
      const p = roster.find((r) => r.sessionId === t.sessionId);
      return !p || p.isDetained || p.isKilled || p.isDisconnected;
    });

  const isDefuseSpot =
    phase === 'street' &&
    !isGhostLocal &&
    activeSabotage !== '' &&
    nearbyInteractable !== null &&
    SABOTAGE_DEFINITIONS[activeSabotage].fixInteractableIds.includes(
      nearbyInteractable.id,
    );

  const isFrozen = curfewFrozenUntil > nowTs;
  const curfewLeft = isFrozen
    ? Math.max(0, Math.ceil((curfewFrozenUntil - nowTs) / 1000))
    : 0;
  const bazaarMeta =
    activeBazaarEvent !== '' ? BAZAAR_EVENTS[activeBazaarEvent] : null;
  const bazaarLeft =
    bazaarMeta && bazaarEventEndsAt > 0
      ? Math.max(0, Math.ceil((bazaarEventEndsAt - nowTs) / 1000))
      : 0;
  const isBazaarSpot =
    phase === 'street' &&
    !isGhostLocal &&
    !isDefuseSpot &&
    bazaarMeta !== null &&
    nearbyInteractable?.id === bazaarMeta.interactableId;

  const toiletLeftSec =
    myHiddenInToiletId !== '' && toiletEjectAt > 0
      ? Math.max(0, Math.ceil((toiletEjectAt - nowTs) / 1000))
      : 0;

  const nearbyMatchedTask =
    phase === 'street' && nearbyInteractable && !isDefuseSpot && !isBazaarSpot
      ? findAssignedTaskAtInteractable(
          nearbyInteractable.id,
          assignedTasks,
          completedTasks,
          taskSteps,
        )
      : undefined;

  const useButtonSublabel = (() => {
    if (myHiddenInToiletId !== '') return 'Exit Booth';
    if (
      phase === 'street' &&
      !isGhostLocal &&
      myRole &&
      isCoalitionRole(myRole) &&
      nearbyObrodhSlip
    ) {
      return 'Obrodh Slip';
    }
    if (nearbyMatchedTask?.isChain && nearbyMatchedTask.steps) {
      const stepIdx = taskSteps[nearbyMatchedTask.id] ?? 0;
      const step = getActiveTaskStep(nearbyMatchedTask, stepIdx);
      if (step) {
        return `Chain ${step.stepIndex + 1}/${nearbyMatchedTask.steps.length}: ${step.titleEn}`;
      }
    }
    if (nearbyInteractable) return nearbyInteractable.label;
    return '[Space]';
  })();

  const useButtonLabel =
    myHiddenInToiletId !== ''
      ? 'EXIT'
      : phase === 'street' &&
          !isGhostLocal &&
          myRole &&
          isCoalitionRole(myRole) &&
          nearbyObrodhSlip
        ? 'INSPECT'
        : nearbyInteractable?.kind === 'transit'
          ? 'TRANSIT'
          : nearbyInteractable?.kind === 'public_toilet'
            ? 'HIDE'
            : isDefuseSpot
              ? 'FIX'
              : isBazaarSpot
                ? 'RESOLVE'
                : phase === 'street' && myRole && isImpostorRole(myRole)
                  ? 'FAKE'
                  : 'USE';

  const checklistTasks =
    phase === 'street' && assignedTasks.length > 0
      ? assignedTasks
      : ALL_PHASE1_TASKS;

  const actionBtnSize =
    isCompact || isTouch ? 'h-15 w-15.5 min-h-11' : 'h-18.5 w-19.5';
  const actionIconSize = isCompact || isTouch ? 'mb-0.5 h-5 w-5' : 'mb-1 h-5 w-5';
  const showHotkeys = !isTouch;

  const reportButton = (
    <button
      type="button"
      onClick={() => {
        if (canReportBody && nearbyBody) {
          reportBody(nearbyBody.bodyId);
        } else {
          callBoithok();
        }
      }}
      disabled={isGhostLocal || phase !== 'street'}
      title={
        isGhostLocal
          ? 'OSD Ghosts cannot report or call a Boithok'
          : canReportBody && nearbyBody
            ? `Report ${nearbyBody.victimName}'s body!`
            : canRingBell
              ? 'Ring Gol-Table Boithok Bell!'
              : bellWait > 0
                ? `Bell cooldown: ${bellWait}s`
                : emergencyCallsLeft <= 0
                  ? 'No Boithok calls left'
                  : 'Go to Secretariat Bell or near a Body'
      }
      className={
        canReportBody
          ? `flex ${actionBtnSize} animate-pulse cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-panic p-1 text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5`
          : canRingBell
            ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-amber-500 p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5`
            : `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/85 p-1 text-slate-700 opacity-75 shadow-[0_4px_0_0_#090d16] disabled:cursor-not-allowed disabled:opacity-50`
      }
    >
      <Megaphone className={actionIconSize} />
      <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
        {canReportBody
          ? 'REPORT'
          : canRingBell
            ? 'BELL'
            : bellWait > 0 && phase === 'street'
              ? `${bellWait}s`
              : 'REPORT'}
      </span>
      {(canReportBody || canRingBell || showHotkeys) && (
        <span className="mt-0.5 font-mono text-[9px]">
          {canReportBody ? 'BODY! [R]' : canRingBell ? 'BELL! [R]' : '[R]'}
        </span>
      )}
    </button>
  );

  const safePad = isCompact ? '0.5rem' : '0.75rem';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between select-none"
      style={{
        paddingTop: `max(${safePad}, env(safe-area-inset-top, 0px))`,
        paddingRight: `max(${safePad}, env(safe-area-inset-right, 0px))`,
        paddingBottom: `max(${safePad}, env(safe-area-inset-bottom, 0px))`,
        paddingLeft: `max(${safePad}, env(safe-area-inset-left, 0px))`,
      }}
    >
      {/* Top 3-Column Non-Overlapping Header Row */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* TOP-LEFT: Bars + Live Collapsible Task Checklist */}
        <div
          className={`pointer-events-auto flex shrink-0 flex-col gap-1.5 ${
            isCompact ? 'w-40 sm:w-44' : 'w-60'
          }`}
        >
          <div
            className={`rounded-2xl border-[3px] border-outline bg-amber-50/95 shadow-[0_4px_0_0_#090d16] ${
              isCompact ? 'p-1.5' : 'p-2.5'
            }`}
          >
            <div
              className={`mb-0.5 flex items-center justify-between font-extrabold tracking-wide uppercase text-outline ${
                isCompact ? 'text-[9px]' : 'mb-1 text-[11px]'
              }`}
            >
              <span>Total Tasks</span>
              <span className="font-mono">{taskPercent}%</span>
            </div>
            <div
              className={`relative w-full overflow-hidden rounded-lg border-2 border-outline bg-slate-800 ${
                isCompact ? 'h-3' : 'h-4'
              }`}
            >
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

            <div
              className={`mb-0.5 flex items-center justify-between font-extrabold tracking-wide uppercase text-outline ${
                isCompact ? 'mt-1 text-[9px]' : 'mt-2 mb-1 text-[11px]'
              }`}
            >
              <span>Return Panic</span>
              <span className="font-mono text-panic">{panicPercent}%</span>
            </div>
            <div
              className={`relative w-full overflow-hidden rounded-lg border-2 border-outline bg-slate-800 ${
                isCompact ? 'h-3' : 'h-4'
              }`}
            >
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
              className={`flex w-full cursor-pointer items-center justify-between font-extrabold tracking-wide uppercase text-outline ${
                isCompact
                  ? 'min-h-8.5 px-2.5 py-1 text-[10px]'
                  : 'min-h-9 px-3 py-1.5 text-[11px]'
              }`}
            >
              <span>
                Ward Tasks{' '}
                {phase === 'street' && myRole && !isCoalitionRole(myRole)
                  ? `(Fake ${completedTasks.length}/${checklistTasks.length})`
                  : `(${completedTasks.length}/${checklistTasks.length})`}
              </span>
              {tasksExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {tasksExpanded && (
              <ul className="max-h-[42dvh] space-y-1.5 overflow-y-auto border-t-2 border-outline/20 px-2.5 pt-1.5 pb-2 text-xs font-bold text-outline sm:px-3 sm:pb-2.5">
                {checklistTasks.map((taskId) => {
                  const def = TASK_DEFINITIONS[taskId];
                  const isDone = completedTasks.includes(taskId);
                  const stepIdx = def.isChain ? (taskSteps[taskId] ?? 0) : 0;
                  const activeStep = def.isChain
                    ? getActiveTaskStep(def, stepIdx)
                    : undefined;
                  const targetZoneId = getTaskTargetZoneId(def, stepIdx);
                  const zMeta = getZoneMeta(targetZoneId);
                  const zoneLabel = zMeta.label.split(' & ')[0];
                  const transitTag = activeStep
                    ? TRANSIT_HINT_TAGS[activeStep.transitHint]
                    : '';
                  return (
                    <li
                      key={taskId}
                      className={`flex items-start gap-1.5 leading-snug ${
                        isDone ? 'text-emerald-700 line-through opacity-80' : ''
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 border-outline ${
                          isDone
                            ? 'bg-civic text-outline'
                            : def.isChain
                              ? 'bg-amber-300 text-outline'
                              : 'bg-white'
                        }`}
                      >
                        {isDone && <Check className="h-3 w-3 stroke-3" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-1">
                          <span className="font-bangla">{def.isChain ? def.banglaLabel : def.label}</span>
                          {def.isChain && def.steps && (
                            <span
                              className={`inline-flex items-center rounded border border-outline px-1 py-px font-mono text-[9px] font-extrabold no-underline ${
                                isDone
                                  ? 'bg-emerald-200 text-emerald-900'
                                  : 'bg-amber-300 text-outline'
                              }`}
                            >
                              {isDone
                                ? `${def.steps.length}/${def.steps.length}`
                                : `${stepIdx + 1}/${def.steps.length}`}
                            </span>
                          )}
                        </span>
                        <span className="block text-[10px] font-semibold text-slate-600 no-underline">
                          {zoneLabel}{' '}
                          <span className="font-bangla">({zMeta.banglaLabel})</span>
                          {transitTag && !isDone && (
                            <span className="ml-1 rounded bg-slate-200 px-1 py-px font-mono text-[9px] font-bold text-slate-800">
                              {transitTag}
                            </span>
                          )}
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
        <div className="pointer-events-none flex min-w-0 flex-1 flex-col items-center gap-1.5">
          {isGhostLocal && phase === 'street' && (
            <div className="inline-flex items-center gap-1.5 rounded-full border-[3px] border-outline bg-cyan-300 px-3 py-0.5 font-mono text-[10px] font-extrabold tracking-wider text-outline uppercase shadow-[0_3px_0_0_#090d16] sm:px-3.5 sm:py-1 sm:text-xs">
              <Ghost className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{isKilled ? 'OSD Ghost (Killed)' : 'OSD Ghost'}</span>
            </div>
          )}

          {breakingNews && (
            <div
              role="alert"
              className="pointer-events-none flex max-w-xl flex-col items-center rounded-2xl border-[3px] border-outline bg-red-700 px-3.5 py-1.5 text-center text-white shadow-[0_4px_0_0_#090d16]"
            >
              <span className="font-mono text-[9px] font-extrabold tracking-widest uppercase text-yellow-300">
                📺 BREAKING NEWS
              </span>
              <span className="font-display text-xs font-bold leading-snug sm:text-sm">
                {breakingNews.headline}
              </span>
              <span className="font-bangla text-[11px] font-bold text-amber-100">
                {breakingNews.banglaHeadline}
              </span>
            </div>
          )}

          <div
            className={`pointer-events-auto flex max-w-full flex-wrap items-center justify-center rounded-2xl border-[3px] border-outline bg-amber-50/95 text-outline shadow-[0_4px_0_0_#090d16] ${
              isCompact ? 'gap-1.5 px-2.5 py-1' : 'gap-2 px-4 py-2'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span
                className={`truncate font-display font-bold leading-none ${
                  isCompact ? 'max-w-27.5 text-xs' : 'text-sm'
                }`}
              >
                {zoneMeta.label}
              </span>
              {!isCompact && (
                <span className="font-bangla rounded-md border-2 border-outline bg-yellow-200 px-1.5 py-0.5 text-xs font-bold leading-none">
                  {zoneMeta.banglaLabel}
                </span>
              )}
            </div>
            <span className="hidden h-4 w-0.5 bg-outline/25 sm:inline-block" />
            <span
              className={`font-mono font-bold ${
                isCompact ? 'text-[10px]' : 'text-xs'
              } ${
                inflation >= BAZAAR_CONFIG.HIGH_INFLATION_PANIC_THRESHOLD
                  ? 'animate-pulse rounded bg-panic px-1.5 py-0.5 text-white'
                  : inflation >= 1.5
                    ? 'text-amber-600'
                    : 'text-amber-800'
              }`}
              title={
                inflation >= BAZAAR_CONFIG.HIGH_INFLATION_PANIC_THRESHOLD
                  ? 'High inflation is raising Return Panic!'
                  : undefined
              }
            >
              {isCompact
                ? `${inflation.toFixed(2)}x${inflation >= BAZAAR_CONFIG.HIGH_INFLATION_PANIC_THRESHOLD ? '🔥' : ''}`
                : `INFLATION: ${inflation.toFixed(2)}x${inflation >= BAZAAR_CONFIG.HIGH_INFLATION_PANIC_THRESHOLD ? ' 🔥' : ''}`}
            </span>
            <span className="hidden h-4 w-0.5 bg-outline/25 sm:inline-block" />
            <span
              className={`inline-flex items-center gap-0.5 font-mono font-bold ${
                isCompact ? 'text-[10px]' : 'text-xs'
              } ${descoPower === 0 ? 'text-panic' : 'text-emerald-700'}`}
            >
              <Zap className={isCompact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
              {isCompact ? `${Math.round(descoPower)}%` : `DESCO: ${Math.round(descoPower)}%`}
            </span>
          </div>

          {activeSabotage !== '' && (
            <div
              role="alert"
              className={`animate-pulse rounded-2xl border-[3px] border-outline text-center font-display font-bold tracking-wide uppercase shadow-[0_4px_0_0_#090d16] ${
                activeSabotage === 'wasa_flood'
                  ? 'bg-sky-600 text-white'
                  : activeSabotage === 'rooppur_grid_trip'
                    ? 'bg-cyan-400 text-outline'
                    : 'bg-panic text-white'
              } ${isCompact ? 'px-2.5 py-1 text-[10px]' : 'px-4 py-1.5 text-xs sm:text-sm'}`}
            >
              {activeSabotage === 'desco_blackout'
                ? '⚡ DESCO BLACKOUT — Reset Master Breaker at DESCO HQ!'
                : activeSabotage === 'bus_arson'
                  ? `🔥 BUS ARSON — Defuse at Bus Stand in ${arsonLeft}s!`
                  : activeSabotage === 'rooppur_grid_trip'
                    ? `☢️ ROOPPUR GRID TRIP — ${rooppurLeft}s! [L:${rooppurLLatch > 0 ? `${rooppurLLatch}s` : 'OPEN'} | R:${rooppurRLatch > 0 ? `${rooppurRLatch}s` : 'OPEN'}]`
                    : '🌊 WASA FLOOD — Vents Closed! Drain Valve at WASA HQ!'}
            </div>
          )}

          {bazaarMeta && (
            <div
              role="status"
              className={`flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border-[3px] border-outline text-center font-display font-bold shadow-[0_3px_0_0_#090d16] ${
                bazaarMeta.kind === 'tcb_subsidy_drop'
                  ? 'bg-emerald-300 text-outline'
                  : 'bg-amber-300 text-outline'
              } ${isCompact ? 'px-2 py-0.5 text-[10px]' : 'px-3.5 py-1 text-xs'}`}
            >
              <span>🛒 {bazaarMeta.label}</span>
              {!isCompact && (
                <span className="font-bangla text-[11px]">
                  ({bazaarMeta.banglaLabel})
                </span>
              )}
              <span className="rounded border border-outline bg-white px-1.5 py-0.5 font-mono text-[9px] uppercase">
                {getZoneMeta(bazaarMeta.zoneId).label.split(' & ')[0]} &bull;{' '}
                {bazaarLeft}s
              </span>
            </div>
          )}

          {rallyZoneId !== '' && (
            <div
              role="status"
              className={`rounded-2xl border-[3px] border-outline bg-emerald-400 text-center font-display font-bold tracking-wide text-outline uppercase shadow-[0_4px_0_0_#090d16] ${
                isCompact ? 'px-2.5 py-0.5 text-[10px]' : 'px-3.5 py-1 text-xs'
              }`}
            >
              📣 RALLY ({getZoneMeta(rallyZoneId).label.split(' & ')[0]}) —{' '}
              {rallyLeft}s
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Wallet + Room Code + MAP + LEAVE */}
        <div
          className={`pointer-events-auto flex shrink-0 flex-wrap items-center justify-end ${
            isCompact ? 'max-w-57.5 gap-1' : 'gap-2'
          }`}
        >
          <div
            className={`flex min-h-11 items-center gap-1 rounded-2xl border-[3px] border-outline bg-chada font-mono font-bold text-outline shadow-[0_4px_0_0_#090d16] ${
              isCompact ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'
            }`}
          >
            <span className="font-bangla text-sm leading-none sm:text-base">৳</span>
            <span>{Math.round(walletTk)}</span>
          </div>

          <button
            type="button"
            onClick={() => void handleCopy()}
            title="Copy shareable invite link"
            className={`flex min-h-11 cursor-pointer items-center gap-1 rounded-2xl border-[3px] border-outline bg-amber-50 font-mono font-bold text-outline shadow-[0_4px_0_0_#090d16] transition-transform active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] ${
              isCompact ? 'px-2 py-1 text-[10px]' : 'px-3 py-1.5 text-xs'
            }`}
          >
            <span>
              {isCompact
                ? roomCode
                : `${roomCode} (${playerCount}/${ROOM_CONSTANTS.MAX_PLAYERS})`}
            </span>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-civic" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleSoundMuted}
            aria-label={isSoundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            aria-pressed={isSoundMuted}
            title={isSoundMuted ? 'Unmute SFX' : 'Mute SFX'}
            className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline font-display font-bold shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] ${
              isSoundMuted
                ? 'bg-slate-300 text-slate-700'
                : 'bg-amber-50 text-outline'
            }`}
          >
            {isSoundMuted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          {canToggleFullscreen && (
            <button
              type="button"
              onClick={() => void toggleFullscreen({ lockLandscape: isTouch })}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              aria-pressed={isFullscreen}
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen (Hide Browser Bars)'}
              className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline font-display font-bold shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] ${
                isFullscreen
                  ? 'bg-civic text-outline'
                  : 'bg-amber-50 text-outline'
              }`}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={toggleMap}
            aria-pressed={isMapOpen}
            className={`flex min-h-11 cursor-pointer items-center gap-1 rounded-2xl border-[3px] border-outline bg-blue-500 font-display font-bold text-white shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] ${
              isCompact ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
            }`}
          >
            <MapIcon className="h-4 w-4" />
            <span>{showHotkeys && !isCompact ? 'MAP [M]' : 'MAP'}</span>
          </button>

          <button
            type="button"
            onClick={() => void leaveRoom()}
            aria-label="Leave room"
            className={`flex min-h-11 cursor-pointer items-center gap-1 rounded-2xl border-[3px] border-outline bg-panic font-display font-bold text-white shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] ${
              isCompact ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
            }`}
          >
            <LogOut className="h-4 w-4" />
            <span className={isCompact ? 'hidden sm:inline' : ''}>LEAVE</span>
          </button>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="flex items-end justify-between gap-2 sm:gap-4">
        {/* Bottom-Left: Secret Role Pill + Hint */}
        <div
          className={`flex flex-col items-start gap-2 ${
            isTouch ? 'ml-32' : ''
          }`}
        >
          {phase === 'street' && roleMeta && (
            <div className="pointer-events-auto flex min-h-11 items-center gap-1.5 rounded-2xl border-[3px] border-outline bg-amber-50/95 px-2.5 py-1 text-outline shadow-[0_4px_0_0_#090d16] sm:gap-2 sm:px-3 sm:py-1.5">
              {hideRoleBadge ? (
                <span className="font-mono text-[10px] font-bold uppercase text-slate-600 sm:text-xs">
                  Hidden
                </span>
              ) : (
                <span
                  className={`rounded-lg border-2 border-outline px-2 py-0.5 text-[10px] font-extrabold uppercase sm:px-2.5 sm:text-xs ${
                    myRole === 'db_inspector' ||
                    (myRole !== null && isImpostorRole(myRole)) ||
                    myRole === 'journalist'
                      ? 'text-white'
                      : 'text-outline'
                  }`}
                  style={{ backgroundColor: roleMeta.color }}
                >
                  {roleMeta.title}
                </span>
              )}
              <button
                type="button"
                onClick={toggleHideRoleBadge}
                aria-label={hideRoleBadge ? 'Show role badge' : 'Hide role badge'}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 border-outline bg-white text-outline active:translate-y-px"
              >
                {hideRoleBadge ? (
                  <Eye className="h-4 w-4" />
                ) : (
                  <EyeOff className="h-4 w-4" />
                )}
              </button>
            </div>
          )}

          {showHotkeys && (
            <div className="pointer-events-none flex items-center gap-2">
              <div className="rounded-xl border-[3px] border-outline bg-amber-50/90 px-3 py-1.5 text-xs font-bold text-outline shadow-[0_3px_0_0_#090d16]">
                WASD / Arrows &bull; Tab/M Map &bull; Space Use &bull; R Bell
              </div>
              <div className="hidden items-center gap-1 rounded-xl border-[3px] border-outline bg-civic/90 px-2.5 py-1.5 font-mono text-xs font-bold text-outline shadow-[0_3px_0_0_#090d16] md:inline-flex">
                <Users className="h-3.5 w-3.5" />
                <span>{playerCount}</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom-Center: Curfew Hold + Public Toilet Banner + Toast + Lobby Start Bar */}
        <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
          {myHiddenInToiletId !== '' && (
            <button
              type="button"
              onClick={() => toggleToilet(myHiddenInToiletId)}
              className="pointer-events-auto flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border-[3px] border-outline bg-cyan-400 px-4 py-1.5 font-display text-xs font-bold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 sm:text-sm"
            >
              <span className="font-bangla">🚽 সুলভ শৌচাগার — ব্যস্ত</span>
              <span className="rounded-lg border-2 border-outline bg-white px-2 py-0.5 font-mono text-[10px]">
                {toiletLeftSec > 0 ? `${toiletLeftSec}s` : 'HIDE'} &bull; EXIT [Space]
              </span>
            </button>
          )}
          {isFrozen && phase === 'street' && (
            <div
              role="alert"
              className="pointer-events-none animate-pulse rounded-2xl border-[3px] border-outline bg-panic px-3.5 py-2 text-center font-display text-xs font-bold uppercase text-white shadow-[0_4px_0_0_#090d16] sm:text-sm"
            >
              🚔 STOPPED BY ARMY PATROL — Release in {curfewLeft}s
            </div>
          )}
          {toastMessage && (
            <div
              role="status"
              className={`pointer-events-none rounded-2xl border-[3px] border-outline px-3 py-1.5 text-center font-display text-xs font-bold shadow-[0_4px_0_0_#090d16] sm:px-4 sm:py-2 sm:text-sm ${TOAST_CLASSES[toastTone]}`}
            >
              {toastMessage}
            </div>
          )}
          <LobbyBar />
        </div>

        {/* Bottom-Right Role-Aware Arcade Action Cluster */}
        <div className="pointer-events-none flex shrink-0 flex-col items-end">
          <VentPickerPopover />
          <div
            className={`pointer-events-auto grid shrink-0 grid-cols-2 ${
              isCompact || isTouch ? 'gap-2' : 'gap-2.5'
            } ${isFrozen ? 'pointer-events-none opacity-45 grayscale' : ''}`}
          >
          {phase === 'street' && myRole && isCoalitionRole(myRole) ? (
            <div className="col-span-2 flex justify-end gap-2 sm:gap-2.5">
              {reportButton}
              {myRole === 'journalist' && (
                <button
                  type="button"
                  onClick={useFactCheck}
                  disabled={isGhostLocal || abilityUsesLeft <= 0 || abilityWait > 0}
                  className={
                    !isGhostLocal && abilityUsesLeft > 0 && abilityWait === 0
                      ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-sky-500 p-1 text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5`
                      : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-700 opacity-75 shadow-[0_4px_0_0_#090d16]`
                  }
                >
                  <Newspaper className={actionIconSize} />
                  <span className="text-[9px] font-extrabold leading-none sm:text-[10px]">
                    {abilityWait > 0 ? `${abilityWait}s` : 'FACT-CHECK'}
                  </span>
                  <span className="mt-0.5 font-mono text-[9px]">
                    {showHotkeys
                      ? `${abilityUsesLeft}/${COALITION_ABILITY_CONFIG.FACT_CHECK_MAX_USES} [Q]`
                      : `${abilityUsesLeft}/${COALITION_ABILITY_CONFIG.FACT_CHECK_MAX_USES}`}
                  </span>
                </button>
              )}
              {myRole === 'student_lead' && (
                <button
                  type="button"
                  onClick={useCivicRally}
                  disabled={
                    isGhostLocal ||
                    abilityUsesLeft <= 0 ||
                    abilityWait > 0 ||
                    rallyZoneId !== ''
                  }
                  className={
                    !isGhostLocal &&
                    abilityUsesLeft > 0 &&
                    abilityWait === 0 &&
                    rallyZoneId === ''
                      ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-emerald-500 p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5`
                      : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-700 opacity-75 shadow-[0_4px_0_0_#090d16]`
                  }
                >
                  <Megaphone className={actionIconSize} />
                  <span className="text-[9px] font-extrabold leading-none sm:text-[10px]">
                    {rallyZoneId !== ''
                      ? `${rallyLeft}s`
                      : abilityWait > 0
                        ? `${abilityWait}s`
                        : 'RALLY'}
                  </span>
                  <span className="mt-0.5 font-mono text-[9px]">
                    {showHotkeys
                      ? `${abilityUsesLeft}/${COALITION_ABILITY_CONFIG.RALLY_MAX_USES} [Q]`
                      : `${abilityUsesLeft}/${COALITION_ABILITY_CONFIG.RALLY_MAX_USES}`}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={handleUseAction}
                disabled={
                  !nearbyInteractable &&
                  !nearbyObrodhSlip &&
                  myHiddenInToiletId === ''
                }
                className={
                  nearbyInteractable ||
                  nearbyObrodhSlip ||
                  myHiddenInToiletId !== ''
                    ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 ${
                        myHiddenInToiletId !== ''
                          ? 'bg-cyan-400 text-outline'
                          : isDefuseSpot
                            ? 'bg-red-400 text-white'
                            : 'bg-yellow-300'
                      }`
                    : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]`
                }
              >
                <Hand className={actionIconSize} />
                <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
                  {useButtonLabel}
                </span>
                {(nearbyInteractable ||
                  nearbyObrodhSlip ||
                  myHiddenInToiletId !== '' ||
                  showHotkeys) && (
                  <span className="mt-0.5 max-w-full truncate px-1 text-[8px] font-bold leading-tight sm:text-[9px]">
                    {useButtonSublabel}
                  </span>
                )}
              </button>
            </div>
          ) : phase === 'street' && myRole && isImpostorRole(myRole) ? (
            <>
              {reportButton}
              <button
                type="button"
                onClick={() => {
                  if (nearbyKillTarget) {
                    killPlayer(nearbyKillTarget.sessionId);
                  }
                }}
                disabled={!canKillHere}
                className={
                  canKillHere
                    ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-red-700 p-1 text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 ${killFlashActive ? 'ring-4 ring-yellow-300' : ''}`
                    : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-red-300/75 p-1 text-red-950 opacity-75 shadow-[0_4px_0_0_#090d16] ${killFlashActive ? 'ring-4 ring-yellow-300' : ''}`
                }
              >
                <Skull className={actionIconSize} />
                <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
                  {killWait > 0 ? `${killWait}s` : 'KILL'}
                </span>
                {showHotkeys && (
                  <span className="mt-0.5 font-mono text-[9px]">[E]</span>
                )}
              </button>
              {myRole === 'pm_modi' ? (
                <button
                  type="button"
                  onClick={() => setActiveModal('bkash_bribe')}
                  disabled={isGhostLocal}
                  className={
                    !isGhostLocal
                      ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-[#e2136e] p-1 text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5`
                      : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]`
                  }
                >
                  <Smartphone className={actionIconSize} />
                  <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
                    {pendingBribeTargetId
                      ? 'WAIT'
                      : bribeWait > 0
                        ? `${bribeWait}s`
                        : 'WIRE'}
                  </span>
                  <span className="mt-0.5 font-mono text-[8px] sm:text-[9px]">
                    {showHotkeys
                      ? `৳${Math.round(modiFunds)} [Q]`
                      : `৳${Math.round(modiFunds)}`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveModal('sabotage_menu')}
                  disabled={
                    isGhostLocal ||
                    activeSabotage !== '' ||
                    effectiveSabWait > 0
                  }
                  className={
                    !isGhostLocal &&
                    activeSabotage === '' &&
                    effectiveSabWait === 0
                      ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-panic p-1 text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5`
                      : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-red-300/80 p-1 text-red-950 opacity-75 shadow-[0_4px_0_0_#090d16]`
                  }
                >
                  <Flame className={actionIconSize} />
                  <span className="text-[9px] font-extrabold leading-none sm:text-[10px]">
                    {effectiveSabWait > 0 ? `${effectiveSabWait}s` : 'SABOTAGE'}
                  </span>
                  {showHotkeys && (
                    <span className="mt-0.5 font-mono text-[9px]">[Q]</span>
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (myRole === 'sheikh_hasina') {
                    setActiveModal('hasina_gaslight');
                  } else if (myRole === 'chhatra_league') {
                    useClObrodh();
                  } else {
                    setActiveModal('modi_leverage');
                  }
                }}
                disabled={
                  isGhostLocal ||
                  secondaryWait > 0 ||
                  (myRole !== 'chhatra_league' && secondaryUsesLeft <= 0)
                }
                className={
                  !isGhostLocal &&
                  secondaryWait === 0 &&
                  (myRole === 'chhatra_league' || secondaryUsesLeft > 0)
                    ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-amber-400 p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5`
                    : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-70 shadow-[0_4px_0_0_#090d16]`
                }
              >
                {myRole === 'sheikh_hasina' ? (
                  <Radio className={actionIconSize} />
                ) : myRole === 'chhatra_league' ? (
                  <Ban className={actionIconSize} />
                ) : (
                  <ShieldAlert className={actionIconSize} />
                )}
                <span className="text-[9px] font-extrabold leading-none sm:text-[10px]">
                  {secondaryWait > 0
                    ? `${secondaryWait}s`
                    : myRole === 'sheikh_hasina'
                      ? 'GASLIGHT'
                      : myRole === 'chhatra_league'
                        ? 'OBRODH'
                        : 'LEVERAGE'}
                </span>
                <span className="mt-0.5 font-mono text-[8px] sm:text-[9px]">
                  {myRole === 'sheikh_hasina'
                    ? `${secondaryUsesLeft}/${HASINA_CONFIG.GASLIGHT_MAX_USES} [F]`
                    : myRole === 'pm_modi'
                      ? `${secondaryUsesLeft}/${PM_MODI_CONFIG.LEVERAGE_MAX_USES} [F]`
                      : '[F]'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeSabotage === 'wasa_flood') {
                    showToast('ড্রেন পানিতে ডুবে গেছে — ভেন্ট বন্ধ!', 'danger');
                    return;
                  }
                  if (nearbyInteractable?.kind === 'vent') {
                    setVentPickerOriginId(nearbyInteractable.id);
                  }
                }}
                disabled={!canVentHere}
                className={
                  canVentHere
                    ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-700 p-1 text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5`
                    : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline ${
                        activeSabotage === 'wasa_flood'
                          ? 'bg-sky-200 text-sky-900'
                          : 'bg-slate-300/80 text-slate-600'
                      } p-1 opacity-75 shadow-[0_4px_0_0_#090d16]`
                }
              >
                <Wind className={actionIconSize} />
                <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
                  {activeSabotage === 'wasa_flood'
                    ? '💧 Flooded'
                    : ventWait > 0
                      ? `${ventWait}s`
                      : 'VENT'}
                </span>
                {showHotkeys && activeSabotage !== 'wasa_flood' && (
                  <span className="mt-0.5 font-mono text-[9px]">[V]</span>
                )}
              </button>
              {myRole === 'pm_modi' && modiAllTeammatesDown && (
                <button
                  type="button"
                  onClick={() => setActiveModal('sabotage_menu')}
                  disabled={
                    isGhostLocal ||
                    activeSabotage !== '' ||
                    effectiveSabWait > 0
                  }
                  className={
                    !isGhostLocal &&
                    activeSabotage === '' &&
                    effectiveSabWait === 0
                      ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-panic p-1 text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5`
                      : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-red-300/80 p-1 text-red-950 opacity-75 shadow-[0_4px_0_0_#090d16]`
                  }
                >
                  <Flame className={actionIconSize} />
                  <span className="text-[9px] font-extrabold leading-none">
                    {effectiveSabWait > 0 ? `${effectiveSabWait}s` : 'SABOTAGE'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={handleUseAction}
                disabled={
                  isGhostLocal ||
                  (!nearbyInteractable && myHiddenInToiletId === '')
                }
                className={
                  !isGhostLocal &&
                  (nearbyInteractable || myHiddenInToiletId !== '')
                    ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 ${
                        myHiddenInToiletId !== ''
                          ? 'bg-cyan-400 text-outline'
                          : isDefuseSpot
                            ? 'bg-red-400 text-white'
                            : 'bg-yellow-300'
                      }`
                    : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]`
                }
              >
                <Hand className={actionIconSize} />
                <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
                  {useButtonLabel}
                </span>
                {(nearbyInteractable || myHiddenInToiletId !== '' || showHotkeys) && (
                  <span className="mt-0.5 max-w-full truncate px-1 text-[8px] font-bold leading-tight sm:text-[9px]">
                    {useButtonSublabel}
                  </span>
                )}
              </button>
            </>
          ) : phase === 'street' && myRole === 'muscle' ? (
            <div className="col-span-2 flex justify-end gap-2 sm:gap-2.5">
              {reportButton}
              <button
                type="button"
                onClick={skimChada}
                disabled={isGhostLocal || chadaWait > 0}
                className={
                  !isGhostLocal && chadaWait === 0
                    ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-chada p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5`
                    : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-amber-200/80 p-1 text-slate-700 opacity-75 shadow-[0_4px_0_0_#090d16]`
                }
              >
                <Coins className={actionIconSize} />
                <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
                  {chadaWait > 0 ? `${chadaWait}s` : 'CHADA'}
                </span>
                {showHotkeys && (
                  <span className="mt-0.5 font-mono text-[10px]">[E]</span>
                )}
              </button>
              <button
                type="button"
                onClick={handleUseAction}
                disabled={
                  isGhostLocal ||
                  (!nearbyInteractable && myHiddenInToiletId === '')
                }
                className={
                  !isGhostLocal &&
                  (nearbyInteractable || myHiddenInToiletId !== '')
                    ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 ${
                        myHiddenInToiletId !== ''
                          ? 'bg-cyan-400 text-outline'
                          : isDefuseSpot
                            ? 'bg-red-400 text-white'
                            : 'bg-yellow-300'
                      }`
                    : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]`
                }
              >
                <Hand className={actionIconSize} />
                <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
                  {useButtonLabel}
                </span>
                {(nearbyInteractable || myHiddenInToiletId !== '' || showHotkeys) && (
                  <span className="mt-0.5 max-w-full truncate px-1 text-[8px] font-bold leading-tight sm:text-[9px]">
                    {useButtonSublabel}
                  </span>
                )}
              </button>
            </div>
          ) : (
            <>
              {reportButton}
              <button
                type="button"
                disabled
                title="Role ability unlocked on match start"
                className={`flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]`}
              >
                <ShieldAlert className={actionIconSize} />
                <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
                  ABILITY
                </span>
                {showHotkeys && (
                  <span className="mt-0.5 font-mono text-[10px]">[Q]</span>
                )}
              </button>
              <button
                type="button"
                disabled
                title="Chada unlocked for Muscle on match start"
                className={`flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]`}
              >
                <Coins className={actionIconSize} />
                <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
                  CHADA
                </span>
                {showHotkeys && (
                  <span className="mt-0.5 font-mono text-[10px]">[E]</span>
                )}
              </button>
              <button
                type="button"
                onClick={handleUseAction}
                disabled={!nearbyInteractable && myHiddenInToiletId === ''}
                className={
                  nearbyInteractable || myHiddenInToiletId !== ''
                    ? `flex ${actionBtnSize} cursor-pointer flex-col items-center justify-center rounded-2xl border-[3px] border-outline p-1 text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 ${
                        myHiddenInToiletId !== '' ? 'bg-cyan-400' : 'bg-yellow-300'
                      }`
                    : `flex ${actionBtnSize} cursor-not-allowed flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-300/80 p-1 text-slate-600 opacity-65 shadow-[0_4px_0_0_#090d16]`
                }
              >
                <Hand className={actionIconSize} />
                <span className="text-[10px] font-extrabold leading-none sm:text-[11px]">
                  {useButtonLabel}
                </span>
                {(nearbyInteractable || myHiddenInToiletId !== '' || showHotkeys) && (
                  <span className="mt-0.5 max-w-full truncate px-1 text-[8px] font-bold leading-tight sm:text-[9px]">
                    {useButtonSublabel}
                  </span>
                )}
              </button>
            </>
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
