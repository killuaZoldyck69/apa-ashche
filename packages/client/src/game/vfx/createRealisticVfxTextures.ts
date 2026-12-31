import Phaser from 'phaser';

export const VFX_TEX_KEYS = {
  FLAME_TEARDROP: 'vfx_flame_teardrop',
  SMOKE_PUFF: 'vfx_smoke_puff',
  EMBER_SPARK: 'vfx_ember_spark',
  FIRE_GLOW: 'vfx_fire_glow',
  HEADLIGHT_CONE: 'vfx_headlight_cone',
  SIREN_GLOW: 'vfx_siren_glow',
} as const;

function makeCanvasTex(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): void {
  if (scene.textures.exists(key)) {
    return;
  }
  const tex = scene.textures.createCanvas(key, width, height);
  if (!tex) {
    return;
  }
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, width, height);
  draw(ctx, width, height);
  tex.refresh();
}

/**
 * Idempotent Phaser 4 procedural soft-texture generator for realistic fire,
 * smoke, embers, headlight cones, and patrol siren strobes.
 */
export function createRealisticVfxTextures(scene: Phaser.Scene): void {
  // 1. vfx_flame_teardrop (64x96)
  makeCanvasTex(scene, VFX_TEX_KEYS.FLAME_TEARDROP, 64, 96, (ctx, w, h) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 4);
    ctx.bezierCurveTo(w * 0.88, h * 0.34, w * 0.96, h * 0.72, w * 0.5, h - 6);
    ctx.bezierCurveTo(w * 0.04, h * 0.72, w * 0.12, h * 0.34, w * 0.5, 4);
    ctx.closePath();
    ctx.clip();

    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.72,
      2,
      w * 0.5,
      h * 0.56,
      h * 0.56,
    );
    grad.addColorStop(0.0, 'rgba(255,248,210,1)');
    grad.addColorStop(0.32, 'rgba(255,190,60,0.95)');
    grad.addColorStop(0.62, 'rgba(255,120,20,0.85)');
    grad.addColorStop(1.0, 'rgba(190,30,10,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  });

  // 2. vfx_smoke_puff (96x96) — multi-lobe volumetric puff
  makeCanvasTex(scene, VFX_TEX_KEYS.SMOKE_PUFF, 96, 96, (ctx) => {
    const lobes = [
      { x: 48, y: 48, r: 30, a: 0.62 },
      { x: 34, y: 42, r: 24, a: 0.45 },
      { x: 62, y: 44, r: 24, a: 0.45 },
      { x: 40, y: 60, r: 22, a: 0.4 },
      { x: 58, y: 58, r: 21, a: 0.38 },
    ];
    for (const l of lobes) {
      const grad = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r);
      grad.addColorStop(0.0, `rgba(42,40,44,${l.a})`);
      grad.addColorStop(0.55, `rgba(42,40,44,${(l.a * 0.48).toFixed(2)})`);
      grad.addColorStop(1.0, 'rgba(42,40,44,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 3. vfx_ember_spark (16x16)
  makeCanvasTex(scene, VFX_TEX_KEYS.EMBER_SPARK, 16, 16, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 0.5, w / 2, h / 2, w / 2);
    grad.addColorStop(0.0, '#fff4b8');
    grad.addColorStop(0.4, '#ff9a24');
    grad.addColorStop(0.72, 'rgba(255,106,0,0.45)');
    grad.addColorStop(1.0, 'rgba(255,106,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  // 4. vfx_fire_glow (256x256)
  makeCanvasTex(scene, VFX_TEX_KEYS.FIRE_GLOW, 256, 256, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w / 2);
    grad.addColorStop(0.0, 'rgba(255,130,30,0.42)');
    grad.addColorStop(0.48, 'rgba(220,55,10,0.16)');
    grad.addColorStop(1.0, 'rgba(180,30,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  // 5. vfx_headlight_cone (160x120) — tapers outward along +X from (0, h/2)
  makeCanvasTex(scene, VFX_TEX_KEYS.HEADLIGHT_CONE, 160, 120, (ctx, w, h) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h * 0.44);
    ctx.lineTo(w, 4);
    ctx.lineTo(w, h - 4);
    ctx.lineTo(0, h * 0.56);
    ctx.closePath();
    ctx.clip();

    const grad = ctx.createLinearGradient(0, h / 2, w, h / 2);
    grad.addColorStop(0.0, 'rgba(255,245,205,0.34)');
    grad.addColorStop(0.45, 'rgba(255,245,205,0.18)');
    grad.addColorStop(1.0, 'rgba(255,245,205,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  });

  // 6. vfx_siren_glow (128x128) — neutral white radial glow tinted at runtime
  makeCanvasTex(scene, VFX_TEX_KEYS.SIREN_GLOW, 128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    grad.addColorStop(0.0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.32, 'rgba(255,255,255,0.52)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.14)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}
