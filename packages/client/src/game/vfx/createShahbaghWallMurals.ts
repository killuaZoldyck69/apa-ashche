import {
  CORE_OFFSET_X,
  CORE_OFFSET_Y,
  GRAFFITI_PALETTE,
  sanitizeGraffitiArtwork,
  type PublishedShahbaghMural,
} from '@apa-ashche/shared';
import Phaser from 'phaser';
import { renderGraffitiArtworkToContext } from './renderGraffitiArtwork';

export interface ShahbaghWallMuralUpdateParams {
  murals: PublishedShahbaghMural[];
  postedEvent: { slotIndex: number; artistName: string; seq: number } | null;
  viewMinX: number;
  viewMaxX: number;
  viewMinY: number;
  viewMaxY: number;
}

export interface ShahbaghWallMuralController {
  update: (params: ShahbaghWallMuralUpdateParams) => void;
  destroy: () => void;
}

interface MuralSlotPlacement {
  slotIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

// Anchored cleanly along Shahbagh protest walls (National Museum & Suhrawardy Udyan boundary)
// Strictly off roads, crosswalks, and MRT-6 entrance; depths 4.75-4.9 (below players & < 50 blackout fog).
const MURAL_SLOTS: readonly MuralSlotPlacement[] = [
  {
    slotIndex: 0,
    x: 882 + CORE_OFFSET_X,
    y: 1252 + CORE_OFFSET_Y,
    w: 108,
    h: 64,
  },
  {
    slotIndex: 1,
    x: 998 + CORE_OFFSET_X,
    y: 1252 + CORE_OFFSET_Y,
    w: 108,
    h: 64,
  },
  {
    slotIndex: 2,
    x: 1410 + CORE_OFFSET_X,
    y: 1262 + CORE_OFFSET_Y,
    w: 108,
    h: 64,
  },
  {
    slotIndex: 3,
    x: 1526 + CORE_OFFSET_X,
    y: 1262 + CORE_OFFSET_Y,
    w: 108,
    h: 64,
  },
];

const TEX_W = 260;
const TEX_H = 150;

interface MountedMuralSlot {
  id: string;
  artworkJson: string;
  frame: Phaser.GameObjects.Graphics;
  image: Phaser.GameObjects.Image;
  plaqueBg: Phaser.GameObjects.Graphics;
  plaqueText: Phaser.GameObjects.Text;
  texKey: string;
}

export function createShahbaghWallMurals(
  scene: Phaser.Scene,
): ShahbaghWallMuralController {
  const mounted = new Map<number, MountedMuralSlot>();
  let lastProcessedPostedSeq = 0;

  const unmountSlot = (slotIndex: number) => {
    const entry = mounted.get(slotIndex);
    if (!entry) return;
    mounted.delete(slotIndex);
    entry.frame.destroy();
    entry.image.destroy();
    entry.plaqueBg.destroy();
    entry.plaqueText.destroy();
    if (scene.textures.exists(entry.texKey)) {
      scene.textures.remove(entry.texKey);
    }
  };

  const bakeMuralTexture = (
    texKey: string,
    artworkJson: string,
  ): boolean => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(artworkJson);
    } catch {
      return false;
    }
    const artwork = sanitizeGraffitiArtwork(parsed);
    if (!artwork) return false;

    let canvasTex: Phaser.Textures.CanvasTexture | null = null;
    if (scene.textures.exists(texKey)) {
      canvasTex = scene.textures.get(texKey) as Phaser.Textures.CanvasTexture;
    } else {
      canvasTex = scene.textures.createCanvas(texKey, TEX_W, TEX_H);
    }
    if (!canvasTex) return false;

    const ctx = canvasTex.getContext();
    ctx.clearRect(0, 0, TEX_W, TEX_H);
    renderGraffitiArtworkToContext(ctx, TEX_W, TEX_H, artwork, {
      includeWallBackdrop: true,
      wallBlendAlpha: 0.94,
    });
    // Mandatory Phaser 4 WebGL pixel upload!
    canvasTex.refresh();
    return true;
  };

  const mountOrUpdateSlot = (mural: PublishedShahbaghMural) => {
    const placement = MURAL_SLOTS.find((s) => s.slotIndex === mural.slotIndex);
    if (!placement) return;

    const existing = mounted.get(mural.slotIndex);
    if (
      existing &&
      existing.id === mural.id &&
      existing.artworkJson === mural.artworkJson
    ) {
      return;
    }

    const texKey = `shahbagh_mural_slot_${placement.slotIndex}`;
    const baked = bakeMuralTexture(texKey, mural.artworkJson);
    if (!baked) return;

    if (existing) {
      existing.id = mural.id;
      existing.artworkJson = mural.artworkJson;
      existing.image.setTexture(texKey);
      existing.plaqueText.setText(`🎨 ${mural.artistName}`);
      existing.plaqueText.setColor(mural.artistColor || '#facc15');
      return;
    }

    // Subtle weathered wall decal border
    const frame = scene.add.graphics().setDepth(4.75);
    frame.fillStyle(0x090d16, 0.42);
    frame.fillRoundedRect(
      placement.x - placement.w / 2 - 3,
      placement.y - placement.h / 2 - 3,
      placement.w + 6,
      placement.h + 6,
      5,
    );
    frame.lineStyle(2, 0x090d16, 0.85);
    frame.strokeRoundedRect(
      placement.x - placement.w / 2 - 1,
      placement.y - placement.h / 2 - 1,
      placement.w + 2,
      placement.h + 2,
      3,
    );

    const image = scene.add
      .image(placement.x, placement.y, texKey)
      .setDisplaySize(placement.w, placement.h)
      .setAlpha(0.94)
      .setDepth(4.8);

    const plaqueBg = scene.add.graphics().setDepth(4.85);
    plaqueBg.fillStyle(0x090d16, 0.82);
    plaqueBg.fillRoundedRect(
      placement.x - 46,
      placement.y + placement.h / 2 + 2,
      92,
      15,
      4,
    );

    const plaqueText = scene.add
      .text(
        placement.x,
        placement.y + placement.h / 2 + 9.5,
        `🎨 ${mural.artistName}`,
        {
          fontFamily: '"Hind Siliguri", sans-serif',
          fontSize: '9px',
          fontStyle: 'bold',
          color: mural.artistColor || '#facc15',
        },
      )
      .setOrigin(0.5)
      .setDepth(4.9);

    mounted.set(placement.slotIndex, {
      id: mural.id,
      artworkJson: mural.artworkJson,
      frame,
      image,
      plaqueBg,
      plaqueText,
      texKey,
    });
  };

  const playWetPaintBurst = (slotIndex: number) => {
    const placement = MURAL_SLOTS.find((s) => s.slotIndex === slotIndex);
    const entry = mounted.get(slotIndex);
    if (!placement || !entry) return;

    // Pop mural scale 0.85 -> 1.0 (280ms easeOutBack)
    const targetScaleX = placement.w / TEX_W;
    const targetScaleY = placement.h / TEX_H;
    entry.image.setScale(targetScaleX * 0.85, targetScaleY * 0.85);
    scene.tweens.add({
      targets: entry.image,
      scaleX: targetScaleX,
      scaleY: targetScaleY,
      duration: 280,
      ease: 'Back.easeOut',
    });

    // Spawn 9 short-lived colored paint sparkle specks (strictly < Depth 50 blackout fog)
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + Math.random() * 0.35;
      const dist = 28 + Math.random() * 34;
      const hex = GRAFFITI_PALETTE[i % GRAFFITI_PALETTE.length];
      const colorNum = Number.parseInt(hex.slice(1), 16);
      const speck = scene.add
        .circle(placement.x, placement.y, 3 + Math.random() * 2, colorNum, 0.95)
        .setDepth(18);
      scene.tweens.add({
        targets: speck,
        x: placement.x + Math.cos(ang) * dist,
        y: placement.y + Math.sin(ang) * dist,
        alpha: 0,
        scale: 0.25,
        duration: 460 + Math.random() * 200,
        ease: 'Quad.easeOut',
        onComplete: () => speck.destroy(),
      });
    }
  };

  return {
    update(params: ShahbaghWallMuralUpdateParams) {
      const activeSlots = new Set<number>();
      for (const m of params.murals) {
        activeSlots.add(m.slotIndex);
        mountOrUpdateSlot(m);
      }
      for (const slotIndex of [...mounted.keys()]) {
        if (!activeSlots.has(slotIndex)) {
          unmountSlot(slotIndex);
        }
      }

      if (
        params.postedEvent &&
        params.postedEvent.seq > lastProcessedPostedSeq
      ) {
        lastProcessedPostedSeq = params.postedEvent.seq;
        const slot = MURAL_SLOTS.find(
          (s) => s.slotIndex === params.postedEvent!.slotIndex,
        );
        // Spec 012 camera frustum culling (padded by 150px)
        if (
          slot &&
          slot.x >= params.viewMinX &&
          slot.x <= params.viewMaxX &&
          slot.y >= params.viewMinY &&
          slot.y <= params.viewMaxY
        ) {
          playWetPaintBurst(slot.slotIndex);
        }
      }
    },

    destroy() {
      for (const slotIndex of [...mounted.keys()]) {
        unmountSlot(slotIndex);
      }
    },
  };
}
