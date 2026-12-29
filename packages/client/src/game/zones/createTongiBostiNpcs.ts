import type { ZoneRect } from '@apa-ashche/shared';
import type Phaser from 'phaser';
import { hasLoadedZoneTexture } from './zoneArtConfig';

const NPC_SIZE = 62;
const BUBBLE_COOLDOWN_MS = 6_500;
const BUBBLE_DURATION_MS = 2_400;

const PATROL_CYCLE_MS = 18_000;
const PATROL_DURATION_MS = 2_400;
const INCENSE_INTERVAL_MS = 700;

const LOOKOUT_LINES: readonly string[] = [
  'এই, সামনে যাইস না!',
  'বস, অপরিচিত লোক আসছে...',
  'লাইন ক্লিয়ার আছে তো?',
] as const;

const PAAN_LINES: readonly string[] = [
  'মিঠা পান লাগবে নাকি ভাই?',
  'ভেতরের গলির খবর লাগবে?',
  'চা-সিগারেট সব আছে এখানে!',
] as const;

const PARLOR_LINES: readonly string[] = [
  'ভেতরে আসবেন নাকি?',
  'সাবধানে, গলিতে চোখ আছে...',
  'রাতটা তো মাত্র শুরু হলো!',
] as const;

const KHADIM_LINES: readonly string[] = [
  'দোয়া রইল বাবা...',
  'মাজারে একটু মোমবাতি জ্বালান।',
  'অন্ধকারের মাঝেও আলো থাকে।',
] as const;

interface NpcHandle {
  sprite: Phaser.GameObjects.Image;
  texA: string;
  texB: string;
  hasBoth: boolean;
  baseScaleX: number;
  baseScaleY: number;
  currentTex: string;
}

interface SpeechBubble {
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  text: Phaser.GameObjects.Text;
  untilMs: number;
  lastTriggeredMs: number;
  lineIdx: number;
}

export interface TongiBostiNpcsController {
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

function createSpeechBubble(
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
  return {
    container,
    bg,
    text,
    untilMs: -Infinity,
    lastTriggeredMs: -Infinity,
    lineIdx: 0,
  };
}

function triggerBubble(
  bubble: SpeechBubble,
  message: string,
  nowMs: number,
): void {
  bubble.text.setText(message);
  const bw = Math.max(76, bubble.text.width + 8);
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
  bubble.untilMs = nowMs + BUBBLE_DURATION_MS;
  bubble.lastTriggeredMs = nowMs;
  bubble.container.setVisible(true);
}

function syncBubble(
  bubble: SpeechBubble,
  nowMs: number,
  x: number,
  y: number,
  isBlackout: boolean,
): void {
  if (isBlackout) {
    bubble.container.setVisible(false);
    bubble.container.setAlpha(0);
    return;
  }
  const remaining = bubble.untilMs - nowMs;
  if (remaining <= 0) {
    bubble.container.setVisible(false);
    bubble.container.setAlpha(0);
    return;
  }
  const elapsed = BUBBLE_DURATION_MS - remaining;
  let alpha = 1;
  if (elapsed < 140) {
    alpha = Math.max(0, elapsed / 140);
  } else if (remaining < 320) {
    alpha = Math.max(0, remaining / 320);
  }
  bubble.container.setVisible(true);
  bubble.container.setAlpha(alpha);
  bubble.container.setPosition(x, y - Math.sin(nowMs * 0.004) * 1.5);
}

/**
 * Animated client-side NPC & patrol-tension controller for Tongi Shona Banu
 * Mazar Bosti (`ZONE_RECTS.tongi_mazar_bosti`):
 * - Syndicate lookout patrolling outside the drug stash den (burner phone + alert)
 * - Roadside paan-cigarette vendor folding & offering paan
 * - Crimson-lit parlor hostess pacing the west corridor with hand fan
 * - Peaceful mazar khadim with brass loban incense wisps
 * - Periodic distant red/blue police/RAB strobe flicker at the south road edge
 *
 * Strictly camera-frustum-culled with live Y-sorting and graceful missing-asset
 * fallback (zero server/shared changes, Phaser 4 APIs only).
 */
export function createTongiBostiNpcsController(
  scene: Phaser.Scene,
  zone: ZoneRect,
  failedKeys: ReadonlySet<string> = new Set(),
): TongiBostiNpcsController {
  const shadowG = scene.add.graphics().setDepth(5.5);
  const strobeG = scene.add.graphics().setDepth(4);
  const fxG = scene.add.graphics().setDepth(22);
  const activeSmoke = new Set<Phaser.GameObjects.Arc>();

  const registerNpc = (
    keyA: string,
    keyB: string,
    rx: number,
    ry: number,
    tint?: number,
  ): NpcHandle | null => {
    const hasA = hasLoadedZoneTexture(scene, keyA, failedKeys);
    const hasB = hasLoadedZoneTexture(scene, keyB, failedKeys);
    if (!hasA && !hasB) {
      return null;
    }
    const startKey = hasA ? keyA : keyB;
    const x = zone.x + zone.w * rx;
    const y = zone.y + zone.h * ry;
    const sprite = scene.add
      .image(x, y, startKey)
      .setOrigin(0.5, 0.88)
      .setDisplaySize(NPC_SIZE, NPC_SIZE);
    if (tint !== undefined) {
      sprite.setTint(tint);
    }
    sprite.setDepth(10 + y * 0.001);
    return {
      sprite,
      texA: hasA ? keyA : keyB,
      texB: hasB ? keyB : keyA,
      hasBoth: hasA && hasB,
      baseScaleX: sprite.scaleX,
      baseScaleY: sprite.scaleY,
      currentTex: startKey,
    };
  };

  const setTex = (npc: NpcHandle, next: string) => {
    if (npc.currentTex !== next) {
      npc.currentTex = next;
      npc.sprite.setTexture(next);
    }
  };

  // 1. Syndicate Lookout patrol state
  const lookoutPts = [
    { x: zone.x + zone.w * 0.685, y: zone.y + zone.h * 0.305 },
    { x: zone.x + zone.w * 0.725, y: zone.y + zone.h * 0.275 },
  ] as const;
  const lookout = registerNpc('tongi_lookout_a', 'tongi_lookout_b', 0.685, 0.305);
  const lookoutBubble = lookout
    ? createSpeechBubble(scene, lookoutPts[0].x, lookoutPts[0].y - 68)
    : null;
  let lookoutX = lookoutPts[0].x;
  let lookoutY = lookoutPts[0].y;
  let lookoutTargetIdx = 1;
  let lookoutPaused = true;
  let lookoutPauseMs = 2_800;
  let lookoutFlipX = false;
  let lookoutWalkMs = 0;

  // 2. Paan-Cigarette Vendor state
  const paanX = zone.x + zone.w * 0.62;
  const paanY = zone.y + zone.h * 0.61;
  const paan = registerNpc('tongi_paan_vendor_a', 'tongi_paan_vendor_b', 0.62, 0.61);
  const paanBubble = paan ? createSpeechBubble(scene, paanX, paanY - 68) : null;

  // 3. Parlor Hostess pacing state
  const parlorPts = [
    { x: zone.x + zone.w * 0.66, y: zone.y + zone.h * 0.745 },
    { x: zone.x + zone.w * 0.725, y: zone.y + zone.h * 0.745 },
  ] as const;
  const parlor = registerNpc(
    'tongi_parlor_woman_a',
    'tongi_parlor_woman_b',
    0.66,
    0.745,
    0xffd6d6,
  );
  const parlorBubble = parlor
    ? createSpeechBubble(scene, parlorPts[0].x, parlorPts[0].y - 68)
    : null;
  let parlorX = parlorPts[0].x;
  let parlorY = parlorPts[0].y;
  let parlorTargetIdx = 1;
  let parlorPaused = true;
  let parlorPauseMs = 3_000;
  let parlorFlipX = false;
  let parlorWalkMs = 0;

  // 4. Shona Banu Mazar Khadim state
  const khadimX = zone.x + zone.w * 0.435;
  const khadimY = zone.y + zone.h * 0.64;
  const khadim = registerNpc('tongi_mazar_khadim_a', 'tongi_mazar_khadim_b', 0.435, 0.64);
  const khadimBubble = khadim
    ? createSpeechBubble(scene, khadimX, khadimY - 68)
    : null;

  const strobeX = zone.x + zone.w * 0.49;
  const strobeY = zone.y + zone.h * 0.985;
  let lastPatrolCycleAlerted = -1;
  let lastIncenseMs = 0;
  let strobeCleared = true;

  const spawnIncenseWisp = (sx: number, sy: number) => {
    const puff = scene.add
      .circle(sx, sy, 3.2, 0xf8fafc, 0.34)
      .setDepth(18);
    activeSmoke.add(puff);
    scene.tweens.add({
      targets: puff,
      x: sx + (Math.random() - 0.5) * 10,
      y: sy - 16,
      radius: 7.2,
      alpha: 0,
      duration: 1_500,
      ease: 'Quad.easeOut',
      onComplete: () => {
        activeSmoke.delete(puff);
        puff.destroy();
      },
    });
  };

  return {
    update(nowMs, deltaMs, isBlackout, isVisible, localPlayerX, localPlayerY) {
      if (!isVisible) {
        return;
      }

      const dtSec = Math.min(0.1, deltaMs / 1000);
      shadowG.clear();
      fxG.clear();

      // Periodic distant RAB/police patrol strobe at far-bottom asphalt road edge
      const patrolCycleIdx = Math.floor(nowMs / PATROL_CYCLE_MS);
      const patrolPhaseMs = ((nowMs % PATROL_CYCLE_MS) + PATROL_CYCLE_MS) % PATROL_CYCLE_MS;
      const patrolActive = !isBlackout && patrolPhaseMs < PATROL_DURATION_MS;

      if (patrolActive) {
        strobeCleared = false;
        strobeG.clear();
        const isRed = Math.floor(nowMs / 180) % 2 === 0;
        const flashAlpha = 0.08 + 0.1 * (0.5 + 0.5 * Math.sin(nowMs * 0.028));
        strobeG.fillStyle(isRed ? 0xef4444 : 0x3b82f6, flashAlpha);
        strobeG.fillEllipse(strobeX, strobeY, 210, 56);
        strobeG.fillStyle(isRed ? 0xfca5a5 : 0x93c5fd, flashAlpha * 0.7);
        strobeG.fillEllipse(strobeX + (isRed ? -18 : 18), strobeY, 96, 28);
      } else if (!strobeCleared) {
        strobeG.clear();
        strobeCleared = true;
      }

      // 1. Syndicate Lookout
      if (lookout) {
        const dist = Math.hypot(localPlayerX - lookoutX, localPlayerY - lookoutY);
        const near = !isBlackout && dist < 115;
        const alertNow = patrolActive || near;
        let drawY = lookoutY;
        let onPhone = false;

        if (isBlackout) {
          onPhone = false;
        } else if (alertNow) {
          onPhone = true;
          if (
            patrolActive &&
            lookoutBubble &&
            lastPatrolCycleAlerted !== patrolCycleIdx
          ) {
            lastPatrolCycleAlerted = patrolCycleIdx;
            triggerBubble(lookoutBubble, 'সাবধান! পুলিশের গাড়ি যাচ্ছে!', nowMs);
          } else if (
            near &&
            lookoutBubble &&
            nowMs - lookoutBubble.lastTriggeredMs >= BUBBLE_COOLDOWN_MS
          ) {
            triggerBubble(
              lookoutBubble,
              LOOKOUT_LINES[lookoutBubble.lineIdx % LOOKOUT_LINES.length],
              nowMs,
            );
            lookoutBubble.lineIdx += 1;
          }
        } else if (lookoutPaused) {
          lookoutPauseMs -= deltaMs;
          onPhone = lookout.hasBoth && Math.floor(nowMs / 1_400) % 2 === 1;
          if (lookoutPauseMs <= 0) {
            lookoutPaused = false;
          }
        } else {
          const target = lookoutPts[lookoutTargetIdx];
          const dx = target.x - lookoutX;
          const dy = target.y - lookoutY;
          const d = Math.hypot(dx, dy);
          const step = 26 * dtSec;
          if (d <= step || d < 0.8) {
            lookoutX = target.x;
            lookoutY = target.y;
            lookoutPaused = true;
            lookoutPauseMs = 2_800;
            lookoutTargetIdx = (lookoutTargetIdx + 1) % lookoutPts.length;
          } else {
            lookoutX += (dx / d) * step;
            lookoutY += (dy / d) * step;
            if (Math.abs(dx) > 0.2) {
              lookoutFlipX = dx > 0;
            }
          }
          lookoutWalkMs += deltaMs;
          drawY = lookoutY - Math.abs(Math.sin(lookoutWalkMs * 0.011)) * 1.5;
        }

        setTex(lookout, onPhone ? lookout.texB : lookout.texA);
        lookout.sprite.setFlipX(lookoutFlipX);
        lookout.sprite.setPosition(lookoutX, drawY);
        lookout.sprite.setDepth(10 + drawY * 0.001);

        shadowG.fillStyle(0x090d16, 0.3);
        shadowG.fillEllipse(lookoutX, lookoutY + 2, 36, 11);

        // Pulsing red signal dot near burner phone handset when in _b
        if (onPhone && !isBlackout) {
          const dotX = lookoutX + (lookoutFlipX ? 9 : -9);
          const dotY = drawY - 40;
          const p = 0.45 + 0.55 * Math.sin(nowMs * 0.016);
          fxG.fillStyle(0xef4444, p);
          fxG.fillCircle(dotX, dotY, 2.8 + p * 1.2);
        }

        if (lookoutBubble) {
          syncBubble(lookoutBubble, nowMs, lookoutX, drawY - 68, isBlackout);
        }
      }

      // 2. Roadside Paan-Cigarette Vendor
      if (paan) {
        const dist = Math.hypot(localPlayerX - paanX, localPlayerY - paanY);
        const near = !isBlackout && dist < 110;
        const cycleB = paan.hasBoth && Math.floor(nowMs / 1_150) % 2 === 1;
        setTex(paan, !isBlackout && (near || cycleB) ? paan.texB : paan.texA);
        const rhythm = isBlackout ? 1 : 0.98 + 0.04 * (0.5 + 0.5 * Math.sin(nowMs * 0.0055));
        paan.sprite.setPosition(paanX, paanY);
        paan.sprite.setScale(paan.baseScaleX, paan.baseScaleY * rhythm);
        paan.sprite.setDepth(10 + paanY * 0.001);

        shadowG.fillStyle(0x090d16, 0.3);
        shadowG.fillEllipse(paanX, paanY + 2, 36, 11);

        if (paanBubble) {
          if (near && nowMs - paanBubble.lastTriggeredMs >= BUBBLE_COOLDOWN_MS) {
            triggerBubble(
              paanBubble,
              PAAN_LINES[paanBubble.lineIdx % PAAN_LINES.length],
              nowMs,
            );
            paanBubble.lineIdx += 1;
          }
          syncBubble(paanBubble, nowMs, paanX, paanY - 68, isBlackout);
        }
      }

      // 3. Parlor Hostess (Crimson-Lit West Corridor)
      if (parlor) {
        const dist = Math.hypot(localPlayerX - parlorX, localPlayerY - parlorY);
        const near = !isBlackout && dist < 105;
        let drawY = parlorY;
        let waving = false;

        if (!isBlackout) {
          if (near) {
            waving = true;
            if (
              parlorBubble &&
              nowMs - parlorBubble.lastTriggeredMs >= BUBBLE_COOLDOWN_MS
            ) {
              triggerBubble(
                parlorBubble,
                PARLOR_LINES[parlorBubble.lineIdx % PARLOR_LINES.length],
                nowMs,
              );
              parlorBubble.lineIdx += 1;
            }
          } else if (parlorPaused) {
            parlorPauseMs -= deltaMs;
            waving = parlor.hasBoth && Math.floor(nowMs / 1_500) % 2 === 1;
            if (parlorPauseMs <= 0) {
              parlorPaused = false;
            }
          } else {
            const target = parlorPts[parlorTargetIdx];
            const dx = target.x - parlorX;
            const dy = target.y - parlorY;
            const d = Math.hypot(dx, dy);
            const step = 24 * dtSec;
            if (d <= step || d < 0.8) {
              parlorX = target.x;
              parlorY = target.y;
              parlorPaused = true;
              parlorPauseMs = 3_000;
              parlorTargetIdx = (parlorTargetIdx + 1) % parlorPts.length;
            } else {
              parlorX += (dx / d) * step;
              parlorY += (dy / d) * step;
              if (Math.abs(dx) > 0.2) {
                parlorFlipX = dx > 0;
              }
            }
            parlorWalkMs += deltaMs;
            drawY = parlorY - Math.abs(Math.sin(parlorWalkMs * 0.01)) * 1.4;
          }
        }

        setTex(parlor, waving ? parlor.texB : parlor.texA);
        parlor.sprite.setFlipX(parlorFlipX);
        parlor.sprite.setPosition(parlorX, drawY);
        parlor.sprite.setRotation(waving ? Math.sin(nowMs * 0.005) * 0.025 : 0);
        parlor.sprite.setDepth(10 + drawY * 0.001);

        shadowG.fillStyle(0x090d16, 0.3);
        shadowG.fillEllipse(parlorX, parlorY + 2, 34, 10);

        if (parlorBubble) {
          syncBubble(parlorBubble, nowMs, parlorX, drawY - 68, isBlackout);
        }
      }

      // 4. Shona Banu Mazar Khadim (Peaceful Shrine Courtyard + Loban Smoke)
      if (khadim) {
        const dist = Math.hypot(localPlayerX - khadimX, localPlayerY - khadimY);
        const near = !isBlackout && dist < 115;
        const swapB = khadim.hasBoth && Math.floor(nowMs / 1_450) % 2 === 1;
        setTex(khadim, !isBlackout && swapB ? khadim.texB : khadim.texA);
        khadim.sprite.setPosition(khadimX, khadimY);
        khadim.sprite.setRotation(
          isBlackout ? 0 : Math.sin(nowMs * 0.0022) * 0.02,
        );
        khadim.sprite.setDepth(10 + khadimY * 0.001);

        shadowG.fillStyle(0x090d16, 0.3);
        shadowG.fillEllipse(khadimX, khadimY + 2, 36, 11);

        if (!isBlackout) {
          if (lastIncenseMs === 0) {
            lastIncenseMs = nowMs;
          } else if (nowMs - lastIncenseMs >= INCENSE_INTERVAL_MS) {
            lastIncenseMs = nowMs;
            spawnIncenseWisp(khadimX - 4, khadimY - 26);
          }
        }

        if (khadimBubble) {
          if (
            near &&
            nowMs - khadimBubble.lastTriggeredMs >= BUBBLE_COOLDOWN_MS
          ) {
            triggerBubble(
              khadimBubble,
              KHADIM_LINES[khadimBubble.lineIdx % KHADIM_LINES.length],
              nowMs,
            );
            khadimBubble.lineIdx += 1;
          }
          syncBubble(khadimBubble, nowMs, khadimX, khadimY - 68, isBlackout);
        }
      }
    },

    destroy() {
      shadowG.destroy();
      strobeG.destroy();
      fxG.destroy();
      for (const puff of activeSmoke) {
        scene.tweens.killTweensOf(puff);
        puff.destroy();
      }
      activeSmoke.clear();
      lookout?.sprite.destroy();
      paan?.sprite.destroy();
      parlor?.sprite.destroy();
      khadim?.sprite.destroy();
      lookoutBubble?.container.destroy(true);
      paanBubble?.container.destroy(true);
      parlorBubble?.container.destroy(true);
      khadimBubble?.container.destroy(true);
    },
  };
}
