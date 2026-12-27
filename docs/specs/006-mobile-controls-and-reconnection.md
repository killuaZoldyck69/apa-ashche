---
id: "006"
title: "Mobile Touch Controls, Responsive HUD & Reconnection Grace Window"
status: complete
milestone: "Milestone 6"
---

# Spec 006: Mobile Touch Controls, Responsive HUD & Reconnection Grace Window

## 1. Goal
Make **Apa Ashche! (আপা আসছে!)** resilient and genuinely playable on mobile phones (landscape touch controls, safe-area HUD, responsive modals, portrait-rotate prompt) and flaky mobile networks (45s authoritative server reconnection grace window with client auto-reconnect).

## 2. Non-Goals
- No Milestone 7+ features (no Thana CCTV, DB Inspector, Leaked Audio Verifier, bKash bribes, or AI Army Patrol).
- No new npm dependencies.

## 3. Shared Contracts (`packages/shared/src/mobile.ts`)
- `RECONNECT_CONFIG`: `{ GRACE_SECONDS: 45, STORAGE_KEY: 'apa_ashche_reconnect_v1' }`.
- `JOYSTICK_CONFIG`: `{ MAX_RADIUS: 48, DEADZONE: 0.15, SEND_EPSILON: 0.05 }`.
- `computeJoystickVector(deltaX, deltaY, maxRadius?, deadzone?)`: clamps magnitude to `<= 1`, zeroes out non-finite inputs and magnitudes `< deadzone`, and rescales smoothly from `[deadzone..1]` to `[0..1]`.

## 4. Server Reconnection Grace Window (`packages/server/src/rooms/WardRoom.ts`)
- `PlayerState.isDisconnected: boolean` (default `false`).
- Unintentional `onLeave` (`code !== CloseCode.CONSENTED` and room not disposing):
  - Mark `player.isDisconnected = true` and zero stored movement input.
  - Await `this.allowReconnection(client, RECONNECT_CONFIG.GRACE_SECONDS)`.
  - On reconnect: set `player.isDisconnected = false` and privately re-sync `ROLE_ASSIGNED`, `TASK_SYNC`, `COOLDOWN_SYNC`, and phase-specific state (`BOITHOK_STARTED`, `EJECTION_RESULT`, `MATCH_ENDED`) to the **reconnected** `Client` instance.
  - On expiry or consented leave: permanently remove player, transfer host (preferring connected players), recalculate civic stability, check win conditions, and re-check Boithok early lock-in.
- Simulation and action handlers ignore players with `isDisconnected === true`.

## 5. Client Mobile UX & Responsive HUD (`packages/client`)
- Mutable non-React `inputBridge.ts` feeding analog joystick coordinates to Phaser 4's `update()` loop with epsilon throttling (`JOYSTICK_CONFIG.SEND_EPSILON`) and keyboard priority.
- `VirtualJoystick.tsx` auto-enabled on touch-capable devices or `?touch=1`, using Pointer Events with `setPointerCapture`, zero React re-renders during drag, hidden/reset on modals & full-screen overlays.
- Phaser avatar dims to `0.6` alpha (ghosts `0.35`) with amber `"RECONNECTING..."` badge when `player.isDisconnected === true`.
- Client auto-reconnect via `sessionStorage` (`RECONNECT_CONFIG.STORAGE_KEY`), persisting rotated tokens, showing `ReconnectBanner.tsx`, and handling expired tokens cleanly with a toast on `LobbyEntry`.
- Viewport hardening (`index.html`, `index.css`), `RotateDeviceOverlay.tsx` (dismissible), safe-area 4-corner HUD, collapsed-by-default `WARD TASKS` on compact viewports, compact action cluster hiding desktop hotkeys on touch, `max-h-[92dvh] overflow-y-auto` modals, dynamic `FamilyCardModal` track width, and `GolTableBoithokModal` `Roster` / `Chat & Soundboard` tabs with unread badge below `768px`.

## 6. Checkable Acceptance Criteria
- [x] `packages/shared/src/mobile.test.ts` (`5/5`) and all server tests (`22/22`) pass.
- [x] `npm.cmd run typecheck` and `npm.cmd run build` exit `0`.
- [x] Live Colyseus 0.18 reconnection smoke test passes (`drop -> isDisconnected=true -> reconnect -> ROLE_ASSIGNED/TASK_SYNC/COOLDOWN_SYNC/position preserved -> consented leave removed`).
- [ ] Manual browser check pending (Chrome remote debugging unavailable in this environment): portrait (`390x844`, `?touch=1`) rotate prompt dismiss flow.
- [ ] Manual browser check pending (Chrome remote debugging unavailable in this environment): landscape (`844x390`, `?touch=1`) HUD collisions, collapsed `WARD TASKS`, virtual joystick drag without page scroll, Swipe Family Card drag, and DESCO Keypad tap.
- [ ] Manual browser check pending (Chrome remote debugging unavailable in this environment): `GolTableBoithokModal` `Roster` / `Chat & Soundboard` tabs + red unread badge at `< 768px`.
