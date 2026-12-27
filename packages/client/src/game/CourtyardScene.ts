import { Callbacks } from '@colyseus/sdk';
import {
  CLIENT_MESSAGES,
  INTERACTABLES,
  JOYSTICK_CONFIG,
  MAP_BOUNDS,
  PATROL_CONFIG,
  WALL_RECTS,
  ZONE_RECTS,
  getZoneMeta,
  isCoalitionRole,
  type HatId,
  type InteractableDef,
  type MoveInputPayload,
} from '@apa-ashche/shared';
import Phaser from 'phaser';
import type {
  PlayerState,
  WardRoomState,
} from '../../../server/src/rooms/WardRoom.js';
import { useGameStore } from '../store/useGameStore';
import { drawHatGraphics } from './drawHatGraphics';
import { getVirtualMoveInput, resetVirtualMoveInput } from './inputBridge';

interface AvatarVisual {
  container: Phaser.GameObjects.Container;
  bodyGroup: Phaser.GameObjects.Container;
  bodyGraphics: Phaser.GameObjects.Graphics;
  hatGraphics: Phaser.GameObjects.Graphics;
  ghostHalo: Phaser.GameObjects.Graphics;
  curfewRing: Phaser.GameObjects.Graphics;
  curfewText: Phaser.GameObjects.Text;
  nameText: Phaser.GameObjects.Text;
  reconnectText: Phaser.GameObjects.Text;
  player: PlayerState;
  offHost: () => void;
  offColor: () => void;
  offHat: () => void;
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
  private highlightGraphics: Phaser.GameObjects.Graphics | null = null;
  private arsonGraphics: Phaser.GameObjects.Graphics | null = null;
  private rallyGraphics: Phaser.GameObjects.Graphics | null = null;
  private rallyLabelText: Phaser.GameObjects.Text | null = null;
  private cctvLedGraphics: Phaser.GameObjects.Graphics | null = null;
  private patrolContainer: Phaser.GameObjects.Container | null = null;
  private patrolBodyGroup: Phaser.GameObjects.Container | null = null;
  private patrolSweepGraphics: Phaser.GameObjects.Graphics | null = null;
  private patrolSirenRed: Phaser.GameObjects.Graphics | null = null;
  private patrolSirenBlue: Phaser.GameObjects.Graphics | null = null;
  private blackoutMaskCitizen: Phaser.GameObjects.Image | null = null;
  private blackoutMaskSleeper: Phaser.GameObjects.Image | null = null;
  private blackoutFill: Phaser.GameObjects.Graphics | null = null;
  private lastNearbyId: string | null = null;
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
    this.lastNearbyId = null;

    this.drawZonesAndFloors();
    this.drawLandmarks();
    this.drawWalls();

    this.highlightGraphics = this.add.graphics();
    this.highlightGraphics.setDepth(-0.5);

    this.arsonGraphics = this.add.graphics();
    this.arsonGraphics.setDepth(1800);

    this.rallyGraphics = this.add.graphics();
    this.rallyGraphics.setDepth(-0.6);

    this.rallyLabelText = this.add
      .text(0, 0, '📣 CIVIC RALLY ACTIVE — CHADA BLOCKED', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#064e3b',
        backgroundColor: '#6ee7b7',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(-0.55)
      .setVisible(false);

    this.cctvLedGraphics = this.add.graphics();
    this.cctvLedGraphics.setDepth(50);

    this.setupPatrolJeep();
    this.setupBlackoutOverlay();

    this.cameras.main.setBounds(0, 0, MAP_BOUNDS.WIDTH, MAP_BOUNDS.HEIGHT);
    this.cameras.main.centerOn(MAP_BOUNDS.WIDTH / 2, MAP_BOUNDS.HEIGHT / 2);

    this.setupKeyboard();
    this.bindRoomState();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleTeardown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleTeardown, this);
  }

  private drawZonesAndFloors(): void {
    const g = this.add.graphics();
    g.setDepth(-5);

    // Outer base behind perimeter walls
    g.fillStyle(0x090d16, 1);
    g.fillRect(0, 0, MAP_BOUNDS.WIDTH, MAP_BOUNDS.HEIGHT);

    // Paved neutral doorway thresholds underneath divider openings
    g.fillStyle(0xd6cfc2, 1);
    const doorwayThresholds = [
      { x: 786, y: 300, w: 28, h: 160 },
      { x: 1586, y: 300, w: 28, h: 160 },
      { x: 786, y: 1040, w: 28, h: 160 },
      { x: 1586, y: 1040, w: 28, h: 160 },
      { x: 326, y: 736, w: 160, h: 28 },
      { x: 1110, y: 736, w: 180, h: 28 },
      { x: 1914, y: 736, w: 160, h: 28 },
    ];
    for (const dt of doorwayThresholds) {
      g.fillRect(dt.x, dt.y, dt.w, dt.h);
    }

    // Individual room floors with subtle grid lines
    const tileSize = 64;
    for (const zone of ZONE_RECTS) {
      const floorColor = Phaser.Display.Color.HexStringToColor(
        zone.floorColor,
      ).color;
      g.fillStyle(floorColor, 1);
      g.fillRect(zone.x, zone.y, zone.w, zone.h);

      g.lineStyle(2, 0x090d16, 0.08);
      for (let x = zone.x + tileSize; x < zone.x + zone.w; x += tileSize) {
        g.beginPath();
        g.moveTo(x, zone.y);
        g.lineTo(x, zone.y + zone.h);
        g.strokePath();
      }
      for (let y = zone.y + tileSize; y < zone.y + zone.h; y += tileSize) {
        g.beginPath();
        g.moveTo(zone.x, y);
        g.lineTo(zone.x + zone.w, y);
        g.strokePath();
      }

      // Room floor English + Bangla decal
      const cx = zone.x + zone.w / 2;
      const cy = zone.y + (zone.id === 'shahbagh' ? 88 : zone.h - 92);

      this.add
        .text(cx, cy - 16, zone.label.toUpperCase(), {
          fontFamily: 'Fredoka, Nunito, sans-serif',
          fontSize: '20px',
          fontStyle: 'bold',
          color: '#090d16',
          align: 'center',
        })
        .setOrigin(0.5)
        .setAlpha(0.32)
        .setDepth(-4);

      this.add
        .text(cx, cy + 12, zone.banglaLabel, {
          fontFamily: '"Hind Siliguri", Fredoka, sans-serif',
          fontSize: '22px',
          fontStyle: 'bold',
          color: '#090d16',
          align: 'center',
        })
        .setOrigin(0.5)
        .setAlpha(0.35)
        .setDepth(-4);
    }
  }

  private drawWalls(): void {
    const shadowG = this.add.graphics();
    shadowG.setDepth(-3);

    const wallG = this.add.graphics();
    wallG.setDepth(-2);

    const faceHeight = 14;

    for (const wall of WALL_RECTS) {
      // Dark floor drop shadow
      shadowG.fillStyle(0x090d16, 0.25);
      shadowG.fillRect(wall.x + 6, wall.y + 10, wall.w, wall.h);

      // 2.5D vertical face (#334155)
      wallG.fillStyle(0x334155, 1);
      wallG.fillRect(wall.x, wall.y, wall.w, wall.h);

      // Top cap (#94a3b8)
      const capH = Math.max(4, wall.h - faceHeight);
      wallG.fillStyle(0x94a3b8, 1);
      wallG.fillRect(wall.x, wall.y, wall.w, capH);

      // Thick 3px #090d16 comic outline
      wallG.lineStyle(3, 0x090d16, 1);
      wallG.strokeRect(wall.x, wall.y, wall.w, wall.h);
      wallG.beginPath();
      wallG.moveTo(wall.x, wall.y + capH);
      wallG.lineTo(wall.x + wall.w, wall.y + capH);
      wallG.strokePath();
    }
  }

  private drawLandmarks(): void {
    const g = this.add.graphics();
    g.setDepth(-1);

    // 1. Ward Office: TCB Family Card Desk (300, 260)
    g.fillStyle(0x090d16, 0.22);
    g.fillRoundedRect(206, 214, 200, 102, 16);
    g.fillStyle(0x16a34a, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(200, 204, 200, 102, 14);
    g.strokeRoundedRect(200, 204, 200, 102, 14);
    g.fillStyle(0x854d0e, 1);
    g.fillRoundedRect(212, 216, 176, 56, 8);
    g.strokeRoundedRect(212, 216, 176, 56, 8);
    // Card stack & monitor
    g.fillStyle(0xfef08a, 1);
    g.fillRoundedRect(236, 230, 56, 28, 4);
    g.strokeRoundedRect(236, 230, 56, 28, 4);
    g.fillStyle(0x1e293b, 1);
    g.fillRoundedRect(320, 224, 48, 36, 4);
    g.strokeRoundedRect(320, 224, 48, 36, 4);
    this.addLabel(300, 184, 'TCB FAMILY CARD DESK', '#14532d');

    // 2. Secretariat: Round wooden Gol-Table + red emergency bell (1200, 360)
    g.fillStyle(0x090d16, 0.22);
    g.fillCircle(1206, 368, 92);
    // Chairs around table
    for (let i = 0; i < 6; i += 1) {
      const ang = (i * Math.PI) / 3;
      const cx = 1200 + Math.cos(ang) * 116;
      const cy = 360 + Math.sin(ang) * 116;
      g.fillStyle(0x475569, 1);
      g.lineStyle(3, 0x090d16, 1);
      g.fillCircle(cx, cy, 18);
      g.strokeCircle(cx, cy, 18);
    }
    g.fillStyle(0x92400e, 1);
    g.lineStyle(4, 0x090d16, 1);
    g.fillCircle(1200, 360, 88);
    g.strokeCircle(1200, 360, 88);
    g.fillStyle(0xb45309, 1);
    g.fillCircle(1200, 360, 68);
    // Emergency red bell
    g.fillStyle(0xe2e8f0, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(1176, 336, 48, 48, 8);
    g.strokeRoundedRect(1176, 336, 48, 48, 8);
    g.fillStyle(0xef4444, 1);
    g.fillCircle(1200, 360, 16);
    g.strokeCircle(1200, 360, 16);
    this.addLabel(1200, 224, 'GOL-TABLE BOITHOK', '#78350f');

    // 3. Shahbagh: Central Roundabout + Crosswalks (1200, 1119)
    const sx = 1200;
    const sy = 1119;
    // Zebra crosswalk stripes (4 directions)
    g.fillStyle(0xffffff, 0.85);
    g.lineStyle(2, 0x090d16, 0.25);
    for (let i = -2; i <= 2; i += 1) {
      g.fillRect(sx + i * 24 - 8, sy - 210, 16, 48);
      g.fillRect(sx + i * 24 - 8, sy + 162, 16, 48);
      g.fillRect(sx - 210, sy + i * 24 - 8, 48, 16);
      g.fillRect(sx + 162, sy + i * 24 - 8, 48, 16);
    }
    g.fillStyle(0x64748b, 0.35);
    g.lineStyle(5, 0x090d16, 0.7);
    g.fillCircle(sx, sy, 150);
    g.strokeCircle(sx, sy, 150);
    g.fillStyle(0xfef3c7, 0.9);
    g.lineStyle(4, 0x090d16, 0.8);
    g.fillCircle(sx, sy, 102);
    g.strokeCircle(sx, sy, 102);
    g.fillStyle(0x22c55e, 0.75);
    g.fillCircle(sx, sy, 58);
    g.strokeCircle(sx, sy, 58);
    this.addLabel(sx, sy, 'SHAHBAGH', '#090d16');

    // 4. Karwan Bazar: Produce crates + Red 6-cylinder LPG cage + Yellow DESCO box
    // Produce crates
    const crateColors = [0xf97316, 0x22c55e, 0xef4444, 0xeab308];
    crateColors.forEach((col, i) => {
      const cx = 1690 + (i % 2) * 56;
      const cy = 480 + Math.floor(i / 2) * 52;
      g.fillStyle(col, 1);
      g.lineStyle(3, 0x090d16, 1);
      g.fillRoundedRect(cx, cy, 46, 40, 6);
      g.strokeRoundedRect(cx, cy, 46, 40, 6);
    });
    // LPG cage (1840, 260)
    g.fillStyle(0x475569, 0.35);
    g.lineStyle(4, 0x090d16, 1);
    g.fillRoundedRect(1756, 200, 168, 120, 10);
    g.strokeRoundedRect(1756, 200, 168, 120, 10);
    for (let i = 0; i < 6; i += 1) {
      const lx = 1790 + (i % 3) * 50;
      const ly = 232 + Math.floor(i / 3) * 52;
      g.fillStyle(0xef4444, 1);
      g.lineStyle(3, 0x090d16, 1);
      g.fillCircle(lx, ly, 18);
      g.strokeCircle(lx, ly, 18);
      g.fillStyle(0xfca5a5, 0.8);
      g.fillCircle(lx - 4, ly - 5, 5);
    }
    this.addLabel(1840, 182, 'LPG CAGE (6x)', '#991b1b');

    // DESCO Meter Box (2180, 180)
    g.fillStyle(0x090d16, 0.25);
    g.fillRoundedRect(2142, 134, 84, 100, 10);
    g.fillStyle(0xfacc15, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(2136, 126, 84, 100, 10);
    g.strokeRoundedRect(2136, 126, 84, 100, 10);
    g.fillStyle(0x0f172a, 1);
    g.fillRoundedRect(2150, 144, 56, 28, 4);
    g.fillStyle(0x22c55e, 1);
    g.fillRect(2156, 150, 44, 16);
    this.addLabel(2178, 108, 'DESCO METER', '#854d0e');

    // 5. Bus Stand: Green BRTC Bus + Petrol Pump + Chada Booth (1860, 1260)
    // BRTC Bus
    g.fillStyle(0x090d16, 0.25);
    g.fillRoundedRect(1748, 920, 300, 114, 18);
    g.fillStyle(0x16a34a, 1);
    g.lineStyle(4, 0x090d16, 1);
    g.fillRoundedRect(1740, 910, 300, 114, 18);
    g.strokeRoundedRect(1740, 910, 300, 114, 18);
    // Bus roof banner & windows
    g.fillStyle(0xef4444, 1);
    g.fillRoundedRect(1772, 922, 236, 28, 6);
    g.strokeRoundedRect(1772, 922, 236, 28, 6);
    g.fillStyle(0xbae6fd, 1);
    for (let i = 0; i < 4; i += 1) {
      g.fillRoundedRect(1762 + i * 64, 962, 52, 40, 6);
      g.strokeRoundedRect(1762 + i * 64, 962, 52, 40, 6);
    }
    this.add
      .text(1890, 936, 'MIRPUR 10 - MOTIJHEEL', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(-0.8);

    // Petrol pump
    g.fillStyle(0xef4444, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(2120, 1160, 66, 92, 8);
    g.strokeRoundedRect(2120, 1160, 66, 92, 8);
    g.fillStyle(0xf8fafc, 1);
    g.fillRoundedRect(2130, 1172, 46, 26, 4);
    this.addLabel(2153, 1142, 'PUMP', '#991b1b');

    // Chada booth (1860, 1260)
    g.fillStyle(0xf59e0b, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(1796, 1212, 128, 96, 12);
    g.strokeRoundedRect(1796, 1212, 128, 96, 12);
    g.fillStyle(0xfef3c7, 1);
    g.fillRoundedRect(1810, 1226, 100, 44, 6);
    g.strokeRoundedRect(1810, 1226, 100, 44, 6);
    this.addLabel(1860, 1192, 'CHADA BOOTH', '#78350f');

    // 6. Local Thana: Iron Cell Bars + CCTV Desk (260, 1240)
    // Custody cell floor + iron bars
    g.fillStyle(0x94a3b8, 0.55);
    g.lineStyle(4, 0x090d16, 1);
    g.fillRect(460, 820, 260, 180);
    g.strokeRect(460, 820, 260, 180);
    g.lineStyle(5, 0x0f172a, 1);
    for (let bx = 492; bx < 720; bx += 32) {
      g.beginPath();
      g.moveTo(bx, 820);
      g.lineTo(bx, 1000);
      g.strokePath();
    }
    this.addLabel(590, 804, 'CUSTODY CELL', '#1e293b');

    // CCTV Desk (260, 1240)
    g.fillStyle(0x334155, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(174, 1192, 172, 96, 12);
    g.strokeRoundedRect(174, 1192, 172, 96, 12);
    for (let i = 0; i < 3; i += 1) {
      g.fillStyle(0x090d16, 1);
      g.fillRoundedRect(188 + i * 50, 1206, 42, 34, 4);
      g.fillStyle(0x22c55e, 0.85);
      g.fillRect(192 + i * 50, 1210, 34, 26);
    }
    this.addLabel(260, 1172, 'THANA CCTV', '#1e3a8a');

    // 7. Three Storm Vents
    const vents = INTERACTABLES.filter((i) => i.kind === 'vent');
    for (const vent of vents) {
      g.fillStyle(0x334155, 1);
      g.lineStyle(4, 0x090d16, 1);
      g.fillCircle(vent.x, vent.y, 34);
      g.strokeCircle(vent.x, vent.y, 34);
      g.fillStyle(0x0f172a, 1);
      g.fillCircle(vent.x, vent.y, 24);
      g.lineStyle(3, 0x64748b, 1);
      for (let syOff = -12; syOff <= 12; syOff += 8) {
        g.beginPath();
        g.moveTo(vent.x - 16, vent.y + syOff);
        g.lineTo(vent.x + 16, vent.y + syOff);
        g.strokePath();
      }
      this.addLabel(vent.x, vent.y + 46, 'STORM VENT', '#334155');
    }

    // 8. Wall-mounted CCTV Cameras (ward_office, secretariat, bus_stand)
    const wallCameras = [
      { x: 742, y: 58 },
      { x: 1542, y: 58 },
      { x: 2330, y: 796 },
    ];
    for (const cam of wallCameras) {
      g.fillStyle(0x1e293b, 1);
      g.lineStyle(3, 0x090d16, 1);
      g.fillRoundedRect(cam.x - 16, cam.y - 11, 32, 22, 5);
      g.strokeRoundedRect(cam.x - 16, cam.y - 11, 32, 22, 5);
      g.fillStyle(0x0f172a, 1);
      g.fillCircle(cam.x - 5, cam.y, 6);
      g.lineStyle(2, 0x94a3b8, 1);
      g.strokeCircle(cam.x - 5, cam.y, 6);
    }
  }

  private addLabel(x: number, y: number, text: string, color: string): void {
    this.add
      .text(x, y, text, {
        fontFamily: 'Space Mono, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color,
      })
      .setOrigin(0.5)
      .setDepth(-0.8);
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
      resetVirtualMoveInput();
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

    // Flip-able body group (backpack + bean body + visor + cosmetic hat)
    const bodyGroup = this.add.container(0, 0);

    const body = this.add.graphics();
    const redrawBody = (hex: string) => {
      const cInt = Phaser.Display.Color.HexStringToColor(hex || '#3b82f6').color;
      body.clear();
      body.fillStyle(cInt, 1);
      body.lineStyle(3, 0x090d16, 1);
      body.fillRoundedRect(-26, -12, 12, 26, 6);
      body.strokeRoundedRect(-26, -12, 12, 26, 6);

      body.fillStyle(cInt, 1);
      body.lineStyle(3, 0x090d16, 1);
      body.fillRoundedRect(-18, -28, 36, 48, 18);
      body.strokeRoundedRect(-18, -28, 36, 48, 18);

      body.fillStyle(cInt, 1);
      body.fillRoundedRect(-15, 14, 12, 10, 5);
      body.strokeRoundedRect(-15, 14, 12, 10, 5);
      body.fillRoundedRect(3, 14, 12, 10, 5);
      body.strokeRoundedRect(3, 14, 12, 10, 5);
    };
    redrawBody(player.color || '#3b82f6');
    void colorInt;

    const visor = this.add.graphics();
    visor.fillStyle(0x7dd3fc, 1);
    visor.lineStyle(3, 0x090d16, 1);
    visor.fillRoundedRect(-1, -18, 22, 14, 7);
    visor.strokeRoundedRect(-1, -18, 22, 14, 7);
    visor.fillStyle(0xe0f2fe, 0.9);
    visor.fillRoundedRect(5, -15, 10, 4, 2);

    const hatGraphics = this.add.graphics();
    drawHatGraphics(hatGraphics, (player.hat || 'none') as HatId);

    bodyGroup.add([body, visor, hatGraphics]);
    bodyGroup.setScale(player.facingLeft ? -1 : 1, 1);
    container.add(bodyGroup);

    // Floating cyan OSD Ghost halo (shown only when detained)
    const ghostHalo = this.add.graphics();
    ghostHalo.lineStyle(4, 0x22d3ee, 0.95);
    ghostHalo.strokeEllipse(0, -34, 34, 11);
    ghostHalo.setVisible(false);
    container.add(ghostHalo);

    // Pulsing amber/black Curfew Hold ring around feet (shown while curfew frozen)
    const curfewRing = this.add.graphics();
    curfewRing.setVisible(false);
    container.add(curfewRing);

    const isMe = sessionId === mySessionId;
    const nameText = this.add
      .text(0, -48, this.formatNameplate(player.name, player.isHost), {
        fontFamily: 'Fredoka, Nunito, sans-serif',
        fontSize: isMe ? '15px' : '14px',
        fontStyle: 'bold',
        color: isMe ? '#fde68a' : '#f8fafc',
        stroke: '#090d16',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    container.add(nameText);

    const curfewText = this.add
      .text(0, -70, '🚔 CURFEW HOLD', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#090d16',
        backgroundColor: '#f59e0b',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(false);
    container.add(curfewText);

    const reconnectText = this.add
      .text(0, -90, 'RECONNECTING...', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fbbf24',
        backgroundColor: '#090d16',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setVisible(Boolean(player.isDisconnected));
    container.add(reconnectText);

    container.setDepth(player.y);

    const room = useGameStore.getState().room;
    let offHost = () => {};
    let offColor = () => {};
    let offHat = () => {};
    if (room) {
      const callbacks = Callbacks.get(room);
      offHost = callbacks.listen(player, 'isHost', (isHost: boolean) => {
        nameText.setText(this.formatNameplate(player.name, isHost));
      });
      offColor = callbacks.listen(player, 'color', (nextColor: string) => {
        redrawBody(nextColor);
      });
      offHat = callbacks.listen(player, 'hat', (nextHat: HatId) => {
        drawHatGraphics(hatGraphics, nextHat || 'none');
      });
    }

    this.avatars.set(sessionId, {
      container,
      bodyGroup,
      bodyGraphics: body,
      hatGraphics,
      ghostHalo,
      curfewRing,
      curfewText,
      nameText,
      reconnectText,
      player,
      offHost,
      offColor,
      offHat,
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
      avatar.offColor();
      avatar.offHat();
    } catch {
      // Ignore decoder unsubscribe errors on teardown.
    }
    avatar.container.destroy(true);
    this.avatars.delete(sessionId);
  }

  private sendMoveInput(dx: number, dy: number): void {
    const isZero = dx === 0 && dy === 0;
    if (isZero) {
      if (this.lastSentDx === 0 && this.lastSentDy === 0) {
        return;
      }
    } else if (
      Math.abs(dx - this.lastSentDx) < JOYSTICK_CONFIG.SEND_EPSILON &&
      Math.abs(dy - this.lastSentDy) < JOYSTICK_CONFIG.SEND_EPSILON
    ) {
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

  private updateProximityHighlight(time: number): void {
    if (!this.highlightGraphics) {
      return;
    }
    this.highlightGraphics.clear();

    const store = useGameStore.getState();
    const mySid = store.mySessionId;
    const myAvatar = mySid ? this.avatars.get(mySid) : undefined;
    if (!myAvatar) {
      if (this.lastNearbyId !== null) {
        this.lastNearbyId = null;
        store.setNearbyInteractable(null);
      }
      return;
    }

    const px = myAvatar.player.x;
    const py = myAvatar.player.y;
    let closest: InteractableDef | null = null;
    let closestDistSq = Infinity;

    for (const item of INTERACTABLES) {
      // OSD Ghosts only highlight unfinished task stations (if Coalition)
      if (
        store.isDetained &&
        (!store.myRole || !isCoalitionRole(store.myRole) || item.kind !== 'task')
      ) {
        continue;
      }
      const dx = px - item.x;
      const dy = py - item.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= item.radius * item.radius && distSq < closestDistSq) {
        closest = item;
        closestDistSq = distSq;
      }
    }

    const nextId = closest?.id ?? null;
    if (nextId !== this.lastNearbyId) {
      this.lastNearbyId = nextId;
      store.setNearbyInteractable(closest);
    }

    if (closest) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 0.008);
      const ringRadius = 46 + pulse * 10;
      this.highlightGraphics.lineStyle(5, 0xfacc15, 0.7 + pulse * 0.3);
      this.highlightGraphics.strokeCircle(closest.x, closest.y, ringRadius);
      this.highlightGraphics.lineStyle(2, 0x090d16, 0.55);
      this.highlightGraphics.strokeCircle(closest.x, closest.y, ringRadius + 3);
    }
  }

  private createBlackoutTexture(key: string, clearRadius: number): void {
    if (this.textures.exists(key)) {
      return;
    }
    const size = 1024;
    const half = size / 2;
    const canvasTex = this.textures.createCanvas(key, size, size);
    if (!canvasTex) {
      return;
    }
    const ctx = canvasTex.context;
    ctx.clearRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(
      half,
      half,
      clearRadius * 0.65,
      half,
      half,
      clearRadius * 1.15,
    );
    grad.addColorStop(0, 'rgba(9, 13, 22, 0)');
    grad.addColorStop(0.55, 'rgba(9, 13, 22, 0.55)');
    grad.addColorStop(1, 'rgba(9, 13, 22, 0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    canvasTex.refresh();
  }

  private setupPatrolJeep(): void {
    const container = this.add.container(1200, 1120);
    container.setDepth(1120);
    container.setVisible(false);

    const sweep = this.add.graphics();
    container.add(sweep);

    const bodyGroup = this.add.container(0, 0);

    // Shadow
    const shadow = this.add.graphics();
    shadow.fillStyle(0x090d16, 0.35);
    shadow.fillEllipse(0, 28, 128, 28);
    bodyGroup.add(shadow);

    // Olive-green armored jeep body
    const jeep = this.add.graphics();
    jeep.fillStyle(0x3f6212, 1);
    jeep.lineStyle(3.5, 0x090d16, 1);
    jeep.fillRoundedRect(-54, -22, 108, 44, 12);
    jeep.strokeRoundedRect(-54, -22, 108, 44, 12);

    // Rear spare wheel
    jeep.fillStyle(0x1e293b, 1);
    jeep.fillRoundedRect(-62, -10, 10, 20, 4);
    jeep.strokeRoundedRect(-62, -10, 10, 20, 4);

    // Lower dark trim
    jeep.fillStyle(0x365314, 1);
    jeep.fillRect(-50, 6, 100, 12);

    // Windshield & side window
    jeep.fillStyle(0x0f172a, 1);
    jeep.fillRoundedRect(12, -15, 28, 18, 5);
    jeep.strokeRoundedRect(12, -15, 28, 18, 5);
    jeep.fillStyle(0x334155, 1);
    jeep.fillRoundedRect(-36, -15, 42, 18, 5);
    jeep.strokeRoundedRect(-36, -15, 42, 18, 5);

    // Headlight
    jeep.fillStyle(0xfef08a, 1);
    jeep.fillRoundedRect(49, 2, 7, 10, 2);

    // Wheels
    jeep.fillStyle(0x0f172a, 1);
    jeep.fillCircle(-32, 22, 11);
    jeep.strokeCircle(-32, 22, 11);
    jeep.fillCircle(32, 22, 11);
    jeep.strokeCircle(32, 22, 11);
    jeep.fillStyle(0x94a3b8, 1);
    jeep.fillCircle(-32, 22, 4);
    jeep.fillCircle(32, 22, 4);
    bodyGroup.add(jeep);

    // Alternating roof siren lights
    const sirenRed = this.add.graphics();
    sirenRed.fillStyle(0xef4444, 1);
    sirenRed.lineStyle(2, 0x090d16, 1);
    sirenRed.fillRoundedRect(-12, -31, 13, 9, 3);
    sirenRed.strokeRoundedRect(-12, -31, 13, 9, 3);
    bodyGroup.add(sirenRed);

    const sirenBlue = this.add.graphics();
    sirenBlue.fillStyle(0x3b82f6, 1);
    sirenBlue.lineStyle(2, 0x090d16, 1);
    sirenBlue.fillRoundedRect(1, -31, 13, 9, 3);
    sirenBlue.strokeRoundedRect(1, -31, 13, 9, 3);
    bodyGroup.add(sirenBlue);

    container.add(bodyGroup);

    const badge = this.add
      .text(0, -45, 'ARMY PATROL', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: '#090d16',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5);
    container.add(badge);

    this.patrolContainer = container;
    this.patrolBodyGroup = bodyGroup;
    this.patrolSweepGraphics = sweep;
    this.patrolSirenRed = sirenRed;
    this.patrolSirenBlue = sirenBlue;
  }

  private setupBlackoutOverlay(): void {
    this.createBlackoutTexture('blackout_220', 220);
    this.createBlackoutTexture('blackout_340', 340);

    this.blackoutFill = this.add.graphics();
    this.blackoutFill.setScrollFactor(0);
    this.blackoutFill.setDepth(5000);
    this.blackoutFill.setVisible(false);

    this.blackoutMaskCitizen = this.add
      .image(0, 0, 'blackout_220')
      .setScrollFactor(0)
      .setDepth(5001)
      .setVisible(false);

    this.blackoutMaskSleeper = this.add
      .image(0, 0, 'blackout_340')
      .setScrollFactor(0)
      .setDepth(5001)
      .setVisible(false);
  }

  private updateSabotageVisuals(time: number): void {
    const { activeSabotage, rallyZoneId, myRole, mySessionId } = useGameStore.getState();

    // Student Coordinator Civic Rally floor zone border & banner
    if (this.rallyGraphics && this.rallyLabelText) {
      this.rallyGraphics.clear();
      if (rallyZoneId !== '') {
        const z = getZoneMeta(rallyZoneId);
        const pulse = 0.55 + 0.45 * Math.sin(time * 0.009);
        this.rallyGraphics.fillStyle(0x10b981, 0.08 + pulse * 0.06);
        this.rallyGraphics.fillRect(z.x + 8, z.y + 8, z.w - 16, z.h - 16);
        this.rallyGraphics.lineStyle(8, 0x10b981, 0.6 + pulse * 0.4);
        this.rallyGraphics.strokeRect(z.x + 12, z.y + 12, z.w - 24, z.h - 24);
        this.rallyLabelText.setPosition(z.x + z.w / 2, z.y + 52);
        this.rallyLabelText.setVisible(true);
      } else {
        this.rallyLabelText.setVisible(false);
      }
    }

    // Bus Arson pulsing cartoon flames
    if (this.arsonGraphics) {
      this.arsonGraphics.clear();
      if (activeSabotage === 'bus_arson') {
        const flicker = Math.sin(time * 0.015) * 10;
        const flicker2 = Math.cos(time * 0.021) * 8;
        const flames = [
          { x: 1800, y: 940, r: 42 + flicker },
          { x: 1890, y: 928, r: 54 + flicker2 },
          { x: 1980, y: 944, r: 40 + flicker },
        ];
        for (const f of flames) {
          this.arsonGraphics.fillStyle(0xef4444, 0.88);
          this.arsonGraphics.fillCircle(f.x, f.y, f.r);
          this.arsonGraphics.fillStyle(0xf97316, 0.9);
          this.arsonGraphics.fillCircle(f.x, f.y - 6, f.r * 0.68);
          this.arsonGraphics.fillStyle(0xfef08a, 0.95);
          this.arsonGraphics.fillCircle(f.x, f.y - 10, f.r * 0.36);
        }
        // Pulsing red defuse beacon around bus_chada_booth (1860, 1260)
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.012);
        this.arsonGraphics.lineStyle(6, 0xef4444, 0.6 + pulse * 0.4);
        this.arsonGraphics.strokeCircle(1860, 1260, 56 + pulse * 18);
      }
    }

    // DESCO Blackout radial darkness cutout centered on local player
    const showBlackout = activeSabotage === 'desco_blackout';
    const useSleeperMask = myRole === 'sleeper';
    const activeImg = useSleeperMask
      ? this.blackoutMaskSleeper
      : this.blackoutMaskCitizen;
    const inactiveImg = useSleeperMask
      ? this.blackoutMaskCitizen
      : this.blackoutMaskSleeper;

    if (inactiveImg) inactiveImg.setVisible(false);
    if (!showBlackout || !activeImg || !this.blackoutFill) {
      activeImg?.setVisible(false);
      this.blackoutFill?.setVisible(false);
      return;
    }

    const myAvatar = mySessionId ? this.avatars.get(mySessionId) : undefined;
    const cam = this.cameras.main;
    const screenX = myAvatar ? myAvatar.container.x - cam.scrollX : cam.width / 2;
    const screenY = myAvatar ? myAvatar.container.y - cam.scrollY : cam.height / 2;

    activeImg.setPosition(screenX, screenY);
    activeImg.setVisible(true);

    // Fill outer area beyond the 1024x1024 radial sprite with solid darkness
    const half = 512;
    const left = screenX - half;
    const right = screenX + half;
    const top = screenY - half;
    const bottom = screenY + half;
    const vw = cam.width;
    const vh = cam.height;

    this.blackoutFill.clear();
    this.blackoutFill.fillStyle(0x090d16, 0.96);
    if (top > 0) this.blackoutFill.fillRect(0, 0, vw, top);
    if (bottom < vh) this.blackoutFill.fillRect(0, bottom, vw, vh - bottom);
    if (left > 0) this.blackoutFill.fillRect(0, Math.max(0, top), left, Math.min(vh, bottom) - Math.max(0, top));
    if (right < vw) this.blackoutFill.fillRect(right, Math.max(0, top), vw - right, Math.min(vh, bottom) - Math.max(0, top));
    this.blackoutFill.setVisible(true);
  }

  override update(time: number, delta: number): void {
    if (this.isShuttingDown) {
      return;
    }

    const {
      isMapOpen,
      isCctvOpen,
      cctvViewerCount,
      activeModal,
      phase,
      isDetained: localIsDetained,
      curfewFrozenUntil,
    } = useGameStore.getState();
    const nowMs = Date.now();
    const canMove =
      !isMapOpen &&
      !isCctvOpen &&
      activeModal === null &&
      curfewFrozenUntil <= nowMs &&
      (phase === 'lobby' || phase === 'street');

    if (this.cctvLedGraphics) {
      this.cctvLedGraphics.clear();
      const watching = cctvViewerCount > 0;
      const blinkOn = watching && Math.floor(time / 350) % 2 === 0;
      const ledCoords = [
        { x: 752, y: 58 },
        { x: 1552, y: 58 },
        { x: 2340, y: 796 },
      ];
      for (const pt of ledCoords) {
        if (blinkOn) {
          this.cctvLedGraphics.fillStyle(0xef4444, 0.35);
          this.cctvLedGraphics.fillCircle(pt.x, pt.y, 11);
          this.cctvLedGraphics.fillStyle(0xef4444, 1);
          this.cctvLedGraphics.fillCircle(pt.x, pt.y, 4.5);
        } else {
          this.cctvLedGraphics.fillStyle(watching ? 0x7f1d1d : 0x334155, 1);
          this.cctvLedGraphics.fillCircle(pt.x, pt.y, 3.5);
        }
      }
    }

    if (canMove) {
      let ix = 0;
      let iy = 0;
      if (this.keys) {
        if (this.keys.left.isDown || this.keys.a.isDown) ix -= 1;
        if (this.keys.right.isDown || this.keys.d.isDown) ix += 1;
        if (this.keys.up.isDown || this.keys.w.isDown) iy -= 1;
        if (this.keys.down.isDown || this.keys.s.isDown) iy += 1;
      }

      if (ix !== 0 || iy !== 0) {
        this.moveVector.set(ix, iy).normalize();
        this.sendMoveInput(this.moveVector.x, this.moveVector.y);
      } else {
        const joy = getVirtualMoveInput();
        this.sendMoveInput(joy.dx, joy.dy);
      }
    } else {
      this.sendMoveInput(0, 0);
    }

    const dtSec = Math.min(0.1, delta / 1000);
    const alpha = Math.min(1, 1 - Math.exp(-15 * dtSec));
    const haloBob = Math.sin(time * 0.006) * 3;

    this.avatars.forEach((avatar) => {
      const dx = avatar.player.x - avatar.container.x;
      const dy = avatar.player.y - avatar.container.y;
      if (dx * dx + dy * dy > 300 * 300) {
        avatar.container.x = avatar.player.x;
        avatar.container.y = avatar.player.y;
      } else {
        avatar.container.x = Phaser.Math.Linear(
          avatar.container.x,
          avatar.player.x,
          alpha,
        );
        avatar.container.y = Phaser.Math.Linear(
          avatar.container.y,
          avatar.player.y,
          alpha,
        );
      }
      avatar.container.setDepth(avatar.container.y);
      avatar.bodyGroup.setScale(avatar.player.facingLeft ? -1 : 1, 1);

      const disconnected = Boolean(avatar.player.isDisconnected);
      const isFrozen =
        typeof avatar.player.curfewFrozenUntil === 'number' &&
        avatar.player.curfewFrozenUntil > nowMs;
      avatar.reconnectText.setVisible(disconnected);
      avatar.curfewText.setVisible(isFrozen);

      if (isFrozen) {
        const ringPulse = 0.5 + 0.5 * Math.sin(time * 0.014);
        avatar.curfewRing.clear();
        avatar.curfewRing.lineStyle(5, 0xf59e0b, 0.7 + ringPulse * 0.3);
        avatar.curfewRing.strokeEllipse(0, 20, 58 + ringPulse * 10, 24 + ringPulse * 4);
        avatar.curfewRing.lineStyle(2.5, 0x090d16, 0.9);
        avatar.curfewRing.strokeEllipse(0, 20, 62 + ringPulse * 10, 26 + ringPulse * 4);
        avatar.curfewRing.setVisible(true);
      } else {
        avatar.curfewRing.setVisible(false);
      }

      if (avatar.player.isDetained) {
        avatar.container.setVisible(localIsDetained);
        avatar.container.setAlpha(disconnected ? 0.35 : 0.45);
        avatar.ghostHalo.setVisible(true);
        avatar.ghostHalo.setY(haloBob);
      } else {
        avatar.container.setVisible(true);
        avatar.container.setAlpha(disconnected ? 0.6 : 1);
        avatar.ghostHalo.setVisible(false);
      }
    });

    // Update AI Army Patrol Jeep interpolation & pulsing sweep radius
    const roomState = useGameStore.getState().room?.state;
    if (this.patrolContainer && this.patrolBodyGroup && this.patrolSweepGraphics) {
      const patrolActive = Boolean(roomState?.patrolActive) && phase === 'street';
      this.patrolContainer.setVisible(patrolActive);
      if (patrolActive && roomState) {
        const tx = roomState.patrolX;
        const ty = roomState.patrolY;
        const dxp = tx - this.patrolContainer.x;
        const dyp = ty - this.patrolContainer.y;
        if (dxp * dxp + dyp * dyp > 300 * 300) {
          this.patrolContainer.setPosition(tx, ty);
        } else {
          this.patrolContainer.setPosition(
            Phaser.Math.Linear(this.patrolContainer.x, tx, alpha),
            Phaser.Math.Linear(this.patrolContainer.y, ty, alpha),
          );
        }
        this.patrolContainer.setDepth(this.patrolContainer.y + 8);
        this.patrolBodyGroup.setScale(roomState.patrolFacingLeft ? -1 : 1, 1);

        const pPulse = 0.5 + 0.5 * Math.sin(time * 0.008);
        this.patrolSweepGraphics.clear();
        this.patrolSweepGraphics.fillStyle(0xf59e0b, 0.09 + pPulse * 0.05);
        this.patrolSweepGraphics.fillCircle(0, 4, PATROL_CONFIG.SWEEP_RADIUS);
        this.patrolSweepGraphics.lineStyle(4, 0xef4444, 0.45 + pPulse * 0.35);
        this.patrolSweepGraphics.strokeCircle(0, 4, PATROL_CONFIG.SWEEP_RADIUS);

        const flashRed = Math.floor(time / 220) % 2 === 0;
        this.patrolSirenRed?.setAlpha(flashRed ? 1 : 0.35);
        this.patrolSirenBlue?.setAlpha(flashRed ? 0.35 : 1);
      }
    }

    if (canMove) {
      this.updateProximityHighlight(time);
    } else {
      this.highlightGraphics?.clear();
      if (this.lastNearbyId !== null) {
        this.lastNearbyId = null;
        useGameStore.getState().setNearbyInteractable(null);
      }
    }

    this.updateSabotageVisuals(time);
  }

  private handleTeardown(): void {
    if (this.isShuttingDown) {
      return;
    }
    this.isShuttingDown = true;

    resetVirtualMoveInput();
    this.sendMoveInput(0, 0);
    useGameStore.getState().setNearbyInteractable(null);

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
        avatar.offColor();
        avatar.offHat();
      } catch {
        // Ignore teardown errors.
      }
      avatar.container.destroy(true);
    });
    this.avatars.clear();
  }
}

export type { WardRoomState };
