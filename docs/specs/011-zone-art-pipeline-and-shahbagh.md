# Spec 011 — Pre-Rendered 3-Layer Zone Art Pipeline & Shahbagh Upgrade

- **Status:** `complete`
- **Milestone:** 11 (Zone Art Pipeline & Shahbagh Upgrade)
- **Date:** 2026-12-27

## Goal
Introduce a reusable 3-layer pre-rendered zone art pipeline (Ground Art / Y-Sorted Entities / Overhead Walk-Under Layer) starting with **Shahbagh Roundabout**, backed by authoritative building collision rectangles, graceful procedural fallbacks when image files are absent, and a dev-only `?debug=walls` alignment tool.

## Hard Guardrails
- Keep `ZONE_RECTS`, outer `WALL_RECTS` doorways (North -> Secretariat, West -> Local Thana, East -> Bus Stand), `INTERACTABLES`, and `PATROL_WAYPOINTS` 100% functional.
- Client renders cleanly with zero uncaught errors even when `packages/client/public/assets/zones/` contains no image files.
- Phaser 4 APIs only; zero React imports inside `packages/client/src/game/`; zero new npm packages.

## 1. Shared (`packages/shared`)
- Define `ObstacleRect extends WallRect` (`{ id, zoneId, x, y, w, h }`).
- Define `OBSTACLE_RECTS` with 5 Shahbagh landmark boxes aligned to `shahbagh_bg.webp`:
  - `shahbagh_bsmmu` (`x: 812, y: 762, w: 240, h: 222` — `rx: 0.00..0.31, ry: 0.00..0.31`)
  - `shahbagh_birdem` (`x: 1348, y: 762, w: 240, h: 228` — `rx: 0.69..1.00, ry: 0.00..0.32`)
  - `shahbagh_museum_flowers` (`x: 812, y: 1232, w: 256, h: 244` — `rx: 0.00..0.33, ry: 0.66..1.00`)
  - `shahbagh_suhrawardy` (`x: 1348, y: 1226, w: 240, h: 250` — `rx: 0.69..1.00, ry: 0.65..1.00`)
  - `shahbagh_planter_core` (`x: 1154, y: 1076, w: 92, h: 86` — `rx: 0.44..0.56, ry: 0.44..0.56`)
- Export `COLLISION_RECTS = [...WALL_RECTS, ...OBSTACLE_RECTS]` (keep `WALL_RECTS` exported separately for outer wall rendering and `WardMapModal`).
- Update `SHAHBAGH_SPAWN` to `{ x: 1200, y: 984 }`, export 10-point `SHAHBAGH_SPAWN_POINTS`, and route `PATROL_WAYPOINTS` around the northern arc of Prajanma Chattar.
- Unit tests verify patrol segments, spawn points, and all 3 Shahbagh doorway corridors have unobstructed clearance against `COLLISION_RECTS`.

## 2. Server (`packages/server/src/rooms/WardRoom.ts`)
- Switch alive-player collision resolution in the 20Hz simulation tick from `WALL_RECTS` to `COLLISION_RECTS`.
- Keep OSD Ghosts (`isDetained === true` in `'street'`) able to glide through walls and `OBSTACLE_RECTS` while remaining clamped to `MAP_BOUNDS`.
- Pick spawn positions from `SHAHBAGH_SPAWN_POINTS` resolved against `COLLISION_RECTS`.

## 3. Client (`packages/client`)
- `src/game/zones/zoneArtConfig.ts`: optional `_bg.webp` and `_overhead.webp` registry for all 6 zones + safe texture check.
- `src/game/zones/shahbaghSignboards.ts`: crisp English & Bangla signboards anchored proportionally over Shahbagh's blank signboard art (`BSMMU`, `BIRDEM`, `MRT-6`, `জাতীয় জাদুঘর`, `ফুলের মার্কেট`, `SHAHBAGH` at Depth `5`, and `সোহরাওয়ার্দী উদ্যান` at Depth `32` above tree canopies).
- `src/game/CourtyardScene.ts`: graceful `loaderror` listener in `preload()`; strict 5-tier depth stack (`0` ground art/procedural Shahbagh intersection, `5` crisp signboards & ground rings, `10..20` dynamic Y-sorted beans & Army Patrol jeep, `30` overhead walk-under MRT-6 viaduct & tree canopies with smart walk-under alpha lerp `0.92 <-> 0.40`, `50` DESCO Blackout atmosphere).
- `src/game/debugWallsOverlay.ts`: dev-only `?debug=walls` overlay at Depth `60` showing walls (red), obstacles (orange), patrol waypoints (green), spawns (cyan), plus Shift+Drag yellow bounding box outputting 4px-snapped `OBSTACLE_RECTS` TS/JSON snippet with copy button.
- `src/components/ThanaCctvModal.tsx`: optional `_bg.webp` underlay per online camera feed with silent fallback.
- `public/assets/zones/README.md`: asset naming, aspect ratio (`800x750`), and blank signboard rules.

## Verification
- All shared + server unit tests pass (`map.test.ts` + `patrolAndEvents.test.ts` included).
- `npm.cmd run typecheck` and `npm.cmd run build` exit `0`.
- Live Colyseus integration test confirms alive players are blocked by `shahbagh_bsmmu` and `shahbagh_planter_core`, OSD Ghosts pass through, and Army Patrol stays clear of obstacles.
