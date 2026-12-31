import { PATROL_CONFIG, PATROL_WAYPOINTS } from '@apa-ashche/shared';
import Phaser from 'phaser';
import { createPatrolHumController } from '../../audio/ambientVfxAudio';
import { VFX_TEX_KEYS } from './createRealisticVfxTextures';

export interface ArmyPatrolUpdateParams {
  active: boolean;
  targetX: number;
  targetY: number;
  isBlackout: boolean;
  lastCurfewStoppedAt: number;
  nowMs: number;
  time: number;
  deltaMs: number;
  alpha: number;
  viewMinX: number;
  viewMaxX: number;
  viewMinY: number;
  viewMaxY: number;
  camCenterX: number;
  camCenterY: number;
}

export interface ArmyPatrolVfx {
  update: (params: ArmyPatrolUpdateParams) => void;
  destroy: () => void;
}

/**
 * Upgraded realistic Army Patrol Jeep animation controller (Phaser 4):
 * - Shortest-angle smooth steering & ±0.8px engine micro-bounce
 * - Ground shadow (5.5), road dust wake (4.8), rotating sweep ring (5.2)
 * - Dual forward headlight cones (19, ADD) & double-flash red/blue roof strobe (22, ADD)
 * - Spec 012 frustum culling & subtle distance-attenuated hum audio
 */
export function createArmyPatrolVfx(scene: Phaser.Scene): ArmyPatrolVfx {
  const startWp = PATROL_WAYPOINTS[0];
  const patrolHum = createPatrolHumController();

  // Tactical curfew sweep ring with rotating scan arc (Depth 5.2)
  const sweepGraphics = scene.add.graphics();
  sweepGraphics.setDepth(5.2);
  sweepGraphics.setVisible(false);

  // Soft alternating ground siren wash (Depth 4.6, ADD)
  const sirenGroundWash = scene.add
    .image(startWp.x, startWp.y, VFX_TEX_KEYS.SIREN_GLOW)
    .setDepth(4.6)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScale(2.1)
    .setAlpha(0)
    .setVisible(false);

  // Dust & exhaust emitter (Depth 4.8, NORMAL)
  const dustEmitter = scene.add
    .particles(startWp.x, startWp.y, VFX_TEX_KEYS.SMOKE_PUFF, {
      lifespan: { min: 450, max: 850 },
      speedX: { min: -12, max: 12 },
      speedY: { min: -16, max: 8 },
      scale: { start: 0.24, end: 0.72 },
      alpha: { start: 0.22, end: 0 },
      tint: [0xb8ad98, 0x9ca3af],
      frequency: 75,
      quantity: 1,
      emitting: false,
    })
    .setDepth(4.8);

  // Ground shadow ellipse (Depth 5.5)
  const shadow = scene.add.graphics();
  shadow.setDepth(5.5);
  shadow.fillStyle(0x090d16, 0.36);
  shadow.fillEllipse(0, 6, 126, 54);
  shadow.setVisible(false);

  // Dual forward headlight cones (Depth 19, ADD, strictly below Depth 50 Blackout fog)
  const headlightLeft = scene.add
    .image(startWp.x, startWp.y, VFX_TEX_KEYS.HEADLIGHT_CONE)
    .setOrigin(0, 0.5)
    .setDepth(19)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScale(1.15, 0.8)
    .setVisible(false);
  const headlightRight = scene.add
    .image(startWp.x, startWp.y, VFX_TEX_KEYS.HEADLIGHT_CONE)
    .setOrigin(0, 0.5)
    .setDepth(19)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setScale(1.15, 0.8)
    .setVisible(false);

  // Main chassis container (Y-sorted around Depth 10 + y*0.001)
  const container = scene.add.container(startWp.x, startWp.y);
  container.setDepth(10 + startWp.y * 0.001 + 0.0005);
  container.setVisible(false);

  const chassis = scene.add.graphics();
  // Olive-green armored jeep body (pointing along +X at rotation 0)
  chassis.fillStyle(0x3f6212, 1);
  chassis.lineStyle(3.5, 0x090d16, 1);
  chassis.fillRoundedRect(-52, -24, 104, 48, 12);
  chassis.strokeRoundedRect(-52, -24, 104, 48, 12);

  // Rear spare tire
  chassis.fillStyle(0x1e293b, 1);
  chassis.fillRoundedRect(-60, -11, 10, 22, 4);
  chassis.strokeRoundedRect(-60, -11, 10, 22, 4);

  // Hood vents & roof frame
  chassis.fillStyle(0x365314, 1);
  chassis.fillRoundedRect(-36, -18, 48, 36, 6);
  chassis.strokeRoundedRect(-36, -18, 48, 36, 6);

  // Armored windshield
  chassis.fillStyle(0x0f172a, 1);
  chassis.fillRoundedRect(14, -18, 22, 36, 5);
  chassis.strokeRoundedRect(14, -18, 22, 36, 5);

  // Headlight bezels at front bumper (+X)
  chassis.fillStyle(0xfef08a, 1);
  chassis.fillRoundedRect(47, -18, 6, 11, 2);
  chassis.fillRoundedRect(47, 7, 6, 11, 2);

  // Roof lightbar mounts
  chassis.fillStyle(0xef4444, 1);
  chassis.lineStyle(2, 0x090d16, 1);
  chassis.fillRoundedRect(-8, -15, 11, 13, 3);
  chassis.strokeRoundedRect(-8, -15, 11, 13, 3);
  chassis.fillStyle(0x3b82f6, 1);
  chassis.fillRoundedRect(-8, 2, 11, 13, 3);
  chassis.strokeRoundedRect(-8, 2, 11, 13, 3);

  container.add(chassis);

  // Additive roof strobe glow sprites (Depth 22, ADD)
  const strobeRed = scene.add
    .image(startWp.x, startWp.y, VFX_TEX_KEYS.SIREN_GLOW)
    .setDepth(22)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setTint(0xff2626)
    .setScale(0.75)
    .setVisible(false);
  const strobeBlue = scene.add
    .image(startWp.x, startWp.y, VFX_TEX_KEYS.SIREN_GLOW)
    .setDepth(22)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setTint(0x267dff)
    .setScale(0.75)
    .setVisible(false);

  // Upright label badge above jeep
  const badge = scene.add
    .text(startWp.x, startWp.y - 46, 'ARMY PATROL', {
      fontFamily: 'Space Mono, monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#fef08a',
      backgroundColor: '#090d16',
      padding: { x: 5, y: 2 },
    })
    .setOrigin(0.5)
    .setDepth(22.5)
    .setVisible(false);

  let curX = startWp.x;
  let curY = startWp.y;
  let heading = 0;

  const setAllVisible = (visible: boolean) => {
    container.setVisible(visible);
    shadow.setVisible(visible);
    sweepGraphics.setVisible(visible);
    headlightLeft.setVisible(visible);
    headlightRight.setVisible(visible);
    strobeRed.setVisible(visible);
    strobeBlue.setVisible(visible);
    sirenGroundWash.setVisible(visible);
    badge.setVisible(visible);
    if (!visible) {
      dustEmitter.emitting = false;
    }
  };

  const update = (params: ArmyPatrolUpdateParams) => {
    const {
      active,
      targetX,
      targetY,
      isBlackout,
      lastCurfewStoppedAt,
      nowMs,
      time,
      deltaMs,
      alpha,
      viewMinX,
      viewMaxX,
      viewMinY,
      viewMaxY,
      camCenterX,
      camCenterY,
    } = params;

    if (!active) {
      setAllVisible(false);
      patrolHum.update(false, Infinity);
      return;
    }

    const prevX = curX;
    const prevY = curY;
    const dxp = targetX - curX;
    const dyp = targetY - curY;
    if (dxp * dxp + dyp * dyp > 300 * 300) {
      curX = targetX;
      curY = targetY;
    } else {
      curX = Phaser.Math.Linear(curX, targetX, alpha);
      curY = Phaser.Math.Linear(curY, targetY, alpha);
    }

    const vx = curX - prevX;
    const vy = curY - prevY;
    const speedSq = vx * vx + vy * vy;
    const isMoving = speedSq > 0.04;
    if (isMoving) {
      const targetAngle = Math.atan2(vy, vx);
      const dtSec = Math.min(0.1, Math.max(0.001, deltaMs / 1000));
      heading = Phaser.Math.Angle.RotateTo(heading, targetAngle, 6.5 * dtSec);
    }

    // Distance-attenuated diesel hum audio (<= 650px)
    const distToCam = Math.hypot(curX - camCenterX, curY - camCenterY);
    patrolHum.update(true, distToCam);

    // Spec 012 camera frustum culling (worldView + 150px)
    const r = PATROL_CONFIG.SWEEP_RADIUS + 40;
    const inView =
      curX + r >= viewMinX &&
      curX - r <= viewMaxX &&
      curY + r >= viewMinY &&
      curY - r <= viewMaxY;

    if (!inView) {
      setAllVisible(false);
      return;
    }

    setAllVisible(true);

    // Running-engine chassis micro-bounce (±0.8px while moving)
    const bounceY = isMoving ? Math.sin(time * 0.042) * 0.8 : 0;
    const cos = Math.cos(heading);
    const sin = Math.sin(heading);

    shadow.setPosition(curX, curY).setRotation(heading);
    container
      .setPosition(curX, curY + bounceY)
      .setRotation(heading)
      .setDepth(10 + curY * 0.001 + 0.0005);
    badge.setPosition(curX, curY - 46 + bounceY * 0.5);

    // Rear tire dust wake emitter
    const rearX = curX - cos * 58;
    const rearY = curY - sin * 58;
    dustEmitter.setPosition(rearX, rearY);
    dustEmitter.emitting = isMoving;

    // Dual forward headlight cones
    const beamAlpha = isBlackout ? 0.92 : 0.62;
    const frontX = curX + cos * 50;
    const frontY = curY + sin * 50;
    const lateralX = -sin * 14;
    const lateralY = cos * 14;
    headlightLeft
      .setPosition(frontX + lateralX, frontY + lateralY)
      .setRotation(heading)
      .setAlpha(beamAlpha);
    headlightRight
      .setPosition(frontX - lateralX, frontY - lateralY)
      .setRotation(heading)
      .setAlpha(beamAlpha);

    // Double-flash alternating red/blue strobe pattern (110ms double-blink per side)
    const cycle = time % 880;
    const redOn =
      (cycle >= 0 && cycle < 110) || (cycle >= 180 && cycle < 290);
    const blueOn =
      (cycle >= 440 && cycle < 550) || (cycle >= 620 && cycle < 730);

    const roofX = curX - cos * 2;
    const roofY = curY - sin * 2 + bounceY;
    strobeRed
      .setPosition(roofX - sin * 9, roofY + cos * 9)
      .setAlpha(redOn ? 0.98 : 0.14)
      .setScale(redOn ? 0.85 : 0.45);
    strobeBlue
      .setPosition(roofX + sin * 9, roofY - cos * 9)
      .setAlpha(blueOn ? 0.98 : 0.14)
      .setScale(blueOn ? 0.85 : 0.45);

    sirenGroundWash.setPosition(curX, curY);
    if (redOn) {
      sirenGroundWash.setTint(0xff2626).setAlpha(isBlackout ? 0.42 : 0.24);
    } else if (blueOn) {
      sirenGroundWash.setTint(0x267dff).setAlpha(isBlackout ? 0.42 : 0.24);
    } else {
      sirenGroundWash.setAlpha(0);
    }

    // Tactical curfew sweep ring + rotating scan arc (flashes crimson on curfew_stopped)
    const curfewFlash =
      lastCurfewStoppedAt > 0 && nowMs - lastCurfewStoppedAt < 1200;
    const pPulse = 0.5 + 0.5 * Math.sin(time * 0.008);
    sweepGraphics.clear();
    sweepGraphics.setPosition(curX, curY);
    sweepGraphics.fillStyle(
      curfewFlash ? 0xef4444 : 0xf59e0b,
      curfewFlash ? 0.22 : 0.07 + pPulse * 0.04,
    );
    sweepGraphics.fillCircle(0, 0, PATROL_CONFIG.SWEEP_RADIUS);
    sweepGraphics.lineStyle(
      curfewFlash ? 5 : 3.5,
      curfewFlash ? 0xff2626 : 0xef4444,
      curfewFlash ? 0.95 : 0.42 + pPulse * 0.3,
    );
    sweepGraphics.strokeCircle(0, 0, PATROL_CONFIG.SWEEP_RADIUS);

    // Rotating tactical scan arc
    const scanStart = (time * 0.0032) % (Math.PI * 2);
    sweepGraphics.lineStyle(5, curfewFlash ? 0xfef08a : 0xfacc15, 0.72);
    sweepGraphics.beginPath();
    sweepGraphics.arc(0, 0, PATROL_CONFIG.SWEEP_RADIUS - 3, scanStart, scanStart + 0.85);
    sweepGraphics.strokePath();
  };

  const destroy = () => {
    patrolHum.destroy();
    sweepGraphics.destroy();
    sirenGroundWash.destroy();
    dustEmitter.destroy();
    shadow.destroy();
    headlightLeft.destroy();
    headlightRight.destroy();
    container.destroy(true);
    strobeRed.destroy();
    strobeBlue.destroy();
    badge.destroy();
  };

  return { update, destroy };
}
