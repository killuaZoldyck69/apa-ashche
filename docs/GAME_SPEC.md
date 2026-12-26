# Apa Ashche! (আপা আসছে!) — Game Specification

**Apa Ashche! (আপা আসছে!)** is a 4–10 player 2D top-down multiplayer social deduction party game (*Among Us*-inspired) set in **Dhaka Ward 10**. Phase 1 MVP targets **4–6 players** in private room-code lobbies (`ROOM_CONSTANTS.MIN_PLAYERS = 4`, `ROOM_CONSTANTS.MAX_PLAYERS = 10`).

## 1. Dhaka Ward 10 Map (6 Interconnected Zones)
| Zone ID | Display Name | Primary Function |
| :--- | :--- | :--- |
| `ward_office` | Ward Office | TCB Family Card Hub (civic task station) |
| `secretariat` | Secretariat | *Gol-Table Boithok* Emergency Bell & DESCO Grid |
| `shahbagh` | Shahbagh | Central Roundabout connecting major corridors |
| `karwan_bazar` | Karwan Bazar | LPG Cage & Market Stalls (inflation / supply tasks) |
| `bus_stand` | Bus Stand | BRTC Bus & *Chada* Booth (arson & toll site) |
| `local_thana` | Local Thana | CCTV Console & Custody Cell (detained players) |

## 2. Phase 1 MVP Roles (3 Core Roles)
| Role ID | Name | Objective & Mechanics |
| :--- | :--- | :--- |
| `citizen` | Citizen | Complete Family Card & DESCO tasks to raise `civicStability` to `100%` and keep `inflation` down; identify and detain Sleepers during *Gol-Table Boithok*. |
| `sleeper` | Banned Sleeper | Trigger **Cocktail / Bus Arson** and **DESCO Blackout** sabotages, traverse **Storm Vents**, and push `returnPanic` to `100%`. |
| `muscle` | Stand-Baji Muscle | Skim **Chada** tolls at market/bus checkpoints to build their private Taka wallet for personal chaos/victory pressure. |

> **Out of Scope (Phase 2 Expansion — Not in Milestones 1–4):** DB Inspector, Cross-Border Handler, Opposition rallies, AI Army Patrol, accounts/auth, databases, and WebRTC voice chat.

## 3. Core Game Loop
Phases (`GamePhase`): `lobby` → `role_reveal` → `street` ⇄ `boithok` → `ejection` → `ended`.

- **Street Phase**: Players move across Ward 10, complete tactile tasks, trigger/repair sabotages (including DESCO blackouts using Phaser 4 lighting), or skim *chada*.
- **Gol-Table Boithok (Voting Tablet)**: Triggered by ringing the Secretariat bell or discovering an incident. Players discuss and vote using the 2x5 character card tablet plus docked chat/soundboard.
- **Quality Arrest Penalty**: Voting out an innocent `citizen` inflicts **`+20% returnPanic`**.
- **OSD Ghost State**: Detained/ejected players transition to OSD Ghost status — they cannot vote, speak in alive chat, or trigger living-player actions.

## 4. Win Conditions
- **Citizens Win**: `civicStability >= 100` **OR** all `sleeper` players are detained.
- **Sleepers Win**: `returnPanic >= 100` (from uncontained sabotage, inflation pressure, and wrongful Quality Arrests).
- **Muscle Chaos / Side Objective**: Tracked via authoritative Taka wallet balance rules specified in the dedicated role milestone spec.

## 5. Core Edge Cases
- **Disconnects**: Server removes/marks disconnected players cleanly, transfers host if host leaves during `lobby`, and re-evaluates win conditions if a match is active.
- **Simultaneous Votes & Ties**: Server resolves votes atomically once all alive players submit or the timer expires; ties result in no ejection.
- **Blackout Mid-Task**: Active task mini-games remain interruptible and validate DESCO power state server-side on completion.
- **Rapid Double-Clicks / Spam**: Server enforces cooldowns and idempotent intent handling for votes, tasks, bells, and sabotages.
