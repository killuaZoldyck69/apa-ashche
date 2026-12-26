---
id: "000"
title: "Feature Title"
status: draft
milestone: "Milestone X"
---

# Spec <id>: <Title>

## 1. Goal
One short paragraph describing the observable player outcome this milestone delivers.

## 2. Non-Goals
Explicitly list what is **out of scope** for this milestone to prevent scope creep.
- Non-goal 1
- Non-goal 2

## 3. Shared Contract Changes (`packages/shared`)
Describe exact types, constants, enums, or message payload interfaces to add or change.
*(Requires human approval before editing `packages/shared/src/`.)*

## 4. Server Authority & Anti-Cheat Rules (`packages/server`)
- Schema additions / mutations (`@colyseus/schema` v5 `schema()` builder).
- Client intents accepted and how each is validated (alive/OSD status, phase, proximity, cooldowns, bounds/speed caps, rate limits).
- Secret state guarantees (confirm no `RoleId` or private info leaks).

## 5. Client Architecture & UX (`packages/client`)
- Phaser 4 scene updates (interpolation, vectors via `Phaser.Math.Vector2`, lighting if applicable).
- Zustand store state/actions bridging Colyseus ↔ React.
- Floating cartoon HUD overlay changes following `docs/DESIGN.md` (`pointer-events-none` wrappers, `pointer-events-auto` controls).

## 6. Edge Cases
- **Disconnects / Rejoins**:
- **Rapid Double-Clicks / Message Spam**:
- **Blackout Mid-Task / Mid-Action**:
- **Simultaneous Votes / Conflicting Actions**:

## 7. Checkable Acceptance Criteria
- [ ] Criterion 1 (observable & testable)
- [ ] Criterion 2 (observable & testable)
- [ ] `npm run typecheck` exits `0`
- [ ] `npm run build` exits `0`
