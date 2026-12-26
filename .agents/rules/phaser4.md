---
trigger: model_decision
description: "Load whenever creating, editing, or debugging Phaser 4 scenes, tilemaps, sprites, cameras, lighting, or input inside packages/client/src/game/."
---

# Phaser 4 API Guardrails

All game-engine code inside `packages/client/src/game/` targets **Phaser 4 (`v4.3+`)**. Avoid removed Phaser 3 APIs and respect clean engine/UI separation:

1. **Vectors & Points**: Use `Phaser.Math.Vector2` (do **NOT** use removed `Phaser.Geom.Point`).
2. **Filters & Masks**: Use Phaser 4's unified Filter/Mask system (do **NOT** use removed `BitmapMask` or Phaser 3 `preFX`/`postFX`).
3. **Tinting**: Use `setTint()` combined with `setTintMode()` (do **NOT** use removed `setTintFill()`).
4. **Blackout Lighting**: Use `sprite.setLighting(true)` on sprites affected by DESCO power outages.
5. **No React Imports**: Never import React or UI components inside `packages/client/src/game/`. Bridge state between Phaser and React strictly through Zustand stores in `packages/client/src/store/`.
6. **Input & Lifecycle**: Clean up event listeners, timers, and Colyseus subscriptions inside scene `shutdown` / `destroy` handlers to prevent leaks across room restarts.
