import {
  CONNECTORS,
  OBSTACLE_RECTS,
  PATROL_WAYPOINTS,
  PLAYER_CONFIG,
  SHAHBAGH_SPAWN_POINTS,
  WALL_RECTS,
  getZoneAtPosition,
} from '@apa-ashche/shared';
import type Phaser from 'phaser';

export function isDebugWallsEnabled(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return new URLSearchParams(window.location.search).get('debug') === 'walls';
}

function snap4(val: number): number {
  return Math.round(val / 4) * 4;
}

/**
 * Dev-only collision alignment overlay activated strictly by `?debug=walls`.
 * Renders WALL_RECTS (red), OBSTACLE_RECTS (orange), PATROL_WAYPOINTS (green),
 * SHAHBAGH_SPAWN_POINTS (cyan), and supports Shift+Click-and-Drag to measure
 * 4px-snapped OBSTACLE_RECTS JSON snippets.
 */
export function attachDebugWallsOverlay(scene: Phaser.Scene): () => void {
  const staticObjs: Phaser.GameObjects.GameObject[] = [];
  const g = scene.add.graphics();
  g.setDepth(60);
  staticObjs.push(g);

  // Typed Connectors (teal/cyan)
  for (const c of CONNECTORS) {
    g.fillStyle(0x14b8a6, 0.25);
    g.lineStyle(2, 0x2dd4bf, 0.95);
    g.fillRect(c.x, c.y, c.w, c.h);
    g.strokeRect(c.x, c.y, c.w, c.h);

    const lbl = scene.add
      .text(c.x + c.w / 2, c.y + c.h / 2, c.style.toUpperCase(), {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ccfbf1',
        backgroundColor: '#134e4a',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(60.25);
    staticObjs.push(lbl);
  }

  // Outer & interior walls (red)
  WALL_RECTS.forEach((w, idx) => {
    g.fillStyle(0xef4444, 0.32);
    g.lineStyle(2, 0xef4444, 0.95);
    g.fillRect(w.x, w.y, w.w, w.h);
    g.strokeRect(w.x, w.y, w.w, w.h);

    const lbl = scene.add
      .text(w.x + w.w / 2, w.y + w.h / 2, `W${idx}`, {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fecaca',
        backgroundColor: '#7f1d1d',
        padding: { x: 2, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(60.2);
    staticObjs.push(lbl);
  });

  // Interior landmark obstacles (orange)
  for (const obs of OBSTACLE_RECTS) {
    g.fillStyle(0xf97316, 0.4);
    g.lineStyle(2.5, 0xf97316, 1);
    g.fillRect(obs.x, obs.y, obs.w, obs.h);
    g.strokeRect(obs.x, obs.y, obs.w, obs.h);

    const lbl = scene.add
      .text(
        obs.x + obs.w / 2,
        obs.y + obs.h / 2,
        `${obs.id}\n(${obs.x},${obs.y} ${obs.w}x${obs.h})`,
        {
          fontFamily: 'Space Mono, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fff7ed',
          backgroundColor: '#9a3412',
          align: 'center',
          padding: { x: 4, y: 2 },
        },
      )
      .setOrigin(0.5)
      .setDepth(60.3);
    staticObjs.push(lbl);
  }

  // Army Patrol waypoint loop (green)
  if (PATROL_WAYPOINTS.length > 0) {
    g.lineStyle(3, 0x22c55e, 0.9);
    g.beginPath();
    g.moveTo(PATROL_WAYPOINTS[0].x, PATROL_WAYPOINTS[0].y);
    for (let i = 1; i < PATROL_WAYPOINTS.length; i += 1) {
      g.lineTo(PATROL_WAYPOINTS[i].x, PATROL_WAYPOINTS[i].y);
    }
    g.closePath();
    g.strokePath();

    PATROL_WAYPOINTS.forEach((wp, idx) => {
      g.fillStyle(0x22c55e, 0.95);
      g.lineStyle(2, 0x052e16, 1);
      g.fillCircle(wp.x, wp.y, 11);
      g.strokeCircle(wp.x, wp.y, 11);

      const num = scene.add
        .text(wp.x, wp.y, String(idx), {
          fontFamily: 'Space Mono, monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#052e16',
        })
        .setOrigin(0.5)
        .setDepth(60.4);
      staticObjs.push(num);
    });
  }

  // Shahbagh spawn points (cyan)
  SHAHBAGH_SPAWN_POINTS.forEach((pt, idx) => {
    g.fillStyle(0x06b6d4, 0.45);
    g.lineStyle(2, 0x67e8f9, 1);
    g.fillCircle(pt.x, pt.y, PLAYER_CONFIG.RADIUS);
    g.strokeCircle(pt.x, pt.y, PLAYER_CONFIG.RADIUS);

    const lbl = scene.add
      .text(pt.x, pt.y, `S${idx}`, {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#083344',
      })
      .setOrigin(0.5)
      .setDepth(60.4);
    staticObjs.push(lbl);
  });

  // Shift + Click-and-Drag bounding box measurement tool
  const dragG = scene.add.graphics();
  dragG.setDepth(61);
  staticObjs.push(dragG);

  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let latestJson = '';
  let hudEl: HTMLDivElement | null = null;
  let labelEl: HTMLSpanElement | null = null;
  let copyBtn: HTMLButtonElement | null = null;

  const ensureHudPill = () => {
    if (hudEl || typeof document === 'undefined') {
      return;
    }
    hudEl = document.createElement('div');
    hudEl.style.position = 'fixed';
    hudEl.style.top = '12px';
    hudEl.style.left = '12px';
    hudEl.style.zIndex = '9999';
    hudEl.style.display = 'flex';
    hudEl.style.alignItems = 'center';
    hudEl.style.gap = '8px';
    hudEl.style.padding = '6px 10px';
    hudEl.style.borderRadius = '10px';
    hudEl.style.border = '2px solid #facc15';
    hudEl.style.background = 'rgba(15, 23, 42, 0.94)';
    hudEl.style.color = '#fef08a';
    hudEl.style.fontFamily = 'Space Mono, monospace';
    hudEl.style.fontSize = '11px';
    hudEl.style.fontWeight = 'bold';
    hudEl.style.pointerEvents = 'auto';

    labelEl = document.createElement('span');
    labelEl.textContent = 'DEBUG WALLS: Shift+Drag to measure';
    hudEl.appendChild(labelEl);

    copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.textContent = 'Copy Rect JSON';
    copyBtn.style.display = 'none';
    copyBtn.style.cursor = 'pointer';
    copyBtn.style.padding = '4px 8px';
    copyBtn.style.borderRadius = '6px';
    copyBtn.style.border = '2px solid #090d16';
    copyBtn.style.background = '#facc15';
    copyBtn.style.color = '#090d16';
    copyBtn.style.fontFamily = 'Space Mono, monospace';
    copyBtn.style.fontSize = '10px';
    copyBtn.style.fontWeight = 'bold';
    copyBtn.addEventListener('click', () => {
      if (!latestJson) return;
      void navigator.clipboard?.writeText(latestJson).catch(() => {});
      if (copyBtn) {
        copyBtn.textContent = 'Copied!';
        window.setTimeout(() => {
          if (copyBtn) copyBtn.textContent = 'Copy Rect JSON';
        }, 1200);
      }
    });
    hudEl.appendChild(copyBtn);
    document.body.appendChild(hudEl);
  };

  ensureHudPill();

  const onPointerDown = (pointer: Phaser.Input.Pointer) => {
    const domEvent = pointer.event as MouseEvent | PointerEvent | undefined;
    if (!domEvent?.shiftKey) {
      return;
    }
    isDragging = true;
    startX = pointer.worldX;
    startY = pointer.worldY;
    dragG.clear();
  };

  const onPointerMove = (pointer: Phaser.Input.Pointer) => {
    if (!isDragging) {
      return;
    }
    const x = Math.min(startX, pointer.worldX);
    const y = Math.min(startY, pointer.worldY);
    const w = Math.abs(pointer.worldX - startX);
    const h = Math.abs(pointer.worldY - startY);
    dragG.clear();
    dragG.fillStyle(0xfacc15, 0.25);
    dragG.lineStyle(3, 0xfacc15, 0.95);
    dragG.fillRect(x, y, w, h);
    dragG.strokeRect(x, y, w, h);
  };

  const onPointerUp = (pointer: Phaser.Input.Pointer) => {
    if (!isDragging) {
      return;
    }
    isDragging = false;
    const x = snap4(Math.min(startX, pointer.worldX));
    const y = snap4(Math.min(startY, pointer.worldY));
    const w = snap4(Math.abs(pointer.worldX - startX));
    const h = snap4(Math.abs(pointer.worldY - startY));
    if (w < 8 || h < 8) {
      dragG.clear();
      return;
    }

    const zoneId = getZoneAtPosition(x + w / 2, y + h / 2);
    const rectObj = {
      id: `${zoneId}_obstacle`,
      zoneId,
      x,
      y,
      w,
      h,
    };
    latestJson = JSON.stringify(rectObj);
    const tsSnippet = `{ id: '${rectObj.id}', zoneId: '${zoneId}', x: ${x}, y: ${y}, w: ${w}, h: ${h} },`;
    console.log('[?debug=walls] OBSTACLE_RECTS snippet:\n' + tsSnippet);
    if (labelEl) {
      labelEl.textContent = `{ x:${x}, y:${y}, w:${w}, h:${h} } (${zoneId})`;
    }
    if (copyBtn) {
      copyBtn.style.display = 'inline-block';
    }
  };

  scene.input.on('pointerdown', onPointerDown);
  scene.input.on('pointermove', onPointerMove);
  scene.input.on('pointerup', onPointerUp);

  return () => {
    scene.input.off('pointerdown', onPointerDown);
    scene.input.off('pointermove', onPointerMove);
    scene.input.off('pointerup', onPointerUp);
    for (const obj of staticObjs) {
      obj.destroy();
    }
    if (hudEl && hudEl.parentNode) {
      hudEl.parentNode.removeChild(hudEl);
    }
    hudEl = null;
    labelEl = null;
    copyBtn = null;
  };
}
