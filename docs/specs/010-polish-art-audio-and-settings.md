# Spec 010 — 2.5D Dhaka Street Art, Walk-Cycle Animations, Full SFX & Host Match Settings

- **Status:** `complete`
- **Milestone:** 10 (Phase 2 Finale)
- **Date:** 2026-12-27

## Goal
Deliver the Phase 2 polish finale for **Apa Ashche! (আপা আসছে!)** with zero new npm packages and zero external asset CDNs:
1. Shared validated host match settings and presets (`standard`, `turbo`, `chaos`).
2. Authoritative server room setting sync and live gameplay wiring.
3. Procedural 2.5D Dhaka street art props (clear of doorways and `PATROL_WAYPOINTS`), juicy bean walk-cycle animations, dust puffs, vent smoke bursts, and floating world-space feedback popups in Phaser 4.
4. Synthesized Web Audio API SFX suite with persistent mute/volume in `localStorage` (`apa_ashche_audio_v1`) and a top-right HUD speaker toggle.
5. Lobby `RULES` (`MatchSettingsModal`) and `MatchEndOverlay` preset badge + Match Awards strip.

## 1. Shared Contracts (`packages/shared`)
- `src/settings.ts`:
  - `MatchPresetId`: `'standard' | 'turbo' | 'chaos'`
  - `MatchSettings`: `preset`, `discussionSec` (`5..25`), `votingSec` (`20..75`), `sabotageCooldownSec` (`15..60`), `patrolDeployPanic` (`30..80`), `muscleWinTargetTk` (`3000..7500`), `bazaarEventsEnabled`.
  - `MATCH_PRESETS`, `MATCH_SETTING_BOUNDS`, `isValidMatchPreset`, `sanitizeMatchSettings`.
- `src/roles.ts`:
  - Optional `muscleWinTargetTk?: number` on `WinCheckInput` (defaults to `MUSCLE_WEALTH_TARGET_TK`).
  - Optional `preset?: MatchPresetId` on `MatchEndedPayload`.
- `src/index.ts`:
  - Re-export `settings.ts` and add `CLIENT_MESSAGES.UPDATE_MATCH_SETTINGS = 'update_match_settings'`.

## 2. Authoritative Server (`packages/server/src/rooms/WardRoom.ts`)
- Add synced setting fields on `WardRoomState`: `preset`, `discussionSec`, `votingSec`, `sabotageCooldownSec`, `patrolDeployPanic`, `muscleWinTargetTk`, `bazaarEventsEnabled`.
- Handle `UPDATE_MATCH_SETTINGS` only when `state.phase === 'lobby'` and `player.isHost === true`; sanitize with `sanitizeMatchSettings`, update state, and broadcast `ACTION_TOAST`.
- Wire active settings into:
  - Boithok `discussionSec * 1000` and `votingSec * 1000`.
  - Sleeper `sabotageCooldownSec * 1000`.
  - Army Patrol deploy (`patrolDeployPanic`) and withdraw (`Math.max(20, patrolDeployPanic - 10)`).
  - Skipping Bazaar Inflation event spawns when `!bazaarEventsEnabled`.
  - `evaluateWinCondition(..., { muscleWinTargetTk: state.muscleWinTargetTk })`.
  - Include `preset` in `MATCH_ENDED` payload.
- Preserve host-chosen match settings across `play_again` rematches in the same room.

## 3. Client Visuals, Audio & UI (`packages/client`)
- **Phaser 4 (`CourtyardScene.ts`):**
  - Static procedural 2.5D props for all 6 Ward 10 zones, strictly clear of doorways and `PATROL_WAYPOINTS` (`y=380`, `y=1120`, `x=406`, `x=1994`).
  - Separate `leftFoot` and `rightFoot` graphics with sinusoidal waddle, body bob, subtle tilt, and fading dust puffs when moving; gentle idle breathing when stationary.
  - Vent teleport smoke puffs (`dist > 300px`).
  - Floating world-space text popups (`+৳250`, `+৳800 bKASH`, `TASK DONE!`, `CURFEW HOLD!`).
- **Web Audio (`soundboard.ts`):**
  - Persistent `{ muted, volume }` in `localStorage` (`apa_ashche_audio_v1`).
  - Synthesizers for steps, task success/error, keypad beep, Boithok bell + gavel, sabotage alarm, patrol siren, bKash ping, victory/defeat fanfare, and 4 quick-chat riffs.
- **HUD & Modals:**
  - Compact top-right Speaker Mute/Unmute button in `WardHud.tsx`.
  - `MatchSettingsModal.tsx` opened from `RULES` button in `LobbyBar.tsx` (everyone views; only Host edits).
  - `MatchEndOverlay.tsx` active preset pill and 1-line Match Awards strip (`Richest Hustler` & `Final Inflation`).

## Verification & Release Checklist
- Unit tests (`packages/shared/src/settings.test.ts` + all existing Milestone 1–9 suites).
- `npm.cmd run typecheck` and `npm.cmd run build` exit `0`.
- Production server `GET http://localhost:2567/health` returns `200 OK`.
- Live multi-client integration check for host/lobby-only `UPDATE_MATCH_SETTINGS`, `TURBO` timers, and no secret role leaks.
- `@release-checklist` audit (`VITE_SERVER_URL`, CORS allowlist, no stray secrets).
