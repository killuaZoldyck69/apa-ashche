import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';
import { hasLoadedZoneTexture } from './zoneArtConfig';

const NPC_HEIGHT = 64;
const COUNTER_PROXIMITY_RADIUS = 115;
const BUBBLE_COOLDOWN_MS = 6_000;
const BUBBLE_DURATION_MS = 1_600;
const SANOAR_BUBBLE_DURATION_MS = 2_400;

const SANOAR_CALLOUTS: readonly string[] = [
  'গরম দুধ চা নিন!',
  'একটু আদা-এলাচ দেই?',
  'বসেন ভাই, আড্ডা জমান!',
] as const;

const TV_CYCLE_MS = 12_000;
const CARROM_CYCLE_MS = 1_800;

interface NpcHandle {
  sprite: Phaser.GameObjects.Image;
  texA: string;
  texB: string;
  hasBoth: boolean;
  baseX: number;
  baseY: number;
  baseScaleX: number;
  baseScaleY: number;
  currentTex: string;
}

interface SpeechBubble {
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  text: Phaser.GameObjects.Text;
  untilMs: number;
}

export interface SanoarTongLivingController {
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

function createBubble(
  scene: Phaser.Scene,
  x: number,
  y: number,
): SpeechBubble {
  const container = scene.add
    .container(x, y)
    .setDepth(24)
    .setAlpha(0)
    .setVisible(false);
  const bg = scene.add.graphics();
  const text = scene.add
    .text(0, 0, '', {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#090d16',
      align: 'center',
      padding: { left: 6, right: 6, top: 4, bottom: 4 },
    })
    .setOrigin(0.5);
  container.add([bg, text]);
  return { container, bg, text, untilMs: -Infinity };
}

function showBubble(
  bubble: SpeechBubble,
  message: string,
  nowMs: number,
  durationMs: number,
): void {
  bubble.text.setText(message);
  const bw = Math.max(58, bubble.text.width + 8);
  const bh = Math.max(24, bubble.text.height + 2);
  bubble.bg.clear();
  bubble.bg.fillStyle(0xffffff, 1);
  bubble.bg.lineStyle(2, 0x090d16, 1);
  bubble.bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
  bubble.bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
  bubble.bg.fillStyle(0xffffff, 1);
  bubble.bg.beginPath();
  bubble.bg.moveTo(-6, bh / 2 - 1);
  bubble.bg.lineTo(0, bh / 2 + 6);
  bubble.bg.lineTo(6, bh / 2 - 1);
  bubble.bg.closePath();
  bubble.bg.fillPath();
  bubble.bg.lineStyle(2, 0x090d16, 1);
  bubble.bg.beginPath();
  bubble.bg.moveTo(-6, bh / 2 - 1);
  bubble.bg.lineTo(0, bh / 2 + 6);
  bubble.bg.lineTo(6, bh / 2 - 1);
  bubble.bg.strokePath();
  bubble.untilMs = nowMs + durationMs;
  bubble.container.setVisible(true);
}

function updateBubbleVisibility(
  bubble: SpeechBubble,
  nowMs: number,
  x: number,
  y: number,
  totalDurationMs: number,
): void {
  const remaining = bubble.untilMs - nowMs;
  if (remaining <= 0) {
    bubble.container.setVisible(false);
    bubble.container.setAlpha(0);
    return;
  }
  const elapsed = totalDurationMs - remaining;
  let alpha = 1;
  if (elapsed < 120) {
    alpha = Math.max(0, elapsed / 120);
  } else if (remaining < 280) {
    alpha = Math.max(0, remaining / 280);
  }
  bubble.container.setVisible(true);
  bubble.container.setAlpha(alpha);
  bubble.container.setPosition(x, y - Math.sin(nowMs * 0.005) * 1.5);
}

/**
 * Camera-frustum-culled animated NPC & live CRT Cricket TV controller for
 * "সানোয়ার চাচার চায়ের টং" (`ZONE_RECTS.national_stadium`).
 *
 * Features:
 * - Live 12s miniature cricket broadcast clipped strictly inside the CRT bezel
 *   with alternating `4!` / `6!` highlight flashes and blackout static shutoff.
 * - 4 transparent NPCs with optional `_a` idle fallback, oval shadows, and
 *   live Y-sorting (`Depth 10 + y * 0.001`).
 * - Synced cheering when the TV hits a FOUR or SIX, plus animated carrom
 *   striker flicks and Sanoar Chacha's milk-tea steam + Bangla callouts.
 */
export function createSanoarTongLivingController(
  scene: Phaser.Scene,
  zone: ZoneRect,
  failedKeys: ReadonlySet<string> = new Set(),
): SanoarTongLivingController {
  const shadowG = scene.add.graphics().setDepth(5.5);
  const tvWallWashG = scene.add.graphics().setDepth(4.1);
  const tvG = scene.add.graphics().setDepth(4.2);
  const carromG = scene.add.graphics().setDepth(5);
  const pourFxG = scene.add.graphics().setDepth(18);

  // Inner CRT screen rect strictly inside the dark bezel
  const tvW = Math.round(zone.w * 0.056);
  const tvH = Math.round(zone.h * 0.052);
  const tvX = Math.round(zone.x + zone.w * 0.828 - tvW / 2);
  const tvY = Math.round(zone.y + zone.h * 0.155 - tvH / 2);
  const tvCx = tvX + tvW / 2;
  const tvCy = tvY + tvH / 2;

  const tvBanner = scene.add
    .text(tvCx, tvCy, '', {
      fontFamily: 'Fredoka, "Space Mono", sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#facc15',
      stroke: '#090d16',
      strokeThickness: 3,
      align: 'center',
    })
    .setOrigin(0.5)
    .setDepth(4.3)
    .setVisible(false);

  const registerNpc = (
    keyA: string,
    keyB: string,
    rx: number,
    ry: number,
  ): NpcHandle | null => {
    const hasA = hasLoadedZoneTexture(scene, keyA, failedKeys);
    const hasB = hasLoadedZoneTexture(scene, keyB, failedKeys);
    if (!hasA && !hasB) {
      return null;
    }
    const startKey = hasB ? keyB : keyA;
    const bx = zone.x + zone.w * rx;
    const by = zone.y + zone.h * ry;
    const sprite = scene.add
      .image(bx, by, startKey)
      .setOrigin(0.5, 0.88)
      .setDisplaySize(NPC_HEIGHT, NPC_HEIGHT);
    sprite.setDepth(10 + by * 0.001);
    return {
      sprite,
      texA: hasA ? keyA : keyB,
      texB: hasB ? keyB : keyA,
      hasBoth: hasA && hasB,
      baseX: bx,
      baseY: by,
      baseScaleX: sprite.scaleX,
      baseScaleY: sprite.scaleY,
      currentTex: startKey,
    };
  };

  const sanoar = registerNpc('tong_sanoar_a', 'tong_sanoar_b', 0.285, 0.255);
  const adda = registerNpc('tong_adda_glasses_a', 'tong_adda_glasses_b', 0.175, 0.595);
  const carrom = registerNpc('tong_carrom_polo_a', 'tong_carrom_polo_b', 0.785, 0.415);
  const cricketFan = registerNpc(
    'tong_cricket_kurta_a',
    'tong_cricket_kurta_b',
    0.735,
    0.285,
  );

  const sanoarBubble = sanoar
    ? createBubble(scene, sanoar.baseX, sanoar.baseY - 72)
    : null;
  const addaBubble = adda
    ? createBubble(scene, adda.baseX, adda.baseY - 70)
    : null;
  const fanBubble = cricketFan
    ? createBubble(scene, cricketFan.baseX, cricketFan.baseY - 70)
    : null;

  const counterFrontX = zone.x + zone.w * 0.36;
  const counterFrontY = zone.y + zone.h * 0.43;
  const pourStreamX = zone.x + zone.w * 0.275;
  const pourStreamY = zone.y + zone.h * 0.215;

  let sanoarCalloutIdx = 0;
  let lastSanoarCalloutMs = -Infinity;
  let wasBlackout = false;
  let blackoutStartedMs = -Infinity;
  let wasHighlight = false;
  let carromFlashEndMs = -Infinity;
  let prevStrikerHit = false;

  const setNpcTex = (npc: NpcHandle, next: string) => {
    if (npc.currentTex !== next) {
      npc.currentTex = next;
      npc.sprite.setTexture(next);
    }
  };

  return {
    update(nowMs, _deltaMs, isBlackout, isVisible, localPlayerX, localPlayerY) {
      if (!isVisible) {
        return;
      }

      if (isBlackout && !wasBlackout) {
        blackoutStartedMs = nowMs;
      }
      wasBlackout = isBlackout;

      shadowG.clear();
      tvWallWashG.clear();
      tvG.clear();
      carromG.clear();
      pourFxG.clear();

      // 1. Live Animated CRT Cricket TV Broadcast (Depth 4.2, clipped inside bezel)
      const cycleIndex = Math.floor(nowMs / TV_CYCLE_MS);
      const tvPhaseMs = ((nowMs % TV_CYCLE_MS) + TV_CYCLE_MS) % TV_CYCLE_MS;
      const isSix = cycleIndex % 2 === 1;
      const isHighlight = !isBlackout && tvPhaseMs >= 8_200 && tvPhaseMs < 10_600;

      if (isBlackout) {
        tvBanner.setVisible(false);
        tvG.fillStyle(0x090d16, 1);
        tvG.fillRect(tvX, tvY, tvW, tvH);
        // Brief initial static flicker when power cuts
        if (nowMs - blackoutStartedMs < 260) {
          for (let sy = 0; sy < tvH; sy += 4) {
            const bandAlpha = 0.16 + 0.22 * Math.abs(Math.sin(nowMs * 0.08 + sy));
            tvG.fillStyle(0xe2e8f0, bandAlpha);
            tvG.fillRect(tvX + 2, tvY + sy, tvW - 4, 2);
          }
        }
      } else {
        // Base miniature cricket field
        tvG.fillStyle(0x16a34a, 1);
        tvG.fillRect(tvX, tvY, tvW, tvH);
        // Boundary oval rope
        tvG.lineStyle(1, 0xf8fafc, 0.45);
        tvG.strokeEllipse(tvCx, tvCy, tvW - 6, tvH - 6);
        // Tan pitch strip
        tvG.fillStyle(0xeab308, 0.92);
        tvG.fillRect(tvCx - 3, tvCy - 8, 6, 16);

        if (tvPhaseMs < 6_500) {
          tvBanner.setVisible(false);
          const u = (tvPhaseMs % 2_166) / 2_166;
          // 4 drifting white fielders
          tvG.fillStyle(0xf8fafc, 0.95);
          const drift = Math.sin(nowMs * 0.004) * 2;
          tvG.fillCircle(tvX + 12 + drift, tvY + 12, 1.8);
          tvG.fillCircle(tvX + tvW - 12 - drift, tvY + 13, 1.8);
          tvG.fillCircle(tvX + 14 - drift, tvY + tvH - 11, 1.8);
          tvG.fillCircle(tvX + tvW - 14 + drift, tvY + tvH - 11, 1.8);
          // Bowler dot delivering ball down pitch
          const ballY = tvCy + 8 - Math.min(1, u * 1.15) * 16;
          tvG.fillStyle(0x1d4ed8, 1);
          tvG.fillCircle(tvCx + 1.5, tvCy + 10, 2);
          // Batter dot swinging
          const swingX = u > 0.78 ? -3 : 0;
          tvG.fillStyle(0xef4444, 1);
          tvG.fillCircle(tvCx + swingX * 0.3, tvCy - 9, 2);
          tvG.fillStyle(0xf8fafc, 1);
          tvG.fillCircle(tvCx, ballY, 1.6);
        } else if (tvPhaseMs < 8_200) {
          tvBanner.setVisible(false);
          const u = (tvPhaseMs - 6_500) / 1_700;
          const bx = tvCx + u * (isSix ? 24 : 21);
          const by = tvCy - 8 - Math.sin(u * Math.PI) * (isSix ? 10 : 4);
          const clampedX = Math.max(tvX + 3, Math.min(tvX + tvW - 3, bx));
          const clampedY = Math.max(tvY + 3, Math.min(tvY + tvH - 3, by));
          tvG.fillStyle(0xfef08a, 0.5);
          tvG.fillCircle(clampedX, clampedY, 3.6);
          tvG.fillStyle(0xffffff, 1);
          tvG.fillCircle(clampedX, clampedY, 1.9);
        } else if (tvPhaseMs < 10_600) {
          const flash = 0.5 + 0.5 * Math.sin(nowMs * 0.02);
          const hiColor = isSix ? 0xfacc15 : 0x38bdf8;
          tvG.fillStyle(hiColor, 0.25 + flash * 0.2);
          tvG.fillRect(tvX, tvY, tvW, tvH);
          tvBanner.setText(isSix ? '6!' : '4!');
          tvBanner.setColor(isSix ? '#facc15' : '#38bdf8');
          tvBanner.setVisible(true);
          tvBanner.setScale(0.92 + flash * 0.16);
          // Soft ambient TV light wash onto nearby corrugated wall
          tvWallWashG.fillStyle(hiColor, 0.06 + flash * 0.08);
          tvWallWashG.fillEllipse(tvCx, tvCy + 8, tvW * 2.1, tvH * 2.0);
        } else {
          tvBanner.setVisible(true);
          tvBanner.setText('BD');
          tvBanner.setColor('#ecfdf5');
          tvBanner.setScale(0.75);
          const u = (tvPhaseMs - 10_600) / 1_400;
          tvG.fillStyle(0x065f46, 0.92);
          tvG.fillRect(tvX, tvY + tvH - 12, tvW, 12);
          // Subtle replay wipe
          tvG.fillStyle(0xf8fafc, 0.22);
          const wx = tvX + Math.min(tvW - 4, u * tvW);
          tvG.fillRect(wx, tvY, 4, tvH);
        }

        // CRT scanlines & glass corner glint
        tvG.lineStyle(1, 0x090d16, 0.14);
        for (let ly = tvY + 5; ly < tvY + tvH - 2; ly += 8) {
          tvG.beginPath();
          tvG.moveTo(tvX + 1, ly);
          tvG.lineTo(tvX + tvW - 1, ly);
          tvG.strokePath();
        }
        tvG.fillStyle(0xffffff, 0.18);
        tvG.fillRect(tvX + 3, tvY + 3, 9, 2);
      }

      // Trigger synced TV highlight cheer bubbles on entering 4!/6! window
      if (isHighlight && !wasHighlight) {
        if (fanBubble) {
          showBubble(fanBubble, isSix ? 'ছক্কা!' : 'চার!', nowMs, BUBBLE_DURATION_MS);
        }
        if (addaBubble) {
          showBubble(addaBubble, 'দারুণ চা!', nowMs, BUBBLE_DURATION_MS);
        }
      }
      wasHighlight = isHighlight;

      // 2. Sanoar Chacha (Tea Master Behind the Counter)
      if (sanoar) {
        const pourPhase = ((nowMs % 1_900) + 1_900) % 1_900;
        const isPouring = !isBlackout && pourPhase >= 950;
        setNpcTex(sanoar, sanoar.hasBoth ? (isPouring ? sanoar.texB : sanoar.texA) : sanoar.texB);

        const bob = isBlackout
          ? Math.sin(nowMs * 0.0025) * 1.0
          : Math.sin(nowMs * 0.0066) * 2.2;
        const tilt = isBlackout ? 0 : Math.sin(nowMs * 0.0044) * 0.035;
        const sy = sanoar.baseY - (isPouring ? 1.5 : 0) + bob * 0.5;
        sanoar.sprite.setPosition(sanoar.baseX, sy);
        sanoar.sprite.setRotation(tilt);
        sanoar.sprite.setScale(sanoar.baseScaleX, sanoar.baseScaleY);
        sanoar.sprite.setDepth(10 + sy * 0.001);

        shadowG.fillStyle(0x090d16, 0.28);
        shadowG.fillEllipse(sanoar.baseX, sanoar.baseY + 2, 38, 11);

        if (isPouring) {
          const tSec = nowMs / 1000;
          // Extra warm-white milk-tea steam wisps near pouring stream
          for (let i = 0; i < 2; i += 1) {
            const u = (tSec * 1.2 + i * 0.5) % 1;
            pourFxG.fillStyle(0xfef9c3, (1 - u) * 0.36);
            pourFxG.fillCircle(
              pourStreamX + Math.sin(tSec * 5 + i * 2) * 3,
              pourStreamY - u * 14,
              2.6 + u * 2.8,
            );
          }
          // Golden-brown tea droplet glints
          const dropU = (tSec * 3.4) % 1;
          pourFxG.fillStyle(0xb45309, 0.72);
          pourFxG.fillCircle(pourStreamX + 2, pourStreamY + dropU * 10, 1.8);
        }

        if (sanoarBubble) {
          const playerNear =
            !isBlackout &&
            Math.hypot(localPlayerX - counterFrontX, localPlayerY - counterFrontY) <=
              COUNTER_PROXIMITY_RADIUS;
          if (playerNear && nowMs - lastSanoarCalloutMs >= BUBBLE_COOLDOWN_MS) {
            lastSanoarCalloutMs = nowMs;
            showBubble(
              sanoarBubble,
              SANOAR_CALLOUTS[sanoarCalloutIdx % SANOAR_CALLOUTS.length],
              nowMs,
              SANOAR_BUBBLE_DURATION_MS,
            );
            sanoarCalloutIdx += 1;
          }
          if (isBlackout) {
            sanoarBubble.container.setVisible(false);
          } else {
            updateBubbleVisibility(
              sanoarBubble,
              nowMs,
              sanoar.baseX,
              sy - 72,
              SANOAR_BUBBLE_DURATION_MS,
            );
          }
        }
      }

      // 3. Adda Regular (Mustard T-Shirt & Round Glasses)
      if (adda) {
        const laughU = ((nowMs % 1_300) + 1_300) % 1_300;
        const laughPop = Math.sin((laughU / 1_300) * Math.PI);
        const cheerHop = isHighlight ? Math.abs(Math.sin(nowMs * 0.016)) * 4 : 0;
        setNpcTex(adda, adda.hasBoth && (isHighlight || laughU > 650) ? adda.texB : adda.texA);
        const y = adda.baseY - (isBlackout ? 0 : laughPop * 1.8 + cheerHop);
        adda.sprite.setPosition(adda.baseX, y);
        adda.sprite.setRotation(isBlackout ? 0 : Math.sin(nowMs * 0.004) * 0.025);
        adda.sprite.setScale(
          adda.baseScaleX,
          adda.baseScaleY * (isBlackout ? 1 : 0.99 + laughPop * 0.025),
        );
        adda.sprite.setDepth(10 + y * 0.001);

        shadowG.fillStyle(0x090d16, 0.3);
        shadowG.fillEllipse(adda.baseX, adda.baseY + 2, 36, 11);

        if (addaBubble) {
          if (isBlackout) {
            addaBubble.container.setVisible(false);
          } else {
            updateBubbleVisibility(
              addaBubble,
              nowMs,
              adda.baseX,
              y - 70,
              BUBBLE_DURATION_MS,
            );
          }
        }
      }

      // 4. Carrom Player (Coral-Red Polo, Facing Left) + Striker Disc
      if (carrom) {
        const cu = ((nowMs % CARROM_CYCLE_MS) + CARROM_CYCLE_MS) % CARROM_CYCLE_MS;
        const isFlick = !isBlackout && cu >= 1_100;
        setNpcTex(carrom, carrom.hasBoth ? (isFlick ? carrom.texB : carrom.texA) : carrom.texB);

        const dipScale = isBlackout
          ? 1
          : cu < 900
            ? 0.985 + 0.015 * Math.sin(cu * 0.007)
            : isFlick
              ? 1.03 - Math.min(1, (cu - 1_100) / 300) * 0.03
              : 0.95;
        const shiftX = isFlick ? -2.5 * (1 - (cu - 1_100) / 700) : cu >= 900 ? 1.5 : 0;
        carrom.sprite.setPosition(carrom.baseX + shiftX, carrom.baseY);
        carrom.sprite.setScale(carrom.baseScaleX / dipScale, carrom.baseScaleY * dipScale);
        carrom.sprite.setDepth(10 + carrom.baseY * 0.001);

        shadowG.fillStyle(0x090d16, 0.3);
        shadowG.fillEllipse(carrom.baseX, carrom.baseY + 2, 36, 11);

        // Animated white carrom striker gliding left across the board on flick beat
        const boardY = zone.y + zone.h * 0.405;
        const queenX = zone.x + zone.w * 0.682;
        const strikerStartX = zone.x + zone.w * 0.74;
        const strikerEndX = zone.x + zone.w * 0.65;

        if (!isBlackout) {
          const slideU = isFlick ? Math.min(1, (cu - 1_100) / 360) : 0;
          const strikerX = isFlick
            ? strikerStartX + (strikerEndX - strikerStartX) * slideU
            : strikerStartX;
          const hitNow = isFlick && slideU >= 0.62;
          if (hitNow && !prevStrikerHit) {
            carromFlashEndMs = nowMs + 160;
          }
          prevStrikerHit = hitNow;

          // Tiny red queen / coin dot nudged on impact
          const coinOffset = hitNow ? -Math.min(1, (slideU - 0.62) / 0.38) * 14 : 0;
          carromG.fillStyle(0xef4444, 1);
          carromG.lineStyle(1.2, 0x090d16, 1);
          carromG.fillCircle(queenX + coinOffset, boardY, 3);
          carromG.strokeCircle(queenX + coinOffset, boardY, 3);

          // White striker disc
          carromG.fillStyle(0xf8fafc, 1);
          carromG.lineStyle(1.5, 0x090d16, 1);
          carromG.fillCircle(strikerX, boardY, 4);
          carromG.strokeCircle(strikerX, boardY, 4);

          if (nowMs < carromFlashEndMs) {
            const flashAlpha = (carromFlashEndMs - nowMs) / 160;
            carromG.lineStyle(2, 0xffffff, flashAlpha);
            carromG.strokeCircle(queenX - 2, boardY, 7 + (1 - flashAlpha) * 6);
          }
        }
      }

      // 5. Cricket Fan (Teal Kurta & Yellow Dupatta, Facing Up-Right)
      if (cricketFan) {
        const cheerHop = isHighlight ? Math.abs(Math.sin(nowMs * 0.018)) * 5 : 0;
        const swayY = isBlackout
          ? 1
          : isHighlight
            ? 0.96 + 0.08 * Math.abs(Math.sin(nowMs * 0.018))
            : 0.98 + 0.02 * (0.5 + 0.5 * Math.sin(nowMs * 0.004));
        setNpcTex(
          cricketFan,
          cricketFan.hasBoth ? (isHighlight ? cricketFan.texB : cricketFan.texA) : cricketFan.texB,
        );
        const y = cricketFan.baseY - cheerHop;
        cricketFan.sprite.setPosition(cricketFan.baseX, y);
        cricketFan.sprite.setScale(
          cricketFan.baseScaleX / (isHighlight ? 0.97 + 0.03 * swayY : 1),
          cricketFan.baseScaleY * swayY,
        );
        cricketFan.sprite.setDepth(10 + y * 0.001);

        shadowG.fillStyle(0x090d16, 0.3);
        shadowG.fillEllipse(cricketFan.baseX, cricketFan.baseY + 2, 36, 11);

        if (fanBubble) {
          if (isBlackout) {
            fanBubble.container.setVisible(false);
          } else {
            updateBubbleVisibility(
              fanBubble,
              nowMs,
              cricketFan.baseX,
              y - 70,
              BUBBLE_DURATION_MS,
            );
          }
        }
      }
    },

    destroy() {
      shadowG.destroy();
      tvWallWashG.destroy();
      tvG.destroy();
      carromG.destroy();
      pourFxG.destroy();
      tvBanner.destroy();
      sanoar?.sprite.destroy();
      adda?.sprite.destroy();
      carrom?.sprite.destroy();
      cricketFan?.sprite.destroy();
      sanoarBubble?.container.destroy(true);
      addaBubble?.container.destroy(true);
      fanBubble?.container.destroy(true);
    },
  };
}
