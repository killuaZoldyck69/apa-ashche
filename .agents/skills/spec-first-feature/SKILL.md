---
name: spec-first-feature
description: "Principal-SWE spec-driven workflow for planning and implementing any new gameplay milestone, mechanic, or screen in Apa Ashche!. Do not use for typo fixes."
---

# Spec-First Feature Workflow

Follow all 4 gated phases in order for every new gameplay milestone, mechanic, or UI screen in **Apa Ashche! (আপা আসছে!)**.

## Phase 1: Read-Only Codebase Audit
1. Read [docs/GAME_SPEC.md](../../../docs/GAME_SPEC.md), [docs/DESIGN.md](../../../docs/DESIGN.md), and relevant ADRs in `docs/adr/`.
2. Inspect impacted files across `packages/shared`, `packages/server`, and `packages/client` **without editing any code**.
3. Map existing schemas, message names, Zustand stores, and Phaser scenes that the feature touches.

## Phase 2: Draft Spec & Human Approval Gate
1. Copy [references/spec-template.md](./references/spec-template.md) into `docs/specs/<nnn>-<feature>.md` with `status: draft`.
2. Fill in every section cleanly (keep scope tight to one milestone).
3. Self-review the draft from **3 lenses**:
   - **Multiplayer Architect**: Schema churn, bandwidth, prediction/interpolation, disconnect cleanup.
   - **Player UX**: First-10-seconds clarity, cartoon HUD readability, Bangla typography, mobile/desktop touch targets.
   - **Cheating / Abuse Vector**: Unvalidated intents, speed hacks, cooldown bypasses, secret role leaks, double-click races.
4. **PAUSE and ask for explicit human approval.** Do **NOT** edit `packages/` until the human approves the spec (status updated to `approved`).

## Phase 3: Ordered Implementation & Verification
1. Implement strictly in dependency order:
   1. `packages/shared` (types, constants, message contracts).
   2. `packages/server` (authoritative Colyseus schema, room handlers, validation).
   3. `packages/client` (Phaser 4 scenes, Zustand bridge, React + Tailwind v4 HUD).
2. Add unit tests for pure state-transition logic and validation helpers when applicable.
3. Run the `verification-gate` checklist: `npm run typecheck`, `npm run build` (and unit tests if present). Stop after at most 3 fix attempts if still failing.

## Phase 4: Diff Audit & Closeout
1. Audit your changes (`git diff` when Git is initialized, otherwise inspect modified files directly) against every acceptance criterion in the spec.
2. Confirm no forbidden patterns, Phaser 3 APIs, or unrequested edits slipped in.
3. Update the spec frontmatter to `status: complete` and deliver the 3-part completion report (Files Changed, Verified Commands + Exit Status, Explicit Assumptions & Remaining Edge Cases).
