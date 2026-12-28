import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';
import { hasLoadedZoneTexture } from './zoneArtConfig';

const DANCER1_A = 'club_dancer1_a';
const DANCER1_B = 'club_dancer1_b';
const DANCER2_A = 'club_dancer2_a';
const DANCER2_B = 'club_dancer2_b';
const SERVER_A = 'club_server_a';
const SERVER_B = 'club_server_b';

const NPC_DISPLAY_SIZE = 62;
const BEAT_MS = 484; // ~124 BPM
const MUSIC_NOTE_INTERVAL_MS = 1_400;

const SERVER_SPEED_PX_PER_SEC = 48;
const SERVER_SWAP_MS = 230;
const SERVER_PROXIMITY_RADIUS = 95;
const BUBBLE_DISPLAY_MS = 2_400;

const DRINK_CALLOUTS: readonly string[] = [
  '🍹 ভিআইপি ড্রিংকস!',
  '✨ চিল করুন ভাই!',
  '🍸 স্পেশাল মকটেল!',
] as const;

interface DancerState {
  sprite: Phaser.GameObjects.Image;
  texA: string;
  texB: string;
  hasB: boolean;
  baseX: number;
  baseY: number;
  baseScaleX: number;
  baseScaleY: number;
  phaseOffsetMs: number;
  currentTex: string;
}

interface ServerWaypoint {
  rx: number;
  ry: number;
  pauseMs: number;
}

const SERVER_WAYPOINTS: readonly ServerWaypoint[] = [
  { rx: 0.835, ry: 0.705, pauseMs: 2_000 }, // Backlit cocktail bar pickup
  { rx: 0.755, ry: 0.715, pauseMs: 2_400 }, // Upper lounge booth
  { rx: 0.745, ry: 0.825, pauseMs: 2_400 }, // Dancefloor edge (near guests)
  { rx: 0.835, ry: 0.855, pauseMs: 1_800 }, // DJ booth corner
] as const;

export interface NightClubNpcsController {
  update: (
    nowMs: number,
    deltaMs: number,
    isBlackout: boolean,
    isVisible: boolean,
    localPlayerX: number,
    localPlayerY: number,
  ) => void;
  destroy: () => void;
}

function drawFourPointStar(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: number,
  alpha: number,
): void {
  g.fillStyle(color, alpha);
  g.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) {
      g.moveTo(px, py);
    } else {
      g.lineTo(px, py);
    }
  }
  g.closePath();
  g.fillPath();
}

/**
 * Animated client-side NPC controller for the Gulshan-2 VIP Night Club:
 * - Two beat-synced (~124 BPM) sequin dancers with floating neon music notes
 * - One cocktail server looping between the bar, lounge, dancefloor, and DJ booth
 *   with drink tray sparkles and chunky Bangla toast callouts
 * - Live Y-sorting (`Depth 10 + sprite.y * 0.001`), frustum culling, blackout calm,
 *   and graceful no-crash fallback if any optional sprite fails to load.
 */
export function createNightClubNpcsController(
  scene: Phaser.Scene,
  zone: ZoneRect,
  failedKeys: ReadonlySet<string> = new Set(),
): NightClubNpcsController {
  const hasD1 = hasLoadedZoneTexture(scene, DANCER1_A, failedKeys);
  const hasD2 = hasLoadedZoneTexture(scene, DANCER2_A, failedKeys);
  const hasServer = hasLoadedZoneTexture(scene, SERVER_A, failedKeys);

  if (!hasD1 && !hasD2 && !hasServer) {
    return {
      update() {},
      destroy() {},
    };
  }

  const shadowGraphics = scene.add.graphics().setDepth(5.5);
  const sparkleGraphics = scene.add.graphics().setDepth(22);
  const activeNotes = new Set<Phaser.GameObjects.Text>();

  const dancers: DancerState[] = [];
  const registerDancer = (
    texA: string,
    texB: string,
    rx: number,
    ry: number,
    phaseOffsetMs: number,
  ) => {
    const bx = zone.x + zone.w * rx;
    const by = zone.y + zone.h * ry;
    const sprite = scene.add
      .image(bx, by, texA)
      .setOrigin(0.5, 0.88)
      .setDisplaySize(NPC_DISPLAY_SIZE, NPC_DISPLAY_SIZE);
    sprite.setDepth(10 + by * 0.001);
    dancers.push({
      sprite,
      texA,
      texB,
      hasB: hasLoadedZoneTexture(scene, texB, failedKeys),
      baseX: bx,
      baseY: by,
      baseScaleX: sprite.scaleX,
      baseScaleY: sprite.scaleY,
      phaseOffsetMs,
      currentTex: texA,
    });
  };

  if (hasD1) {
    registerDancer(DANCER1_A, DANCER1_B, 0.775, 0.775, 0);
  }
  if (hasD2) {
    registerDancer(DANCER2_A, DANCER2_B, 0.83, 0.815, BEAT_MS / 2);
  }

  // Cocktail server state
  const waypoints = SERVER_WAYPOINTS.map((wp) => ({
    x: zone.x + zone.w * wp.rx,
    y: zone.y + zone.h * wp.ry,
    pauseMs: wp.pauseMs,
  }));
  const serverHasB = hasLoadedZoneTexture(scene, SERVER_B, failedKeys);
  let serverSprite: Phaser.GameObjects.Image | null = null;
  let serverBaseScaleX = 1;
  let serverBaseScaleY = 1;
  let serverX = waypoints[0].x;
  let serverY = waypoints[0].y;
  let serverTex = SERVER_A;
  let serverFacingLeft = false;
  let waypointIdx = 0;
  let isPausedAtWp = true;
  let pauseTimerMs = waypoints[0].pauseMs;
  let walkAccumMs = 0;

  let bubbleContainer: Phaser.GameObjects.Container | null = null;
  let bubbleBg: Phaser.GameObjects.Graphics | null = null;
  let bubbleText: Phaser.GameObjects.Text | null = null;
  let calloutIdx = 0;
  let bubbleStartMs = -Infinity;
  let wasShowingServeState = false;

  const redrawBubble = (line: string) => {
    if (!bubbleBg || !bubbleText) return;
    bubbleText.setText(line);
    const bw = Math.max(96, bubbleText.width + 10);
    const bh = Math.max(26, bubbleText.height + 4);
    bubbleBg.clear();
    bubbleBg.fillStyle(0xffffff, 1);
    bubbleBg.lineStyle(2, 0x090d16, 1);
    bubbleBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 9);
    bubbleBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 9);
    // Small downward pointer tail
    bubbleBg.fillStyle(0xffffff, 1);
    bubbleBg.beginPath();
    bubbleBg.moveTo(-7, bh / 2 - 1);
    bubbleBg.lineTo(0, bh / 2 + 7);
    bubbleBg.lineTo(7, bh / 2 - 1);
    bubbleBg.closePath();
    bubbleBg.fillPath();
    bubbleBg.lineStyle(2, 0x090d16, 1);
    bubbleBg.beginPath();
    bubbleBg.moveTo(-7, bh / 2 - 1);
    bubbleBg.lineTo(0, bh / 2 + 7);
    bubbleBg.lineTo(7, bh / 2 - 1);
    bubbleBg.strokePath();
  };

  if (hasServer) {
    serverSprite = scene.add
      .image(serverX, serverY, SERVER_A)
      .setOrigin(0.5, 0.88)
      .setDisplaySize(NPC_DISPLAY_SIZE, NPC_DISPLAY_SIZE);
    serverSprite.setDepth(10 + serverY * 0.001);
    serverBaseScaleX = serverSprite.scaleX;
    serverBaseScaleY = serverSprite.scaleY;

    bubbleContainer = scene.add
      .container(serverX, serverY - 70)
      .setDepth(24)
      .setAlpha(0)
      .setVisible(false);
    bubbleBg = scene.add.graphics();
    bubbleText = scene.add
      .text(0, 0, '', {
        fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#090d16',
        align: 'center',
        padding: { left: 6, right: 6, top: 5, bottom: 5 },
      })
      .setOrigin(0.5);
    bubbleContainer.add([bubbleBg, bubbleText]);
  }

  let lastNoteMs = 0;
  let noteToggle = 0;

  const spawnMusicNote = (dancer: DancerState) => {
    const glyph = noteToggle % 2 === 0 ? '♪' : '♫';
    const color = noteToggle % 2 === 0 ? '#22d3ee' : '#f472b6';
    noteToggle += 1;

    const nx = dancer.baseX + (Math.random() - 0.5) * 18;
    const ny = dancer.baseY - 54;
    const note = scene.add
      .text(nx, ny, glyph, {
        fontFamily: 'Fredoka, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color,
        stroke: '#090d16',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(22);

    activeNotes.add(note);
    scene.tweens.add({
      targets: note,
      y: ny - 18,
      x: nx + (Math.random() - 0.5) * 10,
      alpha: 0,
      duration: 900,
      ease: 'Quad.easeOut',
      onComplete: () => {
        activeNotes.delete(note);
        note.destroy();
      },
    });
  };

  const triggerCallout = (nowMs: number) => {
    if (!bubbleContainer) return;
    const line = DRINK_CALLOUTS[calloutIdx % DRINK_CALLOUTS.length];
    calloutIdx += 1;
    redrawBubble(line);
    bubbleStartMs = nowMs;
    bubbleContainer.setVisible(true);
  };

  return {
    update(nowMs, deltaMs, isBlackout, isVisible, localPlayerX, localPlayerY) {
      if (!isVisible) {
        return;
      }

      const dtSec = Math.min(0.1, deltaMs / 1000);
      shadowGraphics.clear();
      sparkleGraphics.clear();

      // 1. Beat-synced dancers on the pulsing LED dancefloor
      for (let i = 0; i < dancers.length; i += 1) {
        const d = dancers[i];
        let x = d.baseX;
        let y = d.baseY;
        let sx = d.baseScaleX;
        let sy = d.baseScaleY;
        let nextTex = d.texA;

        if (isBlackout) {
          const breath = 1 + 0.015 * Math.sin(nowMs * 0.003 + i * 1.4);
          sy = d.baseScaleY * breath;
          x = d.baseX + Math.sin(nowMs * 0.0018 + i) * 1.0;
        } else {
          const phaseMs = ((nowMs + d.phaseOffsetMs) % (BEAT_MS * 2) + BEAT_MS * 2) % (BEAT_MS * 2);
          const beatIdx = Math.floor(phaseMs / BEAT_MS);
          const u = (phaseMs % BEAT_MS) / BEAT_MS;
          const pop = Math.sin(u * Math.PI);
          const stretchY = 0.95 + 0.1 * pop;
          sy = d.baseScaleY * stretchY;
          sx = d.baseScaleX / stretchY;
          x = d.baseX + Math.sin(((nowMs + d.phaseOffsetMs) / BEAT_MS) * Math.PI) * 3.5;
          y = d.baseY - pop * 2.5;
          nextTex = d.hasB && beatIdx % 2 === 1 ? d.texB : d.texA;
        }

        if (d.currentTex !== nextTex) {
          d.currentTex = nextTex;
          d.sprite.setTexture(nextTex);
        }
        d.sprite.setPosition(x, y);
        d.sprite.setScale(sx, sy);
        d.sprite.setDepth(10 + y * 0.001);

        // Ground shadow directly beneath boots/shoes
        shadowGraphics.fillStyle(0x090d16, 0.32);
        shadowGraphics.fillEllipse(x, d.baseY + 2, 36, 11);
      }

      // Floating neon music notes every ~1.4s when visible and power is on
      if (dancers.length > 0 && !isBlackout) {
        if (lastNoteMs === 0) {
          lastNoteMs = nowMs;
        } else if (nowMs - lastNoteMs >= MUSIC_NOTE_INTERVAL_MS) {
          lastNoteMs = nowMs;
          const chosen = dancers[noteToggle % dancers.length];
          spawnMusicNote(chosen);
        }
      }

      // 2. Animated cocktail server looping between bar, lounge, dancefloor, and DJ booth
      if (serverSprite && bubbleContainer) {
        const distToPlayer = Math.hypot(localPlayerX - serverX, localPlayerY - serverY);
        const playerNear = distToPlayer <= SERVER_PROXIMITY_RADIUS;
        let nextServerTex = SERVER_A;
        let drawY = serverY;
        let sScaleX = serverBaseScaleX;
        let sScaleY = serverBaseScaleY;

        if (isBlackout) {
          const breath = 1 + 0.015 * Math.sin(nowMs * 0.0028);
          sScaleY = serverBaseScaleY * breath;
          bubbleContainer.setVisible(false);
          bubbleContainer.setAlpha(0);
          wasShowingServeState = false;
        } else {
          const servingNow = isPausedAtWp || playerNear;

          if (servingNow) {
            if (isPausedAtWp && !playerNear) {
              pauseTimerMs -= deltaMs;
              if (pauseTimerMs <= 0) {
                isPausedAtWp = false;
                waypointIdx = (waypointIdx + 1) % waypoints.length;
              }
            }

            nextServerTex = serverHasB ? SERVER_B : SERVER_A;
            const bounce = 1 + 0.025 * Math.sin(nowMs * 0.008);
            sScaleY = serverBaseScaleY * bounce;
            sScaleX = serverBaseScaleX / (1 + 0.012 * Math.sin(nowMs * 0.008));

            // Two twinkling neon stars above the cocktail tray
            const trayX = serverX + (serverFacingLeft ? -15 : 15);
            const trayY = serverY - 34;
            const pulseA = 0.45 + 0.55 * Math.abs(Math.sin(nowMs * 0.009));
            const pulseB = 0.45 + 0.55 * Math.abs(Math.sin(nowMs * 0.009 + 1.8));
            drawFourPointStar(sparkleGraphics, trayX - 6, trayY - 3, 4.5, 1.5, 0x22d3ee, pulseA);
            drawFourPointStar(sparkleGraphics, trayX + 7, trayY - 6, 4.0, 1.4, 0xf472b6, pulseB);

            if (!wasShowingServeState) {
              triggerCallout(nowMs);
            }
          } else {
            const target = waypoints[waypointIdx];
            const dx = target.x - serverX;
            const dy = target.y - serverY;
            const dist = Math.hypot(dx, dy);
            const step = SERVER_SPEED_PX_PER_SEC * dtSec;

            if (dist <= step || dist < 1) {
              serverX = target.x;
              serverY = target.y;
              isPausedAtWp = true;
              pauseTimerMs = target.pauseMs;
            } else {
              serverX += (dx / dist) * step;
              serverY += (dy / dist) * step;
              if (Math.abs(dx) > 0.5) {
                serverFacingLeft = dx < 0;
              }
            }

            walkAccumMs += deltaMs;
            const frameIdx = Math.floor(walkAccumMs / SERVER_SWAP_MS) % 2;
            nextServerTex = serverHasB && frameIdx === 1 ? SERVER_B : SERVER_A;
            drawY = serverY - Math.abs(Math.sin((walkAccumMs / SERVER_SWAP_MS) * Math.PI)) * 2;
          }

          wasShowingServeState = servingNow;

          // Update drink callout bubble fade and follow position
          const bElapsed = nowMs - bubbleStartMs;
          if (bElapsed >= 0 && bElapsed <= BUBBLE_DISPLAY_MS) {
            let alpha = 1;
            if (bElapsed < 160) {
              alpha = bElapsed / 160;
            } else if (bElapsed > BUBBLE_DISPLAY_MS - 350) {
              alpha = Math.max(0, (BUBBLE_DISPLAY_MS - bElapsed) / 350);
            }
            bubbleContainer.setVisible(true);
            bubbleContainer.setAlpha(alpha);
            bubbleContainer.setPosition(
              serverX,
              serverY - 70 - Math.sin(nowMs * 0.004) * 1.5,
            );
          } else {
            bubbleContainer.setVisible(false);
            bubbleContainer.setAlpha(0);
          }
        }

        if (serverTex !== nextServerTex) {
          serverTex = nextServerTex;
          serverSprite.setTexture(nextServerTex);
        }
        serverSprite.setFlipX(serverFacingLeft);
        serverSprite.setPosition(serverX, drawY);
        serverSprite.setScale(sScaleX, sScaleY);
        serverSprite.setDepth(10 + drawY * 0.001);

        shadowGraphics.fillStyle(0x090d16, 0.32);
        shadowGraphics.fillEllipse(serverX, serverY + 2, 36, 11);
      }
    },

    destroy() {
      shadowGraphics.destroy();
      sparkleGraphics.destroy();
      for (const note of activeNotes) {
        scene.tweens.killTweensOf(note);
        note.destroy();
      }
      activeNotes.clear();
      for (const d of dancers) {
        d.sprite.destroy();
      }
      serverSprite?.destroy();
      bubbleContainer?.destroy(true);
    },
  };
}
