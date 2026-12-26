---
name: pr-review
description: "Independent principal-engineer diff and assumption audit before merging a milestone branch or inviting friends to playtest."
---

# Principal-Engineer PR Review

Use this skill before merging any milestone or sharing a build for playtesting.

## Audit Checklist
1. **Inspect Changes**: Review `git diff` (or inspect changed files directly if Git is not initialized) against the active spec in `docs/specs/`.
2. **Spec Alignment**: Verify every checkable acceptance criterion is satisfied and no unrequested features or dependencies were added.
3. **Phaser 4 Compliance**: Flag any removed Phaser 3 APIs (`Phaser.Geom.Point`, `BitmapMask`, `preFX`/`postFX`, `setTintFill()`), missing listener cleanup, or React imports inside `packages/client/src/game/`.
4. **Colyseus Authority & Security**: Flag any client-trusted positions/balances/timers, missing alive/OSD/phase/cooldown checks, missing rate limiting, or secret `RoleId` leaks in public schema patches.
5. **Cartoon HUD & Layout**: Flag SaaS sidebars/tables, missing `pointer-events-none` on overlay wrappers, overlapping cards, sub-44px controls, or hardcoded styles bypassing `src/index.css` `@theme` tokens.
6. **Edge Cases & Tests**: Verify disconnect cleanup, rapid double-click guards, blackout mid-task handling, and simultaneous vote resolution.

## Output Format
Classify every finding strictly as:
- **Blocker**: Must fix before merge/playtest (security, desync, crash, spec violation, broken build).
- **Warning**: Should fix soon (edge-case fragility, UX clipping, performance risk).
- **Nit**: Optional clarity, naming, or polish improvement.

Include exact file paths, line references, why it matters, and a concrete fix recommendation. Conclude with a **Ship / Hold** recommendation and list unverified assumptions.
