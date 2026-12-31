import { getZoneMeta } from '@apa-ashche/shared';
import Phaser from 'phaser';
import {
  createFireCrackleController,
  playMolotovShatterWhoosh,
} from '../../audio/ambientVfxAudio';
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

interface ThrowerActor {
  container: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Graphics;
  legLeft: Phaser.GameObjects.Graphics;
  legRight: Phaser.GameObjects.Graphics;
  body: Phaser.GameObjects.Container;
  bubble: Phaser.GameObjects.Container | null;
  spawnX: number;
  spawnY: number;
  throwX: number;
  throwY: number;
  exitX: number;
  exitY: number;
  dustTimer: number;
  thrown: boolean;
  escaped: boolean;
}

interface MolotovFlight {
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Graphics;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  elapsedMs: number;
  durationMs: number;
  sparkTimer: number;
  shattered: boolean;
}

const SEQUENCE_TOTAL_MS = 3200;
const FIRE_RAMP_MS = 500;
const STEAM_DURATION_MS = 1400;

export function createBusArsonFireVfx(scene: Phaser.Scene): BusArsonFireVfx {
  const bz = getZoneMeta('bus_stand');
  const px = (rx: number) => bz.x + bz.w * rx;
  const py = (ry: number) => bz.y + bz.h * ry;

  // 6 exact bus-aligned ignition anchors (4 on Red BRTC bus, 2 on adjacent Blue bus)
  const anchors = [
    { x: px(0.625), y: py(0.315), scale: 1.05 }, // red front hood/windshield
    { x: px(0.665), y: py(0.275), scale: 1.18 }, // red mid-roof/cab
    { x: px(0.72), y: py(0.24), scale: 1.12 },   // red windows/rack center
    { x: px(0.775), y: py(0.215), scale: 0.92 }, // red rear roof/stripe
    { x: px(0.745), y: py(0.39), scale: 1.02 },  // blue front left hood/windshield
    { x: px(0.825), y: py(0.325), scale: 0.94 }, // blue mid-roof/rack
  ];

  const fireCenterX = px(0.71);
  const fireCenterY = py(0.295);
  const cullBounds = {
    x: px(0.36),
    y: py(0.05),
    w: bz.w * 0.58,
    h: bz.h * 0.52,
  };

  const fireAudio = createFireCrackleController();

  // Tight subtle charred soot decals strictly along lower asphalt edge beside bus tires (Depth 4.6)
  const sootDecals = scene.add.graphics();
  sootDecals.setDepth(4.6);
  sootDecals.setVisible(false);
  const drawSootDecals = (alphaFactor: number) => {
    sootDecals.clear();
    if (alphaFactor <= 0.01) {
      sootDecals.setVisible(false);
      return;
    }
    sootDecals.setVisible(true);
    const smears = [
      { x: px(0.62), y: py(0.365), w: 46, h: 16, a: 0.36 },
      { x: px(0.69), y: py(0.345), w: 54, h: 18, a: 0.38 },
      { x: px(0.735), y: py(0.435), w: 48, h: 15, a: 0.34 },
    ];
    for (const s of smears) {
      sootDecals.fillStyle(0x161418, s.a * alphaFactor);
      sootDecals.fillEllipse(s.x, s.y, s.w, s.h);
      sootDecals.fillStyle(0x0c0b0e, s.a * 0.65 * alphaFactor);
      sootDecals.fillEllipse(s.x + 5, s.y + 2, s.w * 0.58, s.h * 0.52);
    }
  };

  // Subtle flickering warm bounce glow hugging the buses (Depth 18, ADD, max alpha 0.22)
  const heatGlowRed = scene.add
    .image(px(0.695), py(0.27), VFX_TEX_KEYS.HEAT_WASH)
    .setDepth(18)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScale(1.45, 1.15)
    .setAlpha(0)
    .setVisible(false);
  const heatGlowBlue = scene.add
    .image(px(0.785), py(0.355), VFX_TEX_KEYS.HEAT_WASH)
    .setDepth(18)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScale(1.2, 0.95)
    .setAlpha(0)
    .setVisible(false);

  // 1. Thick rising dark smoke plume (Depth 21, NORMAL blend for daylight readability)
  const smokeEmitters = anchors.map((pt) =>
    scene.add
      .particles(pt.x, pt.y - 12, VFX_TEX_KEYS.SMOKE_PLUME, {
        lifespan: { min: 1100, max: 1700 },
        speedX: { min: 14, max: 36 },
        speedY: { min: -95, max: -55 },
        scale: { start: 0.35 * pt.scale, end: 1.55 * pt.scale },
        alpha: { start: 0.78, end: 0 },
        rotate: { min: -120, max: 120 },
        tint: [0x1c1b1e, 0x2f2d33, 0x46444a],
        frequency: 95,
        quantity: 1,
        emitting: false,
      })
      .setDepth(21),
  );

  // 2. Vibrant outer roaring flames (Depth 22, NORMAL blend — NOT washed-out ADD!)
  const flameOuterEmitters = anchors.map((pt) =>
    scene.add
      .particles(pt.x, pt.y + 4, VFX_TEX_KEYS.FLAME_OUTER, {
        lifespan: { min: 260, max: 480 },
        speedX: { min: -14, max: 22 },
        speedY: { min: -88, max: -48 },
        scaleX: { start: 0.65 * pt.scale, end: 0.12 },
        scaleY: { start: 0.85 * pt.scale, end: 0.18 },
        alpha: { start: 0.95, end: 0 },
        frequency: 45,
        quantity: 1,
        emitting: false,
      })
      .setDepth(22),
  );

  // 6 animated hero flame sprites directly on bus windows/roofs for crisp single-frame silhouettes
  const heroFlames = anchors.map((pt, idx) =>
    scene.add
      .image(pt.x, pt.y + 10, VFX_TEX_KEYS.FLAME_OUTER)
      .setOrigin(0.5, 0.92)
      .setDepth(22.2 + idx * 0.01)
      .setVisible(false),
  );

  // 3. White-hot flickering inner core (Depth 23, ADD blend)
  const coreEmitters = anchors.map((pt) =>
    scene.add
      .particles(pt.x, pt.y + 4, VFX_TEX_KEYS.FLAME_CORE, {
        lifespan: { min: 160, max: 280 },
        speedX: { min: -8, max: 12 },
        speedY: { min: -58, max: -32 },
        scale: { start: 0.45 * pt.scale, end: 0.08 },
        alpha: { start: 0.9, end: 0 },
        blendMode: Phaser.BlendModes.ADD,
        frequency: 55,
        quantity: 1,
        emitting: false,
      })
      .setDepth(23),
  );

  // 4. Rising hot embers / sparks (Depth 25, ADD blend)
  const emberEmitters = anchors.slice(0, 4).map((pt) =>
    scene.add
      .particles(pt.x + 12, pt.y - 6, VFX_TEX_KEYS.EMBER_SPARK, {
        lifespan: { min: 650, max: 1250 },
        speedX: { min: -35, max: 55 },
        speedY: { min: -165, max: -90 },
        scale: { start: 0.8, end: 0.1 },
        alpha: { start: 1, end: 0 },
        blendMode: Phaser.BlendModes.ADD,
        frequency: 70,
        quantity: 1,
        emitting: false,
      })
      .setDepth(25),
  );

  // 5. Extinguish white-gray steam emitter (Depth 21.5, NORMAL blend)
  const steamEmitters = [anchors[1], anchors[4]].map((pt) =>
    scene.add
      .particles(pt.x, pt.y + 2, VFX_TEX_KEYS.SMOKE_PLUME, {
        lifespan: { min: 750, max: 1300 },
        speedX: { min: -18, max: 24 },
        speedY: { min: -75, max: -38 },
        scale: { start: 0.42, end: 1.35 },
        alpha: { start: 0.65, end: 0 },
        tint: [0xe4e8ec, 0xf1f5f9],
        frequency: 75,
        quantity: 2,
        emitting: false,
      })
      .setDepth(21.5),
  );

  // One-shot transient VFX helper objects
  let throwers: ThrowerActor[] = [];
  let flights: MolotovFlight[] = [];
  let activeTweens: Phaser.Tweens.Tween[] = [];
  let sequenceElapsedMs = -1;
  let fireIntensity = 0; // 0..1 smooth ignition ramp
  let steamTimerMs = 0;
  let wasActive = false;
  let shoutAgunSpawned = false;
  let shoutBhagSpawned = false;
  let camCenterXRef = fireCenterX;
  let camCenterYRef = fireCenterY;

  const setFireEmitting = (emitting: boolean) => {
    for (const e of smokeEmitters) e.emitting = emitting;
    for (const e of flameOuterEmitters) e.emitting = emitting;
    for (const e of coreEmitters) e.emitting = emitting;
    for (const e of emberEmitters) e.emitting = emitting;
  };

  const makeSpeechBubble = (text: string, x: number, y: number): Phaser.GameObjects.Container => {
    const c = scene.add.container(x, y);
    c.setDepth(24);
    const label = scene.add
      .text(0, 0, text, {
        fontFamily: 'Hind Siliguri, Fredoka, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#090d16',
        backgroundColor: '#E9E5DA',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5);
    const bg = scene.add.graphics();
    bg.fillStyle(0xe9e5da, 1);
    bg.lineStyle(2.5, 0x090d16, 1);
    const bw = label.width + 6;
    const bh = label.height + 4;
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 8);
    label.setBackgroundColor('');
    c.add([bg, label]);
    return c;
  };

  const createThrowerNpc = (
    hasRedHelmet: boolean,
    spawnX: number,
    spawnY: number,
    throwX: number,
    throwY: number,
    exitX: number,
    exitY: number,
  ): ThrowerActor => {
    const shadow = scene.add.graphics();
    shadow.setDepth(5.5);
    shadow.fillStyle(0x090d16, 0.36);
    shadow.fillEllipse(0, 18, 30, 10);
    shadow.setPosition(spawnX, spawnY);

    const container = scene.add.container(spawnX, spawnY);
    container.setDepth(10 + spawnY * 0.001);

    const body = scene.add.container(0, 0);

    const legLeft = scene.add.graphics();
    legLeft.fillStyle(0x0f172a, 1);
    legLeft.lineStyle(2.2, 0x090d16, 1);
    legLeft.fillRoundedRect(-8, 6, 7, 13, 3);
    legLeft.strokeRoundedRect(-8, 6, 7, 13, 3);

    const legRight = scene.add.graphics();
    legRight.fillStyle(0x0f172a, 1);
    legRight.lineStyle(2.2, 0x090d16, 1);
    legRight.fillRoundedRect(2, 6, 7, 13, 3);
    legRight.strokeRoundedRect(2, 6, 7, 13, 3);

    const torso = scene.add.graphics();
    // Dark hoodie body
    torso.fillStyle(0x1f2937, 1);
    torso.lineStyle(2.8, 0x090d16, 1);
    torso.fillRoundedRect(-13, -18, 26, 28, 11);
    torso.strokeRoundedRect(-13, -18, 26, 28, 11);

    // Mask / bandana or red helmet
    if (hasRedHelmet) {
      torso.fillStyle(0xdc2626, 1);
      torso.fillEllipse(0, -18, 28, 18);
      torso.strokeEllipse(0, -18, 28, 18);
      torso.fillStyle(0x090d16, 1);
      torso.fillRoundedRect(1, -17, 11, 7, 2);
    } else {
      torso.fillStyle(0x111827, 1);
      torso.fillRoundedRect(-10, -15, 22, 11, 4);
      torso.strokeRoundedRect(-10, -15, 22, 11, 4);
      torso.fillStyle(0xfef08a, 1);
      torso.fillCircle(4, -10, 2.2);
    }

    body.add([legLeft, legRight, torso]);
    container.add(body);

    return {
      container,
      shadow,
      legLeft,
      legRight,
      body,
      bubble: null,
      spawnX,
      spawnY,
      throwX,
      throwY,
      exitX,
      exitY,
      dustTimer: 0,
      thrown: false,
      escaped: false,
    };
  };

  const cleanupSequence = () => {
    for (const tw of activeTweens) {
      try {
        tw.stop();
      } catch {
        // Ignore.
      }
    }
    activeTweens = [];

    for (const t of throwers) {
      t.bubble?.destroy(true);
      t.container.destroy(true);
      t.shadow.destroy();
    }
    throwers = [];

    for (const f of flights) {
      f.sprite.destroy();
      f.shadow.destroy();
    }
    flights = [];
    sequenceElapsedMs = -1;
    shoutAgunSpawned = false;
    shoutBhagSpawned = false;
  };

  const spawnDustPuff = (x: number, y: number) => {
    const puff = scene.add.graphics();
    puff.setPosition(x, y + 14);
    puff.setDepth(5.2);
    puff.fillStyle(0x94a3b8, 0.55);
    puff.fillCircle(0, 0, 7);
    const tw = scene.tweens.add({
      targets: puff,
      scale: 2.0,
      alpha: 0,
      duration: 280,
      onComplete: () => puff.destroy(),
    });
    activeTweens.push(tw);
  };

  const spawnImpactBurst = (x: number, y: number) => {
    // 1. Bright yellow-white impact flash (120ms, Depth 24)
    const flash = scene.add.graphics();
    flash.setPosition(x, y);
    flash.setDepth(24);
    flash.fillStyle(0xfff8d6, 0.95);
    flash.fillCircle(0, 0, 32);
    activeTweens.push(
      scene.tweens.add({
        targets: flash,
        scale: 1.8,
        alpha: 0,
        duration: 120,
        onComplete: () => flash.destroy(),
      }),
    );

    // 2. Expanding fiery splash ring (280ms)
    const ring = scene.add.graphics();
    ring.setPosition(x, y);
    ring.setDepth(24);
    ring.lineStyle(6, 0xff6a00, 0.95);
    ring.strokeCircle(0, 0, 18);
    activeTweens.push(
      scene.tweens.add({
        targets: ring,
        scale: 3.1,
        alpha: 0,
        duration: 280,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      }),
    );

    // 3. 9 flying glass/flame droplets
    for (let i = 0; i < 9; i += 1) {
      const ang = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 36 + Math.random() * 38;
      const drop = scene.add.graphics();
      drop.setPosition(x, y);
      drop.setDepth(24.5);
      drop.fillStyle(i % 3 === 0 ? 0x86efac : 0xffaa22, 0.95);
      drop.fillCircle(0, 0, i % 3 === 0 ? 3.5 : 4.5);
      activeTweens.push(
        scene.tweens.add({
          targets: drop,
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist - 14,
          alpha: 0,
          scale: 0.3,
          duration: 320 + Math.random() * 140,
          ease: 'Cubic.easeOut',
          onComplete: () => drop.destroy(),
        }),
      );
    }

    // Distance-attenuated shatter + WHOOSH audio & camera micro-shake
    const distToCam = Math.hypot(x - camCenterXRef, y - camCenterYRef);
    playMolotovShatterWhoosh(distToCam);
    if (distToCam <= 700) {
      scene.cameras.main.shake(120, 0.004);
    }
  };

  const startIgnitionSequence = () => {
    cleanupSequence();
    sequenceElapsedMs = 0;
    fireIntensity = 0;
    shoutAgunSpawned = false;
    shoutBhagSpawned = false;

    const t1 = createThrowerNpc(
      true,
      px(0.45),
      py(0.14),
      px(0.46),
      py(0.34),
      px(0.47),
      py(0.06),
    );
    const t2 = createThrowerNpc(
      false,
      px(0.53),
      py(0.12),
      px(0.44),
      py(0.44),
      px(0.54),
      py(0.05),
    );
    throwers = [t1, t2];
  };

  const launchMolotov = (actor: ThrowerActor, targetX: number, targetY: number) => {
    const shadow = scene.add.graphics();
    shadow.setDepth(5.5);
    shadow.fillStyle(0x090d16, 0.38);
    shadow.fillEllipse(0, 0, 18, 7);
    shadow.setPosition(actor.container.x, actor.container.y + 10);

    const sprite = scene.add
      .image(actor.container.x, actor.container.y - 12, VFX_TEX_KEYS.MOLOTOV_BOTTLE)
      .setDepth(22)
      .setScale(1.1);

    flights.push({
      sprite,
      shadow,
      startX: actor.container.x,
      startY: actor.container.y - 12,
      targetX,
      targetY,
      elapsedMs: 0,
      durationMs: 440,
      sparkTimer: 0,
      shattered: false,
    });
  };

  const updateSequence = (deltaMs: number) => {
    if (sequenceElapsedMs < 0) return;
    sequenceElapsedMs += deltaMs;

    const t1 = throwers[0];
    const t2 = throwers[1];

    // Stage 1: Ambush Sprint-In (0 - 950ms)
    if (sequenceElapsedMs <= 950) {
      const u = Math.min(1, sequenceElapsedMs / 950);
      const ease = 1 - Math.pow(1 - u, 2);
      for (const t of throwers) {
        const nx = Phaser.Math.Linear(t.spawnX, t.throwX, ease);
        const ny = Phaser.Math.Linear(t.spawnY, t.throwY, ease);
        t.container.setPosition(nx, ny).setDepth(10 + ny * 0.001);
        t.shadow.setPosition(nx, ny);
        const swing = Math.sin(sequenceElapsedMs * 0.028) * 6;
        t.legLeft.y = swing;
        t.legRight.y = -swing;
        t.body.setScale(1, 1);
        t.dustTimer += deltaMs;
        if (t.dustTimer >= 120) {
          t.dustTimer = 0;
          spawnDustPuff(nx, ny);
        }
      }
      if (t1 && !shoutAgunSpawned && sequenceElapsedMs >= 220) {
        shoutAgunSpawned = true;
        t1.bubble = makeSpeechBubble('আগুন দে!', t1.container.x, t1.container.y - 44);
      }
      if (t1?.bubble) {
        t1.bubble.setPosition(t1.container.x, t1.container.y - 44);
      }
    }

    // Stage 2: Wind-up & Parabolic Petrol-Bomb Toss (950 - 1550ms, staggered 160ms)
    if (t1 && !t1.thrown && sequenceElapsedMs >= 950) {
      t1.thrown = true;
      t1.legLeft.y = 0;
      t1.legRight.y = 0;
      t1.body.setRotation(-0.18);
      launchMolotov(t1, px(0.67), py(0.27));
    }
    if (t2 && !t2.thrown && sequenceElapsedMs >= 1110) {
      t2.thrown = true;
      t2.legLeft.y = 0;
      t2.legRight.y = 0;
      t2.body.setRotation(-0.18);
      launchMolotov(t2, px(0.77), py(0.36));
    }

    // Update flying Molotov bottles along parabolic arcs
    for (const f of flights) {
      if (f.shattered) continue;
      f.elapsedMs += deltaMs;
      const u = Math.min(1, f.elapsedMs / f.durationMs);
      const gx = Phaser.Math.Linear(f.startX, f.targetX, u);
      const gy = Phaser.Math.Linear(f.startY, f.targetY, u);
      const arc = Math.sin(u * Math.PI) * 95;
      f.sprite.setPosition(gx, gy - arc);
      f.sprite.rotation += deltaMs * 0.015;
      f.shadow.setPosition(gx, gy + 12);

      f.sparkTimer += deltaMs;
      if (f.sparkTimer >= 45) {
        f.sparkTimer = 0;
        const spark = scene.add
          .image(gx, gy - arc - 8, VFX_TEX_KEYS.EMBER_SPARK)
          .setDepth(21.8)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale(0.95);
        activeTweens.push(
          scene.tweens.add({
            targets: spark,
            alpha: 0,
            scale: 0.2,
            y: spark.y - 16,
            duration: 240,
            onComplete: () => spark.destroy(),
          }),
        );
      }

      if (u >= 1) {
        f.shattered = true;
        f.sprite.destroy();
        f.shadow.destroy();
        spawnImpactBurst(f.targetX, f.targetY);
        if (fireIntensity < 0.05) {
          fireIntensity = 0.08; // kick off 0 -> 100% ramp
        }
      }
    }

    // Stage 4: Panic Escape & Fade Out (1650 - 3200ms)
    if (sequenceElapsedMs >= 1650) {
      if (t2 && !shoutBhagSpawned) {
        shoutBhagSpawned = true;
        t1?.bubble?.destroy(true);
        if (t1) t1.bubble = null;
        t2.bubble = makeSpeechBubble('ভাগ ভাগ!', t2.container.x, t2.container.y - 44);
      }
      const u = Math.min(1, (sequenceElapsedMs - 1650) / 1550);
      const fade = sequenceElapsedMs >= 2850 ? Math.max(0, 1 - (sequenceElapsedMs - 2850) / 350) : 1;
      for (const t of throwers) {
        t.body.setRotation(0);
        t.body.setScale(-1, 1);
        const nx = Phaser.Math.Linear(t.throwX, t.exitX, u);
        const ny = Phaser.Math.Linear(t.throwY, t.exitY, u);
        t.container.setPosition(nx, ny).setDepth(10 + ny * 0.001).setAlpha(fade);
        t.shadow.setPosition(nx, ny).setAlpha(fade);
        const swing = Math.sin(sequenceElapsedMs * 0.032) * 7;
        t.legLeft.y = swing;
        t.legRight.y = -swing;
        t.bubble?.setPosition(nx, ny - 44).setAlpha(fade);
        t.dustTimer += deltaMs;
        if (t.dustTimer >= 110 && fade > 0.2) {
          t.dustTimer = 0;
          spawnDustPuff(nx, ny);
        }
      }
    }

    if (sequenceElapsedMs >= SEQUENCE_TOTAL_MS) {
      cleanupSequence();
      fireIntensity = 1;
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

    camCenterXRef = camCenterX;
    camCenterYRef = camCenterY;

    // Detect transitions into/out of bus_arson
    if (!wasActive && active) {
      const remainingMs = sabotageEndsAt > 0 ? sabotageEndsAt - nowMs : 50_000;
      const startedRecently = remainingMs >= 30_000;
      if (startedRecently) {
        startIgnitionSequence();
      } else {
        fireIntensity = 1;
      }
    } else if (wasActive && !active) {
      // Defused mid-throw or while burning: cancel throwers and burst white steam
      cleanupSequence();
      fireIntensity = 0;
      steamTimerMs = STEAM_DURATION_MS;
    }
    wasActive = active;

    // Advance scripted thrower sequence regardless of small camera nudges
    if (active && sequenceElapsedMs >= 0) {
      updateSequence(deltaMs);
    }

    // Ramp fire intensity smoothly 0 -> 1 over 500ms after first bottle hits
    if (active && fireIntensity > 0 && fireIntensity < 1) {
      fireIntensity = Math.min(1, fireIntensity + deltaMs / FIRE_RAMP_MS);
    }

    // Steam decay after extinguish
    if (!active && steamTimerMs > 0) {
      steamTimerMs = Math.max(0, steamTimerMs - deltaMs);
    }

    // Distance-attenuated Web Audio fire crackle (<= 900px)
    const distToCam = Math.hypot(fireCenterX - camCenterX, fireCenterY - camCenterY);
    fireAudio.update(active && fireIntensity > 0.1, distToCam);

    // Spec 012 camera frustum culling (worldView + 150px)
    const inView =
      cullBounds.x + cullBounds.w >= viewMinX &&
      cullBounds.x <= viewMaxX &&
      cullBounds.y + cullBounds.h >= viewMinY &&
      cullBounds.y <= viewMaxY;

    if (!inView || (!active && steamTimerMs <= 0)) {
      setFireEmitting(false);
      for (const s of steamEmitters) s.emitting = false;
      for (const h of heroFlames) h.setVisible(false);
      heatGlowRed.setVisible(false);
      heatGlowBlue.setVisible(false);
      if (!active && steamTimerMs <= 0) {
        drawSootDecals(0);
      }
      return;
    }

    // Extinguish steam burst state
    if (!active && steamTimerMs > 0) {
      setFireEmitting(false);
      for (const h of heroFlames) h.setVisible(false);
      heatGlowRed.setVisible(false);
      heatGlowBlue.setVisible(false);
      for (const s of steamEmitters) s.emitting = true;
      drawSootDecals(steamTimerMs / STEAM_DURATION_MS);
      return;
    }

    for (const s of steamEmitters) s.emitting = false;

    if (fireIntensity <= 0.02) {
      setFireEmitting(false);
      for (const h of heroFlames) h.setVisible(false);
      heatGlowRed.setVisible(false);
      heatGlowBlue.setVisible(false);
      return;
    }

    // Active roaring fire!
    drawSootDecals(fireIntensity);
    setFireEmitting(true);

    // Animated hero flame tongues directly on buses (unmistakable in daylight single frame!)
    for (let i = 0; i < heroFlames.length; i += 1) {
      const h = heroFlames[i];
      const pt = anchors[i];
      const t = time * 0.009 + i * 1.37;
      const sx = (0.85 + 0.3 * (0.5 + 0.5 * Math.sin(t * 1.7))) * pt.scale * fireIntensity;
      const sy = (0.75 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2.3 + 0.9))) * pt.scale * fireIntensity;
      const lean = Math.sin(t * 1.4) * 0.18 + 0.05;
      h.setVisible(true).setScale(sx, sy).setRotation(lean).setAlpha(0.95);
    }

    // Ultra-subtle ambient bounce heat glow (0.10 - 0.22, no disco spotlight circle!)
    const gFlick = 0.5 + 0.5 * Math.sin(time * 0.015) * 0.6 + 0.2 * Math.sin(time * 0.031);
    const glowAlpha = (0.1 + 0.12 * Math.max(0, Math.min(1, gFlick))) * fireIntensity;
    heatGlowRed.setVisible(true).setAlpha(glowAlpha);
    heatGlowBlue.setVisible(true).setAlpha(glowAlpha * 0.88);
  };

  const destroy = () => {
    cleanupSequence();
    fireAudio.destroy();
    sootDecals.destroy();
    heatGlowRed.destroy();
    heatGlowBlue.destroy();
    for (const e of smokeEmitters) e.destroy();
    for (const e of flameOuterEmitters) e.destroy();
    for (const h of heroFlames) h.destroy();
    for (const e of coreEmitters) e.destroy();
    for (const e of emberEmitters) e.destroy();
    for (const e of steamEmitters) e.destroy();
  };

  return { update, destroy };
}
