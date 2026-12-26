---
id: "004b"
title: "Gol-Table Boithok Voting, Soundboard, Ejection Cutscene & OSD Ghosts"
status: complete
milestone: "Milestone 4B"
---

# Spec 004B: Gol-Table Boithok Voting, Soundboard, Ejection Cutscene & OSD Ghosts

## 1. Goal
Deliver the complete social deduction loop for **Apa Ashche! (আপা আসছে!)**: ringing the **Secretariat Gol-Table Boithok Bell**, discussing with Bengali slang quick-chat soundboard (`1–4`), voting on a clean 2-column × 5-row tablet with early lock-in, watching the **OSD Transfer Patrol Jeep Ejection Cutscene** (with the **+20% Return Panic Quality Arrest penalty** for detaining an innocent Citizen), and continuing as a wall-phasing translucent **OSD Ghost**.

## 2. Non-Goals
- No Phase 2 roles (DB Inspector CCTV, Handler bKash bribes, Opposition rallies, AI Army Patrol).
- No new npm packages (Web Audio synth is zero-dependency).

## 3. Shared Contract Changes (`packages/shared`)
- New `packages/shared/src/boithok.ts` (re-exported by `index.ts`):
  - `BOITHOK_CONFIG` (`CALL_COOLDOWN_MS`, `DISCUSSION_MS`, `VOTING_MS`, `EJECTION_MS`, `QUALITY_ARREST_PANIC_PENALTY`, `MAX_CALLS_PER_PLAYER`, `CHAT_MAX_LENGTH`, `CHAT_RATE_LIMIT_MS`, `EARLY_LOCKIN_DELAY_MS`).
  - `QUICK_CHAT_LINES` (keys `1–4`: `Khela Hobe!`, `Plot-ta Bujhen!`, `Shobkichu Thik Ache`, `Chadabaj Dhoren!`).
  - `BoithokChatMessage`, `EjectionOutcome`, `BoithokStartedPayload`, `CastVotePayload`, `SendBoithokChatPayload`, `EjectionResultPayload`, `VoteTallyResult`.
  - Pure helper `tallyBoithokVotes(votes, aliveSessionIds)`.
- `roles.ts`: `evaluateWinCondition` evaluates across all active phases (`role_reveal`, `street`, `boithok`, `ejection`).
- Extend `CLIENT_MESSAGES` (`CALL_BOITHOK`, `CAST_VOTE`, `SEND_BOITHOK_CHAT`) and `SERVER_MESSAGES` (`BOITHOK_STARTED`, `BOITHOK_CHAT`, `EJECTION_RESULT`).

## 4. Server Authority & Anti-Cheat Rules (`packages/server`)
- Schema additions: `WardRoomState` (`meetingCallerId`, `votingOpenAt`, `boithokReadyAt`); `PlayerState` (`hasVoted`, `emergencyCallsLeft`).
- Private server state: `boithokVotes`, `lastChatAt`, cancelable `boithokTimer` and `ejectionTimer`.
- `CALL_BOITHOK`: requires `'street'`, alive, calls remaining, off cooldown, no active sabotage, and proximity to `boithok_bell`.
- `SEND_BOITHOK_CHAT`: `'boithok'` only, alive only, `600ms` rate limit, `140` char cap.
- `CAST_VOTE`: `'boithok'`, `now >= votingOpenAt`, alive, `!hasVoted`, valid target (`'skip'` or alive player); triggers `1200ms` early lock-in once all alive players vote.
- `resolveBoithok`: applies `tallyBoithokVotes`; detains target, checks `wasSleeper`, applies `+20% returnPanic` if `citizen`; enters `'ejection'` for `5.5s`, then evaluates win condition or returns to `'street'` with `25s` bell cooldown.
- OSD Ghost rules: skip interior `WALL_RECTS` collisions in `'street'`, allow Citizen ghosts to finish tasks, block ghosts from meeting/sabotage/vent/Chada/chat/vote.

## 5. Client Architecture & UX (`packages/client`)
- `soundboard.ts`: zero-dependency Web Audio synth with mute toggle.
- `GolTableBoithokModal.tsx`: chunky 2-column split (Left 68% 2×5 voting grid + IGP Mandate banner + Check/X confirmation + `I VOTED` stamp; Right 32% docked Dhaka slang quick-chat `1–4` + chat feed; responsive tabs on mobile).
- `EjectionCutsceneOverlay.tsx`: night Dhaka backdrop, olive-green Patrol Jeep SVG with `OSD TRANSFER` stamp, vote tally strip, and pulsing Quality Arrest alert banner.
- `CourtyardScene.ts`: ghosts render at `0.45` alpha with cyan halo, invisible to alive players.
- `WardHud.tsx`: wires `REPORT [R]` near `boithok_bell` and displays cyan `OSD GHOST MODE` badge when detained.

## 6. Edge Cases
- **Early lock-in & disconnect races**: `onLeave` cleans up `boithokVotes`, re-evaluates win conditions, and checks `checkAllAliveVoted()`.
- **Timer cleanup**: `clearAllTimers()` runs on `start_match`, `play_again`, `endMatch`, and `onDispose`.
- **Detained ghost interaction**: Citizen ghosts can still click `USE` on unfinished tasks, never bells/sabotages/vents.

## 7. Checkable Acceptance Criteria
- [x] `tallyBoithokVotes` unit tests cover detain, skip, player tie, player-skip tie, zero votes, and ignoring detained votes (`22/22` total).
- [x] 4-client live E2E verifies `CALL_BOITHOK`, quick-chat broadcast, innocent Citizen ejection (`+20%` Quality Arrest penalty `15→35`), ghost wall-phasing + task completion (`0→17`) + chat/vote/bell block, Sleeper ejection → `coalition` victory, and `play_again` reset.
- [x] `npm run typecheck` exits `0`.
- [x] `npm run build` exits `0`.
