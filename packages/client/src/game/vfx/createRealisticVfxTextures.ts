import Phaser from 'phaser';

export const VFX_TEX_KEYS = {
  // Daylight-compatible high-visibility Bus Arson textures
  FLAME_OUTER: 'vfx_flame_outer',
  FLAME_CORE: 'vfx_flame_core',
  SMOKE_PLUME: 'vfx_smoke_plume',
  EMBER_SPARK: 'vfx_ember_spark',
  MOLOTOV_BOTTLE: 'vfx_molotov_bottle',
  HEAT_WASH: 'vfx_heat_wash',
  // Shared / Army Patrol textures
  SMOKE_PUFF: 'vfx_smoke_puff',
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
  // Mandatory WebGL pixel upload in Phaser 4
  tex.refresh();
}

/**
 * Idempotent Phaser 4 procedural texture generator.
 * Always calls `tex.refresh()` so WebGL uploads canvas pixels immediately.
 */
export function createRealisticVfxTextures(scene: Phaser.Scene): void {
  // 1. vfx_flame_outer (48x72) — bold jagged teardrop silhouette for NORMAL blend over daylight buses
  makeCanvasTex(scene, VFX_TEX_KEYS.FLAME_OUTER, 48, 72, (ctx, w, h) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 2);
    ctx.bezierCurveTo(w * 0.64, h * 0.22, w * 0.88, h * 0.36, w * 0.86, h * 0.56);
    ctx.quadraticCurveTo(w * 0.96, h * 0.72, w * 0.76, h * 0.88);
    ctx.quadraticCurveTo(w * 0.5, h * 1.0, w * 0.24, h * 0.88);
    ctx.quadraticCurveTo(w * 0.04, h * 0.72, w * 0.14, h * 0.56);
    ctx.bezierCurveTo(w * 0.12, h * 0.36, w * 0.36, h * 0.22, w * 0.5, 2);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, h - 4, 0, 2);
    grad.addColorStop(0.0, 'rgba(255,174,25,0.96)');
    grad.addColorStop(0.32, 'rgba(255,106,0,0.96)');
    grad.addColorStop(0.72, 'rgba(217,38,0,0.94)');
    grad.addColorStop(1.0, 'rgba(180,20,0,0.08)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle crisp inner warmth so single frames read vividly in daylight
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.24);
    ctx.bezierCurveTo(w * 0.72, h * 0.48, w * 0.74, h * 0.8, w * 0.5, h * 0.88);
    ctx.bezierCurveTo(w * 0.26, h * 0.8, w * 0.28, h * 0.48, w * 0.5, h * 0.24);
    ctx.closePath();
    const inner = ctx.createLinearGradient(0, h * 0.88, 0, h * 0.24);
    inner.addColorStop(0.0, 'rgba(255,248,180,0.95)');
    inner.addColorStop(0.6, 'rgba(255,190,40,0.85)');
    inner.addColorStop(1.0, 'rgba(255,110,0,0)');
    ctx.fillStyle = inner;
    ctx.fill();
    ctx.restore();
  });

  // 2. vfx_flame_core (32x52) — hot yellow-to-white inner tongue for ADD blend
  makeCanvasTex(scene, VFX_TEX_KEYS.FLAME_CORE, 32, 52, (ctx, w, h) => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 2);
    ctx.bezierCurveTo(w * 0.88, h * 0.34, w * 0.94, h * 0.76, w * 0.5, h - 4);
    ctx.bezierCurveTo(w * 0.06, h * 0.76, w * 0.12, h * 0.34, w * 0.5, 2);
    ctx.closePath();
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.7, 1, w * 0.5, h * 0.56, h * 0.52);
    grad.addColorStop(0.0, 'rgba(255,251,224,1)');
    grad.addColorStop(0.55, 'rgba(255,208,56,0.9)');
    grad.addColorStop(1.0, 'rgba(255,160,0,0)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  });

  // 3. vfx_smoke_plume (96x96) — dense billowy dark smoke for NORMAL blend over daylight
  makeCanvasTex(scene, VFX_TEX_KEYS.SMOKE_PLUME, 96, 96, (ctx) => {
    const lobes = [
      { x: 48, y: 48, r: 30, a: 0.85 },
      { x: 32, y: 44, r: 24, a: 0.68 },
      { x: 64, y: 46, r: 24, a: 0.68 },
      { x: 40, y: 60, r: 22, a: 0.6 },
      { x: 58, y: 58, r: 22, a: 0.6 },
      { x: 48, y: 34, r: 20, a: 0.55 },
    ];
    for (const l of lobes) {
      const grad = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r);
      grad.addColorStop(0.0, `rgba(31,30,34,${l.a})`);
      grad.addColorStop(0.55, `rgba(58,56,63,${(l.a * 0.62).toFixed(2)})`);
      grad.addColorStop(1.0, 'rgba(58,56,63,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // 4. vfx_ember_spark (14x14) — crisp hot spark with orange rim
  makeCanvasTex(scene, VFX_TEX_KEYS.EMBER_SPARK, 14, 14, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 0.5, w / 2, h / 2, w / 2);
    grad.addColorStop(0.0, '#fff4b8');
    grad.addColorStop(0.45, '#ff9a24');
    grad.addColorStop(0.76, 'rgba(255,85,0,0.65)');
    grad.addColorStop(1.0, 'rgba(255,85,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  // 5. vfx_molotov_bottle (24x32) — cartoon green glass bottle with amber fuel & burning wick
  makeCanvasTex(scene, VFX_TEX_KEYS.MOLOTOV_BOTTLE, 24, 32, (ctx) => {
    // Flickering orange cloth wick flame at top
    ctx.fillStyle = '#ff6a00';
    ctx.beginPath();
    ctx.moveTo(12, 1);
    ctx.quadraticCurveTo(17, 5, 13, 9);
    ctx.quadraticCurveTo(7, 6, 12, 1);
    ctx.fill();
    ctx.fillStyle = '#fff4b8';
    ctx.beginPath();
    ctx.arc(12, 6, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Cloth rag sticking out neck
    ctx.fillStyle = '#f1f5f9';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.fillRect(9.5, 6, 5, 5);
    ctx.strokeRect(9.5, 6, 5, 5);

    // Bottle silhouette (neck + rounded green glass body)
    ctx.beginPath();
    ctx.moveTo(9, 10);
    ctx.lineTo(15, 10);
    ctx.lineTo(15, 14);
    ctx.quadraticCurveTo(19.5, 16, 19.5, 22);
    ctx.lineTo(19.5, 28);
    ctx.quadraticCurveTo(19.5, 30.5, 16.5, 30.5);
    ctx.lineTo(7.5, 30.5);
    ctx.quadraticCurveTo(4.5, 30.5, 4.5, 28);
    ctx.lineTo(4.5, 22);
    ctx.quadraticCurveTo(4.5, 16, 9, 14);
    ctx.closePath();
    ctx.fillStyle = '#16a34a';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    // Amber fuel liquid inside lower half
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(6, 21, 12, 8);
    // Glass glint
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(7.5, 16, 2.2, 10);
  });

  // 6. vfx_heat_wash (192x192) — ultra-subtle warm bounce glow (alpha <= 0.24 max)
  makeCanvasTex(scene, VFX_TEX_KEYS.HEAT_WASH, 192, 192, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    grad.addColorStop(0.0, 'rgba(255,140,35,0.24)');
    grad.addColorStop(0.45, 'rgba(235,85,20,0.11)');
    grad.addColorStop(1.0, 'rgba(200,45,10,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  // 7. vfx_smoke_puff (96x96) — light dusty puff used by Army Patrol tires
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

  // 8. vfx_headlight_cone (160x120) — forward warm-white beam cone for Army Patrol Jeep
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

  // 9. vfx_siren_glow (128x128) — neutral white radial glow tinted at runtime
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
