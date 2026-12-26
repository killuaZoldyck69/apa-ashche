---
id: "005"
title: "Release Audit, Shareable Invite Links & Render/Vercel Deploy Prep"
status: complete
milestone: "Milestone 5"
---

# Spec 005: Release Audit, Shareable Invite Links & Render/Vercel Deploy Prep

## 1. Goal
Prepare **Apa Ashche! (আপা আসছে!)** for live public playtesting by auditing security/authority guardrails, hardening the Colyseus server for Render, adding dynamic `VITE_SERVER_URL` + cold-start wake-up UX + one-click `?room=XXXXXX` shareable invite links on the client, and adding ready-to-use `render.yaml`, `vercel.json`, and `README.md`.

## 2. Non-Goals
- No new gameplay roles, maps, or Phase 2 features.
- No new npm packages.

## 3. Pre-Deploy Audit Findings
- **Secret Roles**: Confirmed zero `role` field on `PlayerState` or `WardRoomState`; roles reside solely in server-private `playerRoles: Map<string, RoleId>`.
- **Timers**: Confirmed `phaseTimer`, `boithokTimer`, and `ejectionTimer` are all cleared in `clearAllTimers()` on `start_match`, `play_again`, `endMatch`, and `onDispose`.
- **Hardcoded URLs Found & Fixed**: `packages/client/src/store/useGameStore.ts` had a fallback literal `'ws://localhost:2567'` and `'port 2567'` error copy; centralized into `packages/client/src/utils/serverUrl.ts`.
- **CORS Hardening Found & Fixed**: `packages/server/src/index.ts` used open `cors()`; upgraded to comma-separated `CLIENT_ORIGIN` allowlist (defaulting to open only outside `NODE_ENV=production`).

## 4. Production Server & Client Contracts
- Server binds `0.0.0.0:${PORT || 2567}`, serves `GET /health` → `{ status: 'ok', service: 'apa-ashche-server', uptimeSec }`.
- Client `serverUrl.ts` exports `toWsUrl`, `toHttpHealthUrl`, `getWsServerUrl`, `getHttpHealthUrl`, `parseRoomCodeFromSearch`, and `buildInviteUrl`.
- `LobbyEntry.tsx` pre-warms `/health`, shows Ready / Waking / Offline (+ Retry), auto-reads `?room=XXXXXX`, and displays `"Invited to Room <CODE>"`.
- `WardHud.tsx` copies the full shareable invite URL (`${origin}/?room=${roomCode}`) with `"Copied Invite Link!"` toast.

## 5. Deploy Files
- `render.yaml` (free Node web service building `@apa-ashche/shared` + `@apa-ashche/server`).
- `vercel.json` (monorepo build outputting `packages/client/dist` + SPA rewrite).
- `packages/server/.env.example`, `packages/client/.env.example`, and root `README.md`.

## 6. Checkable Acceptance Criteria
- [x] All shared/server unit tests pass (`22/22`).
- [x] `npm run typecheck` and `npm run build` exit `0`.
- [x] Production server (`node dist/index.js`, same command as `npm run start --workspace=@apa-ashche/server`) serves `GET /health` `200 OK` JSON with `uptimeSec`, then stops cleanly.
- [x] `?room=TEST99` parsing, health URL conversion, invite URL builder, and `vite preview` serving `/?room=TEST99` pass.
- [x] CORS allowlist enforces `CLIENT_ORIGIN` cleanly in production mode across BOTH `/health` and `/matchmake/*` (`Access-Control-Allow-Origin` returned for allowed origin, `null` for disallowed origin).
