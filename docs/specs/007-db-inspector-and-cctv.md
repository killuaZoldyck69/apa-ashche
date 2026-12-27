---
id: "007"
title: "DB Inspector, Thana CCTV 2x2 Console & Leaked Audio Verifier"
status: complete
milestone: "Milestone 7"
---

# Spec 007: DB Inspector, Thana CCTV 2x2 Console & Leaked Audio Verifier

## 1. Goal
Introduce the **DB Inspector (`ডিবি ইন্সপেক্টর`)** Coalition specialist role, the interactive **2x2 Local Thana CCTV Console** with authoritative **DESCO Grid Power** drain/recharge and blinking map camera LEDs, and the **Leaked Audio Verifier** waveform-tuning mechanic that lets the DB Inspector separate authentic illegal-action leaks from AI deepfake rumors and stamp verified evidence into the *Gol-Table Boithok* log.

## 2. Non-Goals
- No Milestone 8+ features (no Cross-Border Handler, bKash bribes, Opposition rallies, or AI Army Patrol).
- No new npm dependencies.

## 3. Shared Contracts (`packages/shared`)
- Expand `RoleId` to `'citizen' | 'db_inspector' | 'sleeper' | 'muscle'`.
- Add `db_inspector` to `ROLE_METADATA` (`#3b82f6`, `coalition`), export `isCoalitionRole`, and implement `assignMatchRoles` (aliased as `assignPhase1Roles`).
- Add `packages/shared/src/cctv.ts` exporting `CCTV_CONFIG`, `CCTV_CAMERAS`, message/payload contracts (`AudioTapeSummary` omitting `isAuthentic` and `culpritSessionId`), and pure helpers `stepDescoPower`, `buildSuspectVoiceprintPool`, and `isFrequencyMatched`.
- Extend `CLIENT_MESSAGES` (`OPEN_CCTV`, `CLOSE_CCTV`, `VERIFY_AUDIO_TAPE`, `STAMP_EVIDENCE`) and `SERVER_MESSAGES` (`CCTV_STATE`, `AUDIO_TAPES_SYNC`, `EVIDENCE_LOG_SYNC`).

## 4. Authoritative Server Rules (`packages/server/src/rooms/WardRoom.ts`)
- Schema: `WardRoomState.cctvViewerCount: number` and `PlayerState.isWatchingCctv: boolean`.
- `civicStability` task totals, OSD Ghost task completion, and IGP Quality Arrest `+20% Return Panic` apply consistently to all `isCoalitionRole(role)` players (`citizen` + `db_inspector`).
- Illegal street actions (`TRIGGER_SABOTAGE`, `USE_VENT`, `SKIM_CHADA`) append authentic tapes privately for the `db_inspector`; periodic rumor timer injects AI deepfake tapes every `35s`.
- `OPEN_CCTV` / `CLOSE_CCTV` enforce `'street'` phase, alive state, `thana_cctv` proximity, no blackout, and `descoPower >= 10`. Force-closed on `CALL_BOITHOK`, `desco_blackout`, `MATCH_ENDED`, disconnect/leave, and `descoPower <= 0`.
- Simulation ticks `descoPowerExact` via `stepDescoPower` (`-2%/s` with viewers, `+1.5%/s` idle when no blackout, reset to `100` on `desco_recharge` or blackout resolve).
- `VERIFY_AUDIO_TAPE` and `STAMP_EVIDENCE` strictly validate `db_inspector` role, watching state, frequency tolerance (`±35 Hz`), authentic-only stamping, and max `3` stamped evidence cards broadcast publicly via `EVIDENCE_LOG_SYNC`.

## 5. Client UX (`packages/client`)
- `ThanaCctvModal.tsx`: 2x2 live SVG zone feeds (`CAM 01` Ward Office, `CAM 02` Secretariat Gate, `CAM 03` Bus Stand & Pump hiding detained ghosts, `CAM 04` Karwan Bazar static blind spot), live DESCO meter, locked panel for non-Inspectors, and interactive waveform tuner (`200–800 Hz`) + Stamp Evidence button for DB Inspector.
- `GolTableBoithokModal.tsx`: collapsible blue-bordered `DB INSPECTOR VERIFIED EVIDENCE (N)` strip showing stamped cards and 2-suspect voiceprint pills.
- `CourtyardScene.ts`: wall-mounted CCTV cameras in `ward_office`, `secretariat`, and `bus_stand` with blinking red LEDs whenever `cctvViewerCount > 0`.
- `WardHud.tsx`, `RoleRevealOverlay.tsx`, `VirtualJoystick.tsx`: `isCoalitionRole` task/button handling, `openCctv()` on `thana_cctv`, blue `DB INSPECTOR` badge/icon, and joystick hidden while CCTV is open.

## 6. Checkable Acceptance Criteria
- [x] Shared unit tests (`cctv.test.ts`, `mobile.test.ts`: `9/9`) and server unit tests (`roles.test.ts`, `movement.test.ts`, `mechanics.test.ts`, `boithok.test.ts`: `23/23`) pass.
- [x] `npm.cmd run typecheck` and `npm.cmd run build` exit `0`.
- [x] Live 3-client Colyseus integration test passes (`roles=db_inspector,muscle,sleeper`, private tape capture with zero `isAuthentic`/`culpritSessionId` leak, `OPEN_CCTV`/`cctvViewerCount=1`/movement lock/`descoPower` drain `100->96`, non-inspector blocked, off-frequency verify rejected, aligned verify yields 2-suspect pool containing culprit, `STAMP_EVIDENCE` broadcasts `TAPE #01` to all clients, `CLOSE_CCTV` recharges `94->97`).
- [ ] Manual visual browser check pending (Chrome remote debugging unavailable in this environment): verify 2x2 CCTV live bean/flame rendering, Karwan Bazar blind-spot static, blinking red wall camera LEDs, waveform slider alignment UX, Boithok evidence strip layout, and `844x390` landscape fit.
