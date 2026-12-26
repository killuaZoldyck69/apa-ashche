---
id: "004a"
title: "Street Mechanics: Tasks, Sabotages, Vents & Chada"
status: complete
milestone: "Milestone 4A"
---

# Spec 004A: Street Mechanics — Tasks, Sabotages, Vents & Chada

## 1. Goal
Wire all real-time Ward 10 street gameplay strictly server-side with tactile 2D cartoon task toys, **DESCO Blackout** radial lighting fog, **Bus Stand Cocktail Arson** countdown & defusal, cyclic **Storm Vent** teleportation for Sleepers, and **Chada** skimming for Muscle.

## 2. Non-Goals
- No *Gol-Table Boithok* voting tablet, emergency meeting chat, ejection cutscene, or OSD Ghost mode (Part 4B).
- No new npm packages.

## 3. Shared Contract Changes (`packages/shared`)
- New `packages/shared/src/mechanics.ts` (re-exported by `index.ts`):
  - `TaskId`: `'swipe_family_card' | 'desco_recharge' | 'deliver_tcb_oil'`
  - `SabotageKind`: `'desco_blackout' | 'bus_arson'`
  - `TASK_DEFINITIONS`, `ALL_PHASE1_TASKS`, `VENT_CYCLE`, `ACTION_COOLDOWNS_MS`, `CHADA_REWARDS`, `INTERACT_GRACE_PX`.
  - Payloads for `COMPLETE_TASK`, `TRIGGER_SABOTAGE`, `RESOLVE_SABOTAGE`, `USE_VENT`, `TASK_SYNC`, `ACTION_TOAST`, `COOLDOWN_SYNC`.
  - Pure helpers: `calculateCivicStability`, `getNextVentId`, `isWithinInteractRange`, `getInteractableById`, `getTaskByInteractableId`.
- Extend `CLIENT_MESSAGES` and `SERVER_MESSAGES` in `index.ts`.

## 4. Server Authority & Anti-Cheat Rules (`packages/server`)
- `WardRoomState` adds `activeSabotage: string` and `sabotageEndsAt: number`.
- Server-only maps: `playerTasks`, `completedTasks`, `playerCooldowns`.
- All tasks, sabotages, vent teleports, and Chada skims verify `phase === 'street'`, `!isDetained`, secret role (where restricted), proximity (`+24px` network grace buffer), and cooldown timestamps.
- Citizens completing tasks advance `civicStability`, reduce `inflation` (min `1.00`), earn Taka, and trigger win checks. Non-citizens complete fake tasks silently for cover.
- `desco_blackout`: sets `descoPower = 0`, `+8% returnPanic`; fixed at `desco_meter`.
- `bus_arson`: 35s countdown; undefused expiry deals `+30% returnPanic`; defused at `bus_chada_booth`.
- `use_vent`: Sleeper-only cyclic teleport across `VENT_CYCLE`.
- `skim_chada`: Muscle-only skim from `bus_chada_booth` (`+৳850`, `+0.08` inflation, `+5% returnPanic`) or nearby player (up to `৳700`, never below `৳0`).

## 5. Client Architecture & UX (`packages/client`)
- `FamilyCardModal.tsx` (draggable swipe `300ms–1200ms`), `DescoKeypadModal.tsx` (6-digit token keypad for task or blackout restore), `TcbOilModal.tsx` (2.5s hold), `BusArsonDefuseModal.tsx` (2.5s hold), `SabotageMenu.tsx`, `TaskModalHost.tsx`.
- `CourtyardScene.ts`: Phaser 4-safe radial `CanvasTexture` blackout fog (`220px` Citizen/Muscle, `340px` Sleeper), pulsing cartoon flames over the BRTC bus during arson, teleport snap (`>300px`), and input pause while any modal is open.
- `WardHud.tsx`: live `WARD TASKS` checkmarks + `(Fake)` tags, pulsing top-center sabotage crisis banner, live cooldown countdowns on bottom-right buttons + hotkeys (`Space`, `Q`, `V`, `E`), tone-styled toasts.

## 6. Edge Cases
- **Double task completion**: rejected idempotently by server `completedTasks` set.
- **Disconnect mid-match**: clears departing player's task/cooldown maps and recomputes `civicStability` across remaining citizens.
- **Simultaneous / expired arson**: handled atomically inside the 20Hz simulation loop.
- **Vent lerp artifacts**: client snaps sprite position when distance delta exceeds `300px`.

## 7. Checkable Acceptance Criteria
- [x] Unit tests pass for `calculateCivicStability`, `getNextVentId`, and `isWithinInteractRange` (`16/16` total).
- [x] Citizen completing all 3 tasks reaches `civicStability === 100%` and triggers `coalition` / `civic_stability` victory (verified live E2E).
- [x] Sleeper triggering `desco_blackout` sets `descoPower = 0`, `+8% returnPanic`, and Citizen restores it at `desco_meter` (verified live E2E).
- [x] Sleeper using a Storm Vent teleports cleanly to the next vent in `VENT_CYCLE` (verified live E2E: `vent_karwan` → `vent_bus` in `bus_stand`).
- [x] Sleeper triggering `bus_arson` starts the 35s countdown and resolves cleanly at `bus_chada_booth` (verified live E2E).
- [x] `npm run typecheck` exits `0`.
- [x] `npm run build` exits `0`.
