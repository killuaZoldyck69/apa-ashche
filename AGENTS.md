# Apa Ashche! (আপা আসছে!) — Engineering Constitution

## Project & Stack
**Apa Ashche! (আপা আসছে!)** is a 2D top-down multiplayer social deduction web game (*Among Us*-inspired) set in **Dhaka Ward 10**.

- **`packages/shared` (`@apa-ashche/shared`)**: TypeScript types, message contracts, and shared constants.
- **`packages/client` (`@apa-ashche/client`)**: React 19 + Vite + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`) + Phaser 4 + Zustand + `@colyseus/sdk`.
- **`packages/server` (`@apa-ashche/server`)**: Authoritative Colyseus Node/TypeScript server (`colyseus`, `@colyseus/ws-transport`, `@colyseus/schema`).

## Forbidden Patterns
- Do **NOT** add Next.js, SSR wrappers, PostCSS, or `tailwind.config.js`.
- Do **NOT** add SQL/NoSQL databases, login/auth systems, or WebRTC voice chat.
- Do **NOT** build SaaS sidebars, dashboards, or enterprise admin data tables.
- Do **NOT** import React inside `packages/client/src/game/` or import server runtime classes directly into client code.

## Canonical References
- **Gameplay Rules**: [docs/GAME_SPEC.md](docs/GAME_SPEC.md)
- **2D Cartoon UI Tokens**: [docs/DESIGN.md](docs/DESIGN.md)
- **Architecture Decisions**: `docs/adr/`
- **Feature Specs**: `docs/specs/`

## Approval Gates (STOP and Ask Human Before Proceeding)
1. Adding, removing, or upgrading any npm dependency.
2. Modifying shared contracts in `packages/shared/src/` or Colyseus schema fields.
3. Deleting files, altering Git history, or changing Vite/deploy configs.
4. Writing implementation code for any feature that lacks an `approved` spec in `docs/specs/`.

## Mandatory Verification Gate
Before declaring any coding task complete:
1. Run `npm run typecheck` (use `npm.cmd` in Windows PowerShell) and `npm run build` (plus unit tests when present).
2. Cap automated fix loops at **3 attempts**. If still failing, stop and report the exact stack trace and root cause.
3. Never report a command as passing unless it was executed in the current turn with exit code `0`.

## Rule & Skill Layout
- Workspace rules live flat in `.agents/rules/*.md` (zero subdirectories).
- Reusable workflows live in `.agents/skills/<skill-name>/SKILL.md` (do not create `.agents/workflows/`).
