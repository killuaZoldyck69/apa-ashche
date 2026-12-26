# ADR-001: React + Vite + TypeScript Over Next.js

- **Status**: Accepted
- **Date**: 2026-12-26

## Context
**Apa Ashche! (আপা আসছে!)** is a real-time 2D top-down multiplayer game built around a full-viewport Phaser 4 canvas with floating React HUD overlays. Players join private games via 6-character room codes.

## Decision
Use plain **React 19 + Vite + TypeScript** with Tailwind CSS v4 (`@tailwindcss/vite`) instead of Next.js.

## Rationale
1. **Canvas-First Client App**: Phaser 4 requires browser APIs (`window`, WebGL/Canvas, `requestAnimationFrame`). Vite avoids SSR/`window is not defined` friction and unnecessary hydration overhead.
2. **Faster Agentic Loops**: Vite HMR and clean client-only builds keep edit-typecheck-build cycles fast and predictable.
3. **Separate Persistent Server**: Authoritative multiplayer already requires a dedicated long-lived Colyseus WebSocket server; Next.js API routes cannot hold stateful game loops.
4. **No SEO Requirement**: Private room-code party games do not benefit from server-side rendering or static marketing route trees.

## Consequences
- Client builds to static assets (`packages/client/dist`) suitable for zero-config Vercel/CDN hosting.
- Environment configuration uses `VITE_*` variables (e.g., `VITE_SERVER_URL`).
