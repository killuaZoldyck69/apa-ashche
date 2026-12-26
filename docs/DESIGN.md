# Apa Ashche! (আপা আসছে!) — Design Document

## 1. Visual Direction
**2D *Among Us*-inspired cartoon party-game UI** — bold, chunky, readable at a glance, and distinctly grounded in Dhaka Ward 10 satire.

- **No SaaS Chrome**: Never use sidebars, admin tables, thin hairline borders, or spreadsheet layouts.
- **Comic Outline & Arcade Shadow**:
  - Primary outline: `3px solid #090d16`
  - Hard arcade drop shadow: `0 4px 0 #090d16` (or `8px 8px 0 0 #090d16` on hero cards)
  - Pressed state translates down along the shadow axis for tactile arcade feel.

## 2. Color & Typography Tokens (`packages/client/src/index.css`)
| Token | Value | Usage |
| :--- | :--- | :--- |
| `--color-civic` | `#22c55e` | Civic Green — `TOTAL TASKS`, Citizen progress, ready states |
| `--color-panic` | `#ef4444` | Panic Red — `RETURN PANIC`, emergency bell, alerts |
| `--color-chada` | `#f59e0b` | Chada Amber — `TAKA WALLET`, toll badges, warnings |
| Action Blue | `#3b82f6` | Primary utility/action arcade buttons & interactive controls |
| `--color-outline` | `#090d16` | Thick `3px` comic outlines & hard bottom shadows |
| `--font-display` | `"Fredoka", "Rubik", "Nunito", sans-serif` | Titles, HUD labels, player names |
| `--font-mono` | `"Space Mono", monospace` | Room codes, timers, Taka/percent counters |
| Bangla UI (`.font-bangla`) | `"Hind Siliguri", var(--font-display)` | Crisp bold Bangla badges (`আপা আসছে!`, `খেলা হবে!`, `চাঁদাবাজ ধরেন!`) |

## 3. Full-Bleed Canvas & Layering Rules
- Phaser 4 canvas occupies **`100vw x 100vh`** behind all UI.
- React HUD overlay wrappers fill the screen with **`pointer-events-none`**.
- Interactive buttons, cards, inputs, and modals opt back in with **`pointer-events-auto`**.
- Minimum interactive control height: **`44px`** (`min-h-[44px]`).

## 4. 4-Corner Floating HUD
Only four compact floating anchors appear during `street` play:
1. **Top-Left**: `TOTAL TASKS` (`civicStability` bar in Civic Green `#22c55e`) + `TAKA WALLET` pill (`#f59e0b`).
2. **Top-Right**: `RETURN PANIC` gauge (`#ef4444`), room code badge, and compact minimap toggle.
3. **Bottom-Left**: Minimal player/zone label pill (plus touch joystick on narrow viewports when added).
4. **Bottom-Right**: Chunky **`88px`** circular/rounded arcade action buttons (`USE`, `REPORT`, `BELL` / role ability).

## 5. Key Modal Screens
- **Gol-Table Boithok (Voting Tablet)**:
  - **2-column x 5-row** character card grid on the main tablet surface.
  - Cleanly **docked right-side chat / soundboard column** (`খেলা হবে!`, `চাঁদাবাজ ধরেন!`, etc.).
  - Zero overlapping cards, clear alive/OSD dimming, single prominent Skip button.
- **Tactile Pop-Up Task Toys**:
  - **Swipe Family Card** (`ward_office`): Chunky card rail with clear swipe track and instant green/red stamp feedback.
  - **DESCO Prepaid Keypad** (`secretariat`): Tactile numeric keypad toy with crisp LCD meter readout and chunky keys.
