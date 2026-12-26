# ADR-002: Colyseus Authoritative Multiplayer Server

- **Status**: Accepted
- **Date**: 2026-12-26

## Context
Social deduction games fail immediately if clients can spoof positions, cooldowns, votes, or inspect other players' secret roles. We need low-latency state sync, room codes, and disconnect recovery without building a bespoke netcode stack.

## Decision
Use **Colyseus** (`colyseus` + `@colyseus/ws-transport` + `@colyseus/schema` v5 on the server; `@colyseus/sdk` on the client) as our dedicated authoritative multiplayer server.

## Rationale
1. **Authoritative Room Lifecycle**: Built-in `onCreate`, `onJoin`, `onLeave`, `onDispose`, and fixed-timestep simulation loops keep game truth strictly server-side.
2. **Binary Delta State Sync**: `@colyseus/schema` minimizes bandwidth for 4–10 concurrent players with structured patches instead of manual JSON broadcasting.
3. **Anti-Cheat Validation**: Clients emit intent messages only (`move`, `attempt_task`, `cast_vote`, etc.); the server validates phase, alive/OSD status, proximity, and cooldowns.
4. **Room Codes & Disconnect Handling**: Fits private 6-character Dhaka Ward 10 lobbies and graceful host transfer / player cleanup.
5. **Clean Deployment Split**: Static React + Phaser client deploys to Vercel while the persistent WebSocket server deploys to Render or Fly.io with a `/health` endpoint.

## Consequences
- Server and client run as separate processes (`packages/server` and `packages/client`) coordinated via `@apa-ashche/shared` contracts.
- Secret role information must never be stored on public schema fields readable by unauthorized clients.
