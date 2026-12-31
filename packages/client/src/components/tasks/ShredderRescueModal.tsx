import { ShieldAlert, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeShredderRescueAudio,
  playAuditRescued,
  playAuditShredded,
  playJamSwitch,
  playJunkShredded,
  playPaperGrab,
  playPaperTensionTear,
  playShredderVictory,
  startShredderMotor,
  stopShredderMotor,
  unlockShredderAudio,
  updateShredderMotor,
} from './shredderRescue/shredderRescueAudio';
import {
  BIN_WINDOW_RECT,
  JAM_COOLDOWN_MS,
  SAFE_RELEASE_Y,
  SAFE_TRAY_RECT,
  SCENE_H,
  SCENE_W,
  SHREDDER_SLOT_MAX_X,
  SHREDDER_SLOT_MIN_X,
  SHREDDER_SLOT_Y,
  TARGET_RESCUES,
  createInitialShredderState,
  hitTestSheet,
  stepShredderSimulation,
  triggerMotorJam,
  type PointerTarget,
  type ShredderSheet,
  type ShredderState,
} from './shredderRescue/shredderRescueLogic';

const BANTER_START =
  'অফিস সহায়ক: হায় হায়! সব গোপন অডিট ফাইল শ্রেডারে ঢুকে যাচ্ছে — টেনে বের করুন!';
const BANTER_CLOSE_CALL =
  'উফ! অল্পের জন্য বাঁচলো — অর্ধেক দাঁতে চলে গেছিল!';
const BANTER_CLEAN_RESCUE =
  'দারুণ! আসল দুর্নীতির প্রমাণ ফোল্ডারে ঢুকে গেছে!';
const BANTER_AUDIT_SHREDDED =
  'আরে না! বালিশের বিলটা কুচিকুচি হয়ে গেল — পরের ফাইলটা ধরুন!';
const BANTER_JUNK_SHREDDED =
  'ক্যান্টিনের লাঞ্চ মেনু কুচিকুচি হয়েছে — যাক, বাঁচা গেল!';
const BANTER_JUNK_REJECTED =
  'আরে! এটা তো লাঞ্চ মেনু — অডিট ফাইল বাঁচান!';
const BANTER_JAMMED =
  'ব্রেক চাপা হয়েছে! ১.৬ সেকেন্ডের মধ্যে ফাইল টেনে তুলুন!';
const BANTER_WIN =
  'সব গোপন অডিট ফাইল উদ্ধার! সংসদে প্রমাণ পেশ হচ্ছে! 📂🔥';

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

function drawSawtoothGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angle: number,
  jammed: boolean,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = jammed ? '#94a3b8' : '#cbd5e1';
  ctx.strokeStyle = '#090d16';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const teeth = 8;
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? 11 : 7;
    const a = (i * Math.PI) / teeth;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#334155';
  ctx.fill();
  ctx.restore();
}

function drawSheetDocument(
  ctx: CanvasRenderingContext2D,
  sh: ShredderSheet,
  nowMs: number,
): void {
  const isAudit = sh.kind === 'audit';
  const hw = sh.w / 2;
  const tremor = sh.tension > 0 ? Math.sin(nowMs * 0.09) * (sh.tension * 2.4) : 0;

  ctx.save();
  ctx.translate(sh.x + tremor, sh.y + sh.h / 2);
  ctx.rotate(sh.tiltRad);
  ctx.translate(0, -sh.h / 2);

  // Subtle urgency amber rim when an audit file is touching the teeth
  if (isAudit && sh.shredFraction > 0.15) {
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 12;
  }

  // Sheet body (with frayed jagged bottom if a close-call sheet was pulled back out!)
  const frayed = sh.maxShredFraction > 0.08 && sh.shredFraction < sh.maxShredFraction;
  const intactH = frayed ? Math.max(48, sh.h * (1 - sh.maxShredFraction * 0.45)) : sh.h;

  ctx.beginPath();
  ctx.moveTo(-hw, 0);
  ctx.lineTo(hw, 0);
  ctx.lineTo(hw, intactH);

  if (frayed) {
    const spikes = 9;
    const step = sh.w / spikes;
    for (let i = spikes; i >= 0; i--) {
      const sx = -hw + i * step;
      const toothLen = i % 2 === 0 ? 12 : 3;
      ctx.lineTo(sx, intactH + toothLen);
    }
  } else {
    ctx.lineTo(-hw, intactH);
  }
  ctx.closePath();

  ctx.fillStyle = isAudit ? '#fdf3dc' : '#d6dce4';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = isAudit && sh.shredFraction > 0.15 ? '#d97706' : '#090d16';
  ctx.lineWidth = isAudit && sh.shredFraction > 0.15 ? 3 : 2.5;
  ctx.stroke();

  if (isAudit) {
    // Bold crimson "গোপন অডিট" top ribbon
    ctx.fillStyle = '#c84b3b';
    ctx.fillRect(-hw + 3, 3, sh.w - 6, 22);
    ctx.fillStyle = '#fffbeb';
    ctx.font = '900 11px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('গোপন অডিট', 0, 14.5);

    // Code stamp
    ctx.fillStyle = '#7f1d1d';
    ctx.font = '700 8px "Space Mono", monospace';
    ctx.fillText(sh.codeLabel, 0, 34);

    // Bangla file title (wrapped neatly into 2 lines if needed)
    ctx.fillStyle = '#090d16';
    ctx.font = '800 10.5px "Hind Siliguri", sans-serif';
    const words = sh.titleBn.split(' ');
    const line1 = words.slice(0, Math.ceil(words.length / 2)).join(' ');
    const line2 = words.slice(Math.ceil(words.length / 2)).join(' ');
    ctx.fillText(line1, 0, 52);
    ctx.fillText(line2, 0, 66);

    // Red-underlined secret ledger lines
    ctx.strokeStyle = 'rgba(200, 75, 59, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-hw + 14, 79);
    ctx.lineTo(hw - 14, 79);
    ctx.moveTo(-hw + 14, 90);
    ctx.lineTo(hw - 26, 90);
    ctx.stroke();

    // Red wax seal dot
    ctx.beginPath();
    ctx.arc(hw - 20, 96, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = '#b91c1c';
    ctx.fill();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else {
    // Muted gray decoy memo with teacup doodle
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-hw + 3, 3, sh.w - 6, 20);
    ctx.fillStyle = '#f1f5f9';
    ctx.font = '800 9.5px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ক্যান্টিন নোটিশ', 0, 13.5);

    ctx.fillStyle = '#334155';
    ctx.font = '700 10px "Hind Siliguri", sans-serif';
    const words = sh.titleBn.split(' ');
    ctx.fillText(words.slice(0, 2).join(' '), 0, 42);
    ctx.fillText(words.slice(2).join(' '), 0, 56);

    // Simple teacup doodle
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, 72, 20, 14);
    ctx.beginPath();
    ctx.arc(10, 79, 5, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14, 88);
    ctx.lineTo(14, 88);
    ctx.stroke();
  }

  ctx.restore();
}

export function ShredderRescueModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [rescuedCount, setRescuedCount] = useState(0);
  const [banter, setBanter] = useState(BANTER_START);
  const [jamCooldownPct, setJamCooldownPct] = useState(0);
  const [isJammedUi, setIsJammedUi] = useState(false);
  const [isWinning, setIsWinning] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<ShredderState>(createInitialShredderState());
  const pointerTargetRef = useRef<PointerTarget | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const grabOffsetYRef = useRef<number>(0);
  const isWinningRef = useRef<boolean>(false);
  const rafRef = useRef<number>(0);
  const winTimerRef = useRef<number | null>(null);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * SCENE_W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * SCENE_H,
    };
  }, []);

  const handleTriggerJam = useCallback(() => {
    if (isWinningRef.current) return;
    unlockShredderAudio();
    const ok = triggerMotorJam(stateRef.current, performance.now());
    if (ok) {
      playJamSwitch();
      setBanter(BANTER_JAMMED);
      setIsJammedUi(true);
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(SCENE_W * dpr);
    canvas.height = Math.round(SCENE_H * dpr);

    startShredderMotor();

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.code === 'Space' || e.key === ' ') && !e.repeat) {
        e.preventDefault();
        handleTriggerJam();
      }
    };
    const onBlur = () => {
      pointerTargetRef.current = null;
      pointerIdRef.current = null;
      stopShredderMotor();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);

    let lastTime = performance.now();

    const frame = (now: number) => {
      const dtSec = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;
      const s = stateRef.current;
      const jammed = now < s.motorJamUntilMs;

      if (!isWinningRef.current) {
        const events = stepShredderSimulation(s, dtSec, now, pointerTargetRef.current);

        for (const ev of events) {
          switch (ev.type) {
            case 'audit_rescued':
              if (pointerTargetRef.current?.sheetId === ev.sheet.id) {
                pointerTargetRef.current = null;
              }
              playAuditRescued(ev.closeCall);
              setRescuedCount(s.rescuedCount);
              setBanter(ev.closeCall ? BANTER_CLOSE_CALL : BANTER_CLEAN_RESCUE);
              if (s.rescuedCount >= TARGET_RESCUES) {
                isWinningRef.current = true;
                stopShredderMotor();
                setIsWinning(true);
                setBanter(BANTER_WIN);
                playShredderVictory();
                winTimerRef.current = window.setTimeout(() => {
                  completeTask('sec_shredder_rescue');
                  setActiveModal(null);
                }, 750);
              }
              break;
            case 'junk_rejected':
              if (pointerTargetRef.current?.sheetId === ev.sheet.id) {
                pointerTargetRef.current = null;
              }
              setBanter(BANTER_JUNK_REJECTED);
              break;
            case 'audit_shredded':
              if (pointerTargetRef.current?.sheetId === ev.sheet.id) {
                pointerTargetRef.current = null;
              }
              playAuditShredded();
              setBanter(BANTER_AUDIT_SHREDDED);
              break;
            case 'junk_shredded':
              playJunkShredded();
              setBanter(BANTER_JUNK_SHREDDED);
              break;
          }
        }

        // Dynamic motor & paper-tug audio modulation
        let anyBiting = false;
        let maxTension = 0;
        for (const sh of s.sheets) {
          if (sh.shredFraction > 0 && sh.status !== 'flying_to_tray') anyBiting = true;
          if (sh.tension > maxTension) maxTension = sh.tension;
        }
        updateShredderMotor(anyBiting, jammed, maxTension);
        if (maxTension > 0.45 && !jammed) {
          playPaperTensionTear();
        }
      }

      // Sync jam button cooldown UI
      const remCd = Math.max(0, s.motorJamReadyAtMs - now);
      setJamCooldownPct(remCd > 0 ? Math.min(100, Math.round((remCd / JAM_COOLDOWN_MS) * 100)) : 0);
      setIsJammedUi(jammed);

      // Render 520x340 Secretariat Tug-of-War scene
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Warm cream office wall backdrop
      ctx.fillStyle = '#ddd6c5';
      ctx.fillRect(0, 0, SCENE_W, SCENE_H);
      ctx.fillStyle = 'rgba(9,13,22,0.04)';
      for (let x = 0; x < SCENE_W; x += 40) {
        ctx.fillRect(x, 0, 1, SCENE_H);
      }

      // Top Open Evidence Folder Tray
      const tray = SAFE_TRAY_RECT;
      const pullingAudit = s.sheets.some(
        (sh) => sh.status === 'grabbed' && sh.kind === 'audit',
      );
      drawRoundedRect(ctx, tray.x, tray.y, tray.w, tray.h, 14);
      ctx.fillStyle = pullingAudit ? '#d1fae5' : '#e2c280';
      ctx.fill();
      ctx.strokeStyle = pullingAudit ? '#16a34a' : '#090d16';
      ctx.lineWidth = pullingAudit ? 3.5 : 2.6;
      ctx.stroke();

      // Saved audit sheet corners peeking inside top folder
      for (let k = 0; k < Math.min(s.rescuedCount, TARGET_RESCUES); k++) {
        ctx.save();
        ctx.fillStyle = '#fdf3dc';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1.6;
        ctx.translate(tray.x + 36 + k * 28, tray.y + 18);
        ctx.rotate(-0.08 + k * 0.05);
        ctx.fillRect(-16, -6, 36, 28);
        ctx.strokeRect(-16, -6, 36, 28);
        ctx.fillStyle = '#c84b3b';
        ctx.fillRect(-14, -4, 32, 6);
        ctx.restore();
      }

      const arrowBob = pullingAudit ? Math.sin(now * 0.012) * 3.5 : 0;
      ctx.fillStyle = pullingAudit ? '#15803d' : '#5b3a17';
      ctx.font = '800 12.5px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        'অডিট প্রমাণ · এখানে টেনে ছাড়ুন ↑',
        tray.x + tray.w / 2 + 24,
        tray.y + tray.h / 2 + arrowBob,
      );

      // Dashed safe release line indicator
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = pullingAudit ? 'rgba(22,163,74,0.75)' : 'rgba(9,13,22,0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(SHREDDER_SLOT_MIN_X, SAFE_RELEASE_Y);
      ctx.lineTo(SHREDDER_SLOT_MAX_X, SAFE_RELEASE_Y);
      ctx.stroke();
      ctx.restore();

      // === Clip & Draw Intact Sheets Strictly ABOVE Shredder Slot ===
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, SCENE_W, SHREDDER_SLOT_Y + 2);
      ctx.clip();
      for (const sh of s.sheets) {
        drawSheetDocument(ctx, sh, now);
      }
      ctx.restore();

      // === Industrial Charcoal Secretariat Shredder Chassis ===
      drawRoundedRect(ctx, 52, SHREDDER_SLOT_Y - 2, SCENE_W - 104, 114, 16);
      ctx.fillStyle = '#3F4652';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Warning stripe banner above bin window
      ctx.save();
      drawRoundedRect(ctx, 76, SHREDDER_SLOT_Y + 8, SCENE_W - 152, 16, 4);
      ctx.clip();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(76, SHREDDER_SLOT_Y + 8, SCENE_W - 152, 16);
      ctx.fillStyle = '#090d16';
      for (let sx = 64; sx < SCENE_W - 60; sx += 22) {
        ctx.beginPath();
        ctx.moveTo(sx, SHREDDER_SLOT_Y + 24);
        ctx.lineTo(sx + 9, SHREDDER_SLOT_Y + 24);
        ctx.lineTo(sx + 17, SHREDDER_SLOT_Y + 8);
        ctx.lineTo(sx + 8, SHREDDER_SLOT_Y + 8);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle = '#090d16';
      ctx.fillRect(172, SHREDDER_SLOT_Y + 8, 176, 16);
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 9px "Hind Siliguri", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('হাত সাবধান · AUTO SHREDDER', SCENE_W / 2, SHREDDER_SLOT_Y + 16);

      // Status LED (red running / amber jammed / green win)
      ctx.beginPath();
      ctx.arc(SCENE_W - 72, SHREDDER_SLOT_Y + 16, 6, 0, Math.PI * 2);
      ctx.fillStyle = isWinningRef.current
        ? '#22c55e'
        : jammed
          ? Math.floor(now / 120) % 2 === 0
            ? '#f59e0b'
            : '#fef08a'
          : '#ef4444';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Recessed metal intake mouth & spinning sawtooth rollers
      ctx.fillStyle = '#11161f';
      ctx.fillRect(SHREDDER_SLOT_MIN_X, SHREDDER_SLOT_Y - 5, SHREDDER_SLOT_MAX_X - SHREDDER_SLOT_MIN_X, 11);

      for (let gx = SHREDDER_SLOT_MIN_X + 20; gx < SHREDDER_SLOT_MAX_X - 10; gx += 34) {
        drawSawtoothGear(ctx, gx, SHREDDER_SLOT_Y + 2, s.toothAngleRad, jammed);
      }

      // Tiny metallic tension spark flecks when tugging hard against running teeth
      for (const sh of s.sheets) {
        if (sh.tension > 0.45 && !jammed && Math.random() < 0.45) {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(
            sh.x + (Math.random() - 0.5) * sh.w * 0.65,
            SHREDDER_SLOT_Y - 2 - Math.random() * 8,
            2,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }

      // === Translucent Front Shredder Bin Window ===
      const bin = BIN_WINDOW_RECT;
      drawRoundedRect(ctx, bin.x, bin.y, bin.w, bin.h, 8);
      ctx.fillStyle = '#1b222c';
      ctx.fill();

      ctx.save();
      drawRoundedRect(ctx, bin.x, bin.y, bin.w, bin.h, 8);
      ctx.clip();

      // Live vertical wavy paper ribbons emerging beneath any biting sheet
      for (const sh of s.sheets) {
        if (sh.shredFraction <= 0 || sh.status === 'flying_to_tray') continue;
        const ribbonLen = Math.min(bin.h - 4, sh.shredFraction * (sh.h * 0.92));
        const ribbons = 10;
        const startX = sh.x - sh.w * 0.42;
        const stepX = (sh.w * 0.84) / (ribbons - 1);
        for (let r = 0; r < ribbons; r++) {
          const rx = startX + r * stepX;
          const wave = Math.sin(now * 0.012 + r * 0.9) * 3.5;
          ctx.strokeStyle =
            sh.kind === 'audit'
              ? r % 3 === 0
                ? '#e0a96d'
                : '#fdf3dc'
              : '#cbd5e1';
          ctx.lineWidth = 4.2;
          ctx.beginPath();
          ctx.moveTo(rx, bin.y);
          ctx.quadraticCurveTo(rx + wave, bin.y + ribbonLen * 0.5, rx - wave * 0.7, bin.y + ribbonLen);
          ctx.stroke();
        }
      }

      // Tumbling & settled confetti strips piling at bottom of bin window
      for (const st of s.confettiStrips) {
        ctx.save();
        ctx.translate(st.x, st.y);
        ctx.rotate(st.angle);
        ctx.fillStyle = st.color;
        ctx.fillRect(-st.w / 2, -st.h / 2, st.w, st.h);
        ctx.restore();
      }

      // Faint glass reflection streak
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.moveTo(bin.x + 18, bin.y);
      ctx.lineTo(bin.x + 48, bin.y);
      ctx.lineTo(bin.x + 22, bin.y + bin.h);
      ctx.lineTo(bin.x - 8, bin.y + bin.h);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      drawRoundedRect(ctx, bin.x, bin.y, bin.w, bin.h, 8);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Victory Comic Stamp
      if (isWinningRef.current) {
        ctx.save();
        ctx.translate(SCENE_W / 2, 118);
        ctx.rotate(-0.08);
        drawRoundedRect(ctx, -108, -26, 216, 52, 12);
        ctx.fillStyle = '#4ade80';
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#090d16';
        ctx.font = '900 22px "Hind Siliguri", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('প্রমাণ সুরক্ষিত! ✓', 0, 1);
        ctx.restore();
      }

      ctx.restore();
      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      disposeShredderRescueAudio();
    };
  }, [completeTask, handleTriggerJam, setActiveModal]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (isWinningRef.current) return;
      unlockShredderAudio();
      const pt = toLogical(e.clientX, e.clientY);
      const hitId = hitTestSheet(stateRef.current.sheets, pt.x, pt.y);
      if (!hitId) return;

      const sheet = stateRef.current.sheets.find((s) => s.id === hitId);
      if (!sheet) return;

      sheet.status = 'grabbed';
      grabOffsetYRef.current = pt.y - sheet.y;
      pointerIdRef.current = e.pointerId;
      pointerTargetRef.current = {
        sheetId: hitId,
        x: pt.x,
        y: pt.y - grabOffsetYRef.current,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      playPaperGrab();
    },
    [toLogical],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointerIdRef.current !== e.pointerId || !pointerTargetRef.current) return;
      const pt = toLogical(e.clientX, e.clientY);
      pointerTargetRef.current.x = pt.x;
      pointerTargetRef.current.y = pt.y - grabOffsetYRef.current;
    },
    [toLogical],
  );

  const handlePointerUpOrCancel = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const target = pointerTargetRef.current;
    pointerTargetRef.current = null;
    pointerIdRef.current = null;
    if (target) {
      const sh = stateRef.current.sheets.find((s) => s.id === target.sheetId);
      if (sh && sh.status === 'grabbed') {
        sh.status = 'feeding';
        sh.tension = 0;
      }
    }
  }, []);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Secretariat Shredder File Rescue"
        className="flex max-h-[96dvh] w-full max-w-[580px] flex-col gap-2 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Secretariat Header & 4 Manila Folder Pips */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
              Secretariat Shredder Rescue
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <span className="font-bangla text-xs font-bold text-[#6e2a20]">
                ফাইল উদ্ধার: {rescuedCount}/{TARGET_RESCUES}
              </span>
              <div className="flex items-center gap-1" aria-label={`Files rescued: ${rescuedCount}`}>
                {Array.from({ length: TARGET_RESCUES }, (_, i) => {
                  const saved = i < rescuedCount;
                  return (
                    <span
                      key={i}
                      className={`inline-block h-3.5 w-6 rounded-t-sm rounded-b-md border-2 border-outline transition-all ${
                        saved
                          ? 'scale-105 bg-emerald-400 shadow-[0_2px_0_0_#090d16]'
                          : 'bg-[#e2c280]/70'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close"
            className="flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {/* Dynamic Secretariat Banter Strip */}
        <div
          className={`flex min-h-[38px] items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isWinning ? 'bg-emerald-300' : isJammedUi ? 'bg-amber-300' : 'bg-amber-100'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Scaled Live Slicing Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{ touchAction: 'none' }}
            className="aspect-[520/340] w-full max-w-[540px] cursor-grab rounded-2xl border-[4px] border-outline bg-[#ddd6c5] shadow-[0_6px_0_0_#090d16] active:cursor-grabbing"
          />
        </div>

        {/* Tactile Jam Brake Control */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isWinning || jamCooldownPct > 0}
            onClick={handleTriggerJam}
            className="relative flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 overflow-hidden rounded-2xl border-[3px] border-outline bg-red-500 px-4 py-2 text-xs font-extrabold text-white shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:cursor-not-allowed disabled:bg-slate-400 sm:text-sm"
          >
            {jamCooldownPct > 0 && (
              <div
                className="pointer-events-none absolute inset-y-0 left-0 bg-outline/35 transition-[width] duration-75"
                style={{ width: `${jamCooldownPct}%` }}
              />
            )}
            <ShieldAlert className="relative h-4 w-4 stroke-[2.8]" />
            <span className="relative font-bangla">
              {isJammedUi ? 'মোটর বন্ধ!' : jamCooldownPct > 0 ? 'রিচার্জ হচ্ছে...' : 'জ্যাম ব্রেক (Space)'}
            </span>
          </button>

          <p className="font-bangla text-[11px] font-bold text-slate-700 sm:text-xs">
            লাল সিলযুক্ত গোপন অডিট ফাইল উপরে টেনে বাঁচান!
          </p>
        </div>
      </section>
    </div>
  );
}
