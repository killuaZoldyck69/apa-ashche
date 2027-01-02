import { Callbacks } from '@colyseus/sdk';
import {
  BAZAAR_EVENTS,
  CLIENT_MESSAGES,
  CORE_OFFSET_X,
  CORE_OFFSET_Y,
  INTERACTABLES,
  JOYSTICK_CONFIG,
  KILL_CONFIG,
  MAP_BOUNDS,
  SABOTAGE_CONFIG,
  SABOTAGE_DEFINITIONS,
  SHAHBAGH_SPAWN,
  WALL_RECTS,
  ZONE_RECTS,
  findAssignedTaskAtInteractable,
  getInteractableById,
  getZoneMeta,
  isCoalitionRole,
  isGhost,
  isImpostorRole,
  type HatId,
  type InteractableDef,
  type MoveInputPayload,
} from '@apa-ashche/shared';
import Phaser from 'phaser';
import type {
  DeadBodyState,
  ObrodhSlipState,
  PlayerState,
  WardRoomState,
} from '../../../server/src/rooms/WardRoom.js';
import { useGameStore } from '../store/useGameStore';
import { playKillImpactSfx, playStep } from '../utils/soundboard';
import {
  attachDebugWallsOverlay,
  isDebugWallsEnabled,
} from './debugWallsOverlay';
import {
  drawMegaMapBackdrop,
  drawTypedConnectors,
  type BoomGateController,
  type BoundsRect,
} from './drawConnectorsAndBackdrop';
import { drawHatGraphics } from './drawHatGraphics';
import {
  createArmyPatrolVfx,
  type ArmyPatrolVfx,
} from './vfx/createArmyPatrolVfx';
import {
  createBusArsonFireVfx,
  type BusArsonFireVfx,
} from './vfx/createBusArsonFireVfx';
import { createRealisticVfxTextures } from './vfx/createRealisticVfxTextures';
import {
  createShahbaghWallMurals,
  type ShahbaghWallMuralController,
} from './vfx/createShahbaghWallMurals';
import { drawNewZoneProcedural } from './drawNewZonesProcedural';
import {
  createTransitAndToiletController,
  type TransitAndToiletController,
} from './drawTransitAndToilets';
import { getVirtualMoveInput, resetVirtualMoveInput } from './inputBridge';
import {
  createCantonmentAmbientController,
  type CantonmentAmbientController,
} from './zones/createCantonmentAmbient';
import {
  createDescoAmbienceController,
  type DescoAmbienceController,
} from './zones/createDescoAmbience';
import {
  createGulshanAmbientController,
  type GulshanAmbientController,
} from './zones/createGulshanAmbient';
import {
  createNightClubNpcsController,
  type NightClubNpcsController,
} from './zones/createNightClubNpcs';
import {
  createHatirjheelWaterController,
  type HatirjheelWaterController,
} from './zones/createHatirjheelWater';
import {
  createHighCourtAmbienceController,
  type HighCourtAmbienceController,
} from './zones/createHighCourtAmbience';
import {
  createHsiaAmbientController,
  type HsiaAmbientController,
} from './zones/createHsiaAmbient';
import {
  createKarwanTrainController,
  type KarwanTrainController,
} from './zones/createKarwanTrain';
import {
  createMilonGroundAmbienceController,
  type MilonGroundAmbienceController,
} from './zones/createMilonGroundAmbience';
import {
  createShahbaghMetroController,
  type ShahbaghMetroController,
} from './zones/createMetroTrain';
import {
  createParliamentFlagController,
  type ParliamentFlagController,
} from './zones/createParliamentFlag';
import {
  createRooppurAmbienceController,
  type RooppurAmbienceController,
} from './zones/createRooppurAmbience';
import {
  createSadarghatWaterController,
  type SadarghatWaterController,
} from './zones/createSadarghatWater';
import {
  createSanoarTongAmbienceController,
  type SanoarTongAmbienceController,
} from './zones/createSanoarTongAmbience';
import {
  createSanoarTongLivingController,
  type SanoarTongLivingController,
} from './zones/createSanoarTongLiving';
import {
  createThanaPrisonerController,
  type ThanaPrisonerController,
} from './zones/createThanaPrisoner';
import {
  createTongiBostiAmbienceController,
  type TongiBostiAmbienceController,
} from './zones/createTongiBostiAmbience';
import {
  createTongiBostiNpcsController,
  type TongiBostiNpcsController,
} from './zones/createTongiBostiNpcs';
import {
  createWasaAmbienceController,
  type WasaAmbienceController,
} from './zones/createWasaAmbience';
import { drawBusStandSignboards } from './zones/busStandSignboards';
import { drawCantonmentSignboards } from './zones/cantonmentSignboards';
import { drawDescoSignboards } from './zones/descoSignboards';
import { drawGulshanSignboards } from './zones/gulshanSignboards';
import { drawHatirjheelSignboards } from './zones/hatirjheelSignboards';
import { drawHighCourtSignboards } from './zones/highCourtSignboards';
import { drawHsiaSignboards } from './zones/hsiaSignboards';
import { drawKarwanBazarSignboards } from './zones/karwanBazarSignboards';
import { drawLocalThanaSignboards } from './zones/localThanaSignboards';
import { drawMilonGroundSignboards } from './zones/milonGroundSignboards';
import { drawRooppurSignboards } from './zones/rooppurSignboards';
import { drawSadarghatSignboards } from './zones/sadarghatSignboards';
import { drawSanoarTongSignboards } from './zones/sanoarTongSignboards';
import { drawTongiBostiSignboards } from './zones/tongiBostiSignboards';
import { drawSecretariatSignboards } from './zones/secretariatSignboards';
import { drawShahbaghSignboards } from './zones/shahbaghSignboards';
import { drawSmuctSignboards } from './zones/smuctSignboards';
import { drawWardOfficeSignboards } from './zones/wardOfficeSignboards';
import { drawWasaSignboards } from './zones/wasaSignboards';
import {
  ZONE_ART_CONFIG,
  ZONE_ART_LIST,
  hasLoadedZoneTexture,
} from './zones/zoneArtConfig';

interface AvatarVisual {
  container: Phaser.GameObjects.Container;
  bodyGroup: Phaser.GameObjects.Container;
  leftFoot: Phaser.GameObjects.Graphics;
  rightFoot: Phaser.GameObjects.Graphics;
  bodyGraphics: Phaser.GameObjects.Graphics;
  hatGraphics: Phaser.GameObjects.Graphics;
  ghostHalo: Phaser.GameObjects.Graphics;
  curfewRing: Phaser.GameObjects.Graphics;
  curfewText: Phaser.GameObjects.Text;
  nameText: Phaser.GameObjects.Text;
  reconnectText: Phaser.GameObjects.Text;
  player: PlayerState;
  walkPhase: number;
  idlePhase: number;
  dustTimerMs: number;
  footprintTimerMs: number;
  footprintSide: number;
  prevX: number;
  prevY: number;
  lastWalletTk: number;
  wasFrozen: boolean;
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
  private taskBeaconGraphics: Phaser.GameObjects.Graphics | null = null;
  private floodGraphics: Phaser.GameObjects.Graphics | null = null;
  private footprintGraphics: Phaser.GameObjects.Graphics | null = null;
  private obrodhGraphics: Phaser.GameObjects.Graphics | null = null;
  private slipGraphics: Phaser.GameObjects.Graphics | null = null;
  private bodyVisuals = new Map<
    string,
    {
      shadow: Phaser.GameObjects.Graphics;
      container: Phaser.GameObjects.Container;
      x: number;
      y: number;
      victimName: string;
      zoneId: DeadBodyState['zoneId'];
      bounds: BoundsRect;
    }
  >();
  private footprints: Array<{
    x: number;
    y: number;
    angle: number;
    bornAt: number;
    side: number;
  }> = [];
  private lastCommotionSeq = 0;
  private lastLocalKillFlashSeq = 0;
  private busArsonFireVfx: BusArsonFireVfx | null = null;
  private armyPatrolVfx: ArmyPatrolVfx | null = null;
  private shahbaghWallMurals: ShahbaghWallMuralController | null = null;
  private blackoutMaskCitizen: Phaser.GameObjects.Image | null = null;
  private blackoutMaskSleeper: Phaser.GameObjects.Image | null = null;
  private blackoutFill: Phaser.GameObjects.Graphics | null = null;
  private lastNearbyId: string | null = null;
  private lastSentDx = 0;
  private lastSentDy = 0;
  private lastCompletedTaskCount = 0;
  private hadCompletedTongiNesha = false;
  private neshaSmokeUntilMs = 0;
  private neshaSmokeNextAtMs = 0;
  private hadCompletedTongiRoom = false;
  private roomHeartsUntilMs = 0;
  private roomHeartsNextAtMs = 0;
  private roomGlowCircle: Phaser.GameObjects.Arc | null = null;
  private failedZoneAssets = new Set<string>();
  private shahbaghOverheadImage: Phaser.GameObjects.Image | null = null;
  private karwanOverheadImage: Phaser.GameObjects.Image | null = null;
  private secretariatOverheadImage: Phaser.GameObjects.Image | null = null;
  private thanaOverheadImage: Phaser.GameObjects.Image | null = null;
  private busStandOverheadImage: Phaser.GameObjects.Image | null = null;
  private wardOfficeOverheadImage: Phaser.GameObjects.Image | null = null;
  private smuctOverheadImage: Phaser.GameObjects.Image | null = null;
  private gulshanOverheadImage: Phaser.GameObjects.Image | null = null;
  private hatirjheelOverheadImage: Phaser.GameObjects.Image | null = null;
  private hsiaOverheadImage: Phaser.GameObjects.Image | null = null;
  private cantonmentOverheadImage: Phaser.GameObjects.Image | null = null;
  private cantonmentGateHeaderText: Phaser.GameObjects.Text | null = null;
  private rooppurOverheadImage: Phaser.GameObjects.Image | null = null;
  private rooppurGateHeaderText: Phaser.GameObjects.Text | null = null;
  private sadarghatOverheadImage: Phaser.GameObjects.Image | null = null;
  private sadarghatShedLeftText: Phaser.GameObjects.Text | null = null;
  private sadarghatShedRightText: Phaser.GameObjects.Text | null = null;
  private highCourtOverheadImage: Phaser.GameObjects.Image | null = null;
  private highCourtArchHeaderText: Phaser.GameObjects.Text | null = null;
  private descoOverheadImage: Phaser.GameObjects.Image | null = null;
  private descoGateHeaderText: Phaser.GameObjects.Text | null = null;
  private wasaOverheadImage: Phaser.GameObjects.Image | null = null;
  private wasaGateHeaderText: Phaser.GameObjects.Text | null = null;
  private milonOverheadImage: Phaser.GameObjects.Image | null = null;
  private milonDugoutHeaderText: Phaser.GameObjects.Text | null = null;
  private tongiOverheadImage: Phaser.GameObjects.Image | null = null;
  private thanaAmbientGraphics: Phaser.GameObjects.Graphics | null = null;
  private wardOfficeAmbientGraphics: Phaser.GameObjects.Graphics | null = null;
  private metroController: ShahbaghMetroController | null = null;
  private karwanTrainController: KarwanTrainController | null = null;
  private parliamentFlagController: ParliamentFlagController | null = null;
  private thanaPrisonerController: ThanaPrisonerController | null = null;
  private gulshanAmbientController: GulshanAmbientController | null = null;
  private nightClubNpcsController: NightClubNpcsController | null = null;
  private hatirjheelWaterController: HatirjheelWaterController | null = null;
  private hsiaAmbientController: HsiaAmbientController | null = null;
  private cantonmentAmbientController: CantonmentAmbientController | null = null;
  private rooppurAmbienceController: RooppurAmbienceController | null = null;
  private sadarghatWaterController: SadarghatWaterController | null = null;
  private sanoarTongAmbienceController: SanoarTongAmbienceController | null = null;
  private sanoarTongLivingController: SanoarTongLivingController | null = null;
  private highCourtAmbienceController: HighCourtAmbienceController | null = null;
  private descoAmbienceController: DescoAmbienceController | null = null;
  private wasaAmbienceController: WasaAmbienceController | null = null;
  private milonAmbienceController: MilonGroundAmbienceController | null = null;
  private tongiAmbienceController: TongiBostiAmbienceController | null = null;
  private tongiNpcsController: TongiBostiNpcsController | null = null;
  private boomGateController: BoomGateController | null = null;
  private transitToiletController: TransitAndToiletController | null = null;
  private lastArrivalSeq = 0;
  private lastVentPuffSeq = 0;
  private wallCameraCoords: Array<{ x: number; y: number }> = [];
  private debugCleanup: (() => void) | null = null;
  private isShuttingDown = false;

  constructor() {
    super('CourtyardScene');
  }

  preload(): void {
    this.failedZoneAssets.clear();
    const onLoadError = (file: Phaser.Loader.File) => {
      if (file?.key) {
        this.failedZoneAssets.add(file.key);
      }
    };
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onLoadError);
    for (const entry of ZONE_ART_LIST) {
      if (entry.bgKey && entry.bgUrl && !this.textures.exists(entry.bgKey)) {
        this.load.image(entry.bgKey, entry.bgUrl);
      }
      if (
        entry.overheadKey &&
        entry.overheadUrl &&
        !this.textures.exists(entry.overheadKey)
      ) {
        this.load.image(entry.overheadKey, entry.overheadUrl);
      }
    }
    if (!this.textures.exists('hazot_friend_idle')) {
      this.load.image(
        'hazot_friend_idle',
        '/assets/props/hazot_friend_idle.webp',
      );
    }
    if (!this.textures.exists('hazot_friend_shake')) {
      this.load.image(
        'hazot_friend_shake',
        '/assets/props/hazot_friend_shake.webp',
      );
    }
    const clubPropKeys = [
      'club_dancer1_a',
      'club_dancer1_b',
      'club_dancer2_a',
      'club_dancer2_b',
      'club_server_a',
      'club_server_b',
    ] as const;
    for (const key of clubPropKeys) {
      if (!this.textures.exists(key)) {
        this.load.image(key, `/assets/props/${key}.webp`);
      }
    }
    const tongPropKeys = [
      'tong_sanoar_b',
      'tong_adda_glasses_b',
      'tong_carrom_polo_b',
      'tong_cricket_kurta_b',
      'tong_sanoar_a',
      'tong_adda_glasses_a',
      'tong_carrom_polo_a',
      'tong_cricket_kurta_a',
    ] as const;
    for (const key of tongPropKeys) {
      if (!this.textures.exists(key)) {
        this.load.image(key, `/assets/props/${key}.webp`);
      }
    }
    const tongiPropKeys = [
      'tongi_lookout_a',
      'tongi_lookout_b',
      'tongi_paan_vendor_a',
      'tongi_paan_vendor_b',
      'tongi_parlor_woman_a',
      'tongi_parlor_woman_b',
      'tongi_mazar_khadim_a',
      'tongi_mazar_khadim_b',
    ] as const;
    for (const key of tongiPropKeys) {
      if (!this.textures.exists(key)) {
        this.load.image(key, `/assets/props/${key}.webp`);
      }
    }
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onLoadError);
    });
  }

  create(): void {
    this.isShuttingDown = false;
    this.lastSentDx = 0;
    this.lastSentDy = 0;
    this.lastNearbyId = null;
    this.shahbaghOverheadImage = null;
    this.karwanOverheadImage = null;
    this.secretariatOverheadImage = null;
    this.thanaOverheadImage = null;
    this.busStandOverheadImage = null;
    this.wardOfficeOverheadImage = null;
    this.smuctOverheadImage = null;
    this.gulshanOverheadImage = null;
    this.hatirjheelOverheadImage = null;
    this.hsiaOverheadImage = null;
    this.cantonmentOverheadImage = null;
    this.cantonmentGateHeaderText = null;
    this.rooppurOverheadImage = null;
    this.rooppurGateHeaderText = null;
    this.sadarghatOverheadImage = null;
    this.sadarghatShedLeftText = null;
    this.sadarghatShedRightText = null;
    this.highCourtOverheadImage = null;
    this.highCourtArchHeaderText = null;
    this.descoOverheadImage = null;
    this.descoGateHeaderText = null;
    this.wasaOverheadImage = null;
    this.wasaGateHeaderText = null;
    this.milonOverheadImage = null;
    this.milonDugoutHeaderText = null;
    this.tongiOverheadImage = null;
    this.lastCompletedTaskCount = useGameStore.getState().completedTasks.length;
    this.hadCompletedTongiNesha = useGameStore
      .getState()
      .completedTasks.includes('tongi_bosti_nesha');
    this.neshaSmokeUntilMs = 0;
    this.neshaSmokeNextAtMs = 0;
    this.hadCompletedTongiRoom = useGameStore
      .getState()
      .completedTasks.includes('tongi_bosti_room');
    this.roomHeartsUntilMs = 0;
    this.roomHeartsNextAtMs = 0;
    this.roomGlowCircle?.destroy();
    this.roomGlowCircle = null;
    this.lastArrivalSeq = useGameStore.getState().lastTransitArrival?.seq ?? 0;
    this.lastCommotionSeq = useGameStore.getState().lastKillCommotion?.seq ?? 0;

    drawMegaMapBackdrop(this);
    this.boomGateController = drawTypedConnectors(this);
    this.drawZonesAndFloors();
    this.drawLandmarks();
    this.drawWalls();
    this.transitToiletController = createTransitAndToiletController(
      this,
      this.failedZoneAssets,
    );
    drawShahbaghSignboards(this);
    drawKarwanBazarSignboards(this);
    drawSecretariatSignboards(this);
    drawLocalThanaSignboards(this);
    drawBusStandSignboards(this);
    drawWardOfficeSignboards(this);
    drawSmuctSignboards(this);
    drawGulshanSignboards(this);
    drawHatirjheelSignboards(this);
    drawHsiaSignboards(this);
    this.cantonmentGateHeaderText = drawCantonmentSignboards(this).gateHeaderText;
    this.rooppurGateHeaderText = drawRooppurSignboards(this).gateHeaderText;
    const sadarSigns = drawSadarghatSignboards(this);
    this.sadarghatShedLeftText = sadarSigns.shedLeftText;
    this.sadarghatShedRightText = sadarSigns.shedRightText;
    this.highCourtArchHeaderText = drawHighCourtSignboards(this).archHeaderText;
    this.descoGateHeaderText = drawDescoSignboards(this).gateHeaderText;
    this.wasaGateHeaderText = drawWasaSignboards(this).gateHeaderText;
    this.milonDugoutHeaderText = drawMilonGroundSignboards(this).dugoutHeaderText;
    drawSanoarTongSignboards(this);
    drawTongiBostiSignboards(this);
    this.thanaAmbientGraphics = this.add.graphics().setDepth(5);
    this.wardOfficeAmbientGraphics = this.add.graphics().setDepth(5);
    this.drawOverheadLayers();
    this.metroController = createShahbaghMetroController(
      this,
      getZoneMeta('shahbagh'),
    );
    this.karwanTrainController = createKarwanTrainController(
      this,
      getZoneMeta('karwan_bazar'),
    );
    this.parliamentFlagController = createParliamentFlagController(
      this,
      getZoneMeta('secretariat'),
    );
    this.thanaPrisonerController = createThanaPrisonerController(
      this,
      getZoneMeta('local_thana'),
      this.failedZoneAssets,
    );
    this.gulshanAmbientController = createGulshanAmbientController(
      this,
      getZoneMeta('gulshan_circle'),
    );
    this.nightClubNpcsController = createNightClubNpcsController(
      this,
      getZoneMeta('gulshan_circle'),
      this.failedZoneAssets,
    );
    this.hatirjheelWaterController = createHatirjheelWaterController(
      this,
      getZoneMeta('hatirjheel'),
    );
    this.hsiaAmbientController = createHsiaAmbientController(
      this,
      getZoneMeta('hsia_airport'),
    );
    this.cantonmentAmbientController = createCantonmentAmbientController(
      this,
      getZoneMeta('army_cantonment'),
    );
    this.rooppurAmbienceController = createRooppurAmbienceController(
      this,
      getZoneMeta('rooppur_atomic'),
    );
    this.sadarghatWaterController = createSadarghatWaterController(
      this,
      getZoneMeta('sadarghat'),
    );
    this.highCourtAmbienceController = createHighCourtAmbienceController(
      this,
      getZoneMeta('high_court'),
    );
    this.descoAmbienceController = createDescoAmbienceController(
      this,
      getZoneMeta('desco_hq'),
    );
    this.wasaAmbienceController = createWasaAmbienceController(
      this,
      getZoneMeta('wasa_hq'),
    );
    this.milonAmbienceController = createMilonGroundAmbienceController(
      this,
      getZoneMeta('khilkhet_lake_city'),
    );
    this.tongiAmbienceController = createTongiBostiAmbienceController(
      this,
      getZoneMeta('tongi_mazar_bosti'),
    );
    this.tongiNpcsController = createTongiBostiNpcsController(
      this,
      getZoneMeta('tongi_mazar_bosti'),
      this.failedZoneAssets,
    );
    this.sanoarTongAmbienceController = createSanoarTongAmbienceController(
      this,
      getZoneMeta('national_stadium'),
    );
    this.sanoarTongLivingController = createSanoarTongLivingController(
      this,
      getZoneMeta('national_stadium'),
      this.failedZoneAssets,
    );

    this.highlightGraphics = this.add.graphics();
    this.highlightGraphics.setDepth(5.5);

    this.taskBeaconGraphics = this.add.graphics();
    this.taskBeaconGraphics.setDepth(4.6);

    this.floodGraphics = this.add.graphics();
    this.floodGraphics.setDepth(4.5);

    this.footprintGraphics = this.add.graphics();
    this.footprintGraphics.setDepth(5.2);

    this.slipGraphics = this.add.graphics();
    this.slipGraphics.setDepth(5.8);

    this.obrodhGraphics = this.add.graphics();
    this.obrodhGraphics.setDepth(6.2);

    this.arsonGraphics = this.add.graphics();
    this.arsonGraphics.setDepth(18);

    this.rallyGraphics = this.add.graphics();
    this.rallyGraphics.setDepth(5);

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
      .setDepth(5.2)
      .setVisible(false);

    this.cctvLedGraphics = this.add.graphics();
    this.cctvLedGraphics.setDepth(4);

    createRealisticVfxTextures(this);
    this.busArsonFireVfx = createBusArsonFireVfx(this);
    this.armyPatrolVfx = createArmyPatrolVfx(this);
    this.shahbaghWallMurals = createShahbaghWallMurals(this);
    this.setupBlackoutOverlay();

    this.cameras.main.setBounds(0, 0, MAP_BOUNDS.WIDTH, MAP_BOUNDS.HEIGHT);
    this.cameras.main.centerOn(SHAHBAGH_SPAWN.x, SHAHBAGH_SPAWN.y);

    this.setupKeyboard();
    this.bindRoomState();

    if (isDebugWallsEnabled()) {
      this.debugCleanup = attachDebugWallsOverlay(this);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleTeardown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleTeardown, this);
  }

  private drawZonesAndFloors(): void {
    const g = this.add.graphics();
    g.setDepth(0);

    // Individual room floors (Tier 0: Pre-rendered ground art OR themed procedural placeholder)
    const tileSize = 64;
    for (const zone of ZONE_RECTS) {
      const art = ZONE_ART_CONFIG[zone.id];
      if (hasLoadedZoneTexture(this, art.bgKey, this.failedZoneAssets)) {
        this.add
          .image(zone.x, zone.y, art.bgKey)
          .setOrigin(0, 0)
          .setDisplaySize(zone.w, zone.h)
          .setDepth(0);
        continue;
      }

      if (zone.id === 'shahbagh') {
        const shG = this.add
          .graphics()
          .setPosition(CORE_OFFSET_X, CORE_OFFSET_Y)
          .setDepth(0);
        this.drawShahbaghProceduralGround(shG, {
          x: zone.x - CORE_OFFSET_X,
          y: zone.y - CORE_OFFSET_Y,
          w: zone.w,
          h: zone.h,
        });
        continue;
      }

      if (
        zone.id !== 'ward_office' &&
        zone.id !== 'secretariat' &&
        zone.id !== 'karwan_bazar' &&
        zone.id !== 'local_thana' &&
        zone.id !== 'bus_stand'
      ) {
        drawNewZoneProcedural(this, g, zone);
        continue;
      }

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

      // Subtle zone-specific floor textures (flat decals, zero collision)
      if (zone.id === 'ward_office') {
        g.lineStyle(1.5, 0x92400e, 0.12);
        for (let py = zone.y + 24; py < zone.y + zone.h; py += 24) {
          g.beginPath();
          g.moveTo(zone.x, py);
          g.lineTo(zone.x + zone.w, py);
          g.strokePath();
        }
      } else if (zone.id === 'secretariat') {
        g.lineStyle(4, 0x78350f, 0.18);
        g.strokeRect(zone.x + 28, zone.y + 28, zone.w - 56, zone.h - 56);
      } else if (zone.id === 'local_thana') {
        const chk = 64;
        g.fillStyle(0x1e293b, 0.06);
        for (let x = zone.x; x < zone.x + zone.w; x += chk) {
          for (let y = zone.y; y < zone.y + zone.h; y += chk) {
            const odd =
              (Math.floor((x - zone.x) / chk) +
                Math.floor((y - zone.y) / chk)) %
                2 ===
              1;
            if (odd) {
              g.fillRect(
                x,
                y,
                Math.min(chk, zone.x + zone.w - x),
                Math.min(chk, zone.y + zone.h - y),
              );
            }
          }
        }
      }

      // Room floor English + Bangla decal
      const cx = zone.x + zone.w / 2;
      const cy = zone.y + zone.h - 92;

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
        .setDepth(0.2);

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
        .setDepth(0.2);
    }
  }

  private drawShahbaghProceduralGround(
    g: Phaser.GameObjects.Graphics,
    zone: { x: number; y: number; w: number; h: number },
  ): void {
    // 1. Dark Dhaka asphalt intersection base
    g.fillStyle(0x334155, 1);
    g.fillRect(zone.x, zone.y, zone.w, zone.h);

    // Subtle concrete sidewalks framing each of the 4 corner blocks
    g.fillStyle(0xd6d3d1, 1);
    g.lineStyle(3, 0x090d16, 0.85);
    const cornerPads = [
      { x: 812, y: 762, w: 280, h: 256 },
      { x: 1308, y: 762, w: 280, h: 256 },
      { x: 812, y: 1222, w: 280, h: 254 },
      { x: 1308, y: 1222, w: 280, h: 254 },
    ];
    for (const p of cornerPads) {
      g.fillRoundedRect(p.x, p.y, p.w, p.h, 16);
      g.strokeRoundedRect(p.x, p.y, p.w, p.h, 16);
    }

    // 2. Dashed yellow road lane dividers along N, S, W, E arms
    g.fillStyle(0xfacc15, 0.85);
    for (let y = 780; y < 960; y += 36) {
      g.fillRect(1197, y, 6, 20);
    }
    for (let y = 1280; y < 1460; y += 36) {
      g.fillRect(1197, y, 6, 20);
    }
    for (let x = 830; x < 1030; x += 36) {
      g.fillRect(x, 1117, 20, 6);
    }
    for (let x = 1368; x < 1568; x += 36) {
      g.fillRect(x, 1117, 20, 6);
    }

    // 3. White zebra crosswalks at all 4 approaches
    const sx = 1200;
    const sy = 1120;
    g.fillStyle(0xf8fafc, 0.88);
    for (let i = -3; i <= 3; i += 1) {
      g.fillRect(sx + i * 24 - 7, 948, 14, 38);
      g.fillRect(sx + i * 24 - 7, 1254, 14, 38);
      g.fillRect(1022, sy + i * 24 - 7, 38, 14);
      g.fillRect(1340, sy + i * 24 - 7, 38, 14);
    }

    // 4. Prajanma Chattar roundabout ring + alternating red/white curb + 64x64 planter core
    g.fillStyle(0x475569, 0.85);
    g.fillCircle(sx, sy, 142);
    const curbSegments = 16;
    for (let i = 0; i < curbSegments; i += 1) {
      const a0 = (i * Math.PI * 2) / curbSegments;
      const a1 = ((i + 1) * Math.PI * 2) / curbSegments;
      g.lineStyle(10, i % 2 === 0 ? 0xef4444 : 0xf8fafc, 0.95);
      g.beginPath();
      g.arc(sx, sy, 142, a0, a1);
      g.strokePath();
    }
    g.lineStyle(3, 0x090d16, 0.85);
    g.strokeCircle(sx, sy, 147);
    g.strokeCircle(sx, sy, 137);
    g.fillStyle(0xe7dfd1, 0.92);
    g.fillCircle(sx, sy, 137);

    // Center obstacle planter core matching OBSTACLE_RECTS.shahbagh_planter_core (1168, 1088, 64, 64)
    g.fillStyle(0x090d16, 0.25);
    g.fillRoundedRect(1172, 1094, 64, 64, 14);
    g.fillStyle(0x94a3b8, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(1168, 1088, 64, 64, 14);
    g.strokeRoundedRect(1168, 1088, 64, 64, 14);
    g.fillStyle(0x16a34a, 1);
    g.fillRoundedRect(1175, 1095, 50, 50, 10);
    g.fillStyle(0xef4444, 1);
    g.fillCircle(1188, 1110, 6);
    g.fillStyle(0xfacc15, 1);
    g.fillCircle(1212, 1108, 6);
    g.fillStyle(0xf472b6, 1);
    g.fillCircle(1200, 1130, 6);

    // 5. Corner 1 (Top-Left): BSMMU Hospital + Ambulance Bay (816, 768, 268, 244)
    g.fillStyle(0x090d16, 0.25);
    g.fillRoundedRect(822, 774, 262, 238, 12);
    g.fillStyle(0xf8fafc, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(816, 768, 268, 194, 12);
    g.strokeRoundedRect(816, 768, 268, 194, 12);
    // Rooftop hospital cross
    g.fillStyle(0x0284c7, 1);
    g.fillRoundedRect(828, 782, 244, 52, 8);
    g.strokeRoundedRect(828, 782, 244, 52, 8);
    g.fillStyle(0xef4444, 1);
    g.fillRect(942, 858, 16, 56);
    g.fillRect(922, 878, 56, 16);
    // Ambulance bay + parked ambulance
    g.fillStyle(0x475569, 1);
    g.fillRoundedRect(824, 968, 250, 40, 6);
    g.strokeRoundedRect(824, 968, 250, 40, 6);
    g.fillStyle(0xf8fafc, 1);
    g.fillRoundedRect(968, 974, 92, 28, 6);
    g.strokeRoundedRect(968, 974, 92, 28, 6);
    g.fillStyle(0xef4444, 1);
    g.fillRect(1008, 980, 12, 16);

    // 6. Corner 2 (Top-Right): BIRDEM + MRT-6 Stairs (1316, 768, 268, 244)
    g.fillStyle(0x090d16, 0.25);
    g.fillRoundedRect(1322, 774, 262, 238, 12);
    g.fillStyle(0xe2e8f0, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(1316, 768, 268, 162, 12);
    g.strokeRoundedRect(1316, 768, 268, 162, 12);
    g.fillStyle(0x0f766e, 1);
    g.fillRoundedRect(1328, 780, 244, 50, 8);
    g.strokeRoundedRect(1328, 780, 244, 50, 8);
    g.fillStyle(0x94a3b8, 1);
    for (let wx = 1334; wx < 1560; wx += 46) {
      g.fillRoundedRect(wx, 846, 36, 62, 5);
      g.strokeRoundedRect(wx, 846, 36, 62, 5);
    }
    // MRT-6 station stairs box
    g.fillStyle(0x16a34a, 1);
    g.fillRoundedRect(1316, 938, 268, 74, 10);
    g.strokeRoundedRect(1316, 938, 268, 74, 10);
    g.fillStyle(0xf8fafc, 0.85);
    for (let step = 0; step < 5; step += 1) {
      g.fillRect(1340 + step * 16, 956, 10, 42);
    }

    // 7. Corner 3 (Bottom-Left): National Museum + Flower Market Stalls (816, 1228, 268, 244)
    g.fillStyle(0x090d16, 0.25);
    g.fillRoundedRect(822, 1234, 262, 238, 12);
    g.fillStyle(0xfef3c7, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(816, 1228, 268, 152, 12);
    g.strokeRoundedRect(816, 1228, 268, 152, 12);
    // Museum dome
    g.fillStyle(0xb45309, 1);
    g.fillCircle(950, 1326, 42);
    g.strokeCircle(950, 1326, 42);
    g.fillStyle(0xf59e0b, 1);
    g.fillCircle(950, 1326, 26);
    // Blank signboard
    g.fillStyle(0x78350f, 1);
    g.fillRoundedRect(830, 1244, 240, 44, 8);
    g.strokeRoundedRect(830, 1244, 240, 44, 8);
    // Flower market colorful stalls
    const stallCols = [0xec4899, 0xfacc15, 0xef4444, 0xf97316, 0xa855f7];
    stallCols.forEach((col, i) => {
      g.fillStyle(col, 1);
      g.fillRoundedRect(822 + i * 52, 1388, 48, 76, 8);
      g.strokeRoundedRect(822 + i * 52, 1388, 48, 76, 8);
    });

    // 8. Corner 4 (Bottom-Right): Suhrawardy Udyan fenced park (1316, 1228, 268, 244)
    g.fillStyle(0x090d16, 0.25);
    g.fillRoundedRect(1322, 1234, 262, 238, 12);
    g.fillStyle(0x15803d, 1);
    g.lineStyle(4, 0x090d16, 1);
    g.fillRoundedRect(1316, 1228, 268, 244, 14);
    g.strokeRoundedRect(1316, 1228, 268, 244, 14);
    // Inner park footpath & lawn
    g.fillStyle(0x22c55e, 1);
    g.fillRoundedRect(1334, 1246, 232, 208, 10);
    g.fillStyle(0xd6cfc2, 0.9);
    g.fillRoundedRect(1344, 1326, 212, 36, 8);
    // Park gate iron fence rail highlight
    g.lineStyle(3, 0xfef08a, 0.9);
    g.strokeRoundedRect(1316, 1228, 268, 244, 14);
  }

  private drawOverheadLayers(): void {
    for (const zone of ZONE_RECTS) {
      const art = ZONE_ART_CONFIG[zone.id];
      if (
        art.overheadKey &&
        hasLoadedZoneTexture(this, art.overheadKey, this.failedZoneAssets)
      ) {
        const img = this.add
          .image(zone.x, zone.y, art.overheadKey)
          .setOrigin(0, 0)
          .setDisplaySize(zone.w, zone.h)
          .setDepth(30)
          .setAlpha(
            zone.id === 'bus_stand' ||
              zone.id === 'gulshan_circle' ||
              zone.id === 'hatirjheel' ||
              zone.id === 'hsia_airport' ||
              zone.id === 'army_cantonment' ||
              zone.id === 'rooppur_atomic' ||
              zone.id === 'sadarghat' ||
              zone.id === 'high_court' ||
              zone.id === 'desco_hq' ||
              zone.id === 'wasa_hq' ||
              zone.id === 'khilkhet_lake_city' ||
              zone.id === 'tongi_mazar_bosti'
              ? 0.94
              : zone.id === 'shahbagh' ||
                  zone.id === 'secretariat' ||
                  zone.id === 'local_thana' ||
                  zone.id === 'ward_office' ||
                  zone.id === 'smuct_campus'
                ? 0.92
                : zone.id === 'karwan_bazar'
                  ? 0.9
                  : 0.82,
          );
        if (zone.id === 'shahbagh') {
          this.shahbaghOverheadImage = img;
        } else if (zone.id === 'karwan_bazar') {
          this.karwanOverheadImage = img;
        } else if (zone.id === 'secretariat') {
          this.secretariatOverheadImage = img;
        } else if (zone.id === 'local_thana') {
          this.thanaOverheadImage = img;
        } else if (zone.id === 'bus_stand') {
          this.busStandOverheadImage = img;
        } else if (zone.id === 'ward_office') {
          this.wardOfficeOverheadImage = img;
        } else if (zone.id === 'smuct_campus') {
          this.smuctOverheadImage = img;
        } else if (zone.id === 'gulshan_circle') {
          this.gulshanOverheadImage = img;
        } else if (zone.id === 'hatirjheel') {
          this.hatirjheelOverheadImage = img;
        } else if (zone.id === 'hsia_airport') {
          this.hsiaOverheadImage = img;
        } else if (zone.id === 'army_cantonment') {
          this.cantonmentOverheadImage = img;
        } else if (zone.id === 'rooppur_atomic') {
          this.rooppurOverheadImage = img;
        } else if (zone.id === 'sadarghat') {
          this.sadarghatOverheadImage = img;
        } else if (zone.id === 'high_court') {
          this.highCourtOverheadImage = img;
        } else if (zone.id === 'desco_hq') {
          this.descoOverheadImage = img;
        } else if (zone.id === 'wasa_hq') {
          this.wasaOverheadImage = img;
        } else if (zone.id === 'khilkhet_lake_city') {
          this.milonOverheadImage = img;
        } else if (zone.id === 'tongi_mazar_bosti') {
          this.tongiOverheadImage = img;
        }
        continue;
      }

      if (zone.id === 'shahbagh') {
        // Soft asphalt shadow underneath the MRT-6 elevated viaduct
        const shadowG = this.add.graphics();
        shadowG.setDepth(0.5);
        shadowG.fillStyle(0x090d16, 0.2);
        shadowG.fillRect(1262, 762, 76, 714);

        // Semi-transparent procedural MRT-6 elevated viaduct + corner tree canopies (Depth 30)
        const ovG = this.add.graphics();
        ovG.setDepth(30);
        ovG.setAlpha(0.36);

        // Elevated concrete girder deck
        ovG.fillStyle(0xcbd5e1, 1);
        ovG.lineStyle(4, 0x090d16, 1);
        ovG.fillRect(1248, 762, 78, 714);
        ovG.strokeRect(1248, 762, 78, 714);

        // Side parapet strips (green MRT-6 trim)
        ovG.fillStyle(0x16a34a, 1);
        ovG.fillRect(1248, 762, 8, 714);
        ovG.fillRect(1318, 762, 8, 714);

        // Parallel steel rails & cross-ties
        ovG.fillStyle(0x475569, 1);
        for (let ty = 774; ty < 1476; ty += 26) {
          ovG.fillRect(1262, ty, 50, 6);
        }
        ovG.fillStyle(0x1e293b, 1);
        ovG.fillRect(1268, 762, 5, 714);
        ovG.fillRect(1284, 762, 5, 714);
        ovG.fillRect(1292, 762, 5, 714);
        ovG.fillRect(1306, 762, 5, 714);

        // Overhanging Krishnachura blossoms (Suhrawardy bottom-right corner)
        const canopyG = this.add.graphics();
        canopyG.setDepth(30);
        canopyG.setAlpha(0.55);
        canopyG.fillStyle(0x166534, 1);
        canopyG.fillCircle(1352, 1262, 44);
        canopyG.fillCircle(1396, 1244, 34);
        canopyG.fillStyle(0xef4444, 1);
        canopyG.fillCircle(1344, 1254, 18);
        canopyG.fillCircle(1378, 1248, 16);
        canopyG.fillStyle(0xf97316, 1);
        canopyG.fillCircle(1364, 1272, 15);

        // Overhanging Banyan canopy (National Museum / BSMMU edges)
        canopyG.fillStyle(0x15803d, 1);
        canopyG.fillCircle(1058, 1260, 38);
        canopyG.fillCircle(1056, 994, 34);
        canopyG.fillStyle(0x22c55e, 1);
        canopyG.fillCircle(1066, 1252, 22);
        canopyG.fillCircle(1064, 988, 20);
      }
    }
  }

  private drawWalls(): void {
    const shadowG = this.add.graphics();
    shadowG.setDepth(2);

    const wallG = this.add.graphics();
    wallG.setDepth(3);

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
    g.setDepth(1);
    const hasBg = (id: keyof typeof ZONE_ART_CONFIG) =>
      hasLoadedZoneTexture(this, ZONE_ART_CONFIG[id].bgKey, this.failedZoneAssets);

    // 1. Ward Office: TCB Family Card Desk (300, 260)
    if (!hasBg('ward_office')) {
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
    g.fillStyle(0x38bdf8, 0.75);
    g.fillRect(326, 230, 36, 24);
    this.addLabel(300, 184, 'TCB FAMILY CARD DESK', '#14532d');

    // Ward Office filing cabinets (top wall, clear of patrol lanes)
    for (let i = 0; i < 3; i += 1) {
      const fx = 474 + i * 52;
      g.fillStyle(0x090d16, 0.2);
      g.fillRoundedRect(fx + 4, 48, 46, 52, 5);
      g.fillStyle(0x64748b, 1);
      g.lineStyle(3, 0x090d16, 1);
      g.fillRoundedRect(fx, 42, 46, 52, 5);
      g.strokeRoundedRect(fx, 42, 46, 52, 5);
      g.fillStyle(0x94a3b8, 1);
      g.fillRect(fx + 6, 54, 34, 14);
      g.fillRect(fx + 6, 74, 34, 14);
      g.fillStyle(0xfde047, 1);
      g.fillRect(fx + 18, 59, 10, 4);
      g.fillRect(fx + 18, 79, 10, 4);
    }
    this.drawPottedPlant(g, 66, 70);
    this.drawPottedPlant(g, 688, 74);
    }

    // 2. Secretariat: Green-baize Gol-Table + chairs + brass bell dome (1200, 360)
    if (!hasBg('secretariat')) {
    this.drawPottedPlant(g, 862, 74);
    this.drawPottedPlant(g, 1492, 74);
    g.fillStyle(0x090d16, 0.22);
    g.fillCircle(1206, 368, 92);
    // 8 formal chairs around table
    for (let i = 0; i < 8; i += 1) {
      const ang = (i * Math.PI) / 4;
      const cx = 1200 + Math.cos(ang) * 116;
      const cy = 360 + Math.sin(ang) * 116;
      g.fillStyle(0x7c2d12, 1);
      g.lineStyle(3, 0x090d16, 1);
      g.fillCircle(cx, cy, 17);
      g.strokeCircle(cx, cy, 17);
      g.fillStyle(0x9a3412, 1);
      g.fillCircle(cx, cy, 11);
    }
    g.fillStyle(0x78350f, 1);
    g.lineStyle(4, 0x090d16, 1);
    g.fillCircle(1200, 360, 88);
    g.strokeCircle(1200, 360, 88);
    // Green-baize tabletop
    g.fillStyle(0x15803d, 1);
    g.lineStyle(3, 0x451a03, 1);
    g.fillCircle(1200, 360, 68);
    g.strokeCircle(1200, 360, 68);
    // Brass emergency bell dome on red base
    g.fillStyle(0xe2e8f0, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(1176, 336, 48, 48, 10);
    g.strokeRoundedRect(1176, 336, 48, 48, 10);
    g.fillStyle(0xdc2626, 1);
    g.fillCircle(1200, 360, 19);
    g.strokeCircle(1200, 360, 19);
    g.fillStyle(0xfacc15, 1);
    g.fillCircle(1200, 360, 14);
    g.strokeCircle(1200, 360, 14);
    g.fillStyle(0xfef9c3, 0.9);
    g.fillCircle(1195, 355, 5);
    this.addLabel(1200, 224, 'GOL-TABLE BOITHOK', '#78350f');
    }

    // 3. Shahbagh landmarks are rendered at Depth 0 via drawShahbaghProceduralGround() / pre-rendered art

    // 4. Karwan Bazar: Striped awnings + Cha-er Tong + Produce crates + LPG cage + DESCO box
    if (!hasBg('karwan_bazar')) {
    const awningColors = [0xef4444, 0xf8fafc, 0xf59e0b, 0x16a34a, 0xf8fafc, 0xef4444, 0xf59e0b, 0x16a34a];
    for (let i = 0; i < awningColors.length; i += 1) {
      const ax = 1632 + i * 58;
      g.fillStyle(awningColors[i], 1);
      g.lineStyle(2.5, 0x090d16, 1);
      g.fillRoundedRect(ax, 26, 58, 38, 6);
      g.strokeRoundedRect(ax, 26, 58, 38, 6);
    }
    // Compact Cha-er Tong (Tea Stall) in top-left corner (clear of LPG cage & y=380)
    g.fillStyle(0x090d16, 0.22);
    g.fillRoundedRect(1638, 98, 88, 70, 10);
    g.fillStyle(0x92400e, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(1634, 92, 88, 70, 10);
    g.strokeRoundedRect(1634, 92, 88, 70, 10);
    g.fillStyle(0xd97706, 1);
    g.fillRoundedRect(1642, 100, 72, 24, 5);
    g.strokeRoundedRect(1642, 100, 72, 24, 5);
    // Kettle + tea cups
    g.fillStyle(0xcbd5e1, 1);
    g.fillCircle(1660, 140, 11);
    g.strokeCircle(1660, 140, 11);
    g.fillStyle(0x475569, 1);
    g.fillCircle(1660, 140, 4);
    g.fillStyle(0xfef3c7, 1);
    g.fillCircle(1690, 136, 5);
    g.strokeCircle(1690, 136, 5);
    g.fillCircle(1704, 144, 5);
    g.strokeCircle(1704, 144, 5);
    this.addLabel(1678, 178, 'CHA-ER TONG', '#78350f');

    // Produce crates
    const crateColors = [0xf97316, 0x22c55e, 0xef4444, 0xeab308];
    crateColors.forEach((col, i) => {
      const cx = 1690 + (i % 2) * 56;
      const cy = 480 + Math.floor(i / 2) * 52;
      g.fillStyle(col, 1);
      g.lineStyle(3, 0x090d16, 1);
      g.fillRoundedRect(cx, cy, 46, 40, 6);
      g.strokeRoundedRect(cx, cy, 46, 40, 6);
      g.lineStyle(2, 0x090d16, 0.35);
      g.beginPath();
      g.moveTo(cx + 8, cy + 20);
      g.lineTo(cx + 38, cy + 20);
      g.strokePath();
    });
    // LPG cage (1840, 260) with cross-hatched iron grid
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
      g.fillStyle(0xfca5a5, 0.85);
      g.fillCircle(lx - 4, ly - 5, 5);
    }
    g.lineStyle(2, 0x090d16, 0.32);
    for (let gx = 1776; gx < 1924; gx += 28) {
      g.beginPath();
      g.moveTo(gx, 200);
      g.lineTo(gx, 320);
      g.strokePath();
    }
    g.beginPath();
    g.moveTo(1756, 260);
    g.lineTo(1924, 260);
    g.strokePath();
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
    }

    // 5. Bus Stand: Detailed BRTC Bus + CNG Auto + Petrol Pump + Chada Booth (1860, 1260)
    if (!hasBg('bus_stand')) {
    // BRTC Bus shadow + body
    g.fillStyle(0x090d16, 0.28);
    g.fillRoundedRect(1748, 920, 300, 114, 18);
    g.fillStyle(0x16a34a, 1);
    g.lineStyle(4, 0x090d16, 1);
    g.fillRoundedRect(1740, 910, 300, 114, 18);
    g.strokeRoundedRect(1740, 910, 300, 114, 18);
    // Roof luggage rack
    g.lineStyle(2, 0x090d16, 0.55);
    g.strokeRoundedRect(1756, 916, 268, 38, 6);
    // Bus roof banner & windows
    g.fillStyle(0xef4444, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(1772, 922, 236, 28, 6);
    g.strokeRoundedRect(1772, 922, 236, 28, 6);
    g.fillStyle(0xbae6fd, 1);
    for (let i = 0; i < 4; i += 1) {
      g.fillRoundedRect(1762 + i * 64, 962, 52, 40, 6);
      g.strokeRoundedRect(1762 + i * 64, 962, 52, 40, 6);
    }
    // Bus headlights
    g.fillStyle(0xfef08a, 1);
    g.fillCircle(2036, 944, 6);
    g.strokeCircle(2036, 944, 6);
    g.fillCircle(2036, 996, 6);
    g.strokeCircle(2036, 996, 6);
    this.add
      .text(1890, 936, 'MIRPUR 10 ⇄ MOTIJHEEL', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(1.2);

    // Bright green CNG Auto-Rickshaw parked cleanly in bottom-right bay (clear of lanes)
    g.fillStyle(0x090d16, 0.25);
    g.fillRoundedRect(2220, 1304, 104, 66, 18);
    g.fillStyle(0x16a34a, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(2214, 1296, 104, 66, 18);
    g.strokeRoundedRect(2214, 1296, 104, 66, 18);
    g.fillStyle(0x15803d, 1);
    g.fillRoundedRect(2226, 1304, 58, 50, 10);
    g.strokeRoundedRect(2226, 1304, 58, 50, 10);
    g.fillStyle(0xfde047, 1);
    g.fillRoundedRect(2288, 1306, 22, 46, 6);
    g.strokeRoundedRect(2288, 1306, 22, 46, 6);
    g.fillStyle(0x0f172a, 1);
    g.fillCircle(2234, 1364, 8);
    g.fillCircle(2302, 1364, 8);
    this.addLabel(2266, 1280, 'CNG AUTO', '#14532d');

    // Petrol pump
    g.fillStyle(0xef4444, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(2120, 1160, 66, 92, 8);
    g.strokeRoundedRect(2120, 1160, 66, 92, 8);
    g.fillStyle(0xf8fafc, 1);
    g.fillRoundedRect(2130, 1172, 46, 26, 4);
    this.addLabel(2153, 1142, 'PUMP', '#991b1b');

    // Chada booth (1860, 1260) + yellow/black striped curb
    g.fillStyle(0xf59e0b, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(1796, 1212, 128, 96, 12);
    g.strokeRoundedRect(1796, 1212, 128, 96, 12);
    g.fillStyle(0xfef3c7, 1);
    g.fillRoundedRect(1810, 1226, 100, 44, 6);
    g.strokeRoundedRect(1810, 1226, 100, 44, 6);
    for (let s = 0; s < 8; s += 1) {
      g.fillStyle(s % 2 === 0 ? 0xfacc15 : 0x090d16, 1);
      g.fillRect(1796 + s * 16, 1312, 16, 11);
    }
    g.lineStyle(2, 0x090d16, 1);
    g.strokeRect(1796, 1312, 128, 11);
    this.addLabel(1860, 1192, 'CHADA BOOTH', '#78350f');
    }

    // 6. Local Thana: Iron Cell Bars + floor shadow + CCTV Desk + Barricade cones
    if (!hasBg('local_thana')) {
    // Custody cell floor + iron bars + cast floor shadow
    g.fillStyle(0x94a3b8, 0.55);
    g.lineStyle(4, 0x090d16, 1);
    g.fillRect(460, 820, 260, 180);
    g.strokeRect(460, 820, 260, 180);
    for (let bx = 492; bx < 720; bx += 32) {
      g.lineStyle(7, 0x090d16, 0.16);
      g.beginPath();
      g.moveTo(bx + 7, 826);
      g.lineTo(bx + 7, 1000);
      g.strokePath();
      g.lineStyle(5, 0x0f172a, 1);
      g.beginPath();
      g.moveTo(bx, 820);
      g.lineTo(bx, 1000);
      g.strokePath();
    }
    this.addLabel(590, 804, 'CUSTODY CELL', '#1e293b');

    // Police barricade cones along left & bottom edges (clear of x=406, y=1120)
    const cones = [
      { x: 74, y: 850 },
      { x: 74, y: 904 },
      { x: 74, y: 958 },
      { x: 560, y: 1418 },
      { x: 620, y: 1418 },
      { x: 680, y: 1418 },
    ];
    for (const cone of cones) {
      g.fillStyle(0xef4444, 1);
      g.lineStyle(2.5, 0x090d16, 1);
      g.fillCircle(cone.x, cone.y, 12);
      g.strokeCircle(cone.x, cone.y, 12);
      g.fillStyle(0xf8fafc, 1);
      g.fillCircle(cone.x, cone.y, 6);
    }

    // CCTV Desk (260, 1240) with glowing blue 3-monitor console
    g.fillStyle(0x090d16, 0.25);
    g.fillRoundedRect(180, 1200, 172, 96, 12);
    g.fillStyle(0x334155, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(174, 1192, 172, 96, 12);
    g.strokeRoundedRect(174, 1192, 172, 96, 12);
    for (let i = 0; i < 3; i += 1) {
      g.fillStyle(0x090d16, 1);
      g.fillRoundedRect(188 + i * 50, 1206, 42, 34, 4);
      g.fillStyle(0x38bdf8, 0.85);
      g.fillRect(192 + i * 50, 1210, 34, 26);
      g.fillStyle(i === 1 ? 0x22c55e : 0xfacc15, 1);
      g.fillCircle(209 + i * 50, 1252, 3.5);
    }
    this.addLabel(260, 1172, 'THANA CCTV', '#1e3a8a');
    }

    // 7. Three Storm Vents
    const vents = INTERACTABLES.filter((i) => i.kind === 'vent');
    for (const vent of vents) {
      if (hasBg(vent.zoneId)) {
        continue;
      }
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
    const wardZ = getZoneMeta('ward_office');
    const secZ = getZoneMeta('secretariat');
    const busZ = getZoneMeta('bus_stand');
    const wallCameras = [
      { x: wardZ.x + wardZ.w - 46, y: wardZ.y + 34 },
      { x: secZ.x + secZ.w - 46, y: secZ.y + 34 },
      { x: busZ.x + busZ.w - 46, y: busZ.y + 34 },
      // 4 outer gateway cameras (Page 2 CCTV: Airport, Sadarghat, Rooppur, Tongi)
      { x: getZoneMeta('hsia_airport').x + 120, y: getZoneMeta('hsia_airport').y + 84 },
      { x: getZoneMeta('sadarghat').x + 160, y: getZoneMeta('sadarghat').y + 92 },
      { x: getZoneMeta('rooppur_atomic').x + 180, y: getZoneMeta('rooppur_atomic').y + 110 },
      { x: getZoneMeta('tongi_mazar_bosti').x + 140, y: getZoneMeta('tongi_mazar_bosti').y + 92 },
    ];
    this.wallCameraCoords = wallCameras;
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

  private drawPottedPlant(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
  ): void {
    g.fillStyle(0x090d16, 0.2);
    g.fillCircle(x + 3, y + 4, 18);
    g.fillStyle(0xb45309, 1);
    g.lineStyle(2.5, 0x090d16, 1);
    g.fillCircle(x, y, 16);
    g.strokeCircle(x, y, 16);
    g.fillStyle(0x16a34a, 1);
    g.fillCircle(x - 6, y - 5, 9);
    g.fillCircle(x + 6, y - 4, 9);
    g.fillCircle(x, y + 4, 10);
    g.fillStyle(0x4ade80, 0.85);
    g.fillCircle(x - 2, y - 2, 5);
  }

  private drawFlowerPlanter(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
  ): void {
    g.fillStyle(0x090d16, 0.2);
    g.fillRoundedRect(x - 22, y - 14, 48, 32, 8);
    g.fillStyle(0x94a3b8, 1);
    g.lineStyle(3, 0x090d16, 1);
    g.fillRoundedRect(x - 24, y - 16, 48, 32, 8);
    g.strokeRoundedRect(x - 24, y - 16, 48, 32, 8);
    g.fillStyle(0x15803d, 1);
    g.fillRoundedRect(x - 19, y - 11, 38, 22, 5);
    g.fillStyle(0xef4444, 1);
    g.fillCircle(x - 10, y - 2, 4.5);
    g.fillStyle(0xfacc15, 1);
    g.fillCircle(x + 2, y + 2, 4.5);
    g.fillStyle(0xf472b6, 1);
    g.fillCircle(x + 12, y - 3, 4.5);
  }

  private spawnDustPuff(x: number, y: number): void {
    const puff = this.add.graphics();
    puff.setPosition(x, y);
    puff.setDepth(10 + y * 0.001 - 0.001);
    puff.fillStyle(0xfef3c7, 0.68);
    puff.fillCircle(0, 0, 5 + Math.random() * 3);
    this.tweens.add({
      targets: puff,
      scale: 1.9,
      alpha: 0,
      y: y - 8,
      duration: 360,
      ease: 'Quad.easeOut',
      onComplete: () => puff.destroy(),
    });
  }

  private spawnSmokePuff(x: number, y: number): void {
    for (let i = 0; i < 5; i += 1) {
      const ang = (i * Math.PI * 2) / 5 + Math.random() * 0.4;
      const dist = 14 + Math.random() * 14;
      const puff = this.add.graphics();
      puff.setPosition(x, y);
      puff.setDepth(10 + y * 0.001 + 0.002);
      puff.fillStyle(i % 2 === 0 ? 0xe2e8f0 : 0x94a3b8, 0.88);
      puff.lineStyle(2, 0x090d16, 0.35);
      puff.fillCircle(0, 0, 12);
      puff.strokeCircle(0, 0, 12);
      this.tweens.add({
        targets: puff,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist - 10,
        scale: 1.75,
        alpha: 0,
        duration: 520,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy(),
      });
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
  ): void {
    const popup = this.add
      .text(x, y, text, {
        fontFamily: 'Fredoka, Space Mono, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#090d16',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(19.5);
    this.tweens.add({
      targets: popup,
      y: y - 42,
      alpha: 0,
      duration: 1100,
      ease: 'Cubic.easeOut',
      onComplete: () => popup.destroy(),
    });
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
      .setDepth(1.2);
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

    const offBodyAdd = callbacks.onAdd(
      'bodies',
      (body: DeadBodyState, bodyId: string) => {
        if (this.isShuttingDown) return;
        this.spawnDeadBody(body, bodyId);
      },
      true,
    );

    const offBodyRemove = callbacks.onRemove(
      'bodies',
      (_body: DeadBodyState, bodyId: string) => {
        this.removeDeadBody(bodyId);
      },
    );

    this.cleanupFns.push(offAdd, offRemove, offBodyAdd, offBodyRemove);
  }

  private spawnDeadBody(body: DeadBodyState, bodyId: string): void {
    if (this.bodyVisuals.has(bodyId)) return;
    const colorInt = Phaser.Display.Color.HexStringToColor(
      body.color || '#ef4444',
    ).color;

    // Oval shadow at Depth 5.5
    const shadow = this.add.graphics();
    shadow.setDepth(5.5);
    shadow.fillStyle(0x090d16, 0.34);
    shadow.fillEllipse(body.x, body.y + 10, 62, 24);

    // Fallen cartoon figure + dropped sandals/sunglasses at Depth 6
    const container = this.add.container(body.x, body.y);
    container.setDepth(6);

    const g = this.add.graphics();
    // Fallen torso rotated on side
    g.save();
    g.fillStyle(colorInt, 1);
    g.lineStyle(3.5, 0x090d16, 1);
    g.fillRoundedRect(-26, -12, 46, 30, 14);
    g.strokeRoundedRect(-26, -12, 46, 30, 14);
    // Backpack nub
    g.fillRoundedRect(-32, -8, 12, 18, 5);
    g.strokeRoundedRect(-32, -8, 12, 18, 5);
    // Cracked visor / shades
    g.fillStyle(0x94a3b8, 1);
    g.fillRoundedRect(2, -10, 14, 16, 5);
    g.strokeRoundedRect(2, -10, 14, 16, 5);
    g.lineStyle(2, 0x090d16, 1);
    g.beginPath();
    g.moveTo(4, -6);
    g.lineTo(14, 2);
    g.strokePath();
    // Dropped sandal nearby
    g.fillStyle(0x0f172a, 1);
    g.lineStyle(2, 0xfacc15, 0.9);
    g.fillEllipse(24, 14, 14, 7);
    g.strokeEllipse(24, 14, 14, 7);
    // Dropped shades
    g.fillStyle(0x090d16, 1);
    g.fillRect(14, -20, 9, 5);
    g.fillRect(25, -20, 9, 5);
    g.lineStyle(2, 0x090d16, 1);
    g.beginPath();
    g.moveTo(23, -18);
    g.lineTo(25, -18);
    g.strokePath();
    g.restore();

    container.add(g);

    const tag = this.add
      .text(0, -28, `✖ ${body.victimName}`, {
        fontFamily: 'Space Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: '#7f1d1d',
        padding: { x: 4, y: 1 },
      })
      .setOrigin(0.5);
    container.add(tag);

    this.bodyVisuals.set(bodyId, {
      shadow,
      container,
      x: body.x,
      y: body.y,
      victimName: body.victimName,
      zoneId: body.zoneId,
      bounds: { x: body.x - 50, y: body.y - 50, w: 100, h: 100 },
    });
  }

  private removeDeadBody(bodyId: string): void {
    const entry = this.bodyVisuals.get(bodyId);
    if (!entry) return;
    entry.shadow.destroy();
    entry.container.destroy(true);
    this.bodyVisuals.delete(bodyId);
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

    const leftFoot = this.add.graphics();
    const rightFoot = this.add.graphics();
    const body = this.add.graphics();

    const redrawBody = (hex: string) => {
      const cInt = Phaser.Display.Color.HexStringToColor(hex || '#3b82f6').color;
      leftFoot.clear();
      leftFoot.fillStyle(cInt, 1);
      leftFoot.lineStyle(3, 0x090d16, 1);
      leftFoot.fillRoundedRect(-15, 14, 12, 10, 5);
      leftFoot.strokeRoundedRect(-15, 14, 12, 10, 5);

      rightFoot.clear();
      rightFoot.fillStyle(cInt, 1);
      rightFoot.lineStyle(3, 0x090d16, 1);
      rightFoot.fillRoundedRect(3, 14, 12, 10, 5);
      rightFoot.strokeRoundedRect(3, 14, 12, 10, 5);

      body.clear();
      body.fillStyle(cInt, 1);
      body.lineStyle(3, 0x090d16, 1);
      body.fillRoundedRect(-26, -12, 12, 26, 6);
      body.strokeRoundedRect(-26, -12, 12, 26, 6);

      body.fillStyle(cInt, 1);
      body.lineStyle(3, 0x090d16, 1);
      body.fillRoundedRect(-18, -28, 36, 48, 18);
      body.strokeRoundedRect(-18, -28, 36, 48, 18);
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

    bodyGroup.add([leftFoot, rightFoot, body, visor, hatGraphics]);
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

    container.setDepth(10 + player.y * 0.001);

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
      leftFoot,
      rightFoot,
      bodyGraphics: body,
      hatGraphics,
      ghostHalo,
      curfewRing,
      curfewText,
      nameText,
      reconnectText,
      player,
      walkPhase: 0,
      idlePhase: Math.random() * Math.PI * 2,
      dustTimerMs: 0,
      footprintTimerMs: 0,
      footprintSide: 1,
      prevX: player.x,
      prevY: player.y,
      lastWalletTk: player.walletTk ?? 500,
      wasFrozen:
        typeof player.curfewFrozenUntil === 'number' &&
        player.curfewFrozenUntil > Date.now(),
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
    const occupiedToilets = new Set<string>();
    this.avatars.forEach((av) => {
      if (av.player.hiddenInToiletId && av.player.sessionId !== mySid) {
        occupiedToilets.add(av.player.hiddenInToiletId);
      }
    });

    let closest: InteractableDef | null = null;
    let closestDistSq = Infinity;

    for (const item of INTERACTABLES) {
      if (item.id === 'bus_arson_spot' && store.activeSabotage !== 'bus_arson') {
        continue;
      }
      if (item.kind === 'public_toilet' && occupiedToilets.has(item.id)) {
        continue;
      }
      if (item.kind === 'task' && store.phase === 'street') {
        const activeFixIds =
          store.activeSabotage !== ''
            ? SABOTAGE_DEFINITIONS[store.activeSabotage].fixInteractableIds
            : [];
        const isSabotageFix = activeFixIds.includes(item.id);
        const isBazaarFix =
          store.activeBazaarEvent !== '' &&
          item.id === BAZAAR_EVENTS[store.activeBazaarEvent].interactableId;
        const matchedTask = findAssignedTaskAtInteractable(
          item.id,
          store.assignedTasks,
          store.completedTasks,
          store.taskSteps,
        );
        const isAssignedIncomplete = matchedTask !== undefined;
        if (!isSabotageFix && !isBazaarFix && !isAssignedIncomplete) {
          continue;
        }
      }
      // OSD Ghosts only highlight unfinished assigned task stations (if Coalition)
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

    const localIsGhost = store.isDetained || store.isKilled;
    const isHidden = Boolean(myAvatar.player.hiddenInToiletId);

    // 1. Nearest Dead Body for REPORT [R]
    let closestBody: { bodyId: string; victimName: string; zoneId: DeadBodyState['zoneId']; x: number; y: number } | null = null;
    if (store.phase === 'street' && !localIsGhost && !isHidden) {
      let bestSq = KILL_CONFIG.REPORT_RADIUS_PX * KILL_CONFIG.REPORT_RADIUS_PX;
      this.bodyVisuals.forEach((b, bodyId) => {
        const dSq = (px - b.x) ** 2 + (py - b.y) ** 2;
        if (dSq <= bestSq) {
          bestSq = dSq;
          closestBody = {
            bodyId,
            victimName: b.victimName,
            zoneId: b.zoneId,
            x: b.x,
            y: b.y,
          };
        }
      });
    }
    if (closestBody) {
      const b = closestBody as { bodyId: string; victimName: string; zoneId: DeadBodyState['zoneId']; x: number; y: number };
      store.setNearbyBody({
        bodyId: b.bodyId,
        victimName: b.victimName,
        zoneId: b.zoneId,
      });
      const pulse = 0.5 + 0.5 * Math.sin(time * 0.012);
      this.highlightGraphics.lineStyle(6, 0xef4444, 0.75 + pulse * 0.25);
      this.highlightGraphics.strokeCircle(b.x, b.y, 44 + pulse * 10);
    } else {
      store.setNearbyBody(null);
    }

    // 2. Nearest valid Kill Victim for KILL [E] (Impostors only)
    let closestTarget: { sessionId: string; name: string; x: number; y: number } | null = null;
    const isLocalImpostor = store.myRole !== null && isImpostorRole(store.myRole);
    const teammateIds = new Set(store.teammates.map((t) => t.sessionId));
    if (store.phase === 'street' && isLocalImpostor && !localIsGhost && !isHidden) {
      let bestSq = KILL_CONFIG.KILL_RADIUS_PX * KILL_CONFIG.KILL_RADIUS_PX;
      this.avatars.forEach((av, sid) => {
        if (sid === mySid || teammateIds.has(sid)) return;
        if (isGhost(av.player) || av.player.isDisconnected) return;
        if (av.player.hiddenInToiletId !== '') return;
        const dSq = (px - av.player.x) ** 2 + (py - av.player.y) ** 2;
        if (dSq <= bestSq) {
          bestSq = dSq;
          closestTarget = {
            sessionId: sid,
            name: av.player.name,
            x: av.player.x,
            y: av.player.y,
          };
        }
      });
    }
    if (closestTarget) {
      const t = closestTarget as { sessionId: string; name: string; x: number; y: number };
      store.setNearbyKillTarget({ sessionId: t.sessionId, name: t.name });
      const pulse = 0.5 + 0.5 * Math.sin(time * 0.013);
      this.highlightGraphics.lineStyle(5, 0xdc2626, 0.8 + pulse * 0.2);
      this.highlightGraphics.strokeCircle(t.x, t.y, 34 + pulse * 6);
    } else {
      store.setNearbyKillTarget(null);
    }

    // 3. Nearest uninspected Obrodh Slip (Coalition only)
    let closestSlip: { slipId: string; zoneId: ObrodhSlipState['zoneId']; x: number; y: number } | null = null;
    const room = store.room;
    if (
      store.phase === 'street' &&
      !localIsGhost &&
      !isHidden &&
      store.myRole !== null &&
      isCoalitionRole(store.myRole) &&
      room?.state?.obrodhSlips
    ) {
      const nowMs = Date.now();
      let bestSq = 90 * 90;
      room.state.obrodhSlips.forEach((slip, slipId) => {
        if (slip.inspected || nowMs >= slip.expiresAtMs) return;
        const dSq = (px - slip.x) ** 2 + (py - slip.y) ** 2;
        if (dSq <= bestSq) {
          bestSq = dSq;
          closestSlip = {
            slipId,
            zoneId: slip.zoneId,
            x: slip.x,
            y: slip.y,
          };
        }
      });
    }
    if (closestSlip) {
      const s = closestSlip as { slipId: string; zoneId: ObrodhSlipState['zoneId']; x: number; y: number };
      store.setNearbyObrodhSlip({ slipId: s.slipId, zoneId: s.zoneId });
      const pulse = 0.5 + 0.5 * Math.sin(time * 0.01);
      this.highlightGraphics.lineStyle(4, 0xfde047, 0.85);
      this.highlightGraphics.strokeCircle(s.x, s.y, 26 + pulse * 6);
    } else {
      store.setNearbyObrodhSlip(null);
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

  private setupBlackoutOverlay(): void {
    this.createBlackoutTexture('blackout_220', 220);
    this.createBlackoutTexture('blackout_340', 340);

    this.blackoutFill = this.add.graphics();
    this.blackoutFill.setScrollFactor(0);
    this.blackoutFill.setDepth(50);
    this.blackoutFill.setVisible(false);

    this.blackoutMaskCitizen = this.add
      .image(0, 0, 'blackout_220')
      .setScrollFactor(0)
      .setDepth(50.1)
      .setVisible(false);

    this.blackoutMaskSleeper = this.add
      .image(0, 0, 'blackout_340')
      .setScrollFactor(0)
      .setDepth(50.1)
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

    // Crisis fix console beacons (Bus Arson scripted throwers & roaring fire are rendered by BusArsonFireVfx; no flat pulsing circle)
    if (this.arsonGraphics) {
      this.arsonGraphics.clear();
      if (activeSabotage === 'rooppur_grid_trip') {
        // Pulsing cyan-red Cherenkov beacons over both Rooppur consoles
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.012);
        const color = Math.floor(time / 240) % 2 === 0 ? 0x06b6d4 : 0xef4444;
        for (const id of ['rooppur_console_left', 'rooppur_console_right']) {
          const item = getInteractableById(id);
          if (!item) continue;
          this.arsonGraphics.fillStyle(color, 0.18 + pulse * 0.14);
          this.arsonGraphics.fillCircle(item.x, item.y, 44 + pulse * 16);
          this.arsonGraphics.lineStyle(6, color, 0.7 + pulse * 0.3);
          this.arsonGraphics.strokeCircle(item.x, item.y, 44 + pulse * 16);
        }
      } else if (activeSabotage === 'desco_blackout') {
        const breaker = getInteractableById('desco_master_breaker');
        if (breaker) {
          const pulse = 0.5 + 0.5 * Math.sin(time * 0.012);
          this.arsonGraphics.lineStyle(6, 0xfacc15, 0.65 + pulse * 0.35);
          this.arsonGraphics.strokeCircle(breaker.x, breaker.y, 42 + pulse * 14);
        }
      } else if (activeSabotage === 'wasa_flood') {
        const valve = getInteractableById('wasa_pressure_valve');
        if (valve) {
          const pulse = 0.5 + 0.5 * Math.sin(time * 0.01);
          this.arsonGraphics.lineStyle(6, 0x38bdf8, 0.65 + pulse * 0.35);
          this.arsonGraphics.strokeCircle(valve.x, valve.y, 42 + pulse * 14);
        }
      }
    }

    // DESCO Blackout radial darkness cutout centered on local player (340px for all 3 Impostors)
    const showBlackout = activeSabotage === 'desco_blackout';
    const useImpostorMask = myRole !== null && isImpostorRole(myRole);
    const activeImg = useImpostorMask
      ? this.blackoutMaskSleeper
      : this.blackoutMaskCitizen;
    const inactiveImg = useImpostorMask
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
      isRadarOpen,
      cctvViewerCount,
      activeModal,
      phase,
      isDetained: localIsDetained,
      isKilled: localIsKilled,
      curfewFrozenUntil,
      myHiddenInToiletId,
      lastTransitArrival,
      lastKillCommotion,
      localKillFlashSeq,
      lastVentPuff,
      activeSabotage,
    } = useGameStore.getState();
    const localIsGhost = localIsDetained || localIsKilled;
    const nowMs = Date.now();
    const canMove =
      !isMapOpen &&
      !isCctvOpen &&
      !isRadarOpen &&
      activeModal === null &&
      myHiddenInToiletId === '' &&
      curfewFrozenUntil <= nowMs &&
      (phase === 'lobby' || phase === 'street');

    // Camera frustum culling bounds (padded by 150px)
    const camView = this.cameras.main.worldView;
    const pad = 150;
    const viewMinX = camView.x - pad;
    const viewMaxX = camView.x + camView.width + pad;
    const viewMinY = camView.y - pad;
    const viewMaxY = camView.y + camView.height + pad;
    const isRectInView = (r: BoundsRect): boolean =>
      r.x + r.w >= viewMinX &&
      r.x <= viewMaxX &&
      r.y + r.h >= viewMinY &&
      r.y <= viewMaxY;

    // React to public Fast Transit arrivals (ripple + chime)
    if (lastTransitArrival && lastTransitArrival.seq !== this.lastArrivalSeq) {
      this.lastArrivalSeq = lastTransitArrival.seq;
      this.transitToiletController?.spawnArrivalRipple(
        lastTransitArrival,
        camView.x + camView.width / 2,
        camView.y + camView.height / 2,
      );
    }

    // React to Storm Vent smoke puffs at origin & destination (Spec 012 culled)
    if (lastVentPuff && lastVentPuff.seq !== this.lastVentPuffSeq) {
      this.lastVentPuffSeq = lastVentPuff.seq;
      for (const pt of [
        { x: lastVentPuff.fromX, y: lastVentPuff.fromY },
        { x: lastVentPuff.toX, y: lastVentPuff.toY },
      ]) {
        if (!isRectInView({ x: pt.x - 60, y: pt.y - 60, w: 120, h: 120 })) continue;
        const puff = this.add.graphics();
        puff.setPosition(pt.x, pt.y);
        puff.setDepth(15);
        puff.fillStyle(0x94a3b8, 0.72);
        puff.fillCircle(0, 0, 22);
        puff.fillStyle(0xe2e8f0, 0.55);
        puff.fillCircle(-12, -8, 14);
        puff.fillCircle(12, 6, 15);
        this.tweens.add({
          targets: puff,
          scaleX: 2.1,
          scaleY: 2.1,
          alpha: 0,
          duration: 520,
          onComplete: () => puff.destroy(),
        });
      }
    }

    // Procedural WASA flood puddle ripples across flooded zones (Depth 4.5, Spec 012 culled)
    if (this.floodGraphics) {
      this.floodGraphics.clear();
      if (phase === 'street' && activeSabotage === 'wasa_flood') {
        const wave = Math.sin(time * 0.004);
        for (const zId of SABOTAGE_CONFIG.FLOODED_ZONES) {
          const z = getZoneMeta(zId);
          if (!isRectInView(z)) continue;
          this.floodGraphics.fillStyle(0x0369a1, 0.14);
          this.floodGraphics.fillRect(z.x + 12, z.y + 12, z.w - 24, z.h - 24);
          this.floodGraphics.lineStyle(3, 0x7dd3fc, 0.34);
          const cols = 3;
          const rows = 2;
          for (let r = 0; r < rows; r += 1) {
            for (let c = 0; c < cols; c += 1) {
              const px = z.x + z.w * ((c + 0.5) / cols) + wave * 12 * (r % 2 === 0 ? 1 : -1);
              const py = z.y + z.h * ((r + 0.5) / rows);
              if (!isRectInView({ x: px - 60, y: py - 30, w: 120, h: 60 })) continue;
              this.floodGraphics.strokeEllipse(px, py, 86 + wave * 14, 28 + wave * 4);
            }
          }
        }
      }
    }

    // Subtle micro-shake when local player triggers a kill
    if (localKillFlashSeq !== this.lastLocalKillFlashSeq) {
      this.lastLocalKillFlashSeq = localKillFlashSeq;
      if (localKillFlashSeq > 0) {
        this.cameras.main.shake(130, 0.005);
      }
    }

    // React to Kill Commotion (distance-attenuated SFX + comic starburst at Depth 22; no killer ID)
    if (lastKillCommotion && lastKillCommotion.seq !== this.lastCommotionSeq) {
      this.lastCommotionSeq = lastKillCommotion.seq;
      const dist = Math.hypot(
        lastKillCommotion.x - (camView.x + camView.width / 2),
        lastKillCommotion.y - (camView.y + camView.height / 2),
      );
      if (dist <= lastKillCommotion.radiusPx) {
        const ratio = Math.min(1, dist / Math.max(1, lastKillCommotion.radiusPx));
        playKillImpactSfx(lastKillCommotion.loud, ratio);
      }
      if (
        isRectInView({
          x: lastKillCommotion.x - 100,
          y: lastKillCommotion.y - 100,
          w: 200,
          h: 200,
        })
      ) {
        const burst = this.add.graphics();
        burst.setPosition(lastKillCommotion.x, lastKillCommotion.y);
        burst.setDepth(22);

        // Expanding dust ring
        burst.lineStyle(lastKillCommotion.loud ? 6 : 4, 0xe9e5da, 0.85);
        burst.strokeCircle(0, 0, lastKillCommotion.loud ? 54 : 40);

        // 8-point jagged comic starburst polygon (#C84B3B fill, #E9E5DA inner flash, #090d16 stroke)
        const outerPts: Phaser.Math.Vector2[] = [];
        const innerPts: Phaser.Math.Vector2[] = [];
        const outerR = lastKillCommotion.loud ? 58 : 44;
        const midR = lastKillCommotion.loud ? 30 : 22;
        for (let i = 0; i < 16; i += 1) {
          const angle = (i / 16) * Math.PI * 2;
          const r = i % 2 === 0 ? outerR : midR;
          outerPts.push(new Phaser.Math.Vector2(Math.cos(angle) * r, Math.sin(angle) * r));
          innerPts.push(
            new Phaser.Math.Vector2(
              Math.cos(angle) * r * 0.56,
              Math.sin(angle) * r * 0.56,
            ),
          );
        }
        burst.fillStyle(0xc84b3b, 0.96);
        burst.fillPoints(outerPts, true);
        burst.lineStyle(4, 0x090d16, 1);
        burst.strokePoints(outerPts, true);
        burst.fillStyle(0xe9e5da, 0.95);
        burst.fillPoints(innerPts, true);

        burst.setScale(0.3);
        this.tweens.add({
          targets: burst,
          scale: 1.25,
          alpha: 0,
          duration: 420,
          ease: 'Cubic.easeOut',
          onComplete: () => burst.destroy(),
        });

        const popLabel = lastKillCommotion.loud ? 'গণ্ডগোল!' : 'গুম!';
        const popText = this.add
          .text(lastKillCommotion.x, lastKillCommotion.y - 12, popLabel, {
            fontFamily: 'Hind Siliguri, Fredoka, sans-serif',
            fontSize: lastKillCommotion.loud ? '28px' : '22px',
            fontStyle: 'bold',
            color: lastKillCommotion.loud ? '#fef08a' : '#ffffff',
            stroke: '#090d16',
            strokeThickness: 6,
          })
          .setOrigin(0.5)
          .setDepth(24);
        this.tweens.add({
          targets: popText,
          y: lastKillCommotion.y - 38,
          alpha: 0,
          duration: 550,
          ease: 'Cubic.easeOut',
          onComplete: () => popText.destroy(),
        });
      }
    }

    if (this.cctvLedGraphics) {
      this.cctvLedGraphics.clear();
      const watching = cctvViewerCount > 0;
      const blinkOn = watching && Math.floor(time / 350) % 2 === 0;
      for (const pt of this.wallCameraCoords) {
        if (!isRectInView({ x: pt.x - 20, y: pt.y - 20, w: 40, h: 40 })) {
          continue;
        }
        const lx = pt.x + 10;
        const ly = pt.y;
        if (blinkOn) {
          this.cctvLedGraphics.fillStyle(0xef4444, 0.35);
          this.cctvLedGraphics.fillCircle(lx, ly, 11);
          this.cctvLedGraphics.fillStyle(0xef4444, 1);
          this.cctvLedGraphics.fillCircle(lx, ly, 4.5);
        } else {
          this.cctvLedGraphics.fillStyle(watching ? 0x7f1d1d : 0x334155, 1);
          this.cctvLedGraphics.fillCircle(lx, ly, 3.5);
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
    const storeSnapshot = useGameStore.getState();
    const mySid = storeSnapshot.mySessionId;
    const completedCount = storeSnapshot.completedTasks.length;

    if (
      phase === 'street' &&
      completedCount > this.lastCompletedTaskCount &&
      mySid
    ) {
      const localAv = this.avatars.get(mySid);
      if (localAv) {
        this.spawnFloatingText(
          localAv.container.x,
          localAv.container.y - 62,
          'TASK DONE!',
          '#4ade80',
        );
      }
    }
    this.lastCompletedTaskCount = completedCount;

    if (phase === 'lobby') {
      this.hadCompletedTongiNesha = false;
      this.neshaSmokeUntilMs = 0;
      this.neshaSmokeNextAtMs = 0;
      this.hadCompletedTongiRoom = false;
      this.roomHeartsUntilMs = 0;
      this.roomHeartsNextAtMs = 0;
      this.roomGlowCircle?.destroy();
      this.roomGlowCircle = null;
    } else {
      const hasNeshaDone = storeSnapshot.completedTasks.includes('tongi_bosti_nesha');
      if (phase === 'street' && hasNeshaDone && !this.hadCompletedTongiNesha) {
        this.neshaSmokeUntilMs = time + 3_500;
        this.neshaSmokeNextAtMs = time;
      }
      this.hadCompletedTongiNesha = hasNeshaDone;

      const hasRoomDone = storeSnapshot.completedTasks.includes('tongi_bosti_room');
      if (phase === 'street' && hasRoomDone && !this.hadCompletedTongiRoom) {
        this.roomHeartsUntilMs = time + 3_000;
        this.roomHeartsNextAtMs = time;
      }
      this.hadCompletedTongiRoom = hasRoomDone;
    }

    if (phase === 'street' && time < this.roomHeartsUntilMs) {
      const roomPt = getInteractableById('tongi_bosti_room');
      if (roomPt) {
        const hx = roomPt.x;
        const hy = roomPt.y;
        const camView = this.cameras.main.worldView;
        const inView =
          hx >= camView.x - 150 &&
          hx <= camView.right + 150 &&
          hy >= camView.y - 150 &&
          hy <= camView.bottom + 150;
        if (inView) {
          if (!this.roomGlowCircle) {
            this.roomGlowCircle = this.add
              .circle(hx, hy - 18, 42, 0xe11d48, 0.24)
              .setDepth(17);
          }
          const rem = Math.max(0, (this.roomHeartsUntilMs - time) / 3_000);
          this.roomGlowCircle.setAlpha(
            (0.18 + Math.sin(time * 0.014) * 0.08) * rem,
          );

          if (time >= this.roomHeartsNextAtMs) {
            this.roomHeartsNextAtMs = time + 600;
            const offsetX = (Math.random() - 0.5) * 32;
            const heart = this.add
              .text(hx + offsetX, hy - 28, '♥', {
                fontFamily: 'Fredoka, sans-serif',
                fontSize: '20px',
                color: '#fb7185',
                stroke: '#090d16',
                strokeThickness: 3,
              })
              .setOrigin(0.5)
              .setDepth(19);
            this.tweens.add({
              targets: heart,
              y: hy - 74 - Math.random() * 14,
              x: hx + offsetX + (Math.random() - 0.5) * 18,
              alpha: 0,
              scale: 1.35,
              duration: 950,
              ease: 'Quad.easeOut',
              onComplete: () => heart.destroy(),
            });
          }
        }
      }
    } else if (this.roomGlowCircle) {
      this.roomGlowCircle.destroy();
      this.roomGlowCircle = null;
    }

    if (
      phase === 'street' &&
      time < this.neshaSmokeUntilMs &&
      time >= this.neshaSmokeNextAtMs &&
      mySid
    ) {
      this.neshaSmokeNextAtMs = time + 620;
      const localAv = this.avatars.get(mySid);
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const camView = this.cameras.main.worldView;
        if (
          px >= camView.x - 150 &&
          px <= camView.right + 150 &&
          py >= camView.y - 150 &&
          py <= camView.bottom + 150
        ) {
          const offsetX = (Math.random() - 0.5) * 18;
          const puff = this.add
            .circle(px + offsetX, py - 42, 7 + Math.random() * 4, 0xe2e8f0, 0.72)
            .setStrokeStyle(1.5, 0x090d16, 0.45)
            .setDepth(18);
          this.tweens.add({
            targets: puff,
            y: py - 78 - Math.random() * 12,
            x: px + offsetX + (Math.random() - 0.5) * 14,
            scale: 1.6,
            alpha: 0,
            duration: 950,
            ease: 'Quad.easeOut',
            onComplete: () => puff.destroy(),
          });
        }
      }
    }

    this.avatars.forEach((avatar, sessionId) => {
      const dx = avatar.player.x - avatar.container.x;
      const dy = avatar.player.y - avatar.container.y;
      const distSqToTarget = dx * dx + dy * dy;
      const teleported = distSqToTarget > 300 * 300;
      if (teleported) {
        if (phase === 'street') {
          this.spawnSmokePuff(avatar.container.x, avatar.container.y);
          this.spawnSmokePuff(avatar.player.x, avatar.player.y);
        }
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

      const stepDx = avatar.container.x - avatar.prevX;
      const stepDy = avatar.container.y - avatar.prevY;
      const stepDist = Math.hypot(stepDx, stepDy);
      const speedPxPerSec =
        !teleported && delta > 0 ? (stepDist / delta) * 1000 : 0;

      avatar.prevX = avatar.container.x;
      avatar.prevY = avatar.container.y;

      const disconnected = Boolean(avatar.player.isDisconnected);
      const isFrozen =
        typeof avatar.player.curfewFrozenUntil === 'number' &&
        avatar.player.curfewFrozenUntil > nowMs;

      if (phase === 'street') {
        if (avatar.player.walletTk > avatar.lastWalletTk) {
          const deltaTk = Math.round(
            avatar.player.walletTk - avatar.lastWalletTk,
          );
          if (deltaTk > 0) {
            this.spawnFloatingText(
              avatar.container.x,
              avatar.container.y - 56,
              deltaTk === 800 ? '+৳800 bKASH' : `+৳${deltaTk}`,
              deltaTk === 800 ? '#f472b6' : '#fde047',
            );
          }
        }
        if (isFrozen && !avatar.wasFrozen) {
          this.spawnFloatingText(
            avatar.container.x,
            avatar.container.y - 76,
            'CURFEW HOLD!',
            '#f87171',
          );
        }
      }
      avatar.lastWalletTk = avatar.player.walletTk;
      avatar.wasFrozen = isFrozen;

      avatar.container.setDepth(10 + avatar.container.y * 0.001);
      const faceDir = avatar.player.facingLeft ? -1 : 1;

      if (speedPxPerSec > 15) {
        avatar.walkPhase += dtSec * 14;
        const swing = Math.sin(avatar.walkPhase);
        avatar.leftFoot.setY(swing * 4.5);
        avatar.rightFoot.setY(-swing * 4.5);
        avatar.bodyGroup.setY(-Math.abs(swing) * 3);
        avatar.bodyGroup.setAngle(swing * 3);
        avatar.bodyGroup.setScale(faceDir, 1);

        if (!isGhost(avatar.player)) {
          avatar.dustTimerMs += delta;
          if (avatar.dustTimerMs >= 180) {
            avatar.dustTimerMs = 0;
            this.spawnDustPuff(
              avatar.container.x,
              avatar.container.y + 24,
            );
          }
          if (
            phase === 'street' &&
            avatar.player.footprintTrailUntilMs > nowMs
          ) {
            avatar.footprintTimerMs += delta;
            if (avatar.footprintTimerMs >= 220) {
              avatar.footprintTimerMs = 0;
              avatar.footprintSide *= -1;
              if (this.footprints.length >= 60) {
                this.footprints.shift();
              }
              this.footprints.push({
                x: avatar.container.x,
                y: avatar.container.y + 20,
                angle: Math.atan2(stepDy, stepDx),
                bornAt: nowMs,
                side: avatar.footprintSide,
              });
            }
          }
          if (sessionId === mySid) {
            playStep();
          }
        }
      } else {
        avatar.dustTimerMs = 0;
        avatar.leftFoot.setY(Phaser.Math.Linear(avatar.leftFoot.y, 0, alpha));
        avatar.rightFoot.setY(Phaser.Math.Linear(avatar.rightFoot.y, 0, alpha));
        avatar.bodyGroup.setY(Phaser.Math.Linear(avatar.bodyGroup.y, 0, alpha));
        avatar.bodyGroup.setAngle(
          Phaser.Math.Linear(avatar.bodyGroup.angle, 0, alpha),
        );
        avatar.idlePhase += dtSec * 3.2;
        const breathY = 1.01 + Math.sin(avatar.idlePhase) * 0.01;
        avatar.bodyGroup.setScale(faceDir, breathY);
      }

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

      const hiddenInToilet = Boolean(avatar.player.hiddenInToiletId);
      if (hiddenInToilet) {
        avatar.container.setVisible(false);
        return;
      }

      if (isGhost(avatar.player)) {
        avatar.container.setVisible(localIsGhost);
        avatar.container.setAlpha(disconnected ? 0.35 : 0.45);
        avatar.ghostHalo.setVisible(true);
        avatar.ghostHalo.setY(haloBob);
      } else {
        avatar.container.setVisible(true);
        avatar.container.setAlpha(disconnected ? 0.6 : 1);
        avatar.ghostHalo.setVisible(false);
      }
    });

    // Frustum-cull Dead Bodies (Spec 012)
    this.bodyVisuals.forEach((b) => {
      const visible = isRectInView(b.bounds);
      b.shadow.setVisible(visible);
      b.container.setVisible(visible);
    });

    // Pulsing beacons ONLY for local player's assigned incomplete tasks / active chain steps (Spec 012 culled)
    if (this.taskBeaconGraphics) {
      this.taskBeaconGraphics.clear();
      if (phase === 'street') {
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.006);
        for (const item of INTERACTABLES) {
          if (item.kind !== 'task') continue;
          const tDef = findAssignedTaskAtInteractable(
            item.id,
            storeSnapshot.assignedTasks,
            storeSnapshot.completedTasks,
            storeSnapshot.taskSteps,
          );
          if (!tDef) {
            continue;
          }
          if (!isRectInView({ x: item.x - 60, y: item.y - 60, w: 120, h: 120 })) {
            continue;
          }
          if (tDef.isChain) {
            this.taskBeaconGraphics.lineStyle(5, 0xf59e0b, 0.45 + pulse * 0.45);
            this.taskBeaconGraphics.strokeCircle(item.x, item.y, 30 + pulse * 10);
            this.taskBeaconGraphics.lineStyle(3, 0xfef08a, 0.7);
            this.taskBeaconGraphics.strokeCircle(item.x, item.y, 20 + pulse * 4);
            this.taskBeaconGraphics.fillStyle(0xf59e0b, 0.95);
            this.taskBeaconGraphics.fillCircle(item.x, item.y, 7);
          } else {
            this.taskBeaconGraphics.lineStyle(4, 0xfacc15, 0.35 + pulse * 0.45);
            this.taskBeaconGraphics.strokeCircle(item.x, item.y, 26 + pulse * 8);
            this.taskBeaconGraphics.fillStyle(0xfacc15, 0.9);
            this.taskBeaconGraphics.fillCircle(item.x, item.y, 6);
          }
        }
      }
    }

    // Render pooled fading shoeprints (Depth 5.2, frustum-culled)
    if (this.footprintGraphics) {
      this.footprintGraphics.clear();
      const maxAge = KILL_CONFIG.FOOTPRINT_DURATION_MS;
      const kept: typeof this.footprints = [];
      for (const fp of this.footprints) {
        const age = nowMs - fp.bornAt;
        if (age >= maxAge) continue;
        kept.push(fp);
        if (!isRectInView({ x: fp.x - 16, y: fp.y - 16, w: 32, h: 32 })) {
          continue;
        }
        const alphaFp = Math.max(0, 1 - age / maxAge) * 0.58;
        const perpX = -Math.sin(fp.angle) * 6 * fp.side;
        const perpY = Math.cos(fp.angle) * 6 * fp.side;
        this.footprintGraphics.fillStyle(0x090d16, alphaFp);
        this.footprintGraphics.fillCircle(fp.x + perpX, fp.y + perpY, 4.5);
        this.footprintGraphics.fillCircle(
          fp.x + perpX + Math.cos(fp.angle) * 4,
          fp.y + perpY + Math.sin(fp.angle) * 4,
          3.2,
        );
      }
      this.footprints = kept;
    }

    // Render active Obrodh barricade tape (Depth 6.2, frustum-culled)
    if (this.obrodhGraphics) {
      this.obrodhGraphics.clear();
      const obrodhId = storeSnapshot.activeObrodhInteractableId;
      if (obrodhId !== '' && storeSnapshot.obrodhExpiresAtMs > nowMs) {
        const target = getInteractableById(obrodhId);
        if (
          target &&
          isRectInView({ x: target.x - 60, y: target.y - 60, w: 120, h: 120 })
        ) {
          this.obrodhGraphics.lineStyle(10, 0xdc2626, 0.92);
          this.obrodhGraphics.beginPath();
          this.obrodhGraphics.moveTo(target.x - 36, target.y - 26);
          this.obrodhGraphics.lineTo(target.x + 36, target.y + 26);
          this.obrodhGraphics.moveTo(target.x + 36, target.y - 26);
          this.obrodhGraphics.lineTo(target.x - 36, target.y + 26);
          this.obrodhGraphics.strokePath();
          this.obrodhGraphics.lineStyle(4, 0xfacc15, 0.95);
          this.obrodhGraphics.strokeCircle(target.x, target.y, 40);
        }
      }
    }

    // Render glowing yellow Obrodh Slip markers (Depth 5.8, frustum-culled)
    if (this.slipGraphics) {
      this.slipGraphics.clear();
      const slips = storeSnapshot.room?.state?.obrodhSlips;
      if (slips && phase === 'street') {
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.008);
        slips.forEach((slip) => {
          if (slip.inspected || nowMs >= slip.expiresAtMs) return;
          if (!isRectInView({ x: slip.x - 32, y: slip.y - 32, w: 64, h: 64 })) {
            return;
          }
          this.slipGraphics!.fillStyle(0xfef08a, 0.92);
          this.slipGraphics!.lineStyle(3, 0x090d16, 1);
          this.slipGraphics!.fillRoundedRect(slip.x - 12, slip.y - 9, 24, 18, 3);
          this.slipGraphics!.strokeRoundedRect(slip.x - 12, slip.y - 9, 24, 18, 3);
          this.slipGraphics!.lineStyle(2.5, 0xfacc15, 0.4 + pulse * 0.45);
          this.slipGraphics!.strokeCircle(slip.x, slip.y, 18 + pulse * 6);
        });
      }
    }

    // Update animated boom-barrier gates & Public Toilet occupancy badges (frustum-culled)
    const alivePlayerPositions: Array<{ x: number; y: number }> = [];
    const occupiedToiletIds = new Set<string>();
    this.avatars.forEach((av) => {
      if (av.player.hiddenInToiletId) {
        occupiedToiletIds.add(av.player.hiddenInToiletId);
      } else if (!isGhost(av.player) && !av.player.isDisconnected) {
        alivePlayerPositions.push({ x: av.container.x, y: av.container.y });
      }
    });
    this.boomGateController?.update(dtSec, alivePlayerPositions, isRectInView);
    this.transitToiletController?.update(time, occupiedToiletIds, isRectInView);

    // Update realistic Bus Arson fire/petrol slick & Army Patrol Jeep VFX (Spec 012 culled)
    const storeForVfx = useGameStore.getState();
    const roomState = storeForVfx.room?.state;
    const camCenterX = camView.x + camView.width / 2;
    const camCenterY = camView.y + camView.height / 2;

    this.busArsonFireVfx?.update({
      active: phase === 'street' && storeForVfx.activeSabotage === 'bus_arson',
      sabotageEndsAt: storeForVfx.sabotageEndsAt,
      nowMs,
      time,
      deltaMs: delta,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      camCenterX,
      camCenterY,
    });

    this.shahbaghWallMurals?.update({
      murals: storeForVfx.shahbaghMurals,
      postedEvent: storeForVfx.lastShahbaghMuralPosted,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
    });

    this.armyPatrolVfx?.update({
      active: Boolean(roomState?.patrolActive) && phase === 'street',
      targetX: roomState?.patrolX ?? 0,
      targetY: roomState?.patrolY ?? 0,
      isBlackout: storeForVfx.activeSabotage === 'desco_blackout',
      lastCurfewStoppedAt: storeForVfx.lastCurfewStoppedAt,
      nowMs,
      time,
      deltaMs: delta,
      alpha,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      camCenterX,
      camCenterY,
    });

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

    // Smart walk-under fade + camera frustum culling for the 6 illustrated core zones
    const localAv = mySid ? this.avatars.get(mySid) : undefined;
    const szCore = getZoneMeta('shahbagh');
    const kz = getZoneMeta('karwan_bazar');
    const secZ = getZoneMeta('secretariat');
    const tz = getZoneMeta('local_thana');
    const bz = getZoneMeta('bus_stand');
    const wz = getZoneMeta('ward_office');

    let currentOverheadAlpha = 0.92;
    if (isRectInView(szCore)) {
      if (this.shahbaghOverheadImage) {
        let targetAlpha = 0.92;
        if (localAv) {
          const px = localAv.container.x;
          const py = localAv.container.y;
          const inShahbagh =
            px >= szCore.x &&
            px <= szCore.x + szCore.w &&
            py >= szCore.y &&
            py <= szCore.y + szCore.h;
          const inMrtBand =
            px >= szCore.x + szCore.w * 0.41 && px <= szCore.x + szCore.w * 0.59;
          const inSuhrawardyCanopy =
            px > szCore.x + szCore.w * 0.62 && py > szCore.y + szCore.h * 0.62;
          if (inShahbagh && (inMrtBand || inSuhrawardyCanopy)) {
            targetAlpha = 0.4;
          }
        }
        currentOverheadAlpha = Phaser.Math.Linear(
          this.shahbaghOverheadImage.alpha,
          targetAlpha,
          Math.min(1, dtSec * 8),
        );
        this.shahbaghOverheadImage.setAlpha(currentOverheadAlpha);
      }
      this.metroController?.update(
        Date.now(),
        currentOverheadAlpha,
        localAv?.player.currentZone ?? null,
      );
    }

    if (isRectInView(kz)) {
      this.karwanTrainController?.update(
        Date.now(),
        localAv?.player.currentZone ?? null,
      );
      if (this.karwanOverheadImage) {
        let targetAlpha = 0.9;
        if (localAv) {
          const px = localAv.container.x;
          const py = localAv.container.y;
          const underCanopies =
            px >= kz.x + kz.w * 0.28 &&
            px <= kz.x + kz.w * 0.82 &&
            py >= kz.y + kz.h * 0.04 &&
            py <= kz.y + kz.h * 0.58;
          if (underCanopies) {
            targetAlpha = 0.38;
          }
        }
        this.karwanOverheadImage.setAlpha(
          Phaser.Math.Linear(
            this.karwanOverheadImage.alpha,
            targetAlpha,
            Math.min(1, dtSec * 8),
          ),
        );
      }
    }

    if (isRectInView(secZ)) {
      const isFlagWindBoosted =
        (roomState?.returnPanic ?? 0) >= 50 ||
        roomState?.rallyZoneId === 'secretariat';
      this.parliamentFlagController?.update(Date.now(), isFlagWindBoosted);
      if (this.secretariatOverheadImage) {
        let targetAlpha = 0.92;
        if (localAv) {
          const px = localAv.container.x;
          const py = localAv.container.y;
          const inSec =
            px >= secZ.x &&
            px <= secZ.x + secZ.w &&
            py >= secZ.y &&
            py <= secZ.y + secZ.h;
          const nearCornerTree =
            py > secZ.y + secZ.h * 0.72 &&
            (px < secZ.x + secZ.w * 0.3 || px > secZ.x + secZ.w * 0.7);
          if (inSec && nearCornerTree) {
            targetAlpha = 0.48;
          }
        }
        this.secretariatOverheadImage.setAlpha(
          Phaser.Math.Linear(
            this.secretariatOverheadImage.alpha,
            targetAlpha,
            Math.min(1, dtSec * 8),
          ),
        );
      }
    }

    if (isRectInView(tz)) {
      this.thanaPrisonerController?.update(
        Date.now(),
        localAv?.container.x ?? -9999,
        localAv?.container.y ?? -9999,
      );
      if (this.thanaOverheadImage) {
        let targetAlpha = 0.92;
        if (localAv) {
          const px = localAv.container.x;
          const py = localAv.container.y;
          const inThana =
            px >= tz.x && px <= tz.x + tz.w && py >= tz.y && py <= tz.y + tz.h;
          if (inThana && px > tz.x + tz.w * 0.65 && py < tz.y + tz.h * 0.35) {
            targetAlpha = 0.45;
          }
        }
        this.thanaOverheadImage.setAlpha(
          Phaser.Math.Linear(
            this.thanaOverheadImage.alpha,
            targetAlpha,
            Math.min(1, dtSec * 8),
          ),
        );
      }
    }

    if (isRectInView(bz) && this.busStandOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const underCanopy =
          px >= bz.x + bz.w * 0.5 &&
          px <= bz.x + bz.w * 0.96 &&
          py >= bz.y + bz.h * 0.5 &&
          py <= bz.y + bz.h * 0.88;
        if (underCanopy) {
          targetAlpha = 0.36;
        }
      }
      this.busStandOverheadImage.setAlpha(
        Phaser.Math.Linear(
          this.busStandOverheadImage.alpha,
          targetAlpha,
          Math.min(1, dtSec * 8),
        ),
      );
    }

    if (isRectInView(wz) && this.wardOfficeOverheadImage) {
      let targetAlpha = 0.92;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inWard =
          px >= wz.x && px <= wz.x + wz.w && py >= wz.y && py <= wz.y + wz.h;
        if (inWard) {
          const rx = (px - wz.x) / wz.w;
          const ry = (py - wz.y) / wz.h;
          const underTcbCanopy =
            rx >= 0.5 && rx <= 0.96 && ry >= 0.04 && ry <= 0.38;
          const nearLeftFoliage = rx < 0.22;
          const underLeftAwning = rx < 0.34 && ry > 0.45;
          const underRightTrees = rx > 0.7 && ry > 0.62;
          if (
            underTcbCanopy ||
            nearLeftFoliage ||
            underLeftAwning ||
            underRightTrees
          ) {
            targetAlpha = 0.36;
          }
        }
      }
      this.wardOfficeOverheadImage.setAlpha(
        Phaser.Math.Linear(
          this.wardOfficeOverheadImage.alpha,
          targetAlpha,
          Math.min(1, dtSec * 8),
        ),
      );
    }

    // Smart walk-under fade for SMUCT adda shade canopy & outer foliage edges
    const smz = getZoneMeta('smuct_campus');
    if (isRectInView(smz) && this.smuctOverheadImage) {
      let targetAlpha = 0.92;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inSmuct =
          px >= smz.x &&
          px <= smz.x + smz.w &&
          py >= smz.y &&
          py <= smz.y + smz.h;
        if (inSmuct) {
          const rx = (px - smz.x) / smz.w;
          const ry = (py - smz.y) / smz.h;
          const underAddaCanopy =
            rx >= 0.18 && rx <= 0.44 && ry >= 0.66 && ry <= 0.9;
          const nearOuterFoliage = rx < 0.12 || rx > 0.88;
          if (underAddaCanopy || nearOuterFoliage) {
            targetAlpha = 0.38;
          }
        }
      }
      this.smuctOverheadImage.setAlpha(
        Phaser.Math.Linear(
          this.smuctOverheadImage.alpha,
          targetAlpha,
          Math.min(1, dtSec * 8),
        ),
      );
    }

    // Smart walk-under fade + live neon/twilight glow for Gulshan-2 Circle & VIP Night Club
    const gz = getZoneMeta('gulshan_circle');
    const gzVisible = isRectInView(gz);
    const isBlackout = storeSnapshot.activeSabotage === 'desco_blackout';
    this.gulshanAmbientController?.update(time, gzVisible, isBlackout);
    this.nightClubNpcsController?.update(
      nowMs,
      delta,
      isBlackout,
      gzVisible,
      localAv?.container.x ?? -9999,
      localAv?.container.y ?? -9999,
    );
    if (gzVisible && this.gulshanOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inGulshan =
          px >= gz.x && px <= gz.x + gz.w && py >= gz.y && py <= gz.y + gz.h;
        if (inGulshan) {
          const rx = (px - gz.x) / gz.w;
          const ry = (py - gz.y) / gz.h;
          const underCafeUmbrellas =
            rx >= 0.05 && rx <= 0.33 && ry >= 0.72 && ry <= 0.95;
          const underClubTruss =
            rx >= 0.62 && rx <= 0.99 && ry >= 0.48 && ry <= 0.95;
          if (underCafeUmbrellas || underClubTruss) {
            targetAlpha = 0.42;
          }
        }
      }
      this.gulshanOverheadImage.setAlpha(
        Phaser.Math.Linear(
          this.gulshanOverheadImage.alpha,
          targetAlpha,
          Math.min(1, dtSec * 8),
        ),
      );
    }

    // Smart walk-under fade + ambient radar/X-ray glow for HSIA Airport Terminal 3
    const hsiaZ = getZoneMeta('hsia_airport');
    const hsiaVisible = isRectInView(hsiaZ);
    this.hsiaAmbientController?.update(time, hsiaVisible, isBlackout);
    if (hsiaVisible && this.hsiaOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inHsia =
          px >= hsiaZ.x &&
          px <= hsiaZ.x + hsiaZ.w &&
          py >= hsiaZ.y &&
          py <= hsiaZ.y + hsiaZ.h;
        if (inHsia) {
          const rx = (px - hsiaZ.x) / hsiaZ.w;
          const ry = (py - hsiaZ.y) / hsiaZ.h;
          if (rx >= 0.5 && rx <= 0.94 && ry >= 0.61 && ry <= 0.69) {
            targetAlpha = 0.38;
          }
        }
      }
      this.hsiaOverheadImage.setAlpha(
        Phaser.Math.Linear(
          this.hsiaOverheadImage.alpha,
          targetAlpha,
          Math.min(1, dtSec * 8),
        ),
      );
    }

    // Smart walk-under fade + ambient radar/searchlight glow for Dhaka Army Cantonment
    const cantZ = getZoneMeta('army_cantonment');
    const cantVisible = isRectInView(cantZ);
    this.cantonmentAmbientController?.update(time, cantVisible, isBlackout);
    if (cantVisible && this.cantonmentOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inCant =
          px >= cantZ.x &&
          px <= cantZ.x + cantZ.w &&
          py >= cantZ.y &&
          py <= cantZ.y + cantZ.h;
        if (inCant) {
          const rx = (px - cantZ.x) / cantZ.w;
          const ry = (py - cantZ.y) / cantZ.h;
          if (rx >= 0.34 && rx <= 0.66 && ry >= 0.79 && ry <= 0.98) {
            targetAlpha = 0.4;
          }
        }
      }
      const nextAlpha = Phaser.Math.Linear(
        this.cantonmentOverheadImage.alpha,
        targetAlpha,
        Math.min(1, dtSec * 8),
      );
      this.cantonmentOverheadImage.setAlpha(nextAlpha);
      this.cantonmentGateHeaderText?.setAlpha(nextAlpha);
    }

    // Smart walk-under fade + cooling-tower steam / Cherenkov core / Padma ripples for Rooppur
    const rooppurZ = getZoneMeta('rooppur_atomic');
    const rooppurVisible = isRectInView(rooppurZ);
    this.rooppurAmbienceController?.update(
      nowMs,
      delta,
      rooppurVisible,
      storeSnapshot.activeSabotage,
    );
    if (rooppurVisible && this.rooppurOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inRooppur =
          px >= rooppurZ.x &&
          px <= rooppurZ.x + rooppurZ.w &&
          py >= rooppurZ.y &&
          py <= rooppurZ.y + rooppurZ.h;
        if (inRooppur) {
          const rx = (px - rooppurZ.x) / rooppurZ.w;
          const ry = (py - rooppurZ.y) / rooppurZ.h;
          const underEastGate =
            rx >= 0.82 && rx <= 0.95 && ry >= 0.39 && ry <= 0.62;
          const underPipeGantry =
            rx >= 0.51 && rx <= 0.7 && ry >= 0.23 && ry <= 0.36;
          if (underEastGate || underPipeGantry) {
            targetAlpha = 0.4;
          }
        }
      }
      const nextAlpha = Phaser.Math.Linear(
        this.rooppurOverheadImage.alpha,
        targetAlpha,
        Math.min(1, dtSec * 8),
      );
      this.rooppurOverheadImage.setAlpha(nextAlpha);
      this.rooppurGateHeaderText?.setAlpha(nextAlpha);
    }

    // Smart walk-under fade + Buriganga river ripples for Sadarghat Launch Terminal
    const sadarZ = getZoneMeta('sadarghat');
    const sadarVisible = isRectInView(sadarZ);
    this.sadarghatWaterController?.update(
      nowMs,
      localAv?.player.currentZone ?? null,
      isBlackout,
      sadarVisible,
    );
    if (sadarVisible && this.sadarghatOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inSadar =
          px >= sadarZ.x &&
          px <= sadarZ.x + sadarZ.w &&
          py >= sadarZ.y &&
          py <= sadarZ.y + sadarZ.h;
        if (inSadar) {
          const rx = (px - sadarZ.x) / sadarZ.w;
          const ry = (py - sadarZ.y) / sadarZ.h;
          const underLeftShed =
            rx >= 0.28 && rx <= 0.47 && ry >= 0.5 && ry <= 0.67;
          const underRightShed =
            rx >= 0.53 && rx <= 0.72 && ry >= 0.5 && ry <= 0.67;
          if (underLeftShed || underRightShed) {
            targetAlpha = 0.4;
          }
        }
      }
      const nextAlpha = Phaser.Math.Linear(
        this.sadarghatOverheadImage.alpha,
        targetAlpha,
        Math.min(1, dtSec * 8),
      );
      this.sadarghatOverheadImage.setAlpha(nextAlpha);
      this.sadarghatShedLeftText?.setAlpha(nextAlpha);
      this.sadarghatShedRightText?.setAlpha(nextAlpha);
    }

    // Smart walk-under fade + Kadam Foara fountain ripples for Bangladesh High Court
    const hcZ = getZoneMeta('high_court');
    const hcVisible = isRectInView(hcZ);
    this.highCourtAmbienceController?.update(nowMs, hcVisible);
    if (hcVisible && this.highCourtOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inHc =
          px >= hcZ.x &&
          px <= hcZ.x + hcZ.w &&
          py >= hcZ.y &&
          py <= hcZ.y + hcZ.h;
        if (inHc) {
          const rx = (px - hcZ.x) / hcZ.w;
          const ry = (py - hcZ.y) / hcZ.h;
          if (rx >= 0.36 && rx <= 0.64 && ry >= 0.73 && ry <= 0.99) {
            targetAlpha = 0.4;
          }
        }
      }
      const nextAlpha = Phaser.Math.Linear(
        this.highCourtOverheadImage.alpha,
        targetAlpha,
        Math.min(1, dtSec * 8),
      );
      this.highCourtOverheadImage.setAlpha(nextAlpha);
      this.highCourtArchHeaderText?.setAlpha(nextAlpha);
    }

    // Smart walk-under fade + SCADA glow & transformer micro-arcs for DESCO Main Office
    const descoZ = getZoneMeta('desco_hq');
    const descoVisible = isRectInView(descoZ);
    this.descoAmbienceController?.update(nowMs, descoVisible, isBlackout);
    if (descoVisible && this.descoOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inDesco =
          px >= descoZ.x &&
          px <= descoZ.x + descoZ.w &&
          py >= descoZ.y &&
          py <= descoZ.y + descoZ.h;
        if (inDesco) {
          const rx = (px - descoZ.x) / descoZ.w;
          const ry = (py - descoZ.y) / descoZ.h;
          const underNorthGantry =
            rx >= 0.36 && rx <= 0.64 && ry >= 0.14 && ry <= 0.32;
          const underSubstationGantries =
            rx >= 0.51 && rx <= 0.95 && ry >= 0.58 && ry <= 0.91;
          if (underNorthGantry || underSubstationGantries) {
            targetAlpha = 0.4;
          }
        }
      }
      const nextAlpha = Phaser.Math.Linear(
        this.descoOverheadImage.alpha,
        targetAlpha,
        Math.min(1, dtSec * 8),
      );
      this.descoOverheadImage.setAlpha(nextAlpha);
      this.descoGateHeaderText?.setAlpha(nextAlpha);
    }

    // Smart walk-under fade + clarifier swirl & pump telemetry for WASA Main Office
    const wasaZ = getZoneMeta('wasa_hq');
    const wasaVisible = isRectInView(wasaZ);
    this.wasaAmbienceController?.update(
      nowMs,
      wasaVisible,
      isBlackout,
      storeSnapshot.activeSabotage,
    );
    if (wasaVisible && this.wasaOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inWasa =
          px >= wasaZ.x &&
          px <= wasaZ.x + wasaZ.w &&
          py >= wasaZ.y &&
          py <= wasaZ.y + wasaZ.h;
        if (inWasa) {
          const rx = (px - wasaZ.x) / wasaZ.w;
          const ry = (py - wasaZ.y) / wasaZ.h;
          if (rx >= 0.33 && rx <= 0.67 && ry >= 0.18 && ry <= 0.38) {
            targetAlpha = 0.4;
          }
        }
      }
      const nextAlpha = Phaser.Math.Linear(
        this.wasaOverheadImage.alpha,
        targetAlpha,
        Math.min(1, dtSec * 8),
      );
      this.wasaOverheadImage.setAlpha(nextAlpha);
      this.wasaGateHeaderText?.setAlpha(nextAlpha);
    }

    // Smart walk-under dugout fade + Khilkhet Lake ripples & flags for Milon Football Ground
    const milonZ = getZoneMeta('khilkhet_lake_city');
    const milonVisible = isRectInView(milonZ);
    this.milonAmbienceController?.update(
      nowMs,
      milonVisible,
      isBlackout,
      localAv?.container.x ?? -9999,
      localAv?.container.y ?? -9999,
    );
    if (milonVisible && this.milonOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inMilon =
          px >= milonZ.x &&
          px <= milonZ.x + milonZ.w &&
          py >= milonZ.y &&
          py <= milonZ.y + milonZ.h;
        if (inMilon) {
          const rx = (px - milonZ.x) / milonZ.w;
          const ry = (py - milonZ.y) / milonZ.h;
          if (rx >= 0.58 && rx <= 0.9 && ry >= 0.77 && ry <= 0.97) {
            targetAlpha = 0.4;
          }
        }
      }
      const nextAlpha = Phaser.Math.Linear(
        this.milonOverheadImage.alpha,
        targetAlpha,
        Math.min(1, dtSec * 8),
      );
      this.milonOverheadImage.setAlpha(nextAlpha);
      this.milonDugoutHeaderText?.setAlpha(nextAlpha);
    }

    // Smart 3-region walk-under fade + Turag River / red-light / stash lamp ambience for Tongi Mazar Bosti
    const tongiZ = getZoneMeta('tongi_mazar_bosti');
    const tongiVisible = isRectInView(tongiZ);
    this.tongiAmbienceController?.update(nowMs, tongiVisible, isBlackout);
    this.tongiNpcsController?.update(
      nowMs,
      delta,
      isBlackout,
      tongiVisible,
      localAv?.container.x ?? -9999,
      localAv?.container.y ?? -9999,
    );
    if (tongiVisible && this.tongiOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inTongi =
          px >= tongiZ.x &&
          px <= tongiZ.x + tongiZ.w &&
          py >= tongiZ.y &&
          py <= tongiZ.y + tongiZ.h;
        if (inTongi) {
          const rx = (px - tongiZ.x) / tongiZ.w;
          const ry = (py - tongiZ.y) / tongiZ.h;
          const underBanyan = rx >= 0.48 && rx <= 0.74 && ry >= 0.18 && ry <= 0.46;
          const underNwTirpal = rx >= 0.21 && rx <= 0.36 && ry >= 0.12 && ry <= 0.31;
          const underStallTirpal = rx >= 0.61 && rx <= 0.78 && ry >= 0.5 && ry <= 0.68;
          if (underBanyan || underNwTirpal || underStallTirpal) {
            targetAlpha = 0.4;
          }
        }
      }
      this.tongiOverheadImage.setAlpha(
        Phaser.Math.Linear(
          this.tongiOverheadImage.alpha,
          targetAlpha,
          Math.min(1, dtSec * 8),
        ),
      );
    }

    // Live interior ambience, 4 NPCs & CRT Cricket TV for সানোয়ার চাচার চায়ের টং
    const tongZ = getZoneMeta('national_stadium');
    const tongVisible = isRectInView(tongZ);
    this.sanoarTongAmbienceController?.update(nowMs, tongVisible, isBlackout);
    this.sanoarTongLivingController?.update(
      nowMs,
      delta,
      isBlackout,
      tongVisible,
      localAv?.container.x ?? -9999,
      localAv?.container.y ?? -9999,
    );

    // Smart walk-under fade for Hatirjheel crimson steel arch bridge trusses & animated water/boats
    const hjz = getZoneMeta('hatirjheel');
    const hjVisible = isRectInView(hjz);
    this.hatirjheelWaterController?.update(
      Date.now(),
      localAv?.player.currentZone ?? null,
      hjVisible,
    );
    if (hjVisible && this.hatirjheelOverheadImage) {
      let targetAlpha = 0.94;
      if (localAv) {
        const px = localAv.container.x;
        const py = localAv.container.y;
        const inHj =
          px >= hjz.x &&
          px <= hjz.x + hjz.w &&
          py >= hjz.y &&
          py <= hjz.y + hjz.h;
        if (inHj) {
          const rx = (px - hjz.x) / hjz.w;
          const ry = (py - hjz.y) / hjz.h;
          if (rx >= 0.41 && rx <= 0.59 && ry >= 0.18 && ry <= 0.78) {
            targetAlpha = 0.4;
          }
        }
      }
      this.hatirjheelOverheadImage.setAlpha(
        Phaser.Math.Linear(
          this.hatirjheelOverheadImage.alpha,
          targetAlpha,
          Math.min(1, dtSec * 8),
        ),
      );
    }

    // Live TCB Relief Event highlight ring around family_card_desk + TCB apron beacon
    if (this.wardOfficeAmbientGraphics && isRectInView(wz)) {
      this.wardOfficeAmbientGraphics.clear();
      if (roomState?.activeBazaarEvent === 'tcb_subsidy_drop') {
        const p = 0.5 + 0.5 * Math.sin(time * 0.008);
        const desk = getInteractableById('family_card_desk');
        const dx = desk?.x ?? wz.x + 176;
        const dy = desk?.y ?? wz.y + 172;
        this.wardOfficeAmbientGraphics.fillStyle(0x10b981, 0.14 + p * 0.12);
        this.wardOfficeAmbientGraphics.fillCircle(dx, dy, 46 + p * 12);
        this.wardOfficeAmbientGraphics.lineStyle(4, 0x10b981, 0.7 + p * 0.3);
        this.wardOfficeAmbientGraphics.strokeCircle(dx, dy, 46 + p * 12);
        this.wardOfficeAmbientGraphics.lineStyle(2.5, 0x6ee7b7, 0.8 + p * 0.2);
        this.wardOfficeAmbientGraphics.strokeCircle(dx, dy, 34 + p * 6);

        const ax = wz.x + wz.w * 0.76;
        const ay = wz.y + wz.h * 0.31;
        this.wardOfficeAmbientGraphics.fillStyle(0x10b981, 0.12 + p * 0.1);
        this.wardOfficeAmbientGraphics.fillEllipse(ax, ay, 124, 44);
        this.wardOfficeAmbientGraphics.lineStyle(3, 0x34d399, 0.55 + p * 0.35);
        this.wardOfficeAmbientGraphics.strokeEllipse(ax, ay, 124, 44);
      }
    }

    // Subtle live Local Thana ambient pulses (CCTV glow + DMP pickup lightbar)
    if (this.thanaAmbientGraphics && isRectInView(tz)) {
      this.thanaAmbientGraphics.clear();
      if (cctvViewerCount > 0) {
        const glowAlpha = 0.25 + 0.1 * Math.sin(time * 0.008);
        const mx = tz.x + tz.w * 0.15;
        const my = tz.y + tz.h * 0.54;
        this.thanaAmbientGraphics.fillStyle(0x22d3ee, glowAlpha);
        this.thanaAmbientGraphics.fillEllipse(mx, my, 128, 52);
        this.thanaAmbientGraphics.fillStyle(0x67e8f9, glowAlpha * 0.8);
        this.thanaAmbientGraphics.fillEllipse(mx, my, 78, 28);
      }
      if (
        Boolean(roomState?.patrolActive) ||
        (roomState?.returnPanic ?? 0) >= 50
      ) {
        const lx = tz.x + tz.w * 0.87;
        const ly = tz.y + tz.h * 0.75;
        const flashRed = Math.floor(time / 240) % 2 === 0;
        this.thanaAmbientGraphics.fillStyle(
          flashRed ? 0xef4444 : 0x3b82f6,
          0.5,
        );
        this.thanaAmbientGraphics.fillCircle(lx + (flashRed ? -7 : 7), ly, 16);
        this.thanaAmbientGraphics.fillStyle(
          flashRed ? 0xfca5a5 : 0x93c5fd,
          0.85,
        );
        this.thanaAmbientGraphics.fillCircle(lx + (flashRed ? -7 : 7), ly, 6);
      }
    }
  }

  private handleTeardown(): void {
    if (this.isShuttingDown) {
      return;
    }
    this.isShuttingDown = true;

    this.debugCleanup?.();
    this.debugCleanup = null;
    this.busArsonFireVfx?.destroy();
    this.busArsonFireVfx = null;
    this.armyPatrolVfx?.destroy();
    this.armyPatrolVfx = null;
    this.shahbaghWallMurals?.destroy();
    this.shahbaghWallMurals = null;
    this.metroController?.destroy();
    this.metroController = null;
    this.karwanTrainController?.destroy();
    this.karwanTrainController = null;
    this.parliamentFlagController?.destroy();
    this.parliamentFlagController = null;
    this.thanaPrisonerController?.destroy();
    this.thanaPrisonerController = null;
    this.gulshanAmbientController?.destroy();
    this.gulshanAmbientController = null;
    this.nightClubNpcsController?.destroy();
    this.nightClubNpcsController = null;
    this.hatirjheelWaterController?.destroy();
    this.hatirjheelWaterController = null;
    this.hsiaAmbientController?.destroy();
    this.hsiaAmbientController = null;
    this.cantonmentAmbientController?.destroy();
    this.cantonmentAmbientController = null;
    this.rooppurAmbienceController?.destroy();
    this.rooppurAmbienceController = null;
    this.sadarghatWaterController?.destroy();
    this.sadarghatWaterController = null;
    this.highCourtAmbienceController?.destroy();
    this.highCourtAmbienceController = null;
    this.descoAmbienceController?.destroy();
    this.descoAmbienceController = null;
    this.wasaAmbienceController?.destroy();
    this.wasaAmbienceController = null;
    this.milonAmbienceController?.destroy();
    this.milonAmbienceController = null;
    this.tongiAmbienceController?.destroy();
    this.tongiAmbienceController = null;
    this.tongiNpcsController?.destroy();
    this.tongiNpcsController = null;
    this.sanoarTongAmbienceController?.destroy();
    this.sanoarTongAmbienceController = null;
    this.sanoarTongLivingController?.destroy();
    this.sanoarTongLivingController = null;
    this.boomGateController?.destroy();
    this.boomGateController = null;
    this.transitToiletController?.destroy();
    this.transitToiletController = null;
    this.shahbaghOverheadImage = null;
    this.karwanOverheadImage = null;
    this.secretariatOverheadImage = null;
    this.thanaOverheadImage = null;
    this.busStandOverheadImage = null;
    this.wardOfficeOverheadImage = null;
    this.smuctOverheadImage = null;
    this.gulshanOverheadImage = null;
    this.hatirjheelOverheadImage = null;
    this.hsiaOverheadImage = null;
    this.cantonmentOverheadImage = null;
    this.cantonmentGateHeaderText = null;
    this.rooppurOverheadImage = null;
    this.rooppurGateHeaderText = null;
    this.sadarghatOverheadImage = null;
    this.sadarghatShedLeftText = null;
    this.sadarghatShedRightText = null;
    this.highCourtOverheadImage = null;
    this.highCourtArchHeaderText = null;
    this.descoOverheadImage = null;
    this.descoGateHeaderText = null;
    this.wasaOverheadImage = null;
    this.wasaGateHeaderText = null;
    this.milonOverheadImage = null;
    this.milonDugoutHeaderText = null;
    this.tongiOverheadImage = null;
    this.thanaAmbientGraphics?.destroy();
    this.thanaAmbientGraphics = null;
    this.wardOfficeAmbientGraphics?.destroy();
    this.wardOfficeAmbientGraphics = null;
    this.footprintGraphics?.destroy();
    this.footprintGraphics = null;
    this.taskBeaconGraphics?.destroy();
    this.taskBeaconGraphics = null;
    this.floodGraphics?.destroy();
    this.floodGraphics = null;
    this.obrodhGraphics?.destroy();
    this.obrodhGraphics = null;
    this.slipGraphics?.destroy();
    this.slipGraphics = null;
    this.footprints = [];
    this.bodyVisuals.forEach((b) => {
      b.shadow.destroy();
      b.container.destroy(true);
    });
    this.bodyVisuals.clear();

    resetVirtualMoveInput();
    this.sendMoveInput(0, 0);
    useGameStore.getState().setNearbyInteractable(null);
    useGameStore.getState().setNearbyBody(null);
    useGameStore.getState().setNearbyKillTarget(null);
    useGameStore.getState().setNearbyObrodhSlip(null);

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
