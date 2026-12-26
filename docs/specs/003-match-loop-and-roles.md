---
id: "003"
title: "Match Lifecycle, 3 Secret Roles & Victory Stage"
status: complete
milestone: "Milestone 3 (Part 3)"
---

# Spec 003: Match Lifecycle, 3 Secret Roles & Victory Stage

## 1. Goal
Deliver the complete authoritative Phase 1 match loop: **`lobby` → `role_reveal` (5s "SHHH!" cutscene) → `street` (role-aware HUD) → `ended` (Victory / Defeat spotlight stage) → `lobby`**, with **zero secret role leakage** over public Colyseus schema state.

## 2. Non-Goals
- No Family Card / DESCO mini-game modals.
- No active sabotage, Storm Vent traversal, or Chada stealing mechanics.
- No *Gol-Table Boithok* voting tablet (Part 4).
- No new npm packages.

## 3. Shared Contract Changes (`packages/shared`)
- New `packages/shared/src/roles.ts` (re-exported by `index.ts`):
  - `FactionId`: `'coalition' | 'underground' | 'syndicate'`
  - `WinReason`: `'civic_stability' | 'sleepers_detained' | 'return_panic' | 'muscle_wealth'`
  - `ROLE_METADATA` for `citizen`, `sleeper`, `muscle` (English title, Bangla title, faction, color, objective).
  - `RoleAssignedPayload`, `MatchEndedPayload`, `MatchEndedPlayer`, `MatchErrorPayload`, `WinCheckInput`, `WinResult`.
  - `assignPhase1Roles(sessionIds, rng?)` and `evaluateWinCondition(input)`.
- `CLIENT_MESSAGES`: keep `MOVE_INPUT`, add `START_MATCH`, `PLAY_AGAIN`.
- `SERVER_MESSAGES`: `ROLE_ASSIGNED`, `MATCH_ENDED`, `MATCH_ERROR`.

## 4. Server Authority & Anti-Cheat Rules (`packages/server`)
- Schema additions: `WardRoomState` adds `phaseEndsAt`, `winnerFaction`, `winReason`; `PlayerState` adds `isDetained`.
- **Anti-cheat**: Do **NOT** store `role` on `PlayerState`. Keep roles strictly in private server-side `playerRoles: Map<string, RoleId>` and send privately via `client.send('role_assigned', ...)`.
- `start_match`: host-only, `phase === 'lobby'`, `players.size >= 2`; locks room, resets meters/wallets/spawns, assigns roles, broadcasts private `ROLE_ASSIGNED`, transitions `role_reveal` → `street` after 5s.
- Movement frozen unless `phase === 'lobby' || phase === 'street'`.
- `onLeave`: removes player from `playerRoles`, promotes next host if needed, and runs `evaluateWinCondition` during active match phases (disconnecting the last Sleeper triggers `coalition` / `sleepers_detained` victory).
- `play_again`: host-only when `phase === 'ended'`; unlocks room, clears roles/roster, resets meters/spawns, returns to `'lobby'`.

## 5. Client Architecture & UX (`packages/client`)
- `useGameStore.ts`: tracks `phase`, `phaseEndsAt`, `isHost`, `myColor`, `myRole`, `teammates`, `sleeperCount`, `muscleCount`, `matchResult`, `hideRoleBadge`, and listens to `ROLE_ASSIGNED`, `MATCH_ENDED`, `MATCH_ERROR`.
- `LobbyBar.tsx`: bottom-center `START MATCH` (host, enabled at `2+` players) or waiting pill (non-host).
- `RoleRevealOverlay.tsx`: full-screen dark spotlight `"SHHH!"` cutscene with player-colored bean SVG, role title + Bangla subtitle, objective, sleeper teammates (sleepers only), and live 5s countdown bar.
- `MatchEndOverlay.tsx`: full-screen Victory/Defeat stage with bean SVGs, Name + Revealed Role badge `16px` below each avatar's feet, final match summary stats, and host `PLAY AGAIN (LOBBY)`.
- `WardHud.tsx`: secret role pill with Eye privacy toggle and role-specific bottom-right arcade buttons during `'street'`.
- `WardMapModal.tsx`: offset red `B` (Boithok Bell) marker clear of the `Secretariat & Boithok` center label.

## 6. Edge Cases
- **Non-host `start_match` / `play_again`**: rejected with `MATCH_ERROR`.
- **Last Sleeper disconnects mid-match**: ends match immediately with `coalition` / `sleepers_detained` victory and reveals full roster including disconnected players.
- **Screen-sharing**: Eye toggle hides the secret role badge text during `'street'`.
- **Movement during cutscenes**: server and client both stop/ignore movement during `'role_reveal'` and `'ended'`.

## 7. Checkable Acceptance Criteria
- [x] `assignPhase1Roles` unit tests pass for 2, 3, 4, 6, and 10 players.
- [x] `evaluateWinCondition` unit tests pass for all 4 win branches + non-win states.
- [x] Neither client receives another player's secret role in public schema state (asserted `'role' in player === false`).
- [x] Host starting a 2-client match shows 5s `role_reveal` → transitions to `street` → Sleeper disconnect triggers `coalition` (`sleepers_detained`) victory → `play_again` returns to `lobby` (verified live via 2-client `@colyseus/sdk` E2E test).
- [x] `npm run typecheck` exits `0`.
- [x] `npm run build` exits `0`.
