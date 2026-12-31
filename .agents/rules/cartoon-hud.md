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
   - Keep touch/click targets at least `min-h-11` (`min-w-11` for icon buttons; 44px minimum; primary bottom-right arcade buttons `88px`).
4. **Gol-Table Boithok Layout**:
   - Render voting as a **2-column x 5-row** character card tablet with a cleanly docked right-side chat/soundboard column.
   - Zero overlapping cards or clipped badges at desktop and compact laptop viewports.
5. **Tailwind CSS v4 & Typography**:
   - Use `@theme` tokens defined in `packages/client/src/index.css` (no `tailwind.config.js`, no PostCSS).
   - Use `Hind Siliguri` for Bangla text badges (e.g., `আপা আসছে!`, `খেলা হবে!`, `চাঁদাবাজ ধরেন!`), `Fredoka`/`Nunito` for display copy, and `Space Mono` for numeric counters/room codes.
6. **Tailwind v4 Canonical Classes Only**:
   - Always write canonical Tailwind v4 utilities (zero `tailwindcss(suggestCanonicalClasses)` warnings):
     - Spacing & sizing: `min-h-11` / `min-w-11` (not `min-h-[44px]` / `min-w-[44px]`), `max-w-150` (not `max-w-[600px]`), `top-13.5` (not `top-[54px]`), `translate-y-px` / `translate-y-0.5` (not `translate-y-[1px]` / `translate-y-[2px]`), `py-px` (not `py-[1px]`).
     - Borders, strokes, layers & wrapping: `border-2` / `border-[3px]` / `border-4` (not `border-[2px]` / `border-[4px]`), `stroke-3` (not `stroke-[3]`), `z-60` (not `z-[60]`), `wrap-break-word` (not `break-words`).
     - Theme tokens & gradients: use `border-outline` / `bg-outline` / `text-outline` instead of `[#090d16]`, use `bg-linear-to-*` instead of `bg-gradient-to-*`, and omit redundant `_` after commas in arbitrary CSS functions (e.g., `bg-[radial-gradient(circle_at_50%_35%,#1e293b_0%,#090d16_78%)]`).
   - Run `npm run lint:tailwind` (or `node scripts/check-tailwind-canonical.mjs --fix`) after editing UI components.
