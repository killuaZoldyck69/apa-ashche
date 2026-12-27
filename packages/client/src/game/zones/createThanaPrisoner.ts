import type { ZoneRect } from "@apa-ashche/shared";
import type Phaser from "phaser";
import { hasLoadedZoneTexture } from "./zoneArtConfig";

export const PRISONER_NAME = "হাজতি Moon";

const IDLE_TEX_KEY = "hazot_friend_idle";
const SHAKE_TEX_KEY = "hazot_friend_shake";

const SPEECH_LINES: readonly string[] = [
  "ভাই, আমাকে ছাড়েন!",
  "আমি নির্দোষ ভাই!",
  "জামিন করান প্লিজ!",
  "এক কাপ চা দেন ভাই!",
  "আমি কিছু করি নাই!",
] as const;

const RATTLE_DURATION_MS = 1_800;
const AUTO_RATTLE_INTERVAL_MS = 7_500;
const PROXIMITY_RADIUS_PX = 175;
const PROXIMITY_COOLDOWN_MS = 3_500;
const FRAME_SWAP_MS = 140;
const BUBBLE_DURATION_MS = 2_600;

export interface ThanaPrisonerController {
  update: (nowMs: number, localPlayerX: number, localPlayerY: number) => void;
  destroy: () => void;
}

/**
 * Animated easter-egg friend inside Khilkhet Thana's bottom-left custody cell.
 * Uses true behind-the-bars layering: shadow (5.5), chibi sprite (6),
 * foreground iron bars (7), comic rattle ticks (7.1), nameplate (7.2),
 * and Bangla speech bubble (24, strictly below Depth 30 overhead & Depth 50 fog).
 */
export function createThanaPrisonerController(
  scene: Phaser.Scene,
  zone: ZoneRect,
  failedKeys: ReadonlySet<string> = new Set(),
): ThanaPrisonerController {
  if (!hasLoadedZoneTexture(scene, IDLE_TEX_KEY, failedKeys)) {
    return {
      update() {},
      destroy() {},
    };
  }

  const hasShake = hasLoadedZoneTexture(scene, SHAKE_TEX_KEY, failedKeys);
  const baseX = zone.x + zone.w * 0.125;
  const baseY = zone.y + zone.h * 0.855;

  // Depth 5.5: Soft oval ground shadow under sneakers
  const shadow = scene.add.graphics();
  shadow.setDepth(5.5);
  shadow.fillStyle(0x090d16, 0.3);
  shadow.fillEllipse(baseX, baseY + 6, 42, 13);

  // Depth 6: Animated chibi sprite behind the iron bars
  const sprite = scene.add
    .image(baseX, baseY, IDLE_TEX_KEY)
    .setOrigin(0.5, 0.85)
    .setDisplaySize(68, 68)
    .setDepth(6);
  const baseScaleX = sprite.scaleX;
  const baseScaleY = sprite.scaleY;

  // Depth 7: Foreground iron cell bars across the right-hand cell opening
  const barsGraphics = scene.add.graphics();
  barsGraphics.setDepth(7);
  const barXs = [12, 19, 26, 33];
  const barTop = baseY - 62;
  const barHeight = 66;
  for (const offset of barXs) {
    const bx = baseX + offset;
    barsGraphics.fillStyle(0x334155, 1);
    barsGraphics.lineStyle(2, 0x090d16, 1);
    barsGraphics.fillRoundedRect(bx - 2, barTop, 4, barHeight, 1.5);
    barsGraphics.strokeRoundedRect(bx - 2, barTop, 4, barHeight, 1.5);
    barsGraphics.fillStyle(0x94a3b8, 0.75);
    barsGraphics.fillRect(bx - 1, barTop + 2, 1.2, barHeight - 4);
  }
  // Top & middle horizontal crossbars
  for (const hy of [barTop + 4, barTop + 34]) {
    barsGraphics.fillStyle(0x334155, 1);
    barsGraphics.lineStyle(2, 0x090d16, 1);
    barsGraphics.fillRect(baseX + 8, hy, 29, 4.5);
    barsGraphics.strokeRect(baseX + 8, hy, 29, 4.5);
  }

  // Depth 7.1: Comic cartoon rattle impact ticks near the bars
  const rattleTicks = scene.add.graphics();
  rattleTicks.setDepth(7.1);
  rattleTicks.setVisible(false);
  rattleTicks.lineStyle(2.5, 0xfef08a, 1);
  rattleTicks.beginPath();
  rattleTicks.moveTo(baseX + 38, baseY - 40);
  rattleTicks.lineTo(baseX + 46, baseY - 45);
  rattleTicks.moveTo(baseX + 39, baseY - 31);
  rattleTicks.lineTo(baseX + 48, baseY - 32);
  rattleTicks.strokePath();

  // Depth 7.2: Configurable tiny prisoner nameplate pill
  const nameplate = scene.add
    .text(baseX, baseY + 14, PRISONER_NAME, {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: "11px",
      fontStyle: "bold",
      color: "#fef3c7",
      backgroundColor: "#1e293b",
      padding: { x: 5, y: 1 },
    })
    .setOrigin(0.5)
    .setDepth(7.2);

  // Depth 24: Comic Bangla speech bubble (below overhead Depth 30 & blackout Depth 50)
  const bubbleContainer = scene.add.container(baseX + 14, baseY - 78);
  bubbleContainer.setDepth(24);
  bubbleContainer.setAlpha(0);
  bubbleContainer.setVisible(false);

  const bubbleBg = scene.add.graphics();
  const bubbleText = scene.add
    .text(0, 0, "", {
      fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
      fontSize: "13px",
      fontStyle: "bold",
      color: "#090d16",
      align: "center",
      padding: { x: 6, y: 3 },
    })
    .setOrigin(0.5);
  bubbleContainer.add([bubbleBg, bubbleText]);

  const redrawBubble = (line: string) => {
    bubbleText.setText(line);
    const bw = Math.max(92, bubbleText.width + 10);
    const bh = Math.max(26, bubbleText.height + 4);
    bubbleBg.clear();
    bubbleBg.fillStyle(0xffffff, 1);
    bubbleBg.lineStyle(2.5, 0x090d16, 1);
    bubbleBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 9);
    bubbleBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 9);
    // Small downward pointer tail aiming toward prisoner
    bubbleBg.fillStyle(0xffffff, 1);
    bubbleBg.beginPath();
    bubbleBg.moveTo(-16, bh / 2 - 2);
    bubbleBg.lineTo(-10, bh / 2 + 8);
    bubbleBg.lineTo(-4, bh / 2 - 2);
    bubbleBg.closePath();
    bubbleBg.fillPath();
    bubbleBg.lineStyle(2.5, 0x090d16, 1);
    bubbleBg.beginPath();
    bubbleBg.moveTo(-16, bh / 2 - 1);
    bubbleBg.lineTo(-10, bh / 2 + 8);
    bubbleBg.lineTo(-4, bh / 2 - 1);
    bubbleBg.strokePath();
  };

  let lineIndex = 0;
  let rattleStartMs = -Infinity;
  let lastRattleEndMs = 0;
  let lastAutoTriggerMs = 0;
  let bubbleStartMs = -Infinity;
  let currentTex = IDLE_TEX_KEY;

  const triggerRattle = (nowMs: number) => {
    rattleStartMs = nowMs;
    bubbleStartMs = nowMs;
    const line = SPEECH_LINES[lineIndex % SPEECH_LINES.length];
    lineIndex += 1;
    redrawBubble(line);
    bubbleContainer.setVisible(true);
  };

  return {
    update(nowMs, localPlayerX, localPlayerY) {
      if (lastAutoTriggerMs === 0) {
        lastAutoTriggerMs = nowMs;
      }

      const isRattling = nowMs - rattleStartMs < RATTLE_DURATION_MS;
      if (!isRattling) {
        if (rattleStartMs > 0 && lastRattleEndMs < rattleStartMs) {
          lastRattleEndMs = rattleStartMs + RATTLE_DURATION_MS;
        }
        const dist = Math.hypot(localPlayerX - baseX, localPlayerY - baseY);
        const canProximityTrigger =
          dist <= PROXIMITY_RADIUS_PX &&
          nowMs - lastRattleEndMs >= PROXIMITY_COOLDOWN_MS;
        const canAutoTrigger =
          nowMs - lastAutoTriggerMs >= AUTO_RATTLE_INTERVAL_MS;

        if (canProximityTrigger || canAutoTrigger) {
          lastAutoTriggerMs = nowMs;
          triggerRattle(nowMs);
        }
      }

      const rattlingNow = nowMs - rattleStartMs < RATTLE_DURATION_MS;
      if (rattlingNow) {
        const useShake =
          hasShake &&
          Math.floor((nowMs - rattleStartMs) / FRAME_SWAP_MS) % 2 === 0;
        const nextTex = useShake ? SHAKE_TEX_KEY : IDLE_TEX_KEY;
        if (currentTex !== nextTex) {
          currentTex = nextTex;
          sprite.setTexture(nextTex);
        }

        const jitterX = Math.sin(nowMs * 0.06) * 2.5;
        const hopY = Math.abs(Math.sin(nowMs * 0.03)) * 2;
        sprite.setPosition(baseX + jitterX, baseY - hopY);
        sprite.setScale(baseScaleX, baseScaleY);
        sprite.setAngle(Math.sin(nowMs * 0.05) * 2.2);

        barsGraphics.setX(Math.sin(nowMs * 0.09) * 1.1);
        rattleTicks.setVisible(Math.floor(nowMs / 100) % 2 === 0);
      } else {
        if (currentTex !== IDLE_TEX_KEY) {
          currentTex = IDLE_TEX_KEY;
          sprite.setTexture(IDLE_TEX_KEY);
        }
        const breath = 1.0125 + 0.0125 * Math.sin(nowMs * 0.0038);
        const sway = Math.sin(nowMs * 0.0017) * 1.2;
        sprite.setPosition(baseX, baseY);
        sprite.setScale(baseScaleX, baseScaleY * breath);
        sprite.setAngle(sway);

        barsGraphics.setX(0);
        rattleTicks.setVisible(false);
      }

      // Smooth fade-in/out comic speech bubble
      const bubbleElapsed = nowMs - bubbleStartMs;
      if (bubbleElapsed >= 0 && bubbleElapsed <= BUBBLE_DURATION_MS) {
        let alpha = 1;
        if (bubbleElapsed < 180) {
          alpha = bubbleElapsed / 180;
        } else if (bubbleElapsed > BUBBLE_DURATION_MS - 350) {
          alpha = Math.max(0, (BUBBLE_DURATION_MS - bubbleElapsed) / 350);
        }
        bubbleContainer.setVisible(true);
        bubbleContainer.setAlpha(alpha);
        bubbleContainer.setY(baseY - 78 - Math.sin(nowMs * 0.004) * 1.5);
      } else {
        bubbleContainer.setVisible(false);
        bubbleContainer.setAlpha(0);
      }
    },

    destroy() {
      shadow.destroy();
      sprite.destroy();
      barsGraphics.destroy();
      rattleTicks.destroy();
      nameplate.destroy();
      bubbleContainer.destroy(true);
    },
  };
}
