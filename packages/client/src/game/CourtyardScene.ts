import { Callbacks } from '@colyseus/sdk';
import {
  CLIENT_MESSAGES,
  MAP_BOUNDS,
  type MoveInputPayload,
} from '@apa-ashche/shared';
import Phaser from 'phaser';
import type {
  PlayerState,
  WardRoomState,
} from '../../../server/src/rooms/WardRoom.js';
import { useGameStore } from '../store/useGameStore';

interface AvatarVisual {
  container: Phaser.GameObjects.Container;
  bodyGroup: Phaser.GameObjects.Container;
  nameText: Phaser.GameObjects.Text;
  player: PlayerState;
  offHost: () => void;
}

interface MovementKeys {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  w: Phaser.Input.Keyboard.Key;
  a: Phaser.Input.Keyboard.Key;
  s: Phaser.Input.Keyboard.Key;
  d: Phaser.Input.Keyboard.Key;
}

export class CourtyardScene extends Phaser.Scene {
  private avatars = new Map<string, AvatarVisual>();
  private cleanupFns: Array<() => void> = [];
  private keys: MovementKeys | null = null;
  private moveVector = new Phaser.Math.Vector2(0, 0);
  private lastSentDx = 0;
  private lastSentDy = 0;
  private isShuttingDown = false;

  constructor() {
    super('CourtyardScene');
  }

  create(): void {
    this.isShuttingDown = false;
    this.lastSentDx = 0;
    this.lastSentDy = 0;

    this.drawCourtyard();
    this.cameras.main.setBounds(0, 0, MAP_BOUNDS.WIDTH, MAP_BOUNDS.HEIGHT);
    this.cameras.main.centerOn(MAP_BOUNDS.WIDTH / 2, MAP_BOUNDS.HEIGHT / 2);

    this.setupKeyboard();
    this.bindRoomState();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleTeardown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleTeardown, this);
  }

  private drawCourtyard(): void {
    const { WIDTH, HEIGHT, PADDING } = MAP_BOUNDS;
    const g = this.add.graphics();

    // Outer dark wall surround
    g.fillStyle(0x090d16, 1);
    g.fillRect(0, 0, WIDTH, HEIGHT);

    // Warm cartoon courtyard pavement inside the outer wall
    const wallInset = 18;
    g.fillStyle(0xe7dfd1, 1);
    g.fillRoundedRect(
      wallInset,
      wallInset,
      WIDTH - wallInset * 2,
      HEIGHT - wallInset * 2,
      28,
    );

    // Subtle tile grid
    g.lineStyle(2, 0xd4c8b4, 0.75);
    const tileSize = 64;
    for (let x = wallInset + tileSize; x < WIDTH - wallInset; x += tileSize) {
      g.beginPath();
      g.moveTo(x, wallInset);
      g.lineTo(x, HEIGHT - wallInset);
      g.strokePath();
    }
    for (let y = wallInset + tileSize; y < HEIGHT - wallInset; y += tileSize) {
      g.beginPath();
      g.moveTo(wallInset, y);
      g.lineTo(WIDTH - wallInset, y);
      g.strokePath();
    }

    // Playable boundary dashed-style inner border frame
    g.lineStyle(4, 0x090d16, 0.2);
    g.strokeRoundedRect(
      PADDING,
      PADDING,
      WIDTH - PADDING * 2,
      HEIGHT - PADDING * 2,
      20,
    );

    // Central Dhaka Ward 10 plaza ring decal
    const cx = WIDTH / 2;
    const cy = HEIGHT / 2;
    g.fillStyle(0xfef3c7, 0.75);
    g.fillCircle(cx, cy, 170);
    g.lineStyle(5, 0x090d16, 0.85);
    g.strokeCircle(cx, cy, 170);

    g.fillStyle(0xdcfce7, 0.7);
    g.fillCircle(cx, cy, 118);
    g.lineStyle(3, 0x090d16, 0.45);
    g.strokeCircle(cx, cy, 118);

    // Thick comic border wall outline
    g.lineStyle(6, 0x090d16, 1);
    g.strokeRoundedRect(
      wallInset,
      wallInset,
      WIDTH - wallInset * 2,
      HEIGHT - wallInset * 2,
      28,
    );

    // Center floor decal text
    this.add
      .text(cx, cy - 16, 'DHAKA WARD 10', {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#090d16',
        align: 'center',
      })
      .setOrigin(0.5)
      .setAlpha(0.55)
      .setDepth(-1);

    this.add
      .text(cx, cy + 18, '— COURTYARD —', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#090d16',
        align: 'center',
      })
      .setOrigin(0.5)
      .setAlpha(0.45)
      .setDepth(-1);

    g.setDepth(-2);
  }

  private setupKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) {
      return;
    }

    this.keys = kb.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
    }) as MovementKeys;

    const resetStop = () => {
      this.sendMoveInput(0, 0);
      this.input.keyboard?.resetKeys();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        resetStop();
      }
    };

    window.addEventListener('blur', resetStop);
    document.addEventListener('visibilitychange', onVisibilityChange);

    this.cleanupFns.push(() => {
      window.removeEventListener('blur', resetStop);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    });
  }

  private bindRoomState(): void {
    const room = useGameStore.getState().room;
    if (!room) {
      return;
    }

    const callbacks = Callbacks.get(room);
    const offAdd = callbacks.onAdd(
      'players',
      (player: PlayerState, sessionId: string) => {
        if (this.isShuttingDown) {
          return;
        }
        this.spawnPlayer(player, sessionId, room.sessionId);
      },
      true,
    );

    const offRemove = callbacks.onRemove(
      'players',
      (_player: PlayerState, sessionId: string) => {
        this.removePlayer(sessionId);
      },
    );

    this.cleanupFns.push(offAdd, offRemove);
  }

  private spawnPlayer(
    player: PlayerState,
    sessionId: string,
    mySessionId: string,
  ): void {
    if (this.avatars.has(sessionId)) {
      return;
    }

    const colorInt = Phaser.Display.Color.HexStringToColor(
      player.color || '#3b82f6',
    ).color;

    const container = this.add.container(player.x, player.y);

    // Drop shadow ellipse
    const shadow = this.add.graphics();
    shadow.fillStyle(0x090d16, 0.28);
    shadow.fillEllipse(0, 22, 46, 16);
    container.add(shadow);

    // Flip-able body group (backpack + bean body + visor)
    const bodyGroup = this.add.container(0, 0);

    const body = this.add.graphics();
    // Backpack
    body.fillStyle(colorInt, 1);
    body.lineStyle(3, 0x090d16, 1);
    body.fillRoundedRect(-26, -12, 12, 26, 6);
    body.strokeRoundedRect(-26, -12, 12, 26, 6);

    // Main rounded bean body
    body.fillStyle(colorInt, 1);
    body.lineStyle(3, 0x090d16, 1);
    body.fillRoundedRect(-18, -28, 36, 48, 18);
    body.strokeRoundedRect(-18, -28, 36, 48, 18);

    // Subtle feet nubs
    body.fillStyle(colorInt, 1);
    body.fillRoundedRect(-15, 14, 12, 10, 5);
    body.strokeRoundedRect(-15, 14, 12, 10, 5);
    body.fillRoundedRect(3, 14, 12, 10, 5);
    body.strokeRoundedRect(3, 14, 12, 10, 5);

    // Cartoon visor (faces right by default)
    const visor = this.add.graphics();
    visor.fillStyle(0x7dd3fc, 1);
    visor.lineStyle(3, 0x090d16, 1);
    visor.fillRoundedRect(-1, -18, 22, 14, 7);
    visor.strokeRoundedRect(-1, -18, 22, 14, 7);
    // Visor shine glint
    visor.fillStyle(0xe0f2fe, 0.9);
    visor.fillRoundedRect(5, -15, 10, 4, 2);

    bodyGroup.add([body, visor]);
    bodyGroup.setScale(player.facingLeft ? -1 : 1, 1);
    container.add(bodyGroup);

    // Floating nameplate
    const isMe = sessionId === mySessionId;
    const nameText = this.add
      .text(0, -44, this.formatNameplate(player.name, player.isHost), {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: isMe ? '15px' : '14px',
        fontStyle: 'bold',
        color: isMe ? '#fde68a' : '#f8fafc',
        stroke: '#090d16',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    container.add(nameText);
    container.setDepth(player.y);

    const room = useGameStore.getState().room;
    let offHost = () => {};
    if (room) {
      const callbacks = Callbacks.get(room);
      offHost = callbacks.listen(player, 'isHost', (isHost: boolean) => {
        nameText.setText(this.formatNameplate(player.name, isHost));
      });
    }

    this.avatars.set(sessionId, {
      container,
      bodyGroup,
      nameText,
      player,
      offHost,
    });

    if (isMe) {
      this.cameras.main.startFollow(container, true, 0.14, 0.14);
    }
  }

  private formatNameplate(name: string, isHost: boolean): string {
    return isHost ? `${name} (HOST)` : name;
  }

  private removePlayer(sessionId: string): void {
    const avatar = this.avatars.get(sessionId);
    if (!avatar) {
      return;
    }
    try {
      avatar.offHost();
    } catch {
      // Ignore decoder unsubscribe errors on teardown.
    }
    avatar.container.destroy(true);
    this.avatars.delete(sessionId);
  }

  private sendMoveInput(dx: number, dy: number): void {
    if (dx === this.lastSentDx && dy === this.lastSentDy) {
      return;
    }
    const room = useGameStore.getState().room;
    if (!room) {
      return;
    }
    this.lastSentDx = dx;
    this.lastSentDy = dy;

    const payload: MoveInputPayload = { dx, dy };
    try {
      room.send(CLIENT_MESSAGES.MOVE_INPUT, payload);
    } catch {
      // Room may already be closing.
    }
  }

  override update(_time: number, delta: number): void {
    if (this.isShuttingDown) {
      return;
    }

    if (this.keys) {
      let ix = 0;
      let iy = 0;
      if (this.keys.left.isDown || this.keys.a.isDown) ix -= 1;
      if (this.keys.right.isDown || this.keys.d.isDown) ix += 1;
      if (this.keys.up.isDown || this.keys.w.isDown) iy -= 1;
      if (this.keys.down.isDown || this.keys.s.isDown) iy += 1;

      this.moveVector.set(ix, iy);
      if (this.moveVector.lengthSq() > 0) {
        this.moveVector.normalize();
      }
      this.sendMoveInput(this.moveVector.x, this.moveVector.y);
    }

    // Smooth visual interpolation toward authoritative 20Hz server state
    const dtSec = Math.min(0.1, delta / 1000);
    const alpha = Math.min(1, 1 - Math.exp(-15 * dtSec));

    this.avatars.forEach((avatar) => {
      const targetX = avatar.player.x;
      const targetY = avatar.player.y;
      avatar.container.x = Phaser.Math.Linear(avatar.container.x, targetX, alpha);
      avatar.container.y = Phaser.Math.Linear(avatar.container.y, targetY, alpha);
      avatar.container.setDepth(avatar.container.y);
      avatar.bodyGroup.setScale(avatar.player.facingLeft ? -1 : 1, 1);
    });
  }

  private handleTeardown(): void {
    if (this.isShuttingDown) {
      return;
    }
    this.isShuttingDown = true;

    this.sendMoveInput(0, 0);

    for (const fn of this.cleanupFns) {
      try {
        fn();
      } catch {
        // Ignore teardown errors.
      }
    }
    this.cleanupFns = [];

    this.avatars.forEach((avatar) => {
      try {
        avatar.offHost();
      } catch {
        // Ignore teardown errors.
      }
      avatar.container.destroy(true);
    });
    this.avatars.clear();
  }
}

export type { WardRoomState };
