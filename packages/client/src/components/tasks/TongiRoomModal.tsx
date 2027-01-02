import { X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeTongiRoomAudio,
  playBedSpringCreak,
  playCashSlide,
  playClimaxFinish,
  playDoorLatchBolt,
  playGwakSound,
  playPatrolFootstepsWarning,
  playRaidCaughtBuzz,
  playRaidDodgedSigh,
  playSeductiveMoan,
  playSultryBreath,
  setSultryAmbienceDuck,
  startSultryAmbience,
  stopSultryAmbience,
  unlockTongiRoomAudio,
} from './tongiRoom/tongiRoomAudio';
import {
  PAY_TRAY_RECT,
  SCENE_H,
  SCENE_W,
  TEMPO_MAX,
  TEMPO_MAX_CLAMP,
  TEMPO_MIN,
  TRACK_BOT_Y,
  TRACK_TOP_Y,
  TRACK_X,
  createInitialTongiRoomState,
  hitTestBanknote,
  releaseBanknote,
  stepTongiRoomSimulation,
  type BanknoteItem,
  type TongiRoomStage,
  type TongiRoomState,
} from './tongiRoom/tongiRoomLogic';

const BANTER_STAGE_1 =
  'ঘরের ভেতর থেকে: আগে দুইটা ১০০ টাকার নোট পর্দার নিচে ঠেলে দিন মামা!';
const BANTER_STAGE_2_START =
  'ছোট্ট লাল বাতির ঘর — মাউস ওপর-নিচ করে ছন্দে তাল মেলান!';
const BANTER_SWEET = 'বাহ! ছন্দ একদম ঠিক আছে — চৌকি দুলছে! ❤️‍🔥';
const BANTER_WARNING = 'হুশ!! গলিতে পুলিশের টর্চ — একদম চুপ, নড়বেন না!';
const BANTER_CAUGHT =
  'ক্যাঁচকোঁঁচ! আরে পাগল, টর্চ জ্বলার সময় নড়লে পুলিশ দরজা ভাঙবে!';
const BANTER_DODGED = 'যাক! দারোগা চলে গেছে — আবার শুরু করুন!';
const BANTER_WIN = 'কাজ শেষ! ঘাম মুছে চুপচাপ গলি দিয়ে বেরিয়ে পড়ুন! 😏❤️';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawHeart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  outline = true,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-12, -2, -12, -12, -5, -12);
  ctx.bezierCurveTo(-2, -12, 0, -9, 0, -7);
  ctx.bezierCurveTo(0, -9, 2, -12, 5, -12);
  ctx.bezierCurveTo(12, -12, 12, -2, 0, 6);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBanknote(
  ctx: CanvasRenderingContext2D,
  note: BanknoteItem,
  dragging: boolean,
): void {
  ctx.save();
  ctx.translate(note.x, note.y);
  ctx.rotate(dragging ? 0 : note.rot);
  if (dragging) ctx.scale(1.06, 1.06);

  // Drop shadow
  drawRoundedRect(ctx, -note.w / 2 + 2, -note.h / 2 + 4, note.w, note.h, 6);
  ctx.fillStyle = 'rgba(9,13,22,0.45)';
  ctx.fill();

  // Body
  drawRoundedRect(ctx, -note.w / 2, -note.h / 2, note.w, note.h, 6);
  ctx.fillStyle = '#5eead4';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.fill();
  ctx.stroke();

  // Inner ornamental border
  drawRoundedRect(ctx, -note.w / 2 + 5, -note.h / 2 + 5, note.w - 10, note.h - 10, 4);
  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Seal circle
  ctx.beginPath();
  ctx.arc(-18, 0, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#ccfbf1';
  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = 1.6;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#090d16';
  ctx.font = 'bold 16px "Hind Siliguri", "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('৳১০০', 14, 5);
  ctx.font = 'bold 9px "Fredoka", sans-serif';
  ctx.fillStyle = '#0f766e';
  ctx.fillText('100', -18, 3);
  ctx.restore();
}

function drawPayEntryScene(
  ctx: CanvasRenderingContext2D,
  state: TongiRoomState,
  dragNoteId: string | null,
  dragX: number,
  dragY: number,
): void {
  // Dim Tongi alley wall
  ctx.fillStyle = '#23161e';
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Corrugated tin strips
  for (let x = 0; x < SCENE_W; x += 26) {
    ctx.fillStyle = x % 52 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(x, 0, 12, SCENE_H);
  }

  // Warm neon-pink glow spilling from doorway curtain
  const glow = ctx.createRadialGradient(398, 210, 18, 398, 195, 190);
  glow.addColorStop(0, 'rgba(244, 63, 94, 0.55)');
  glow.addColorStop(0.55, 'rgba(190, 18, 60, 0.2)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Wooden counter on left
  drawRoundedRect(ctx, 18, 170, 250, 134, 10);
  ctx.fillStyle = '#4a3123';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#654430';
  ctx.fillRect(22, 174, 242, 18);

  // Doorway frame + drop tray on right
  drawRoundedRect(
    ctx,
    PAY_TRAY_RECT.x - 10,
    46,
    PAY_TRAY_RECT.w + 20,
    252,
    12,
  );
  ctx.fillStyle = '#3c0d1f';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3.2;
  ctx.fill();
  ctx.stroke();

  // Pulsing red neon bulb above doorway
  const bulbPulse = 0.8 + Math.sin(state.elapsedSec * 6) * 0.16;
  ctx.beginPath();
  ctx.arc(PAY_TRAY_RECT.x + PAY_TRAY_RECT.w / 2, 34, 11, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(251, 113, 133, ${bulbPulse})`;
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.4;
  ctx.fill();
  ctx.stroke();

  // Pay tray slot highlighted under curtain
  drawRoundedRect(
    ctx,
    PAY_TRAY_RECT.x,
    PAY_TRAY_RECT.y,
    PAY_TRAY_RECT.w,
    PAY_TRAY_RECT.h,
    10,
  );
  ctx.fillStyle = dragNoteId ? 'rgba(251, 113, 133, 0.3)' : 'rgba(136, 19, 55, 0.38)';
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 2.5;
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#fecdd3';
  ctx.font = 'bold 12px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  const paidCount = state.notes.filter((n) => n.paid).length;
  ctx.fillText(
    `পর্দার নিচে দিন (${paidCount}/২)`,
    PAY_TRAY_RECT.x + PAY_TRAY_RECT.w / 2,
    PAY_TRAY_RECT.y + PAY_TRAY_RECT.h - 14,
  );

  // Swaying vertical strings of glossy crimson-and-gold beads
  const leftX = PAY_TRAY_RECT.x - 2;
  const rightX = PAY_TRAY_RECT.x + PAY_TRAY_RECT.w + 2;
  for (let bx = leftX + 10; bx <= rightX - 10; bx += 12) {
    const partOffset =
      dragNoteId && Math.abs(bx - dragX) < 42 && dragY > 110
        ? (bx < dragX ? -1 : 1) * (42 - Math.abs(bx - dragX)) * 0.55
        : 0;
    const sway = Math.sin(state.elapsedSec * 2.2 + bx * 0.1) * 2.2 + partOffset;
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bx, 52);
    ctx.quadraticCurveTo(bx + sway, 145, bx + sway * 1.25, 224);
    ctx.stroke();

    for (let by = 64; by <= 216; by += 18) {
      const t = (by - 52) / 172;
      const beadX = bx + sway * t * 1.2;
      ctx.beginPath();
      ctx.arc(beadX, by, 4, 0, Math.PI * 2);
      ctx.fillStyle = (bx + by) % 36 === 0 ? '#fbbf24' : '#e11d48';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1;
      ctx.fill();
      ctx.stroke();
    }
  }

  // Animated directional arrow
  const arrowX = 250 + Math.sin(state.elapsedSec * 4) * 10;
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(arrowX - 18, 212);
  ctx.lineTo(arrowX + 18, 212);
  ctx.lineTo(arrowX + 8, 202);
  ctx.moveTo(arrowX + 18, 212);
  ctx.lineTo(arrowX + 8, 222);
  ctx.stroke();

  // Unpaid notes
  for (const n of state.notes) {
    if (n.paid) continue;
    drawBanknote(ctx, n, n.id === dragNoteId);
  }

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 12px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('দুটো ৳১০০ নোট টেনে ডান দিকের পর্দার নিচে ফেলুন', SCENE_W / 2, 316);
}

function drawRhythmRoomScene(
  ctx: CanvasRenderingContext2D,
  state: TongiRoomState,
): void {
  const {
    elapsedSec,
    cotBounceY,
    cotTiltRad,
    fanAngleRad,
    raidState,
    beamProgress,
    strokeTempo,
    puckY,
    overheatWarning,
    caughtFreezeMs,
  } = state;

  // Deep crimson-magenta ambient room glow
  const bg = ctx.createRadialGradient(215, 140, 20, 225, 175, 340);
  bg.addColorStop(0, '#8a1c3b');
  bg.addColorStop(0.55, '#4a1026');
  bg.addColorStop(1, '#1f0712');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Subtle corrugated tin wall ribs
  for (let x = 0; x < 412; x += 26) {
    ctx.fillStyle = x % 52 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, 0, 11, 268);
  }

  // Room floor
  ctx.fillStyle = '#2b0d17';
  ctx.fillRect(0, 268, SCENE_W, SCENE_H - 268);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 268);
  ctx.lineTo(SCENE_W, 268);
  ctx.stroke();

  // Slatted wooden alley window (upper-left)
  drawRoundedRect(ctx, 26, 36, 118, 76, 6);
  ctx.fillStyle = raidState === 'sweeping' ? '#0f172a' : '#111827';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();

  // Window warning glow or patrol policeman silhouette
  if (raidState === 'warning') {
    ctx.fillStyle = `rgba(251, 191, 36, ${0.28 + Math.sin(elapsedSec * 22) * 0.14})`;
    ctx.fillRect(29, 39, 112, 70);
  } else if (raidState === 'sweeping') {
    const capX = 28 + beamProgress * 114;
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.arc(capX, 78, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(capX - 15, 68, 30, 8);
  }

  // Wooden window slats
  ctx.fillStyle = '#3b1d14';
  for (let sy = 50; sy <= 98; sy += 16) {
    ctx.fillRect(26, sy, 118, 5);
  }

  // Spinning ceiling fan
  ctx.save();
  ctx.translate(226, 34);
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, 0);
  ctx.stroke();
  const bladeSpan = Math.cos(fanAngleRad) * 68;
  ctx.fillStyle = '#1f0b14';
  drawRoundedRect(ctx, -Math.abs(bladeSpan), -4, Math.abs(bladeSpan) * 2, 8, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#fb7185';
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Backlit wooden chouki (cot) silhouette rocking on 2nd-order spring
  ctx.save();
  const shakeX =
    caughtFreezeMs > 0
      ? Math.sin(elapsedSec * 60) * 6
      : overheatWarning
        ? Math.sin(elapsedSec * 44) * 3
        : 0;
  ctx.translate(218 + shakeX, 232 + cotBounceY * 0.16);
  ctx.rotate(cotTiltRad * 0.55);

  // Backlit halo behind curtain
  const halo = ctx.createRadialGradient(0, -28, 12, 0, -20, 125);
  halo.addColorStop(0, 'rgba(251, 113, 133, 0.42)');
  halo.addColorStop(1, 'rgba(136, 19, 55, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -20, 125, 0, Math.PI * 2);
  ctx.fill();

  // Silhouette legs & frame
  ctx.fillStyle = '#18050d';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.5;
  ctx.fillRect(-98, -2, 16, 42);
  ctx.fillRect(82, -2, 16, 42);
  drawRoundedRect(ctx, -108, -14, 216, 22, 6);
  ctx.fill();
  ctx.stroke();

  // Bouncing blanket mound & cartoon headboard silhouette
  ctx.beginPath();
  ctx.moveTo(-98, -14);
  ctx.quadraticCurveTo(-50, -56, 8, -44);
  ctx.quadraticCurveTo(64, -60, 98, -14);
  ctx.closePath();
  ctx.fillStyle = '#260814';
  ctx.fill();
  ctx.stroke();

  // Headboard rails
  drawRoundedRect(ctx, -108, -66, 14, 62, 5);
  ctx.fill();
  drawRoundedRect(ctx, 94, -46, 14, 42, 5);
  ctx.fill();

  // Two cute pillow silhouette bumps
  ctx.beginPath();
  ctx.ellipse(-74, -26, 16, 10, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Semi-translucent swaying red foreground curtain framing left/right
  const curtainSway = Math.sin(elapsedSec * 3.1) * 4 + cotTiltRad * 18;
  ctx.save();
  ctx.fillStyle = 'rgba(159, 18, 57, 0.32)';
  ctx.fillRect(0, 0, 412, 268);
  for (let fx = 0; fx < 412; fx += 38) {
    ctx.fillStyle = fx % 76 === 0 ? 'rgba(225, 29, 72, 0.14)' : 'rgba(76, 5, 25, 0.18)';
    ctx.beginPath();
    ctx.moveTo(fx, 0);
    ctx.quadraticCurveTo(fx + curtainSway, 134, fx + curtainSway * 1.4, 268);
    ctx.lineTo(fx + 22 + curtainSway * 1.4, 268);
    ctx.quadraticCurveTo(fx + 22 + curtainSway, 134, fx + 22, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Patrol flashlight cone sweeping across room from upper-left window
  if (raidState === 'sweeping') {
    const beamTargetX = 65 + beamProgress * 355;
    ctx.save();
    const cone = ctx.createLinearGradient(85, 74, beamTargetX, 286);
    cone.addColorStop(0, 'rgba(224, 242, 254, 0.72)');
    cone.addColorStop(0.65, 'rgba(186, 230, 253, 0.34)');
    cone.addColorStop(1, 'rgba(186, 230, 253, 0.04)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(46, 74);
    ctx.lineTo(124, 74);
    ctx.lineTo(beamTargetX + 78, 286);
    ctx.lineTo(beamTargetX - 66, 286);
    ctx.closePath();
    ctx.fill();

    // Bold police alert banner
    drawRoundedRect(ctx, 118, 12, 230, 34, 12);
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 15px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('থামুন! পুলিশ! 🔦', 233, 35);
    ctx.restore();
  }

  // Right-side vertical rhythm tempo gauge & drag handle
  const trackH = TRACK_BOT_Y - TRACK_TOP_Y;
  drawRoundedRect(ctx, TRACK_X - 24, TRACK_TOP_Y - 12, 48, trackH + 24, 18);
  ctx.fillStyle = '#111827';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 3;
  ctx.fill();
  ctx.stroke();

  // Sweet-spot glowing pink band mapped inside track
  const tempoToY = (t: number) =>
    TRACK_BOT_Y - (Math.min(TEMPO_MAX_CLAMP, t) / TEMPO_MAX_CLAMP) * trackH;
  const sweetTopY = tempoToY(TEMPO_MAX);
  const sweetBotY = tempoToY(TEMPO_MIN);
  ctx.fillStyle =
    raidState === 'sweeping'
      ? 'rgba(56, 189, 248, 0.28)'
      : 'rgba(244, 63, 94, 0.52)';
  ctx.fillRect(TRACK_X - 18, sweetTopY, 36, sweetBotY - sweetTopY);

  // Live tempo fill bar
  const fillY = tempoToY(strokeTempo);
  ctx.fillStyle =
    raidState === 'sweeping' && strokeTempo > 0.24
      ? '#ef4444'
      : overheatWarning
        ? '#f59e0b'
        : strokeTempo >= TEMPO_MIN && strokeTempo <= TEMPO_MAX
          ? '#fb7185'
          : '#94a3b8';
  ctx.fillRect(TRACK_X - 10, fillY, 20, TRACK_BOT_Y - fillY);

  // Animated heart puck riding stroke position
  ctx.beginPath();
  ctx.arc(TRACK_X, puckY, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#fdf2f8';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 2.6;
  ctx.fill();
  ctx.stroke();
  drawHeart(ctx, TRACK_X, puckY + 2, 0.65, '#e11d48', false);

  ctx.fillStyle = '#fecdd3';
  ctx.font = 'bold 10px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TEMPO', TRACK_X, TRACK_TOP_Y - 20);

  // Soft glowing pink-rose sigh wisps rising behind red curtain
  for (const w of state.sighWisps) {
    const a = Math.max(0, 1 - w.age / w.life);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = 'bold 16px "Hind Siliguri", "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#fb7185';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffe4e6';
    ctx.fillText(w.text, w.x, w.y);
    ctx.restore();
  }

  // Floating hearts
  for (const h of state.hearts) {
    const a = Math.max(0, 1 - h.age / h.life);
    ctx.save();
    ctx.globalAlpha = a;
    drawHeart(ctx, h.x, h.y, h.scale, h.color);
    ctx.restore();
  }

  // Sweat/dust drops
  for (const d of state.sweatDrops) {
    const a = Math.max(0, 1 - d.age / d.life);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.2;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Comic creak bubbles
  for (const c of state.creakTexts) {
    const a = Math.max(0, 1 - c.age / c.life);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    drawRoundedRect(ctx, -30, -14, 60, 24, 10);
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#090d16';
    ctx.font = 'bold 12px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.text, 0, 2);
    ctx.restore();
  }

  // Bottom cue
  ctx.fillStyle =
    raidState === 'sweeping'
      ? '#7dd3fc'
      : caughtFreezeMs > 0
        ? '#fca5a5'
        : '#fecdd3';
  ctx.font = 'bold 12px "Hind Siliguri", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    raidState === 'sweeping'
      ? 'পুলিশের টর্চ চলছে! হাত ছেড়ে একদম চুপ থাকুন!'
      : 'ছন্দে চাপুন (Drag ↕ / Space) — গোলাপি দাগে তাল রাখুন!',
    220,
    316,
  );
}

export function TongiRoomModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const startTask = useGameStore((s) => s.startTask);
  const completeTask = useGameStore((s) => s.completeTask);

  const [stageUi, setStageUi] = useState<TongiRoomStage>('pay_entry');
  const [progressPct, setProgressPct] = useState(0);
  const [banter, setBanter] = useState(BANTER_STAGE_1);
  const [raidAlert, setRaidAlert] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<TongiRoomState>(createInitialTongiRoomState());
  const dragRef = useRef({
    pointerDown: false,
    noteId: null as string | null,
    pointerX: 220,
    pointerY: 165,
    prevPointerY: 165,
    pendingDy: 0,
    rhythmKeyTapped: false,
  });
  const winTimeoutRef = useRef<number | null>(null);
  const completedEmittedRef = useRef(false);
  const uiSyncTimerRef = useRef(0);
  const lastDuckedRef = useRef(false);

  useEffect(() => {
    startTask('tongi_bosti_room');
    return () => {
      disposeTongiRoomAudio();
      if (winTimeoutRef.current !== null) window.clearTimeout(winTimeoutRef.current);
    };
  }, [startTask]);

  const triggerRhythmTap = useCallback(() => {
    unlockTongiRoomAudio();
    if (stateRef.current.stage === 'rhythm_room') {
      dragRef.current.rhythmKeyTapped = true;
    }
  }, []);

  useEffect(() => {
    const onBlur = () => {
      dragRef.current.pointerDown = false;
      dragRef.current.noteId = null;
      disposeTongiRoomAudio();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        triggerRhythmTap();
      }
    };
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [triggerRhythmTap]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * SCENE_W;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * SCENE_H;
    return { x, y };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    unlockTongiRoomAudio();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const { x, y } = toCanvasCoords(e);
    const dr = dragRef.current;
    dr.pointerDown = true;
    dr.pointerX = x;
    dr.pointerY = y;
    dr.prevPointerY = y;

    if (stateRef.current.stage === 'pay_entry') {
      const hit = hitTestBanknote(stateRef.current, x, y);
      dr.noteId = hit;
      if (hit) {
        playCashSlide();
      }
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toCanvasCoords(e);
    const dr = dragRef.current;
    if (dr.pointerDown) {
      dr.pendingDy += y - dr.prevPointerY;
      if (stateRef.current.stage === 'pay_entry' && dr.noteId) {
        stateRef.current = {
          ...stateRef.current,
          notes: stateRef.current.notes.map((n) =>
            n.id === dr.noteId && !n.paid ? { ...n, x, y } : n,
          ),
        };
      }
    }
    dr.pointerX = x;
    dr.pointerY = y;
    dr.prevPointerY = y;
  };

  const onPointerUpOrCancel = () => {
    const dr = dragRef.current;
    if (stateRef.current.stage === 'pay_entry' && dr.noteId) {
      const res = releaseBanknote(
        stateRef.current,
        dr.noteId,
        dr.pointerX,
        dr.pointerY,
      );
      stateRef.current = res.state;
      for (const ev of res.events) {
        if (ev.type === 'cash_paid') {
          playCashSlide();
          playSultryBreath();
        } else if (ev.type === 'door_latched') {
          playDoorLatchBolt();
          playSultryBreath();
          startSultryAmbience();
          lastDuckedRef.current = false;
          setStageUi('rhythm_room');
          setBanter(BANTER_STAGE_2_START);
        }
      }
    }
    dr.pointerDown = false;
    dr.noteId = null;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(SCENE_W * dpr);
    canvas.height = Math.round(SCENE_H * dpr);

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const dtSec = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      const dr = dragRef.current;
      const stepRes = stepTongiRoomSimulation(stateRef.current, dtSec, {
        pointerDown: dr.pointerDown,
        pointerX: dr.pointerX,
        pointerY: dr.pointerY,
        pointerDy: dr.pendingDy,
        rhythmKeyTapped: dr.rhythmKeyTapped,
      });
      dr.pendingDy = 0;
      dr.rhythmKeyTapped = false;

      stateRef.current = stepRes.state;
      const s = stepRes.state;

      const shouldDuck =
        s.raidState === 'warning' || s.raidState === 'sweeping';
      if (shouldDuck !== lastDuckedRef.current) {
        lastDuckedRef.current = shouldDuck;
        setSultryAmbienceDuck(shouldDuck);
      }

      for (const ev of stepRes.events) {
        switch (ev.type) {
          case 'bed_creak':
            playBedSpringCreak(ev.tempo, ev.isDownstroke);
            break;
          case 'stroke_gwak':
            playGwakSound(ev.tempo, ev.intensity);
            break;
          case 'seductive_sigh':
            playSeductiveMoan(ev.variant, ev.intensity);
            break;
          case 'raid_warning':
            playPatrolFootstepsWarning();
            setRaidAlert(true);
            setBanter(BANTER_WARNING);
            break;
          case 'raid_sweep_start':
            setRaidAlert(true);
            setBanter(BANTER_WARNING);
            break;
          case 'raid_caught_moving':
            playGwakSound(1.2, 1.0, true);
            playRaidCaughtBuzz();
            setBanter(BANTER_CAUGHT);
            break;
          case 'raid_dodged':
            playRaidDodgedSigh();
            setRaidAlert(false);
            setBanter(BANTER_DODGED);
            break;
          case 'room_completed':
            if (!completedEmittedRef.current) {
              completedEmittedRef.current = true;
              stopSultryAmbience();
              playClimaxFinish();
              setStageUi('finished');
              setRaidAlert(false);
              setProgressPct(100);
              setBanter(BANTER_WIN);
              winTimeoutRef.current = window.setTimeout(() => {
                disposeTongiRoomAudio();
                completeTask('tongi_bosti_room');
                setActiveModal(null);
              }, 750);
            }
            break;
        }
      }

      uiSyncTimerRef.current += dtSec;
      if (uiSyncTimerRef.current >= 0.08 && !completedEmittedRef.current) {
        uiSyncTimerRef.current = 0;
        if (s.stage === 'rhythm_room') {
          setProgressPct(Math.round(s.pleasureProgress * 100));
          if (s.raidState !== 'warning' && s.raidState !== 'sweeping') {
            setRaidAlert(false);
            if (s.strokeTempo >= TEMPO_MIN && s.strokeTempo <= TEMPO_MAX && s.caughtFreezeMs <= 0) {
              setBanter(BANTER_SWEET);
            }
          }
        }
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      if (s.stage === 'pay_entry') {
        drawPayEntryScene(ctx, s, dr.noteId, dr.pointerX, dr.pointerY);
      } else {
        drawRhythmRoomScene(ctx, s);
      }

      if (s.stage === 'finished') {
        ctx.save();
        ctx.fillStyle = 'rgba(31,7,18,0.45)';
        ctx.fillRect(0, 0, SCENE_W, SCENE_H);
        drawRoundedRect(ctx, 122, 118, 276, 82, 18);
        ctx.fillStyle = '#fecdd3';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 4;
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#881337';
        ctx.font = 'bold 28px "Hind Siliguri", "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('সম্পন্ন! 😏❤️', SCENE_W / 2, 168);
        ctx.restore();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [completeTask, setActiveModal]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shona Banu Red-Light Room"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/75 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        className="w-full max-w-xl overflow-hidden rounded-3xl border-[3px] border-outline bg-[#E9E5DA] text-outline shadow-[0_8px_0_0_#090d16]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b-[3px] border-outline bg-[#dfd9c8] px-3 py-2.5 sm:px-4">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border-2 border-outline px-2.5 py-0.5 font-bangla text-xs font-extrabold shadow-[0_2px_0_0_#090d16] ${
                stageUi === 'pay_entry'
                  ? 'bg-amber-300 text-outline'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {stageUi === 'pay_entry'
                ? '১. বকশিশ দিন'
                : '২. তাল মেলান (পুলিশ সাবধান!)'}
            </span>
            <h2 className="font-bangla text-sm font-extrabold leading-tight text-outline sm:text-base">
              সোনা বানুর লাল বাতির ঘর
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close"
            className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border-[3px] border-outline bg-panic text-white shadow-[0_3px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-0.5"
          >
            <X className="h-5 w-5 stroke-3" />
          </button>
        </div>

        {/* Banter Strip */}
        <div
          className={`flex items-center gap-2 border-b-[3px] border-outline px-3 py-2 sm:px-4 ${
            raidAlert ? 'bg-sky-100' : 'bg-rose-100'
          }`}
        >
          <span
            className={`shrink-0 rounded-lg border-2 border-outline px-2 py-0.5 font-bangla text-[11px] font-extrabold ${
              raidAlert ? 'bg-sky-400 text-outline' : 'bg-rose-400 text-white'
            }`}
          >
            {raidAlert ? 'টহল অ্যালার্ট' : 'সোনা বানু'}
          </span>
          <p className="font-bangla text-xs font-bold leading-snug text-outline sm:text-[13px]">
            {banter}
          </p>
        </div>

        {/* Interactive Red-Lamp Room Canvas */}
        <div className="bg-[#1f0712] p-2.5 sm:p-3">
          <div className="relative mx-auto overflow-hidden rounded-2xl border-[3px] border-outline bg-[#1f0712]">
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUpOrCancel}
              onPointerCancel={onPointerUpOrCancel}
              className="block aspect-520/330 w-full cursor-pointer touch-none select-none"
            />
          </div>

          {/* Heat Meter & Tap Button */}
          <div className="mt-2.5 flex items-center gap-2.5">
            <span className="shrink-0 font-mono text-[11px] font-bold text-rose-200">
              {progressPct}%
            </span>
            <div className="h-3.5 flex-1 overflow-hidden rounded-full border-2 border-outline bg-slate-950">
              <div
                className="h-full bg-rose-500 transition-[width] duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            {stageUi === 'rhythm_room' && (
              <button
                type="button"
                onClick={triggerRhythmTap}
                className="min-h-11 shrink-0 cursor-pointer rounded-xl border-2 border-outline bg-rose-500 px-3 font-bangla text-xs font-extrabold text-white shadow-[0_3px_0_0_#090d16] active:translate-y-0.5"
              >
                ছন্দে চাপুন (Space)
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
