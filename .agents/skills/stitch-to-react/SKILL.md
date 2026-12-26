---
name: stitch-to-react
description: "Convert Google Stitch exported HTML/CSS or screen mockups into clean React 19 + TypeScript + Tailwind v4 HUD overlay components for Apa Ashche!."
---

# Stitch-to-React HUD Conversion

Use this skill whenever converting exported Stitch HTML/CSS or visual mockups into React overlay components inside `packages/client/src/components/`.

## Steps
1. **Strip Boilerplate & Forbidden Wrappers**:
   - Remove full-document wrappers (`<html>`, `<head>`, `<body>`), inline `<style>` blocks, SaaS sidebars, navbars, and placeholder lorem ipsum.
   - Do **NOT** introduce PostCSS or `tailwind.config.js`.
2. **Map Design Tokens**:
   - Read `packages/client/src/index.css` and [docs/DESIGN.md](../../../docs/DESIGN.md).
   - Replace hardcoded hex codes and font families with Tailwind v4 `@theme` tokens (`bg-civic`, `bg-panic`, `bg-chada`, `border-outline`, `font-display`, `font-mono`, `.font-bangla`).
3. **Enforce Cartoon Arcade Styling & Layering**:
   - Outer full-screen wrapper uses `pointer-events-none`; interactive cards, buttons, and inputs use `pointer-events-auto`.
   - Apply thick `3px solid #090d16` borders and hard bottom shadows (`0 4px 0 #090d16`).
   - Guarantee `min-h-[44px]` touch targets (primary arcade buttons `88px`).
   - Verify zero overlapping cards (for *Gol-Table Boithok*, preserve the 2x5 card tablet + docked right-side chat/soundboard column).
4. **Wire State Cleanly**:
   - Extract typed props and connect actions to Zustand store hooks and Colyseus room intents.
   - Never import Phaser inside React components.
5. **Verify**:
   - Run `npm run typecheck` and `npm run build` (using `npm.cmd` on Windows PowerShell).
   - Check the rendered overlay at desktop and compact laptop widths for clipping or overflow.
