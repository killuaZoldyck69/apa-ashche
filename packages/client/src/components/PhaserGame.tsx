import Phaser from 'phaser';
import { useEffect, useRef } from 'react';
import { CourtyardScene } from '../game/CourtyardScene';

function getViewportSize(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: 1280, height: 720 };
  }
  const vv = window.visualViewport;
  return {
    width: Math.max(1, Math.round(vv?.width ?? window.innerWidth)),
    height: Math.max(1, Math.round(vv?.height ?? window.innerHeight)),
  };
}

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) {
      return;
    }

    const initialSize = getViewportSize();
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      width: initialSize.width,
      height: initialSize.height,
      backgroundColor: '#090d16',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      scene: [CourtyardScene],
    });

    let rafId: number | null = null;
    let lastWidth = initialSize.width;
    let lastHeight = initialSize.height;

    const applyResize = () => {
      rafId = null;
      const { width, height } = getViewportSize();
      if (width !== lastWidth || height !== lastHeight) {
        lastWidth = width;
        lastHeight = height;
        game.scale.resize(width, height);
      }
    };

    const scheduleResize = () => {
      if (rafId !== null) {
        return;
      }
      rafId = window.requestAnimationFrame(applyResize);
    };

    const vv = window.visualViewport;
    vv?.addEventListener('resize', scheduleResize);
    vv?.addEventListener('scroll', scheduleResize);
    window.addEventListener('resize', scheduleResize);
    window.addEventListener('orientationchange', scheduleResize);
    document.addEventListener('fullscreenchange', scheduleResize);
    document.addEventListener('webkitfullscreenchange', scheduleResize);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      vv?.removeEventListener('resize', scheduleResize);
      vv?.removeEventListener('scroll', scheduleResize);
      window.removeEventListener('resize', scheduleResize);
      window.removeEventListener('orientationchange', scheduleResize);
      document.removeEventListener('fullscreenchange', scheduleResize);
      document.removeEventListener('webkitfullscreenchange', scheduleResize);
      game.destroy(true);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id="game-canvas"
      className="fixed inset-0 h-dvh w-dvw overflow-hidden"
    />
  );
}
