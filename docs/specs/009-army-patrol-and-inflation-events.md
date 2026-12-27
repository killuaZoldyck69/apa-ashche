---
id: "009"
title: "AI Army Patrol Jeep & Dynamic Bazaar Inflation Events"
status: complete
milestone: "Milestone 9"
---

# Spec 009: AI Army Patrol Jeep & Dynamic Bazaar Inflation Events

## 1. Goal
Add dynamic street pressure and economic drama to Dhaka Ward 10 with the **AI Army Patrol Jeep** (deploying at high Return Panic or during `bus_arson`, sweeping culprits with recent curfew heat into a visible **8-second Curfew Hold**—never permanent OSD elimination) and timed **Bazaar Inflation Events** (`lpg_shortage`, `fuel_hike`, `tcb_subsidy_drop`) plus passive Panic creep when inflation stays `>= 1.75x`.

## 2. Non-Goals
- No Milestone 10+ features (no full Tiled texture overhaul, walk-cycle sprite sheets, or recorded MP3/WAV voice clips).
- No new npm dependencies.

## 3. Shared Contracts (`packages/shared/src/patrolAndEvents.ts`)
- `PATROL_CONFIG`: deploy `>= 50%` (or `bus_arson`), withdraw `< 40%` (without `bus_arson`), speed `155 px/s`, sweep radius `135 px`, hold `8s`, heat window `12s`, post-release immunity `10s`.
- `PATROL_WAYPOINTS`: 12-point closed loop traversing all 6 Ward 10 zones through exact doorway midpoints with zero wall intersections.
- `BAZAAR_EVENTS` & `BAZAAR_CONFIG`: `lpg_shortage`, `fuel_hike` (`0.88x` player speed, `+৳250` Muscle booth bonus), and `tcb_subsidy_drop`; first event at `30s`, interval `55s`, duration `25s`, passive panic drift `+0.4%/s` when `inflation >= 1.75x`.
- Pure helpers: `stepPatrolAlongWaypoints`, `shouldTriggerCurfewHold`, `getInflationPanicDriftPerSec`, `getEffectivePlayerSpeed`.
- Messages: `STABILIZE_BAZAAR`, `CURFEW_STOPPED`, `BAZAAR_EVENT_SYNC`.

## 4. Authoritative Server Rules (`packages/server/src/rooms/WardRoom.ts`)
- Schema: `WardRoomState.{patrolActive, patrolX, patrolY, patrolFacingLeft, activeBazaarEvent, bazaarEventEndsAt}` and `PlayerState.curfewFrozenUntil`.
- Strictly private maps: `playerHeatUntil`, `patrolImmunityUntil`.
- Illegal actions (`TRIGGER_SABOTAGE`, `USE_VENT`, `SKIM_CHADA`, `SEND_BKASH_BRIBE`) apply `12s` curfew heat.
- While `curfewFrozenUntil > now`, server blocks movement and all street intents.
- Float `returnPanicExact` tracks exact passive inflation drift cleanly without rounding loss.

## 5. Client UX (`packages/client`)
- Phaser 4 olive-green **Army Patrol Jeep** with pulsing `SWEEP_RADIUS` circle, roof sirens, and `facingLeft` mirroring; pulsing amber/black **Curfew Hold** ring + tag on frozen players.
- Moving `PATROL` jeep marker on `WardMapModal` and live mini-jeep inside `CAM 01`–`CAM 03` on `ThanaCctvModal`.
- Top-center `INFLATION` amber (`>= 1.50x`) / pulsing red (`>= 1.75x`) warning, compact Bazaar Event banner, bottom-center Curfew Hold pill, `USE [Space]` priority opening `BazaarStabilizeModal.tsx` (2s hold-to-stabilize), and joystick locked/hidden during Curfew Hold.

## 6. Checkable Acceptance Criteria
- [x] All shared and server unit tests pass (`38/38`, including `PATROL_WAYPOINTS` zero-wall-intersection test with 24px clearance).
- [x] `npm.cmd run typecheck` and `npm.cmd run build` exit `0`.
- [x] Live 6-player Colyseus integration test passes (`patrolActive=true` on `bus_arson`, jeep advancing east along waypoints, zero public heat leak, `CURFEW_STOPPED` freezing hot sleeper & blocking movement, real Bazaar Event `tcb_subsidy_drop` spawning at 30s, walking to `family_card_desk` and resolving via `STABILIZE_BAZAAR` `+৳300` & inflation drop).
- [ ] Manual visual browser check pending (Chrome remote debugging unavailable in this environment): verify Army Patrol Jeep & roof sirens, Curfew Hold feet ring + tag, live patrol markers on `WardMapModal` & `ThanaCctvModal`, Bazaar Event banner + `BazaarStabilizeModal`, and `844x390` mobile landscape layout.
