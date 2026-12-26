---
trigger: manual
description: "Pre-deploy audit checklist invoked manually via @release-checklist before deploying client to Vercel and Colyseus server to Render/Fly.io."
---

# Pre-Deploy Release Checklist

Complete every item before deploying **Apa Ashche! (আপা আসছে!)** client (Vercel) and Colyseus server (Render / Fly.io):

- [ ] **Environment URL**: Client connects via `VITE_SERVER_URL` (no hardcoded `localhost:2567` or `ws://localhost` in production paths).
- [ ] **CORS Allowlist**: Server CORS configuration restricts origins to the exact production client domain (plus local dev only when not in production).
- [ ] **Health Check**: `GET /health` on the deployed Colyseus server returns `200 OK` with valid JSON.
- [ ] **No Secret Role Leaks**: Inspect WebSocket room patches/messages to verify `RoleId` values are never broadcast to unauthorized clients.
- [ ] **Production Build**: `npm run typecheck` and `npm run build` exit `0` cleanly on the release commit.
- [ ] **2-Tab Smoke Test**: Open two browser tabs against the deployed client/server, create and join a 6-character room code, verify real-time movement sync, complete a *Gol-Table Boithok* vote, and confirm clean disconnect handling.
- [ ] **No Stray Secrets**: Confirm `.env` files and local tokens are excluded from Git and build artifacts.
