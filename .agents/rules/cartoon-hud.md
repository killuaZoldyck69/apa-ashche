---
trigger: model_decision
description: "Load whenever building or editing React UI overlays, HUD bars, modals, task mini-games, or Tailwind v4 styles inside packages/client/src/components/."
---

# 2D Cartoon HUD & Tailwind v4 Rules

Follow [docs/DESIGN.md](../../docs/DESIGN.md) for every UI element in **Apa Ashche! (আপা আসছে!)**:

1. **Party-Game HUD Only**: 2D *Among Us*-inspired cartoon party-game aesthetic. Zero SaaS sidebars, zero multi-column spreadsheets, zero admin tables.
2. **Canvas-First Overlay Layering**:
   - The Phaser 4 canvas fills `100vw x 100vh` behind the UI.
   - Full-screen React overlay wrappers must use `pointer-events-none`.
   - Only interactive buttons, cards, and modals use `pointer-events-auto`.
3. **Cartoon Borders & Arcade Shadows**:
   - Use thick `3px solid #090d16` comic outlines and hard bottom arcade shadows (`0 4px 0 #090d16`).
   - Keep touch/click targets at least `min-h-[44px]` (primary bottom-right arcade buttons `88px`).
4. **Gol-Table Boithok Layout**:
   - Render voting as a **2-column x 5-row** character card tablet with a cleanly docked right-side chat/soundboard column.
   - Zero overlapping cards or clipped badges at desktop and compact laptop viewports.
5. **Tailwind CSS v4 & Typography**:
   - Use `@theme` tokens defined in `packages/client/src/index.css` (no `tailwind.config.js`, no PostCSS).
   - Use `Hind Siliguri` for Bangla text badges (e.g., `আপা আসছে!`, `খেলা হবে!`, `চাঁদাবাজ ধরেন!`), `Fredoka`/`Nunito` for display copy, and `Space Mono` for numeric counters/room codes.
