# Ward 10 Pre-Rendered Zone Art Assets

Drop optional pre-rendered zone illustrations into this folder. The Phaser 4 client loads them automatically at startup and falls back gracefully to procedural 2.5D Dhaka street art whenever a file is absent (zero errors, zero stalled loading).

## Exact Filenames

| Zone | Ground Art (Depth `0`) | Overhead Walk-Under Layer (Depth `30`, optional) |
| --- | --- | --- |
| **Shahbagh Roundabout** | `shahbagh_bg.webp` | `shahbagh_overhead.webp` |
| **Ward Office & TCB Hub** | `ward_office_bg.webp` | `ward_office_overhead.webp` |
| **Secretariat & Boithok** | `secretariat_bg.webp` | `secretariat_overhead.webp` |
| **Karwan Bazar & LPG** | `karwan_bazar_bg.webp` | `karwan_bazar_overhead.webp` |
| **Local Thana & CCTV** | `local_thana_bg.webp` | `local_thana_overhead.webp` |
| **Bus Stand & Pump** | `bus_stand_bg.webp` | `bus_stand_overhead.webp` |

## Art Production Rules

1. **Aspect Ratio & Resolution:** Target **`800×750`** (roughly `1:1`, scaled to each zone's `764–776 × 714` world rect). Keep WebP ground files lightweight (`< 350 KB` each).
2. **Overhead Transparency:** All `*_overhead.webp` files **must** use a transparent alpha background (only elevated viaducts, canopies, awnings, or overhanging tree branches that players walk underneath). They are rendered at `alpha: 0.92` (`0.82` for secondary zones) and fade smoothly to `0.40` while the local player walks underneath.
3. **Character-Free & Blank Signboards:** Do **not** bake characters, vehicles that move, UI HUD, or readable English/Bangla text into the images. Leave signboards blank—Phaser renders crisp, typo-free typography at Depth `5`.
4. **Collision Alignment Tool:** Open the running client with `?debug=walls` to view `WALL_RECTS` (red), `OBSTACLE_RECTS` (orange), `PATROL_WAYPOINTS` (green), and `SHAHBAGH_SPAWN_POINTS` (cyan). **Shift + Click-and-Drag** anywhere to measure and copy a 4px-snapped `OBSTACLE_RECTS` JSON snippet.
