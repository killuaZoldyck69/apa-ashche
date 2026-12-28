# Spec 012 — Freeform Mega-Dhaka Map Engine, Varied Shapes, Fast Transit & Public Toilets

- **Status:** `complete`
- **Milestone:** 12 (Freeform Mega-Dhaka Map Engine, Varied Shapes, Fast Transit & Public Toilets)
- **Date:** 2026-12-27

## Goal
Upgrade Dhaka Ward 10 from a fixed `3x2` uniform grid (`2400x1500`) to a data-driven **18-zone freeform Mega-Dhaka Map** (`5140x5080`) with varied aspect ratios, typed inter-zone connectors (roads, alleys, Hatirjheel red-arch bridges, animated boom-barrier gates, stadium turnstiles, Buriganga piers), auto-generated perimeter walls, a server-authoritative **3-network Fast Transit system** (MRT-6, Water Taxi, Grid Shuttle), reusable **`সুলভ শৌচাগার` Public Toilet** hiding booths, camera frustum culling, and an auto-scaling `WardMapModal`.

## Hard Engineering Guardrails
- Preserve ALL 6 existing illustrated core zones (`ward_office`, `secretariat`, `karwan_bazar`, `local_thana`, `shahbagh`, `bus_stand`) at their exact internal dimensions (`764x714` / `776x714` interior within `800x750` tiles), shifting all core coordinates, obstacles, interactables, spawns, and patrol waypoints as one rigid block by `(CORE_OFFSET_X = 1100, CORE_OFFSET_Y = 1840)`.
  - *Coordinate note:* `CORE_OFFSET_Y = 1840` (rather than `1250`) ensures `hsia_airport` (`840px` tall at `y: 60..900`) + `120px` gap + `smuct_campus` (`720px` tall at `y: 1020..1740`) + `124px` gap stack cleanly above `ward_office` (`y: 1864`) with positive world coordinates and zero overlap while keeping every single requested zone dimension intact.
- Use **Phaser 4 APIs only** (`.agents/rules/phaser4.md`); zero React imports inside `packages/client/src/game/`; zero new npm packages.
- Keep movement, Fast Transit teleports, and Public Toilet hiding **100% server-authoritative** in Colyseus (`.agents/rules/colyseus-authority.md`).
- Follow `.agents/rules/cartoon-hud.md` and `.agents/rules/verification-gate.md`.

## 1. Shared (`packages/shared`)
- **18 `ZONE_RECTS`** (non-overlapping, negative-space gaps `90..170px` between irregular zones):
  - **Central Core (shifted by `+1100, +1840`):** `ward_office`, `secretariat`, `karwan_bazar`, `local_thana`, `shahbagh`, `bus_stand`.
  - **12 New Zones:** `hsia_airport` (`1500x840`), `rooppur_atomic` (`900x680`, dead-end spur linked only to `smuct_campus`), `smuct_campus` (`960x720`), `army_cantonment` (`640x1100`), `khilkhet_lake_city` (`640x1100`), `gulshan_circle` (`1000x750`), `hatirjheel` (`1440x640`), `wasa_hq` (`660x660`), `high_court` (`1050x700`), `desco_hq` (`660x660`), `national_stadium` (`1000x750`), `sadarghat` (`1600x680`).
- **25 Typed `CONNECTORS` (`MapConnector[]`):** 7 core doorway seams + 18 inter-zone connectors across all 6 styles (`road`, `alley`, `bridge`, `gate`, `turnstile`, `pier`).
- **`buildPerimeterWalls(zones, connectors, wallThickness)`:** Pure function generating exterior zone walls and connector flank walls with exact openings punched wherever a connector meets a zone edge.
- **3-Network `TRANSIT_STATIONS` (11 stations):**
  - `mrt6` (`disabledDuringBlackout: true`): `smuct_campus`, `hsia_airport`, `karwan_bazar`, `shahbagh`, `high_court`.
  - `water_taxi` (`disabledDuringBlackout: false`): `khilkhet_lake_city`, `hatirjheel`, `sadarghat`.
  - `shuttle` (`disabledDuringBlackout: false`): `gulshan_circle`, `desco_hq`, `rooppur_atomic`.
- **`PUBLIC_TOILETS` (5 booths):** `bus_stand`, `sadarghat`, `national_stadium`, `khilkhet_lake_city`, `hatirjheel`.
- **Shared Contracts:** `TRANSIT_BOARD`, `TOILET_TOGGLE`, `TRANSIT_ARRIVAL`, `TRANSIT_STATE`, `TRANSIT_CONFIG`, `TOILET_CONFIG`, `TRANSIT_NETWORK_META`.
- **Unit Tests (`map.test.ts`):** BFS 18-zone reachability from `shahbagh`, `rooppur_atomic` degree-1 spur check, zero `ZONE_RECTS` overlap, unobstructed connector centerlines, `buildPerimeterWalls` opening punching, and all interactables/transit/toilets strictly inside their zone & clear of `COLLISION_RECTS`.

## 2. Server (`packages/server`)
- Add `hiddenInToiletId: t.string().default('')` to `PlayerState`.
- Pure validation helpers in `packages/server/src/rooms/transit.ts` (+ unit tests in `transit.test.ts`).
- `handleTransitBoard`: validates alive, not detained/frozen/hidden, proximity, same network (`!== stationId`), `8_000ms` cooldown, and blackout restriction for MRT-6; runs `1_400ms` boarding cast (canceled if player moves `> 28px`, gets frozen/detained, blackout hits MRT-6, or Boithok starts); teleports player and broadcasts `transit_arrival`.
- `handleToiletToggle`: validates alive, not detained/frozen/boarding, proximity, unoccupied stall, and `20_000ms` cooldown; sets `hiddenInToiletId`, freezes movement, protects from Army Patrol curfew / Chada / bKash bribes, and auto-ejects after `5_000ms`, on second toggle, or on Boithok/match end/disconnect.

## 3. Client (`packages/client`)
- Scenic `#182420` Dhaka canopy backdrop + shimmering Hatirjheel & Buriganga water bands.
- Typed connector rendering (`road`, `alley`, Hatirjheel red-arch `bridge`, animated boom-barrier `gate` lifting within `90px`, `turnstile`, `pier`).
- `zoneArtConfig.ts` derives all 18 zones from `ZONE_RECTS`; themed procedural placeholders render for the 12 new zones without `.webp` art yet.
- Camera frustum culling (`worldView` padded by `150px`) skips per-frame updates/particles/alpha lerps for off-screen zones & gates.
- `TransitModal.tsx` cartoon Route Card (network-colored MRT-6 / Water Taxi / Grid Shuttle, blackout banner, cooldown, `1.4s` boarding bar).
- `সুলভ শৌচাগার` street booths with live red `ব্যস্ত` / green `খালি` badges; hidden beans invisible on map & CCTV feeds.
- Auto-scaling `WardMapModal.tsx` (`Tab` / `M`) showing all 18 irregular shapes, connectors, transit polylines, and toilet icons.

## Verification Checklist
- [x] Shared unit tests pass (27/27: 18-zone BFS, zero overlap, `buildPerimeterWalls`, patrol clearance, transit & toilet reachability).
- [x] Server unit tests pass (27/27: movement + transit/toilet validation helpers).
- [x] `npm.cmd run typecheck` and `npm.cmd run build` exit `0`.
- [x] Live Colyseus integration test passed (MRT-6 boarding/teleport/arrival broadcast, 8s cooldown, boom-barrier gate passage, Public Toilet occupied sync, movement freeze, 5s auto-eject, 20s cooldown, HTTP 200 on `:2567/health` & `:5173/`).
- [ ] Visual browser verification on desktop & mobile (`844x390`) + `?debug=walls` (blocked: Chrome remote debugging `DevToolsActivePort` not enabled on this machine; ready for manual check).
