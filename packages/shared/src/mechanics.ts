import {
  INTERACTABLES,
  type InteractableDef,
  type ZoneId,
} from './map.js';

export type TaskId =
  | 'swipe_family_card'
  | 'desco_recharge'
  | 'deliver_tcb_oil'
  | 'milon_penalty_kick'
  | 'milon_pump_football'
  | 'milon_cone_drill'
  | 'tongi_raid_evidence'
  | 'tongi_informant_tip'
  | 'tongi_mazar_candle';
export type SabotageKind = 'desco_blackout' | 'bus_arson';
export type ActiveSabotage = '' | SabotageKind;
export type ActionToastTone = 'success' | 'warning' | 'danger' | 'info';

export const ALL_PHASE1_TASKS: readonly TaskId[] = [
  'swipe_family_card',
  'desco_recharge',
  'deliver_tcb_oil',
  'milon_penalty_kick',
  'milon_pump_football',
  'milon_cone_drill',
  'tongi_raid_evidence',
  'tongi_informant_tip',
  'tongi_mazar_candle',
] as const;

export interface TaskDefinition {
  id: TaskId;
  label: string;
  banglaLabel: string;
  interactableId: string;
  zoneId: ZoneId;
  rewardTk: number;
  inflationDelta: number;
}

export const TASK_DEFINITIONS: Record<TaskId, TaskDefinition> = {
  swipe_family_card: {
    id: 'swipe_family_card',
    label: 'Swipe Family Card',
    banglaLabel: 'ফ্যামিলি কার্ড সোয়াইপ',
    interactableId: 'family_card_desk',
    zoneId: 'ward_office',
    rewardTk: 250,
    inflationDelta: -0.1,
  },
  desco_recharge: {
    id: 'desco_recharge',
    label: 'Recharge DESCO Meter',
    banglaLabel: 'ডেসকো মিটার রিচার্জ',
    interactableId: 'desco_meter',
    zoneId: 'karwan_bazar',
    rewardTk: 250,
    inflationDelta: -0.05,
  },
  deliver_tcb_oil: {
    id: 'deliver_tcb_oil',
    label: 'Inspect LPG & TCB Oil',
    banglaLabel: 'এলপিজি ও টিসিবি তেল',
    interactableId: 'lpg_cage',
    zoneId: 'karwan_bazar',
    rewardTk: 300,
    inflationDelta: -0.1,
  },
  milon_penalty_kick: {
    id: 'milon_penalty_kick',
    label: 'Penalty Shootout',
    banglaLabel: 'পেনাল্টি কিক',
    interactableId: 'milon_penalty_kick',
    zoneId: 'khilkhet_lake_city',
    rewardTk: 250,
    inflationDelta: -0.05,
  },
  milon_pump_football: {
    id: 'milon_pump_football',
    label: 'Inflate Match Footballs',
    banglaLabel: 'বল পাম্প করা',
    interactableId: 'milon_pump_football',
    zoneId: 'khilkhet_lake_city',
    rewardTk: 200,
    inflationDelta: -0.05,
  },
  milon_cone_drill: {
    id: 'milon_cone_drill',
    label: 'Cone & Chalk Line Prep',
    banglaLabel: 'কোণ ড্রিল ও চুন মার্কিং',
    interactableId: 'milon_cone_drill',
    zoneId: 'khilkhet_lake_city',
    rewardTk: 250,
    inflationDelta: -0.05,
  },
  tongi_raid_evidence: {
    id: 'tongi_raid_evidence',
    label: 'Collect Stash Evidence',
    banglaLabel: 'গোপন প্রমাণ সংগ্রহ',
    interactableId: 'tongi_raid_evidence',
    zoneId: 'tongi_mazar_bosti',
    rewardTk: 250,
    inflationDelta: -0.08,
  },
  tongi_informant_tip: {
    id: 'tongi_informant_tip',
    label: 'Gather Street Intel',
    banglaLabel: 'বস্তির গোপন তথ্য',
    interactableId: 'tongi_informant_tip',
    zoneId: 'tongi_mazar_bosti',
    rewardTk: 250,
    inflationDelta: -0.05,
  },
  tongi_mazar_candle: {
    id: 'tongi_mazar_candle',
    label: 'Light Mazar Lamps',
    banglaLabel: 'মাজারে মোমবাতি জ্বালানো',
    interactableId: 'tongi_mazar_candle',
    zoneId: 'tongi_mazar_bosti',
    rewardTk: 200,
    inflationDelta: -0.05,
  },
};

export const VENT_CYCLE = [
  'vent_karwan',
  'vent_bus',
  'vent_thana',
  'vent_tongi',
] as const;

export const ACTION_COOLDOWNS_MS = {
  SABOTAGE: 30_000,
  VENT: 5_000,
  CHADA: 18_000,
  BUS_ARSON_DURATION: 35_000,
} as const;

export const CHADA_REWARDS = {
  BOOTH_SKIM: 850,
  PLAYER_EXTORT: 700,
  PLAYER_RANGE: 120,
} as const;

export const INTERACT_GRACE_PX = 24;

export interface CompleteTaskPayload {
  taskId: TaskId;
}

export interface TriggerSabotagePayload {
  kind: SabotageKind;
}

export interface ResolveSabotagePayload {
  kind: SabotageKind;
}

export interface UseVentPayload {
  fromVentId: string;
}

export interface TaskSyncPayload {
  assignedTasks: TaskId[];
  completedTasks: TaskId[];
}

export interface ActionToastPayload {
  message: string;
  tone: ActionToastTone;
}

export interface CooldownSyncPayload {
  sabotageReadyAt: number;
  ventReadyAt: number;
  chadaReadyAt: number;
}

export function calculateCivicStability(
  completedCitizenTasks: number,
  totalCitizenTasks: number,
): number {
  if (!Number.isFinite(totalCitizenTasks) || totalCitizenTasks <= 0) {
    return 0;
  }
  const safeCompleted = Number.isFinite(completedCitizenTasks)
    ? Math.max(0, completedCitizenTasks)
    : 0;
  return Math.min(100, Math.max(0, Math.round((safeCompleted / totalCitizenTasks) * 100)));
}

export function getNextVentId(currentVentId: string): string | null {
  const index = VENT_CYCLE.indexOf(currentVentId as (typeof VENT_CYCLE)[number]);
  if (index === -1) {
    return null;
  }
  return VENT_CYCLE[(index + 1) % VENT_CYCLE.length];
}

export function isWithinInteractRange(
  px: number,
  py: number,
  tx: number,
  ty: number,
  radius: number,
): boolean {
  if (
    !Number.isFinite(px) ||
    !Number.isFinite(py) ||
    !Number.isFinite(tx) ||
    !Number.isFinite(ty) ||
    !Number.isFinite(radius)
  ) {
    return false;
  }
  return Math.hypot(px - tx, py - ty) <= radius + INTERACT_GRACE_PX;
}

export function getInteractableById(id: string): InteractableDef | undefined {
  return INTERACTABLES.find((item) => item.id === id);
}

export function getTaskByInteractableId(
  interactableId: string,
): TaskDefinition | undefined {
  return Object.values(TASK_DEFINITIONS).find(
    (task) => task.interactableId === interactableId,
  );
}
