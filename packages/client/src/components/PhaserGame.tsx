import Phaser from 'phaser';
import { useEffect, useRef } from 'react';
import { CourtyardScene } from '../game/CourtyardScene';

export function PhaserGame() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const parent = containerRef.current;
    if (!parent) {
      return;
    }

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#090d16',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      scene: [CourtyardScene],
    });

    return () => {
      game.destroy(true);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      id="game-canvas"
      className="fixed inset-0 h-screen w-screen overflow-hidden"
    />
  );
}
