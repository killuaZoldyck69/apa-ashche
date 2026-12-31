import type { TaskId } from '@apa-ashche/shared';
import { X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeSadarLaunchAudio,
  playCargoGrab,
  playCargoThrow,
  playDockLand,
  playLaunchFoghornVictory,
  playRiverSplash,
  playRoofBounce,
  startRiverAmbience,
  stopRiverAmbience,
  unlockSadarLaunchAudio,
} from './sadarLaunch/sadarLaunchAudio';
import {
  DOCK_RECT,
  HOLD_STABLE_MS,
  LAUNCH_HULL_W,
  ROOF_LOCAL_Y,
  SAFE_TILT_DEG,
  SAFE_WEIGHT_KG,
  SCENE_H,
  SCENE_W,
  WATER_Y,
  computeHullEquilibrium,
  createInitialLaunchState,
  hitTestRoofCargo,
  pickRandomLaunchPreset,
  releaseGrabbedCargo,
  stepLaunchSimulation,
  type LaunchCargoItem,
  type LaunchPreset,
  type SadarLaunchState,
} from './sadarLaunch/sadarLaunchLogic';

let lastLaunchPresetId: string | undefined;

interface SadarLaunchModalProps {
  taskId?: TaskId;
  subtitleBn?: string;
}

const BANTER_START =
  'বিআইডব্লিউটিএ পরিদর্শক: লাল দাগ ডুবে গেছে! ছাদের বস্তা টেনে বামের পন্টুনে ফেলুন!';
const BANTER_OVERLOADED =
  'সারেং সাহেব: সাবাস! লঞ্চ একটু ভেসেছে — আরও কয়েকটা নামান!';
const BANTER_TILTED =
  'একদিকে কাত হয়ে আছে মামা! ভারী পাশের বস্তাটা নামান!';
const BANTER_SPLASH =
  'আরে আরে! বুড়িগঙ্গায় বস্তা ফেলবেন না — বামের পন্টুনে ছুড়ুন!';
const BANTER_HOLDING = 'ওয়াটারলাইন সবুজ হচ্ছে... ধরে রাখুন!';
const BANTER_WIN =
  'নিরাপদ ওয়াটারলাইন! ভোঁ বাজিয়ে লঞ্চ ছাড়ার অনুমতি মিলেছে! 🚢';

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

function drawCargoItem(
  ctx: CanvasRenderingContext2D,
  item: LaunchCargoItem,
  isGrabbed: boolean,
): void {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.angleRad);
  if (isGrabbed) ctx.scale(1.08, 1.08);

  const hw = item.w / 2;
  const hh = item.h / 2;

  if (item.kind === 'rice_sack' || item.kind === 'onion_sack') {
    const fill = item.kind === 'rice_sack' ? '#d4b483' : '#b8855c';
    drawRoundedRect(ctx, -hw, -hh, item.w, item.h, 10);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Stitched sack band
    ctx.fillStyle = item.kind === 'rice_sack' ? '#16a34a' : '#c84b3b';
    ctx.fillRect(-hw + 3, -5, item.w - 6, 10);
    ctx.fillStyle = '#fffbeb';
    ctx.font = '800 8px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.kind === 'rice_sack' ? 'চাল' : 'পেঁয়াজ', 0, 0.5);
  } else if (item.kind === 'oil_drum') {
    drawRoundedRect(ctx, -hw, -hh, item.w, item.h, 5);
    ctx.fillStyle = '#2563eb';
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-hw + 2, -6, item.w - 4, 12);
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-hw + 2, -6, item.w - 4, 12);
  } else if (item.kind === 'eid_trunk') {
    drawRoundedRect(ctx, -hw, -hh, item.w, item.h, 4);
    ctx.fillStyle = '#991b1b';
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2;
    ctx.strokeRect(-hw + 5, -hh + 5, item.w - 10, item.h - 10);
  } else {
    // Mango slatted wooden crate
    drawRoundedRect(ctx, -hw, -hh, item.w, item.h, 4);
    ctx.fillStyle = '#d97706';
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw + 2, -4);
    ctx.lineTo(hw - 2, -4);
    ctx.moveTo(-hw + 2, 5);
    ctx.lineTo(hw - 2, 5);
    ctx.stroke();
  }

  // Hover/drag weight badge
  if (isGrabbed) {
    drawRoundedRect(ctx, -20, -hh - 20, 40, 15, 5);
    ctx.fillStyle = '#090d16';
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 9px "Space Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${item.weightKg}kg`, 0, -hh - 12);
  }

  ctx.restore();
}

export function SadarLaunchModal({
  taskId = 'sadar_cargo_manifest',
  subtitleBn,
}: SadarLaunchModalProps) {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const preset = useMemo<LaunchPreset>(() => {
    const picked = pickRandomLaunchPreset(lastLaunchPresetId);
    lastLaunchPresetId = picked.id;
    return picked;
  }, []);

  const [weightKg, setWeightKg] = useState(0);
  const [tiltDeg, setTiltDeg] = useState(0);
  const [isWeightSafe, setIsWeightSafe] = useState(false);
  const [isTiltSafe, setIsTiltSafe] = useState(false);
  const [banter, setBanter] = useState(BANTER_START);
  const [isWinning, setIsWinning] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<SadarLaunchState>(createInitialLaunchState(preset));
  const grabbedIdRef = useRef<string | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const lastDragRef = useRef<{ x: number; y: number; t: number; vx: number; vy: number } | null>(null);
  const isWinningRef = useRef<boolean>(false);
  const winTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  const toLogical = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * SCENE_W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * SCENE_H,
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(SCENE_W * dpr);
    canvas.height = Math.round(SCENE_H * dpr);

    startRiverAmbience();

    const onBlur = () => {
      stopRiverAmbience();
    };
    window.addEventListener('blur', onBlur);

    let lastTime = performance.now();

    const frame = (now: number) => {
      const dtSec = Math.min(Math.max((now - lastTime) / 1000, 0), 0.033);
      lastTime = now;
      const timeSec = now / 1000;
      const s = stateRef.current;

      const events = stepLaunchSimulation(s, dtSec);
      const eq = computeHullEquilibrium(s.cargo);

      setWeightKg(eq.totalWeightKg);
      setTiltDeg(Math.round(eq.staticTiltDeg * 10) / 10);
      setIsWeightSafe(eq.isWeightSafe);
      setIsTiltSafe(eq.isTiltSafe);

      for (const ev of events) {
        switch (ev.type) {
          case 'landed_on_dock':
            playDockLand(s.dockedCount);
            if (eq.isWeightSafe && !eq.isTiltSafe) {
              setBanter(BANTER_TILTED);
            } else if (!eq.isWeightSafe) {
              setBanter(BANTER_OVERLOADED);
            } else {
              setBanter(BANTER_HOLDING);
            }
            break;
          case 'placed_on_roof':
            playRoofBounce();
            break;
          case 'river_splash':
            playRiverSplash();
            setBanter(BANTER_SPLASH);
            break;
          case 'launch_cleared':
            if (!isWinningRef.current) {
              isWinningRef.current = true;
              stopRiverAmbience();
              setIsWinning(true);
              setBanter(BANTER_WIN);
              playLaunchFoghornVictory();
              winTimerRef.current = window.setTimeout(() => {
                completeTask(taskId);
                setActiveModal(null);
              }, 750);
            }
            break;
        }
      }

      if (!isWinningRef.current && s.stableHoldMs > 0) {
        setBanter(BANTER_HOLDING);
      }

      // === Render 540x330 Buriganga Sadarghat Scene ===
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Warm daylight river sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
      skyGrad.addColorStop(0, '#a8d5e5');
      skyGrad.addColorStop(1, '#e9e5da');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, SCENE_W, WATER_Y);

      // Faint Old Dhaka skyline silhouette far across the river
      ctx.fillStyle = 'rgba(100, 128, 145, 0.28)';
      ctx.fillRect(190, 150, 38, 86);
      ctx.fillRect(236, 166, 26, 70);
      ctx.fillRect(272, 140, 44, 96);
      ctx.fillRect(390, 160, 52, 76);
      ctx.fillRect(452, 148, 36, 88);
      ctx.fillRect(496, 170, 44, 66);

      // Fluttering triangular festival flags above the ghat
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.quadraticCurveTo(140, 44, 280, 18);
      ctx.stroke();
      const flagColors = ['#ef4444', '#facc15', '#22c55e', '#3b82f6'];
      for (let i = 0; i < 9; i++) {
        const fx = 18 + i * 28;
        const fy = 28 + Math.sin(i * 0.45) * 6;
        ctx.fillStyle = flagColors[i % flagColors.length];
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + 14, fy - 2);
        ctx.lineTo(fx + 7, fy + 13 + Math.sin(timeSec * 5 + i) * 2);
        ctx.closePath();
        ctx.fill();
      }

      // Back Buriganga wave layer (behind hull)
      ctx.fillStyle = '#3b7b91';
      ctx.fillRect(0, WATER_Y - 6, SCENE_W, SCENE_H - WATER_Y + 6);

      // Mooring rope from dock bollard to launch bow
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(142, 192);
      ctx.quadraticCurveTo(192, 214, s.hullX - LAUNCH_HULL_W * 0.44, s.hullY - 8);
      ctx.stroke();

      // === Multi-Deck Bangladeshi Launch (Live buoyancy & tilt!) ===
      ctx.save();
      ctx.translate(s.hullX, s.hullY);
      ctx.rotate(s.hullTiltRad);

      const hw = LAUNCH_HULL_W / 2;

      // Dual Funnel Chimneys
      for (const fx of [-22, 18]) {
        ctx.fillStyle = '#c84b3b';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2.4;
        ctx.fillRect(fx, ROOF_LOCAL_Y - 38, 18, 38);
        ctx.strokeRect(fx, ROOF_LOCAL_Y - 38, 18, 38);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(fx, ROOF_LOCAL_Y - 32, 18, 6);

        // Chimney smoke wisps (huge celebratory plume on win!)
        const plumeScale = isWinningRef.current ? 1.9 : 1;
        ctx.fillStyle = 'rgba(241, 245, 249, 0.58)';
        for (let p = 0; p < 3; p++) {
          const py = ROOF_LOCAL_Y - 46 - ((timeSec * 36 + p * 16) % 44);
          const px = fx + 9 + Math.sin(timeSec * 3 + p) * 6;
          ctx.beginPath();
          ctx.arc(px, py, (5 + p * 2.5) * plumeScale, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Upper Bridge Wheelhouse
      drawRoundedRect(ctx, -46, ROOF_LOCAL_Y - 22, 92, 24, 5);
      ctx.fillStyle = '#f3efe6';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-34, ROOF_LOCAL_Y - 16, 68, 10);

      // 2 Iconic Passenger Decks (White & Teal)
      drawRoundedRect(ctx, -hw + 14, ROOF_LOCAL_Y, LAUNCH_HULL_W - 28, 64, 6);
      ctx.fillStyle = '#f3efe6';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Teal mid-deck band
      ctx.fillStyle = '#3d7b8c';
      ctx.fillRect(-hw + 15, ROOF_LOCAL_Y + 30, LAUNCH_HULL_W - 30, 12);

      // Cabin window rows
      ctx.fillStyle = '#1e293b';
      for (let wx = -hw + 28; wx < hw - 36; wx += 22) {
        ctx.fillRect(wx, ROOF_LOCAL_Y + 8, 14, 15);
        ctx.fillRect(wx, ROOF_LOCAL_Y + 46, 14, 13);
      }

      // Red-and-gold roof railing
      ctx.strokeStyle = '#c84b3b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-hw + 10, ROOF_LOCAL_Y);
      ctx.lineTo(hw - 10, ROOF_LOCAL_Y);
      ctx.stroke();

      // Steel Lower Hull
      ctx.beginPath();
      ctx.moveTo(-hw, -10);
      ctx.lineTo(hw, -10);
      ctx.lineTo(hw - 20, 32);
      ctx.lineTo(-hw + 20, 32);
      ctx.closePath();
      ctx.fillStyle = '#243547';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Emerald Safe Plimsoll Stripe & Crimson Danger Waterline Stripe
      ctx.fillStyle = '#52b788';
      ctx.fillRect(-hw + 8, -2, LAUNCH_HULL_W - 16, 7);
      ctx.fillStyle = '#c84b3b';
      ctx.fillRect(-hw + 12, 7, LAUNCH_HULL_W - 24, 9);

      // Launch nameplate
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 9.5px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(preset.nameBn, 0, -5);

      ctx.restore();

      // Translucent Front Buriganga Wave Layer (overlaps lower hull!)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, SCENE_H);
      for (let x = 0; x <= SCENE_W; x += 12) {
        const wy =
          WATER_Y +
          Math.sin(s.wavePhase + x * 0.032) * 3.5 +
          Math.cos(s.wavePhase * 0.7 + x * 0.018) * 1.8;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(SCENE_W, SCENE_H);
      ctx.closePath();
      ctx.fillStyle = 'rgba(46, 114, 138, 0.76)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.6)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();

      // === Sadarghat Concrete Pontoon Dock (Left Side) ===
      const dk = DOCK_RECT;
      const dragging = grabbedIdRef.current !== null;

      // Rubber tire fenders along water edge
      for (const ty of [dk.y + 18, dk.y + 42, dk.y + 66]) {
        ctx.fillStyle = '#1f2937';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1.6;
        ctx.fillRect(dk.x + dk.w - 6, ty, 12, 16);
        ctx.strokeRect(dk.x + dk.w - 6, ty, 12, 16);
      }

      drawRoundedRect(ctx, dk.x, dk.y, dk.w, dk.h, 8);
      ctx.fillStyle = '#9ca3af';
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Red-and-white striped dock bollard
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(134, 178, 12, 18);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(134, 184, 12, 5);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2;
      ctx.strokeRect(134, 178, 12, 18);

      // Emerald dashed drop zone pad
      ctx.save();
      drawRoundedRect(ctx, dk.x + 8, dk.y - 36, dk.w - 16, 32, 8);
      ctx.fillStyle = dragging ? 'rgba(34,197,94,0.34)' : 'rgba(34,197,94,0.14)';
      ctx.fill();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = dragging ? '#16a34a' : '#15803d';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = dragging ? '#14532d' : '#1e293b';
      ctx.font = '800 10.5px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('পন্টুন ডক · এখানে ফেলুন ↓', dk.x + dk.w / 2, dk.y - 20);

      // Draw all cargo items (grabbed item last so it stays on top)
      const ordered = s.cargo
        .slice()
        .sort((a, b) => (a.status === 'grabbed' ? 1 : b.status === 'grabbed' ? -1 : 0));

      for (const item of ordered) {
        drawCargoItem(ctx, item, item.status === 'grabbed');
      }

      // Subtle leftward throw arc hint while dragging
      if (dragging && grabbedIdRef.current) {
        const gItem = s.cargo.find((c) => c.id === grabbedIdRef.current);
        if (gItem && gItem.x > 160) {
          ctx.save();
          ctx.setLineDash([5, 6]);
          ctx.strokeStyle = 'rgba(22,163,74,0.75)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(gItem.x, gItem.y);
          ctx.quadraticCurveTo(
            (gItem.x + 90) / 2,
            Math.min(gItem.y, 140) - 42,
            90,
            188,
          );
          ctx.stroke();
          ctx.restore();
        }
      }

      // River splashes
      for (const sp of s.splashes) {
        const a = Math.max(0, 1 - sp.age / sp.life);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Dock dust puffs
      for (const dp of s.dustPuffs) {
        const a = Math.max(0, 0.5 * (1 - dp.age / dp.life));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = '#e5e7eb';
        ctx.beginPath();
        ctx.arc(dp.x, dp.y, dp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Filling Emerald BIWTA Clearance Ring during stableHoldMs
      if (!isWinningRef.current && s.stableHoldMs > 0) {
        const pct = Math.min(1, s.stableHoldMs / HOLD_STABLE_MS);
        ctx.save();
        ctx.beginPath();
        ctx.arc(s.hullX, s.hullY + ROOF_LOCAL_Y - 12, 34, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(9,13,22,0.4)';
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(
          s.hullX,
          s.hullY + ROOF_LOCAL_Y - 12,
          34,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * pct,
        );
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }

      // Victory Stamp
      if (isWinningRef.current) {
        ctx.save();
        ctx.translate(SCENE_W / 2, 74);
        ctx.rotate(-0.05);
        drawRoundedRect(ctx, -104, -24, 208, 48, 12);
        ctx.fillStyle = '#4ade80';
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.fillStyle = '#090d16';
        ctx.font = '900 20px "Hind Siliguri", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('লঞ্চ প্রস্তুত! 🚢', 0, 1);
        ctx.restore();
      }

      ctx.restore();
      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('blur', onBlur);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      disposeSadarLaunchAudio();
    };
  }, [completeTask, preset, taskId]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (isWinningRef.current) return;
      unlockSadarLaunchAudio();
      const pt = toLogical(e.clientX, e.clientY);
      const hitId = hitTestRoofCargo(stateRef.current, pt.x, pt.y);
      if (!hitId) return;

      const item = stateRef.current.cargo.find((c) => c.id === hitId);
      if (!item) return;

      item.status = 'grabbed';
      item.x = pt.x;
      item.y = pt.y;
      item.vx = 0;
      item.vy = 0;
      grabbedIdRef.current = hitId;
      pointerIdRef.current = e.pointerId;
      lastDragRef.current = { x: pt.x, y: pt.y, t: performance.now(), vx: 0, vy: 0 };
      e.currentTarget.setPointerCapture(e.pointerId);
      playCargoGrab(item.weightKg);
    },
    [toLogical],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointerIdRef.current !== e.pointerId || !grabbedIdRef.current) return;
      const item = stateRef.current.cargo.find((c) => c.id === grabbedIdRef.current);
      if (!item) return;

      const pt = toLogical(e.clientX, e.clientY);
      const now = performance.now();
      const prev = lastDragRef.current;
      if (prev) {
        const dt = Math.max(0.008, (now - prev.t) / 1000);
        const vx = (pt.x - prev.x) / dt;
        const vy = (pt.y - prev.y) / dt;
        prev.vx = prev.vx * 0.4 + vx * 0.6;
        prev.vy = prev.vy * 0.4 + vy * 0.6;
        prev.x = pt.x;
        prev.y = pt.y;
        prev.t = now;
        item.angleRad = Math.max(-0.35, Math.min(0.35, prev.vx * 0.0007));
      }
      item.x = Math.min(Math.max(pt.x, 28), SCENE_W - 28);
      item.y = Math.min(Math.max(pt.y, 26), SCENE_H - 28);
    },
    [toLogical],
  );

  const handlePointerUpOrCancel = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const id = grabbedIdRef.current;
    const drag = lastDragRef.current;
    grabbedIdRef.current = null;
    pointerIdRef.current = null;
    lastDragRef.current = null;

    if (!id) return;
    playCargoThrow();
    releaseGrabbedCargo(stateRef.current, id, drag?.vx ?? 0, drag?.vy ?? 0);
  }, []);

  const bubbleOffsetPct = Math.max(-42, Math.min(42, (tiltDeg / 14.3) * 42));

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Sadarghat Overloaded Launch Balance"
        className="flex max-h-[96dvh] w-full max-w-[600px] flex-col gap-2 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top BIWTA Manifest Header & Live Gauges */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
                Sadarghat Launch Balance
              </h2>
              <span className="rounded-full border-2 border-outline bg-sky-200 px-2 py-0.5 font-bangla text-[11px] font-extrabold">
                {preset.nameBn}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-extrabold">
              <span
                className={`rounded-full border-2 border-outline px-2 py-0.5 font-bangla ${
                  isWeightSafe ? 'bg-emerald-300' : 'bg-rose-200'
                }`}
              >
                ওজন: {weightKg}/{SAFE_WEIGHT_KG} kg {isWeightSafe ? '✓' : ''}
              </span>

              {/* Miniature Tilt Spirit-Level Bubble */}
              <div className="flex items-center gap-1.5 rounded-full border-2 border-outline bg-slate-800 px-2 py-0.5 text-white">
                <span className="font-bangla text-[10px]">কাত: {tiltDeg.toFixed(1)}°</span>
                <div className="relative h-2.5 w-12 overflow-hidden rounded-full bg-slate-600">
                  <div className="absolute inset-y-0 left-1/2 w-[1px] bg-white/60" />
                  <div
                    className={`absolute top-0.5 h-1.5 w-3 -translate-x-1/2 rounded-full transition-all duration-100 ${
                      isTiltSafe ? 'bg-emerald-400' : 'bg-rose-400'
                    }`}
                    style={{ left: `${50 + bubbleOffsetPct}%` }}
                  />
                </div>
                <span className="sr-only">Safe tilt within ±{SAFE_TILT_DEG}°</span>
              </div>
            </div>
            {subtitleBn && (
              <p className="mt-0.5 font-bangla text-[11px] font-bold text-slate-700">
                {subtitleBn}
              </p>
            )}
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

        {/* Dynamic Sadarghat Banter Strip */}
        <div
          className={`flex min-h-[36px] items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isWinning
              ? 'bg-emerald-300'
              : isWeightSafe && isTiltSafe
                ? 'bg-lime-200'
                : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 60fps DPR-Scaled Buriganga River & Launch Canvas */}
        <div className="flex items-center justify-center">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{ touchAction: 'none' }}
            className="aspect-[540/330] w-full max-w-[560px] cursor-grab rounded-2xl border-[4px] border-outline bg-[#a8d5e5] shadow-[0_6px_0_0_#090d16] active:cursor-grabbing"
          />
        </div>
      </section>
    </div>
  );
}
