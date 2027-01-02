import {
  GRAFFITI_PALETTE,
  type GraffitiArtworkPayload,
  type GraffitiStampId,
  type GraffitiStampPlacement,
  type GraffitiStroke,
} from '@apa-ashche/shared';

function makeSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export interface RenderGraffitiOptions {
  includeWallBackdrop?: boolean;
  wallBlendAlpha?: number;
}

const STAMP_SLOGANS: Partial<Record<GraffitiStampId, string>> = {
  slogan_syndicate: 'সিন্ডিকেট ভাঙো!',
  slogan_rasta: 'রাস্তা আমাদের!',
  slogan_chada: 'চাঁদা নয়, চা দিন!',
  slogan_apa: 'আপা আসছে!',
};

function drawWallBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bgTintIndex: 0 | 1 | 2,
): void {
  const rng = makeSeededRng(7331 + bgTintIndex * 919);

  if (bgTintIndex === 0) {
    // Raw Dhaka terracotta red brick
    ctx.fillStyle = '#8b8378';
    ctx.fillRect(0, 0, width, height);

    const brickH = Math.max(8, height / 14);
    const brickW = Math.max(16, width / 11);
    const mortar = Math.max(1.2, width / 220);
    const brickColors = ['#9e4b3a', '#ad5642', '#8d3f31', '#a44f3d', '#964436'];

    for (let row = 0; row * brickH < height + brickH; row++) {
      const y = row * brickH;
      const offset = row % 2 === 0 ? 0 : -brickW / 2;
      for (let x = offset; x < width + brickW; x += brickW) {
        ctx.fillStyle = brickColors[Math.floor(rng() * brickColors.length)];
        ctx.fillRect(x + mortar / 2, y + mortar / 2, brickW - mortar, brickH - mortar);
        ctx.fillStyle =
          rng() > 0.5 ? 'rgba(255,225,195,0.08)' : 'rgba(20,10,8,0.12)';
        ctx.fillRect(
          x + mortar / 2 + 1,
          y + mortar / 2 + 1,
          brickW - mortar - 2,
          (brickH - mortar) * 0.42,
        );
      }
    }
  } else if (bgTintIndex === 1) {
    // Whitewashed lime wall with subtle aging
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#f3efe6');
    grad.addColorStop(1, '#dfd7c8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(130, 118, 102, 0.08)';
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc(rng() * width, rng() * height, (8 + rng() * 24) * (width / 520), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Weathered Dhaka cement wall
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#a3a8ad');
    grad.addColorStop(1, '#7f868d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 24; i++) {
      ctx.fillRect(
        rng() * width,
        rng() * height,
        (6 + rng() * 26) * (width / 520),
        (4 + rng() * 14) * (height / 300),
      );
    }
  }

  // Subtle damp moss along bottom edge
  const moss = ctx.createLinearGradient(0, height * 0.78, 0, height);
  moss.addColorStop(0, 'rgba(34, 62, 36, 0)');
  moss.addColorStop(1, 'rgba(22, 46, 26, 0.34)');
  ctx.fillStyle = moss;
  ctx.fillRect(0, height * 0.78, width, height * 0.22);
}

function strokeRadiusPx(sizeIndex: 0 | 1 | 2, scaleX: number): number {
  const base = sizeIndex === 0 ? 6 : sizeIndex === 1 ? 13 : 22;
  return base * scaleX;
}

function drawDeterministicStroke(
  ctx: CanvasRenderingContext2D,
  stroke: GraffitiStroke,
  strokeIndex: number,
  width: number,
  height: number,
): void {
  const color = GRAFFITI_PALETTE[stroke.colorIndex] ?? GRAFFITI_PALETTE[0];
  const scaleX = width / 520;
  const r = strokeRadiusPx(stroke.sizeIndex, scaleX);
  const pts = stroke.points;
  if (pts.length < 2) return;

  const mapX = (qx: number) => (qx / 255) * width;
  const mapY = (qy: number) => (qy / 255) * height;

  if (stroke.mode === 'marker') {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, r * 0.9);
    if (pts.length === 2) {
      ctx.beginPath();
      ctx.arc(mapX(pts[0]), mapY(pts[1]), Math.max(1.5, r * 0.45), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(mapX(pts[0]), mapY(pts[1]));
      for (let i = 2; i < pts.length; i += 2) {
        ctx.lineTo(mapX(pts[i]), mapY(pts[i + 1]));
      }
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Deterministic aerosol spray mist speckles
  const stampDot = (px: number, py: number, seed: number) => {
    const rng = makeSeededRng(seed);
    ctx.save();
    const grad = ctx.createRadialGradient(px, py, 0, px, py, r * 1.15);
    grad.addColorStop(0, color);
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Fine deterministic aerosol speckles
    const speckCount = stroke.sizeIndex === 2 ? 18 : stroke.sizeIndex === 1 ? 12 : 7;
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = color;
    for (let k = 0; k < speckCount; k++) {
      const ang = rng() * Math.PI * 2;
      const dist = Math.sqrt(rng()) * r * 1.2;
      const sr = (0.8 + rng() * 1.5) * Math.max(0.55, scaleX);
      ctx.fillRect(px + Math.cos(ang) * dist, py + Math.sin(ang) * dist, sr, sr);
    }
    ctx.restore();
  };

  if (pts.length === 2) {
    stampDot(mapX(pts[0]), mapY(pts[1]), (strokeIndex + 1) * 7919 + 13);
    return;
  }

  for (let i = 2; i < pts.length; i += 2) {
    const x0 = mapX(pts[i - 2]);
    const y0 = mapY(pts[i - 1]);
    const x1 = mapX(pts[i]);
    const y1 = mapY(pts[i + 1]);
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const step = Math.max(3.5, r * 0.36);
    const count = Math.max(1, Math.ceil(dist / step));
    for (let s = 0; s <= count; s++) {
      const t = s / count;
      stampDot(
        x0 + (x1 - x0) * t,
        y0 + (y1 - y0) * t,
        (strokeIndex + 1) * 7919 + i * 131 + s * 31,
      );
    }
  }
}

function drawStamp(
  ctx: CanvasRenderingContext2D,
  stamp: GraffitiStampPlacement,
  width: number,
  height: number,
): void {
  const color = GRAFFITI_PALETTE[stamp.colorIndex] ?? GRAFFITI_PALETTE[0];
  const scaleBase = (width / 520) * stamp.scale;
  const cx = (stamp.x / 255) * width;
  const cy = (stamp.y / 255) * height;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((stamp.rotationDeg * Math.PI) / 180);
  ctx.scale(scaleBase, scaleBase);

  const slogan = STAMP_SLOGANS[stamp.stampId];
  if (slogan) {
    ctx.font = '800 22px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Crisp dark stencil contrast outline
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 7;
    ctx.strokeText(slogan, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(slogan, 0, 0);
    ctx.restore();
    return;
  }

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (stamp.stampId === 'fist') {
    // Raised protest fist stencil
    ctx.fillStyle = color;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-14, 24);
    ctx.lineTo(-14, 4);
    ctx.lineTo(-20, -6);
    ctx.lineTo(-16, -24);
    ctx.lineTo(18, -24);
    ctx.lineTo(20, 4);
    ctx.lineTo(14, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Knuckle dividers
    ctx.beginPath();
    ctx.moveTo(-8, -24);
    ctx.lineTo(-8, -10);
    ctx.moveTo(0, -24);
    ctx.lineTo(0, -10);
    ctx.moveTo(9, -24);
    ctx.lineTo(9, -10);
    ctx.stroke();
  } else if (stamp.stampId === 'megaphone') {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-22, -6);
    ctx.lineTo(16, -22);
    ctx.lineTo(16, 18);
    ctx.lineTo(-22, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Handle
    ctx.fillRect(-16, 6, 8, 16);
    ctx.strokeRect(-16, 6, 8, 16);
    // Sound rays
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(22, -10);
    ctx.lineTo(31, -16);
    ctx.moveTo(23, 0);
    ctx.lineTo(34, 0);
    ctx.moveTo(22, 10);
    ctx.lineTo(31, 16);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (stamp.stampId === 'teacup') {
    // Steaming clay teacup
    ctx.fillStyle = color;
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-18, -6);
    ctx.lineTo(18, -6);
    ctx.lineTo(13, 20);
    ctx.lineTo(-13, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Steam curls
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 4.5;
    for (const sx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(sx, -11);
      ctx.quadraticCurveTo(sx - 5, -18, sx + 2, -25);
      ctx.stroke();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    for (const sx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.moveTo(sx, -11);
      ctx.quadraticCurveTo(sx - 5, -18, sx + 2, -25);
      ctx.stroke();
    }
  } else if (stamp.stampId === 'rickshaw_flower') {
    // Dhaka rickshaw lotus emblem
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.8;
    ctx.fillStyle = color;
    for (let p = 0; p < 8; p++) {
      ctx.save();
      ctx.rotate((p * Math.PI) / 4);
      ctx.beginPath();
      ctx.ellipse(0, -16, 6.5, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#E5A93B';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function renderGraffitiArtworkToContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  artwork: GraffitiArtworkPayload,
  options: RenderGraffitiOptions = {},
): void {
  const { includeWallBackdrop = true, wallBlendAlpha = 1 } = options;
  ctx.save();
  if (includeWallBackdrop) {
    drawWallBackdrop(ctx, width, height, artwork.bgTintIndex);
  }
  ctx.globalAlpha = wallBlendAlpha;
  for (let i = 0; i < artwork.strokes.length; i++) {
    drawDeterministicStroke(ctx, artwork.strokes[i], i, width, height);
  }
  for (const stamp of artwork.stamps) {
    drawStamp(ctx, stamp, width, height);
  }
  ctx.restore();
}
