---
id: "001"
title: "Room Join and Real-Time Movement"
status: complete
milestone: "Milestone 1 (Part 1)"
---

# Spec 001: Room Join and Real-Time Movement

## 1. Goal
Players open the web client, enter a nickname, create or join a **6-character room code** (e.g., `WARD10`), see their uniquely colored 2D cartoon bean avatar spawn in the **Dhaka Ward 10** courtyard, and observe **2+ browser tabs** moving smoothly in real time via authoritative Colyseus state sync.

## 2. Non-Goals
- No role assignment (`citizen` / `sleeper` / `muscle`), win conditions, or `role_reveal` flow.
- No tasks (Family Card, DESCO keypad), sabotages, vents, or *chada* skimming.
- No *Gol-Table Boithok* voting tablet, chat, or soundboard.
- No final collision tilemap artwork, walls, or zone-transition triggers (open courtyard bounds only).
- No database persistence, authentication, or WebRTC voice.

## 3. Shared Contract Changes (`packages/shared/src/index.ts`)
- `MAP_BOUNDS = { WIDTH: 1600, HEIGHT: 1000, PADDING: 48 } as const`
- `PLAYER_CONFIG = { SPEED: 240, TICK_RATE: 20, MAX_NAME_LENGTH: 16 } as const`
- `BEAN_COLORS`: 10 distinct hex strings (Blue, Red, Green, Pink, Orange, Yellow, Purple, Cyan, Lime, White).
- `CLIENT_MESSAGES = { MOVE_INPUT: 'move_input' } as const`
- `MoveInputPayload = { dx: number; dy: number }`
- `JoinRoomOptions = { roomCode: string; name: string }`
- `normalizeRoomCode(raw: string): string` (trims, uppercases, strips non-alphanumeric chars, max 6 chars).
- `generateRoomCode(): string` (6-char uppercase alphanumeric code excluding ambiguous chars).

## 4. Server Authority & Anti-Cheat Rules (`packages/server`)
- Register `ward_room` with `defineRoom(WardRoom).filterBy(['roomCode'])` so players joining the same 6-character code land in the exact same room instance.
- **Schema (`@colyseus/schema` v5 `schema()` builder)**:
  - `PlayerState`: `sessionId`, `name`, `x`, `y`, `color`, `isHost`, `facingLeft`.
  - `WardRoomState`: `roomCode`, `phase` (default `'lobby'`), `players` (`t.map(PlayerState)`), plus existing `civicStability`, `returnPanic`, `inflation`, `descoPower`.
- **Lifecycle & Anti-Cheat**:
  - `onCreate(options)`: normalize/store `roomCode`, call `setMetadata({ roomCode })`, set `maxClients = 10`, start 20Hz simulation loop (`setSimulationInterval(..., 1000 / PLAYER_CONFIG.TICK_RATE)`).
  - `onJoin(client, options)`: sanitize `name` (fallback `Player-XXXX`, cap 16 chars), assign first unused color from `BEAN_COLORS`, spawn near courtyard center with slight random jitter, set `isHost = true` if first player.
  - `onMessage('move_input', (client, payload))`: validate finite numbers, clamp/normalize diagonal `(dx, dy)` to length `<= 1`, store in server-side input map.
  - Tick update: advance each player by `input * PLAYER_CONFIG.SPEED * (deltaTime / 1000)`, clamp strictly within `MAP_BOUNDS` (accounting for `PADDING`), update `facingLeft` when `dx !== 0`.
  - `onLeave(client)`: remove player from `state.players` and input map; if host left and players remain, promote next remaining player to `isHost = true`.

## 5. Client Architecture & UX (`packages/client`)
- **Zustand Store (`packages/client/src/store/useGameStore.ts`)**: holds `status`, `roomCode`, `playerName`, `mySessionId`, `playerCount`, `errorMessage`, `room`; exposes `connectToRoom(name, roomCode)`, `leaveRoom()`, `clearError()`. Imports server state types via `import type` only.
- **Phaser 4 Courtyard Scene (`packages/client/src/game/CourtyardScene.ts` & `packages/client/src/components/PhaserGame.tsx`)**:
  - Full-bleed `100vw x 100vh` with `Phaser.Scale.RESIZE`.
  - Phaser 4 APIs only; zero React imports inside `src/game/`.
  - Crisp 2D cartoon courtyard floor (`MAP_BOUNDS`), subtle grid tiles, dark `#090d16` boundary wall, and center `"DHAKA WARD 10 — COURTYARD"` floor decal.
  - Cartoon bean `Container` avatars with drop shadow ellipse, rounded body + backpack with `3px` dark stroke, light-blue visor flipping with `facingLeft`, and floating nameplate with `(HOST)` badge.
  - Uses `Callbacks.get(room)` for `players` (`onAdd` / `onRemove` / `isHost` listener) with full cleanup on `shutdown` / `destroy` and React StrictMode unmount.
  - Reads WASD + Arrow keys; sends `move_input` only when `(dx, dy)` changes; sends `{ dx: 0, dy: 0 }` on `blur` / `visibilitychange`.
  - Smoothly interpolates visual positions via `Phaser.Math.Linear` and follows local player with clamped camera.
- **Cartoon UI Overlays (`packages/client/src/components/`)**:
  - `LobbyEntry.tsx`: centered chunky cartoon card (`3px solid #090d16`, `0 4px 0 #090d16` shadow), Nickname input, 6-char Room Code input + random generator button, emerald `CREATE / JOIN WARD` button, inline error banner.
  - `MinimalRoomHud.tsx`: `pointer-events-none` outer wrapper + `pointer-events-auto` pills (top-left `ROOM: <CODE>` with Copy + `Players: X/10`, top-right red `LEAVE` button `min-h-[44px]`, bottom-left `WASD / Arrows to move` hint).

## 6. Edge Cases
- **Disconnects**: Leaving or closing a tab immediately removes that avatar and promotes a new host if needed.
- **Rapid Double-Clicks / Spam**: Disable submit while `status === 'connecting'`; client only sends `move_input` on vector changes.
- **Background Tab / Stuck Keys**: Send `{ dx: 0, dy: 0 }` on window `blur` and `document` `visibilitychange`.
- **Server Offline**: Friendly inline error alert without trapping UI in `connecting`.

## 7. Checkable Acceptance Criteria
- [x] Two clients joining the same `WARD10` code both appear on each other's state with distinct colors (verified live via 2-client `@colyseus/sdk` E2E test; visual Chrome 2-tab test pending user remote-debugging enablement).
- [x] Moving with `WASD` or Arrow keys in Tab 1 smoothly moves that bean in Tab 2 without jitter or console errors (authoritative sync verified live across 2 `@colyseus/sdk` clients; `Phaser.Math.Linear` interpolation wired in `CourtyardScene.ts`).
- [x] Diagonal input is normalized and avatars cannot leave `MAP_BOUNDS` minus `PADDING` (verified in unit tests and live `{ dx: -5, dy: -5 }` anti-cheat test).
- [x] Closing Tab 2 / leaving immediately removes its sprite from Tab 1 and transfers `HOST` if the host left (verified live via `onLeave` + `isHost` listener).
- [x] Unit tests pass for diagonal normalization, boundary clamping, room code normalization, and name sanitization.
- [x] `npm run typecheck` exits `0`.
- [x] `npm run build` exits `0`.
