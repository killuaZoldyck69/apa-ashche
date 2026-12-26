---
id: "002"
title: "6-Zone Ward 10 Map, Collisions & 4-Corner HUD"
status: complete
milestone: "Milestone 2 (Part 2)"
---

# Spec 002: 6-Zone Ward 10 Map, Collisions & 4-Corner HUD

## 1. Goal
Expand Dhaka Ward 10 from an open courtyard into a single-source-of-truth **6-zone interconnected map** (`2400 × 1500`) with authoritative circle-vs-AABB wall collisions (smooth diagonal sliding), live zone & telemetry sync, recognizable 2.5D cartoon landmarks in Phaser 4, a non-overlapping 4-corner cartoon arcade HUD, and a live `M` map overlay.

## 2. Non-Goals
- No secret role assignment (`citizen` / `sleeper` / `muscle`).
- No task mini-game modals (Family Card swipe, DESCO keypad) — `USE [Space]` displays a non-blocking preview toast only.
- No sabotage effects, vents traversal, or *Gol-Table Boithok* voting tablet.
- No new npm packages.

## 3. Shared Contract Changes (`packages/shared`)
- New `packages/shared/src/map.ts` (re-exported by `index.ts`):
  - `MAP_BOUNDS = { WIDTH: 2400, HEIGHT: 1500, PADDING: 32 }`
  - `SHAHBAGH_SPAWN = { x: 1200, y: 1119 }`
  - `ZONE_RECTS` (all 6 zones: `ward_office`, `secretariat`, `karwan_bazar`, `local_thana`, `shahbagh`, `bus_stand`) with `label`, `banglaLabel`, `x`, `y`, `w`, `h`, `floorColor`.
  - `WALL_RECTS`: outer perimeter and interior room dividers with `160px–180px` open doorways.
  - `INTERACTABLES`: 9 interactables (`family_card_desk`, `boithok_bell`, `desco_meter`, `lpg_cage`, `bus_chada_booth`, `thana_cctv`, and 3 Storm Vents), each `radius: 90`.
  - Pure helpers: `resolveCircleWallCollisions(x, y, radius, walls)`, `getZoneAtPosition(x, y)`, `getZoneMeta(zoneId)`.
- `PLAYER_CONFIG.RADIUS = 22`.

## 4. Server Authority & Anti-Cheat Rules (`packages/server`)
- `WardRoomState` defaults: `civicStability: 0`, `returnPanic: 15`, `inflation: 1.25`, `descoPower: 100`.
- `PlayerState` additions: `currentZone: ZoneId` (default `'shahbagh'`), `walletTk: number` (default `500`).
- Spawn new players near `SHAHBAGH_SPAWN` resolved against `WALL_RECTS` and `MAP_BOUNDS`.
- 20Hz simulation tick resolves player movement with `resolveCircleWallCollisions(nx, ny, PLAYER_CONFIG.RADIUS, WALL_RECTS)` + `MAP_BOUNDS` clamping, and updates `player.currentZone = getZoneAtPosition(player.x, player.y)`.

## 5. Client Architecture & UX (`packages/client`)
- **Zustand (`useGameStore.ts`)**: tracks `civicStability`, `returnPanic`, `inflation`, `descoPower`, `currentZone`, `walletTk`, `nearbyInteractable`, `isMapOpen`, and `toastMessage`.
- **Phaser 4 Scene (`CourtyardScene.ts`)**: renders `ZONE_RECTS`, 2.5D chunky `WALL_RECTS`, geometric cartoon landmarks (TCB desk, Gol-Table + red bell, Shahbagh roundabout + crosswalks, Karwan Bazar crates + LPG cage + DESCO box, green `MIRPUR 10 - MOTIJHEEL` BRTC bus + petrol pump + Chada booth, Thana iron bars + CCTV monitors, 3 Storm Vents), pulsing yellow proximity ring around closest interactable, and pauses movement when `isMapOpen` is true.
- **4-Corner Cartoon HUD (`WardHud.tsx`)**:
  - Top-Left: `TOTAL TASKS` green bar, `RETURN PANIC` red bar, collapsible `WARD TASKS` checklist preview.
  - Top-Center: live `currentZone` (English + Bangla), `INFLATION: 1.25x`, `DESCO: 100%`.
  - Top-Right: `৳500` wallet pill, `WARD10 (X/10)` copy-code pill, blue `MAP [M]`, red `LEAVE`.
  - Bottom-Right: 4 chunky arcade buttons (`USE [Space]`, `REPORT [R]`, `ABILITY [Q]`, `CHADA [E]`).
- **Full Map Modal (`WardMapModal.tsx`)**: SVG overview of all 6 zones, walls, interactables, and live pulsing blue player dot toggled by `M` / `Esc` / `X`.

## 6. Edge Cases
- **Diagonal wall sliding**: 2-pass circle-vs-AABB resolution slides cleanly along the unobstructed axis.
- **Doorway seams**: `getZoneAtPosition` falls back to `'shahbagh'` inside corridor seams.
- **Spawning inside walls**: `SHAHBAGH_SPAWN` plus jitter always passes through `resolveCircleWallCollisions`.
- **HUD overlap / map open**: Top bar uses a 3-column non-overlapping flex layout; opening the Map modal sends `{ dx: 0, dy: 0 }` to stop movement immediately.
- **No per-frame React thrashing**: `setNearbyInteractable` only fires when the closest interactable ID changes.

## 7. Checkable Acceptance Criteria
- [x] `resolveCircleWallCollisions` and `getZoneAtPosition` unit tests pass (`10/10`).
- [x] `SHAHBAGH_SPAWN` + max spawn jitter never overlaps any wall in `WALL_RECTS`.
- [x] Players cannot walk through walls and slide smoothly along wall edges (verified in unit tests and live E2E top-wall check at `y=46`).
- [x] Walking from `shahbagh` into `karwan_bazar` updates `currentZone` live on server and HUD/map overlay (verified live across 2 `@colyseus/sdk` clients: `shahbagh` → `secretariat` → `karwan_bazar`).
- [x] `npm run typecheck` exits `0`.
- [x] `npm run build` exits `0`.
