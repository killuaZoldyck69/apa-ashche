import { getZoneMeta } from '@apa-ashche/shared';
import Phaser from 'phaser';
import { createFireCrackleController } from '../../audio/ambientVfxAudio';
import { VFX_TEX_KEYS } from './createRealisticVfxTextures';

export interface BusArsonFireUpdateParams {
  active: boolean;
  sabotageEndsAt: number;
  nowMs: number;
  time: number;
  deltaMs: number;
  viewMinX: number;
  viewMaxX: number;
  viewMinY: number;
  viewMaxY: number;
  camCenterX: number;
  camCenterY: number;
}

export interface BusArsonFireVfx {
  update: (params: BusArsonFireUpdateParams) => void;
  destroy: () => void;
}

const EXTINGUISH_RAMP_MS = 650;
const SCORCH_STEAM_MS = 2500;

export function createBusArsonFireVfx(scene: Phaser.Scene): BusArsonFireVfx {
  const bz = getZoneMeta('bus_stand');
  const cx = bz.x + bz.w * 0.69;
  const cy = bz.y + bz.h * 0.29;
  const bounds = { x: cx - 180, y: cy - 160, w: 360, h: 320 };

  const fireAudio = createFireCrackleController();

  // Petrol puddle, iridescent oil sheen & burning rim decal (Depth 4.5)
  const decalGraphics = scene.add.graphics();
  decalGraphics.setDepth(4.5);
  decalGraphics.setVisible(false);

  // Layer A — Heat & Ground Light Wash (Depth 18, ADD)
  const glowOuter = scene.add
    .image(cx, cy + 12, VFX_TEX_KEYS.FIRE_GLOW)
    .setDepth(18)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScale(1.65)
    .setAlpha(0)
    .setVisible(false);
  const glowInner = scene.add
    .image(cx - 10, cy + 4, VFX_TEX_KEYS.FIRE_GLOW)
    .setDepth(18)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScale(1.05)
    .setTint(0xffb347)
    .setAlpha(0)
    .setVisible(false);

  // Layer B — Dense Rising Smoke Plume (Depth 21, NORMAL)
  const smokeEmitters = [
    { x: cx - 22, y: cy - 10 },
    { x: cx + 18, y: cy - 22 },
  ].map((pt) =>
    scene.add
      .particles(pt.x, pt.y, VFX_TEX_KEYS.SMOKE_PUFF, {
        lifespan: { min: 1400, max: 2300 },
        speedX: { min: 16, max: 34 },
        speedY: { min: -95, max: -55 },
        scale: { start: 0.45, end: 1.65 },
        rotate: { min: -24, max: 24 },
        alpha: { start: 0.62, end: 0 },
        tint: [0x232024, 0x3b373d, 0x6b666d],
        frequency: 115,
        quantity: 1,
        emitting: false,
      })
      .setDepth(21),
  );

  // Layer C — Outer Orange/Crimson Licking Flames (Depth 22, ADD)
  const flameOffsets = [
    { x: cx - 32, y: cy + 14 },
    { x: cx + 2, y: cy + 2 },
    { x: cx + 30, y: cy - 8 },
  ];
  const flameEmitters = flameOffsets.map((pt) =>
    scene.add
      .particles(pt.x, pt.y, VFX_TEX_KEYS.FLAME_TEARDROP, {
        lifespan: { min: 320, max: 560 },
        speedX: { min: -16, max: 26 },
        speedY: { min: -92, max: -48 },
        scaleX: { start: 0.78, end: 0.15 },
        scaleY: { start: 1.05, end: 0.2 },
        alpha: { start: 0.92, end: 0 },
        tint: [0xffaa22, 0xff4d00, 0xb31200],
        blendMode: Phaser.BlendModes.ADD,
        frequency: 52,
        quantity: 1,
        emitting: false,
      })
      .setDepth(22),
  );

  // Layer D — White-Hot Ignition Core (Depth 23, ADD)
  const coreEmitter = scene.add
    .particles(cx, cy + 6, VFX_TEX_KEYS.FLAME_TEARDROP, {
      lifespan: { min: 180, max: 320 },
      speedX: { min: -10, max: 14 },
      speedY: { min: -64, max: -34 },
      scale: { start: 0.35, end: 0.08 },
      alpha: { start: 1, end: 0 },
      tint: [0xfff8d6, 0xffcc44],
      blendMode: Phaser.BlendModes.ADD,
      frequency: 42,
      quantity: 1,
      emitting: false,
    })
    .setDepth(23);

  // Layer E — Floating Hot Embers / Sparks (Depth 25, ADD)
  const emberEmitter = scene.add
    .particles(cx, cy, VFX_TEX_KEYS.EMBER_SPARK, {
      lifespan: { min: 700, max: 1300 },
      speedX: { min: -28, max: 48 },
      speedY: { min: -150, max: -85 },
      scale: { start: 0.7, end: 0.1 },
      alpha: { start: 1, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
      frequency: 85,
      quantity: 1,
      emitting: false,
    })
    .setDepth(25);

  // Extinguish white steam burst emitter (Depth 21.5, NORMAL)
  const steamEmitter = scene.add
    .particles(cx, cy + 6, VFX_TEX_KEYS.SMOKE_PUFF, {
      lifespan: { min: 900, max: 1600 },
      speedX: { min: -18, max: 22 },
      speedY: { min: -70, max: -38 },
      scale: { start: 0.5, end: 1.4 },
      alpha: { start: 0.55, end: 0 },
      tint: [0xf1f5f9, 0xcbd5e1],
      frequency: 90,
      quantity: 2,
      emitting: false,
    })
    .setDepth(21.5);

  let wasActive = false;
  let extinguishTimerMs = 0;
  let scorchSteamTimerMs = 0;

  const setAllFlamesEmitting = (emitting: boolean) => {
    for (const e of smokeEmitters) e.emitting = emitting;
    for (const e of flameEmitters) e.emitting = emitting;
    coreEmitter.emitting = emitting;
    emberEmitter.emitting = emitting;
  };

  const drawPetrolPuddle = (time: number, fireStrength: number, scorchAlpha: number) => {
    decalGraphics.clear();
    if (fireStrength <= 0.01 && scorchAlpha <= 0.01) {
      decalGraphics.setVisible(false);
      return;
    }
    decalGraphics.setVisible(true);
    const ox = cx - 8;
    const oy = cy + 28;
    const alphaScale = Math.max(fireStrength, scorchAlpha);

    // Organic multi-lobe dark puddle / scorch base
    decalGraphics.fillStyle(0x090a0e, 0.55 * alphaScale);
    decalGraphics.fillEllipse(ox, oy, 152, 62);
    decalGraphics.fillEllipse(ox - 46, oy + 12, 84, 38);
    decalGraphics.fillEllipse(ox + 44, oy - 8, 76, 36);

    decalGraphics.fillStyle(0x121318, 0.78 * alphaScale);
    decalGraphics.fillEllipse(ox, oy, 140, 54);
    decalGraphics.fillEllipse(ox - 44, oy + 10, 74, 32);
    decalGraphics.fillEllipse(ox + 42, oy - 8, 66, 30);

    // Animated iridescent oil sheen arcs
    if (fireStrength > 0.05) {
      const sheenColors = [0x3b2b5c, 0x2d6e70, 0xb87628];
      for (let i = 0; i < 3; i += 1) {
        const phase = time * 0.0022 + i * 2.1;
        const a = (0.15 + 0.17 * (0.5 + 0.5 * Math.sin(phase))) * fireStrength;
        decalGraphics.fillStyle(sheenColors[i], a);
        decalGraphics.fillEllipse(
          ox + Math.cos(phase) * 24,
          oy + Math.sin(phase * 0.8) * 9,
          54 - i * 8,
          16 - i * 2,
        );
      }

      // Flickering burning petrol rim hugging the puddle perimeter
      const rimFlicker = 0.55 + 0.45 * Math.sin(time * 0.017);
      decalGraphics.lineStyle(
        4,
        rimFlicker > 0.6 ? 0xffaa22 : 0xff4d00,
        (0.55 + 0.35 * rimFlicker) * fireStrength,
      );
      decalGraphics.strokeEllipse(ox, oy, 136, 52);
      decalGraphics.lineStyle(2.5, 0xfff0a0, 0.65 * rimFlicker * fireStrength);
      decalGraphics.strokeEllipse(ox - 42, oy + 10, 68, 28);
    }
  };

  const update = (params: BusArsonFireUpdateParams) => {
    const {
      active,
      sabotageEndsAt,
      nowMs,
      time,
      deltaMs,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      camCenterX,
      camCenterY,
    } = params;

    // Detect active -> extinguished transition
    if (wasActive && !active) {
      extinguishTimerMs = EXTINGUISH_RAMP_MS;
      scorchSteamTimerMs = SCORCH_STEAM_MS;
    }
    wasActive = active;

    if (!active && extinguishTimerMs > 0) {
      extinguishTimerMs = Math.max(0, extinguishTimerMs - deltaMs);
    }
    if (!active && scorchSteamTimerMs > 0) {
      scorchSteamTimerMs = Math.max(0, scorchSteamTimerMs - deltaMs);
    }

    const fireStrength = active
      ? 1
      : extinguishTimerMs > 0
        ? extinguishTimerMs / EXTINGUISH_RAMP_MS
        : 0;
    const scorchAlpha = active
      ? 1
      : scorchSteamTimerMs > 0
        ? scorchSteamTimerMs / SCORCH_STEAM_MS
        : 0;

    // Distance-attenuated procedural Web Audio fire crackle (<= 900px)
    const distToCam = Math.hypot(cx - camCenterX, cy - camCenterY);
    fireAudio.update(active, distToCam);

    // Spec 012 camera frustum culling (worldView + 150px)
    const inView =
      bounds.x + bounds.w >= viewMinX &&
      bounds.x <= viewMaxX &&
      bounds.y + bounds.h >= viewMinY &&
      bounds.y <= viewMaxY;

    if (!inView || (fireStrength <= 0.01 && scorchAlpha <= 0.01)) {
      setAllFlamesEmitting(false);
      steamEmitter.emitting = false;
      glowOuter.setVisible(false);
      glowInner.setVisible(false);
      if (fireStrength <= 0.01 && scorchAlpha <= 0.01) {
        decalGraphics.clear();
        decalGraphics.setVisible(false);
      }
      return;
    }

    drawPetrolPuddle(time, fireStrength, scorchAlpha);

    // Urgency scaling when < 15s remain
    const urgent =
      active && sabotageEndsAt > 0 && sabotageEndsAt - nowMs < 15_000;
    const freqScale = urgent ? 0.72 : 1;

    if (fireStrength > 0.02) {
      const flameFreq = Math.round(52 * freqScale / Math.max(0.35, fireStrength));
      for (const e of flameEmitters) {
        e.setFrequency(flameFreq);
        e.emitting = true;
      }
      coreEmitter.setFrequency(Math.round(42 * freqScale / Math.max(0.35, fireStrength)));
      coreEmitter.emitting = true;
      emberEmitter.setFrequency(Math.round(85 * freqScale));
      emberEmitter.emitting = active;
      for (const e of smokeEmitters) {
        e.setFrequency(urgent ? 88 : 115);
        e.emitting = true;
      }

      // Composite sine flicker for Layer A light wash
      const t = time * 0.001;
      const flicker =
        Math.sin(t * 13) * 0.5 +
        Math.sin(t * 29) * 0.3 +
        Math.sin(t * 7) * 0.2;
      const baseAlpha = (0.7 + 0.22 * flicker) * fireStrength * (urgent ? 1.15 : 1);
      glowOuter
        .setVisible(true)
        .setAlpha(Math.min(0.95, baseAlpha))
        .setScale(1.6 + 0.14 * flicker);
      glowInner
        .setVisible(true)
        .setAlpha(Math.min(0.95, baseAlpha * 0.85))
        .setScale(1.0 + 0.1 * flicker);
    } else {
      setAllFlamesEmitting(false);
      glowOuter.setVisible(false);
      glowInner.setVisible(false);
    }

    steamEmitter.emitting = !active && scorchSteamTimerMs > 0;
  };

  const destroy = () => {
    fireAudio.destroy();
    decalGraphics.destroy();
    glowOuter.destroy();
    glowInner.destroy();
    for (const e of smokeEmitters) e.destroy();
    for (const e of flameEmitters) e.destroy();
    coreEmitter.destroy();
    emberEmitter.destroy();
    steamEmitter.destroy();
  };

  return { update, destroy };
}
