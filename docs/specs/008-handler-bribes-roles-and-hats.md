---
id: "008"
title: "Cross-Border Handler bKash Bribe Phone, Expanded Role Roster & Lobby Hats"
status: complete
milestone: "Milestone 8"
---

# Spec 008: Cross-Border Handler bKash Bribe Phone, Expanded Role Roster & Lobby Hats

## 1. Goal
Expand the social deduction roster with **Cross-Border Handler (`সীমান্ত হ্যান্ডলার`)**, **Press Journalist (`সাংবাদিক`)**, and **Student Coordinator (`ছাত্র সমন্বয়ক`)**, introduce the Handler's private offshore **bKash Bribe Phone** mechanic (anonymous 12s target offers + Sleeper fast-track wire), and add lobby-only cosmetic **bean colors & hats** rendered consistently across Phaser 4 and React overlays.

## 2. Non-Goals
- No Milestone 9+ features (no AI Army Patrol jeep, random Bazaar Inflation crisis events, or Tiled map texture overhaul).
- Cosmetics (hats/colors) are strictly lobby-only and never tied to secret roles.
- No new npm dependencies.

## 3. Shared Contracts (`packages/shared`)
- Extend `RoleId` to `'citizen' | 'db_inspector' | 'journalist' | 'student_lead' | 'sleeper' | 'handler' | 'muscle'`.
- Export `isCoalitionRole` (`citizen`, `db_inspector`, `journalist`, `student_lead`) and `isUndergroundRole` (`sleeper`, `handler`).
- Update `assignMatchRoles` (aliased as `assignPhase1Roles`) for `2..10` player compositions and update `evaluateWinCondition` to require all Underground agents (`isUndergroundRole`) detained for Coalition's detention win (`'sleepers_detained'`).
- Add `cosmetics.ts` (`HatId`, `HAT_OPTIONS`, `isValidHatId`) and `abilities.ts` (`HANDLER_CONFIG`, `COALITION_ABILITY_CONFIG`, bribe/ability/cosmetic payloads).
- Extend `TapeEventKind` with `'bkash_bribe'`, `EjectionResultPayload` with `targetHat`, `CLIENT_MESSAGES`, and `SERVER_MESSAGES`.

## 4. Authoritative Server Rules (`packages/server/src/rooms/WardRoom.ts`)
- Schema: `PlayerState.hat`, `WardRoomState.rallyZoneId`, `WardRoomState.rallyEndsAt`.
- Strictly private server maps: `handlerFunds`, `handlerBribeReadyAt`, `activeBribeOffers`, `roleAbilityState`. Zero offshore balance or sender ID leakage on public schema.
- `SET_COSMETICS` (`lobby` only): validates `hat` via `isValidHatId` and `color` in `BEAN_COLORS` unused by other players.
- `SEND_BKASH_BRIBE` / `RESPOND_BKASH_BRIBE`:
  - Sleeper target: deduct `৳600`, reset target's `sabotageReadyAt`, send `COOLDOWN_SYNC` + toast.
  - Non-Underground target: 12s anonymous offer (`৳800`); Accept deducts `৳800`, pays target `+৳800`, spikes `returnPanic` `+12%`, logs authentic `'bkash_bribe'` tape, and runs `evaluateWinCondition`. Decline deducts `৳300` fee.
- `USE_FACT_CHECK` (`journalist`): `-8% Return Panic`, `40s` CD, `2` uses.
- `USE_CIVIC_RALLY` (`student_lead`): `12s` zone rally blocking `SKIM_CHADA` inside `rallyZoneId`, `-0.08` inflation, `45s` CD, `2` uses.
- Underground teammates (`sleeper` + `handler`) see each other in `ROLE_ASSIGNED.teammates`; `resolveBoithok` counts `isUndergroundRole` for ejection state.

## 5. Client UX (`packages/client`)
- Reusable 2D cartoon hats in `BeanAvatarSvg.tsx` and `game/drawHatGraphics.ts` (flipping cleanly with `facingLeft`).
- `WardrobeModal.tsx` opened from `LobbyBar.tsx` (`WARDROBE` button, lobby only).
- `BkashBribeModal.tsx` (`#e2136e` mobile-wallet UI) and `IncomingBribeToast.tsx` (12s anonymous pop-up).
- Role-aware `WardHud.tsx` bottom-right `Q` actions (`BRIBE`, `FACT-CHECK`, `RALLY`), pulsing emerald Civic Rally zone banner in `CourtyardScene.ts`, and updated `RoleRevealOverlay` / `EjectionCutsceneOverlay` / `GolTableBoithokModal` / `MatchEndOverlay`.

## 6. Checkable Acceptance Criteria
- [x] Shared and server unit tests pass (`33/33`, including `assignMatchRoles` for `2, 3, 4, 5, 6, 8, 10` players, faction helpers, hat validation, and `evaluateWinCondition` with `handler`).
- [x] `npm.cmd run typecheck` and `npm.cmd run build` exit `0`.
- [x] Live multi-client Colyseus integration test passes across 2p, 3p, and 6p rooms (lobby cosmetics & taken-color/street rejection, zero `offshoreTk` public leak, bKash accept/decline/fast-track, authentic `'bkash_bribe'` tape delivery, Journalist Fact-Check `-8%`, Underground teammate sync, and Student Civic Rally Chada block + `-0.08` inflation).
- [ ] Manual visual browser check pending (Chrome remote debugging unavailable in this environment): verify hat rendering across Phaser + React modals, `WardrobeModal`, `BkashBribeModal`, `IncomingBribeToast`, Civic Rally floor banner, and `844x390` mobile landscape layout.
