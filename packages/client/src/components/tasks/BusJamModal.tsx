import { Lightbulb, RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  playBumperBump,
  playBusHonk,
  playCellSnap,
  playExitVictory,
  unlockBusJamAudio,
} from './busJam/busJamAudio';
import {
  EXIT_ROW,
  GRID_SIZE,
  WIN_TARGET_COL,
  applyVehicleMove,
  cloneVehicles,
  getBlockingVehicleAt,
  getSlideBounds,
  isJamCleared,
  pickRandomBusJamPreset,
  solveBusJamBfs,
  type BusBrand,
  type BusJamBoardPreset,
  type BusJamHintMove,
  type BusVehicle,
} from './busJam/busJamLogic';

let lastUsedPresetId: string | undefined;

interface DragState {
  vehicleId: string;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startPos: number;
  minPos: number;
  maxPos: number;
  offsetPx: number;
  lastRoundedCell: number;
  bumpedNeg: boolean;
  bumpedPos: boolean;
}

const BRAND_PALETTES: Record<
  BusBrand,
  { body: string; stripe: string; roof: string; accent: string; text: string }
> = {
  brtc: {
    body: '#c84b3b',
    stripe: '#f5efe2',
    roof: '#b33b2d',
    accent: '#f59e0b',
    text: '#6e1911',
  },
  anabil: {
    body: '#2f8f5b',
    stripe: '#f2c94c',
    roof: '#257348',
    accent: '#d9f99d',
    text: '#13442a',
  },
  raida: {
    body: '#2f80ed',
    stripe: '#f5f7fa',
    roof: '#2265bf',
    accent: '#dbeafe',
    text: '#133c78',
  },
  turag: {
    body: '#e67e22',
    stripe: '#fdf2e9',
    roof: '#c66816',
    accent: '#fde68a',
    text: '#6b3204',
  },
  victor: {
    body: '#2a7f8e',
    stripe: '#e8f4f6',
    roof: '#1f6470',
    accent: '#bae6fd',
    text: '#0f3940',
  },
  cng: {
    body: '#1e8449',
    stripe: '#212529',
    roof: '#212529',
    accent: '#facc15',
    text: '#fef08a',
  },
};

const BRAND_BANTER: Record<BusBrand, string[]> = {
  raida: [
    'রাইদা ড্রাইভার: আরে মামা, দেখে চাপান!',
    'রাইদা হেল্পার: সামনে গাড়ি আছে, হর্ন দিয়েন না!',
  ],
  anabil: [
    'অনাবিল হেল্পার: ডানে জায়গা নাই ওস্তাদ!',
    'অনাবিল ড্রাইভার: একটু পিছে যান, বাম্পার ঘষা খাইছে!',
  ],
  turag: [
    'তুরাগ হেল্পার: আস্তে চাপান ভাই, রঙ উঠে যাবে!',
    'তুরাগ ড্রাইভার: ওদিকে সিগন্যাল লাল, জায়গা নাই!',
  ],
  victor: [
    'ভিক্টর ড্রাইভার: সাইড দিতে পারমু না, আগে ওটা সরান!',
    'ভিক্টর হেল্পার: ওস্তাদ, বাম্পার লক হয়ে গেছে!',
  ],
  cng: [
    'সিএনজি মামা: মিটারে যামু না, আগে রাস্তা ছাড়েন!',
    'সিএনজি মামা: একটু চাপ দিলেই কাত হয়ে যামু!',
  ],
  brtc: [
    'বিআরটিসি ড্রাইভার: আমার এক্সপ্রেস লেনটা খুলে দেন!',
  ],
};

function pickBanter(brand: BusBrand): string {
  const list = BRAND_BANTER[brand];
  return list[Math.floor(Math.random() * list.length)];
}

function BusVehicleSvg({
  vehicle,
  isTarget,
  cellSize,
}: {
  vehicle: BusVehicle;
  isTarget: boolean;
  cellSize: number;
}) {
  const p = BRAND_PALETTES[vehicle.brand];
  const isH = vehicle.orientation === 'h';
  const lengthPx = vehicle.length * cellSize - 6;
  const thickPx = cellSize - 8;
  const w = isH ? lengthPx : thickPx;
  const h = isH ? thickPx : lengthPx;

  const isCng = vehicle.brand === 'cng';
  const pad = 2.5;
  const rx = isCng ? 14 : 10;

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="pointer-events-none block overflow-visible select-none"
    >
      {/* BRTC headlight beams pointing right toward exit gate */}
      {isTarget && (
        <g opacity="0.55">
          <polygon
            points={`${w - 2},${h * 0.22} ${w + 26},${h * 0.04} ${w + 26},${h * 0.42}`}
            fill="#fef08a"
          />
          <polygon
            points={`${w - 2},${h * 0.78} ${w + 26},${h * 0.58} ${w + 26},${h * 0.96}`}
            fill="#fef08a"
          />
        </g>
      )}

      {/* Side mirrors */}
      {isH ? (
        <>
          <rect
            x={w - 14}
            y={-2}
            width={5}
            height={5}
            rx={1.5}
            fill="#1f2937"
            stroke="#090d16"
            strokeWidth={1.6}
          />
          <rect
            x={w - 14}
            y={h - 3}
            width={5}
            height={5}
            rx={1.5}
            fill="#1f2937"
            stroke="#090d16"
            strokeWidth={1.6}
          />
        </>
      ) : (
        <>
          <rect
            x={-2}
            y={9}
            width={5}
            height={5}
            rx={1.5}
            fill="#1f2937"
            stroke="#090d16"
            strokeWidth={1.6}
          />
          <rect
            x={w - 3}
            y={9}
            width={5}
            height={5}
            rx={1.5}
            fill="#1f2937"
            stroke="#090d16"
            strokeWidth={1.6}
          />
        </>
      )}

      {/* Main chassis body */}
      <rect
        x={pad}
        y={pad}
        width={w - pad * 2}
        height={h - pad * 2}
        rx={rx}
        fill={p.body}
        stroke={isTarget ? '#fbbf24' : '#090d16'}
        strokeWidth={isTarget ? 3.2 : 2.8}
      />

      {/* Secondary crisp dark outline around BRTC gold glow */}
      {isTarget && (
        <rect
          x={pad - 1.2}
          y={pad - 1.2}
          width={w - pad * 2 + 2.4}
          height={h - pad * 2 + 2.4}
          rx={rx + 1}
          fill="none"
          stroke="#090d16"
          strokeWidth={1.8}
        />
      )}

      {/* CNG matte canvas hood + yellow front bumper */}
      {isCng ? (
        isH ? (
          <>
            <rect
              x={pad + 5}
              y={pad + 5}
              width={w * 0.62}
              height={h - pad * 2 - 10}
              rx={8}
              fill={p.roof}
              stroke="#090d16"
              strokeWidth={1.8}
            />
            <rect
              x={w - pad - 6}
              y={pad + 6}
              width={5}
              height={h - pad * 2 - 12}
              rx={2}
              fill={p.accent}
            />
            {/* Front curved windshield */}
            <rect
              x={w * 0.72}
              y={pad + 7}
              width={7}
              height={h - pad * 2 - 14}
              rx={2.5}
              fill="#1e293b"
              stroke="#090d16"
              strokeWidth={1.4}
            />
          </>
        ) : (
          <>
            <rect
              x={pad + 5}
              y={h - pad - 5 - h * 0.62}
              width={w - pad * 2 - 10}
              height={h * 0.62}
              rx={8}
              fill={p.roof}
              stroke="#090d16"
              strokeWidth={1.8}
            />
            <rect
              x={pad + 6}
              y={pad + 2}
              width={w - pad * 2 - 12}
              height={5}
              rx={2}
              fill={p.accent}
            />
            <rect
              x={pad + 7}
              y={pad + 10}
              width={w - pad * 2 - 14}
              height={7}
              rx={2.5}
              fill="#1e293b"
              stroke="#090d16"
              strokeWidth={1.4}
            />
          </>
        )
      ) : isH ? (
        <>
          {/* Roof livery panel */}
          <rect
            x={pad + 12}
            y={pad + 6}
            width={w - pad * 2 - 26}
            height={h - pad * 2 - 12}
            rx={5}
            fill={p.roof}
            stroke="rgba(9,13,22,0.4)"
            strokeWidth={1.2}
          />
          {/* Classic Dhaka bus stripe */}
          <rect
            x={pad + 10}
            y={h / 2 - 10}
            width={w - pad * 2 - 22}
            height={20}
            rx={4}
            fill={p.stripe}
            stroke="rgba(9,13,22,0.55)"
            strokeWidth={1.2}
          />
          {/* Front windshield (right) */}
          <rect
            x={w - pad - 11}
            y={pad + 6}
            width={8}
            height={h - pad * 2 - 12}
            rx={2.5}
            fill="#1e293b"
            stroke="#090d16"
            strokeWidth={1.5}
          />
          {/* Rear window (left) */}
          <rect
            x={pad + 4}
            y={pad + 7}
            width={6}
            height={h - pad * 2 - 14}
            rx={2}
            fill="#334155"
            stroke="#090d16"
            strokeWidth={1.3}
          />
          {/* Headlights (right) */}
          <circle cx={w - pad - 1.5} cy={pad + 9} r={3} fill="#fef08a" stroke="#090d16" strokeWidth={1.2} />
          <circle cx={w - pad - 1.5} cy={h - pad - 9} r={3} fill="#fef08a" stroke="#090d16" strokeWidth={1.2} />
          {/* Brake lights (left) */}
          <circle cx={pad + 1.5} cy={pad + 9} r={2.6} fill="#ef4444" stroke="#090d16" strokeWidth={1.1} />
          <circle cx={pad + 1.5} cy={h - pad - 9} r={2.6} fill="#ef4444" stroke="#090d16" strokeWidth={1.1} />
        </>
      ) : (
        <>
          {/* Vertical roof panel */}
          <rect
            x={pad + 6}
            y={pad + 14}
            width={w - pad * 2 - 12}
            height={h - pad * 2 - 26}
            rx={5}
            fill={p.roof}
            stroke="rgba(9,13,22,0.4)"
            strokeWidth={1.2}
          />
          {/* Vertical livery stripe */}
          <rect
            x={w / 2 - 11}
            y={pad + 12}
            width={22}
            height={h - pad * 2 - 22}
            rx={4}
            fill={p.stripe}
            stroke="rgba(9,13,22,0.55)"
            strokeWidth={1.2}
          />
          {/* Front windshield (top) */}
          <rect
            x={pad + 6}
            y={pad + 3}
            width={w - pad * 2 - 12}
            height={8}
            rx={2.5}
            fill="#1e293b"
            stroke="#090d16"
            strokeWidth={1.5}
          />
          {/* Rear window (bottom) */}
          <rect
            x={pad + 7}
            y={h - pad - 10}
            width={w - pad * 2 - 14}
            height={6}
            rx={2}
            fill="#334155"
            stroke="#090d16"
            strokeWidth={1.3}
          />
          {/* Headlights (top) */}
          <circle cx={pad + 9} cy={pad + 1.5} r={3} fill="#fef08a" stroke="#090d16" strokeWidth={1.2} />
          <circle cx={w - pad - 9} cy={pad + 1.5} r={3} fill="#fef08a" stroke="#090d16" strokeWidth={1.2} />
          {/* Brake lights (bottom) */}
          <circle cx={pad + 9} cy={h - pad - 1.5} r={2.6} fill="#ef4444" stroke="#090d16" strokeWidth={1.1} />
          <circle cx={w - pad - 9} cy={h - pad - 1.5} r={2.6} fill="#ef4444" stroke="#090d16" strokeWidth={1.1} />
        </>
      )}

      {/* Roof AC / luggage rack detail bars */}
      {!isCng &&
        (isH ? (
          <g opacity="0.32" stroke="#090d16" strokeWidth="1.2">
            <line x1={pad + 20} y1={pad + 4} x2={pad + 20} y2={h - pad - 4} />
            <line x1={w - pad - 22} y1={pad + 4} x2={w - pad - 22} y2={h - pad - 4} />
          </g>
        ) : (
          <g opacity="0.32" stroke="#090d16" strokeWidth="1.2">
            <line x1={pad + 4} y1={pad + 22} x2={w - pad - 4} y2={pad + 22} />
            <line x1={pad + 4} y1={h - pad - 22} x2={w - pad - 4} y2={h - pad - 22} />
          </g>
        ))}

      {/* Crisp Bangla route livery badge */}
      <text
        x={isCng ? (isH ? w * 0.36 : w / 2) : w / 2}
        y={isCng ? (isH ? h / 2 + 1 : h * 0.62) : h / 2 + 1}
        textAnchor="middle"
        dominantBaseline="central"
        transform={
          isH
            ? undefined
            : `rotate(-90 ${isCng ? w / 2 : w / 2} ${isCng ? h * 0.62 : h / 2 + 1})`
        }
        fill={p.text}
        fontSize={isCng ? 11.5 : 13}
        fontWeight={800}
        fontFamily='"Hind Siliguri", "Fredoka", sans-serif'
      >
        {vehicle.labelBn}
      </text>
    </svg>
  );
}

function RoadConeSvg() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" className="block">
      <rect x="2" y="12" width="12" height="3" rx="1" fill="#e67e22" stroke="#090d16" strokeWidth="1.2" />
      <polygon points="8,1 3,12 13,12" fill="#f97316" stroke="#090d16" strokeWidth="1.3" />
      <polygon points="6.2,5.5 9.8,5.5 10.7,8 5.3,8" fill="#ffffff" />
    </svg>
  );
}

export function BusJamModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const initialPreset = useMemo<BusJamBoardPreset>(() => {
    const picked = pickRandomBusJamPreset(lastUsedPresetId);
    lastUsedPresetId = picked.id;
    return picked;
  }, []);

  const [preset] = useState<BusJamBoardPreset>(initialPreset);
  const [vehicles, setVehicles] = useState<BusVehicle[]>(() =>
    cloneVehicles(initialPreset.vehicles),
  );
  const [moves, setMoves] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>('brtc');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [bumpId, setBumpId] = useState<string | null>(null);
  const [banter, setBanter] = useState('ট্রাফিক সার্জেন্ট: বিআরটিসি বাসটা বের করে দেন!');
  const [isWinning, setIsWinning] = useState(false);
  const [hintUnlocked, setHintUnlocked] = useState(false);
  const [activeHint, setActiveHint] = useState<BusJamHintMove | null>(null);
  const [boardPx, setBoardPx] = useState(360);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const bumpTimerRef = useRef<number | null>(null);
  const winTimerRef = useRef<number | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const vehiclesRef = useRef(vehicles);
  vehiclesRef.current = vehicles;

  const cellSize = boardPx / GRID_SIZE;

  // Measure responsive square board cleanly
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) setBoardPx(rect.width);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Unlock Traffic Police Hint after 10 seconds (or 8 moves)
  useEffect(() => {
    hintTimerRef.current = window.setTimeout(() => {
      setHintUnlocked(true);
    }, 10_000);
    return () => {
      if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
      if (bumpTimerRef.current !== null) window.clearTimeout(bumpTimerRef.current);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (moves >= 8) {
      setHintUnlocked(true);
    }
  }, [moves]);

  const triggerBumpFeedback = useCallback((blocker: BusVehicle) => {
    playBumperBump();
    playBusHonk(blocker.brand);
    setBanter(pickBanter(blocker.brand));
    setBumpId(null);
    window.requestAnimationFrame(() => {
      setBumpId(blocker.id);
      if (bumpTimerRef.current !== null) window.clearTimeout(bumpTimerRef.current);
      bumpTimerRef.current = window.setTimeout(() => {
        setBumpId(null);
      }, 170);
    });
  }, []);

  const triggerVictory = useCallback(() => {
    if (isWinning) return;
    setIsWinning(true);
    setActiveHint(null);
    setDraggingId(null);
    setBanter('রাস্তা পরিষ্কার! বিআরটিসি বের হয়ে গেছে!');
    playExitVictory();
    winTimerRef.current = window.setTimeout(() => {
      completeTask('bus_bumper_jam');
      setActiveModal(null);
    }, 700);
  }, [completeTask, isWinning, setActiveModal]);

  const handleReset = useCallback(() => {
    if (isWinning) return;
    unlockBusJamAudio();
    dragRef.current = null;
    setDraggingId(null);
    setDragOffsetPx(0);
    setActiveHint(null);
    setVehicles(cloneVehicles(preset.vehicles));
    setMoves(0);
    setSelectedId('brtc');
    setBanter('আবার সাজানো হলো! এবার জ্যামটা ছাড়ান।');
  }, [isWinning, preset.vehicles]);

  const handleShowHint = useCallback(() => {
    if (isWinning || !hintUnlocked) return;
    unlockBusJamAudio();
    const solved = solveBusJamBfs(vehiclesRef.current);
    if (solved.solvable && solved.firstHintMove) {
      setActiveHint(solved.firstHintMove);
      const hv = vehiclesRef.current.find((v) => v.id === solved.firstHintMove!.vehicleId);
      if (hv) {
        setSelectedId(hv.id);
        setBanter(`ট্রাফিক পুলিশ ইশারা: "${hv.labelBn}" গাড়িটা সরান!`);
      }
    }
  }, [hintUnlocked, isWinning]);

  // Keyboard accessibility: Arrow keys nudge selected vehicle 1 cell
  useEffect(() => {
    if (isWinning) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!selectedId) return;
      const v = vehiclesRef.current.find((item) => item.id === selectedId);
      if (!v) return;

      let dir: -1 | 1 | 0 = 0;
      if (v.orientation === 'h') {
        if (e.key === 'ArrowLeft') dir = -1;
        else if (e.key === 'ArrowRight') dir = 1;
      } else {
        if (e.key === 'ArrowUp') dir = -1;
        else if (e.key === 'ArrowDown') dir = 1;
      }
      if (dir === 0) return;

      e.preventDefault();
      unlockBusJamAudio();
      const curPos = v.orientation === 'h' ? v.col : v.row;
      const { minPos, maxPos } = getSlideBounds(vehiclesRef.current, v.id);
      const target = curPos + dir;

      if (target < minPos || target > maxPos) {
        const blocker = getBlockingVehicleAt(vehiclesRef.current, v.id, dir);
        if (blocker) triggerBumpFeedback(blocker);
        return;
      }

      const next = applyVehicleMove(vehiclesRef.current, v.id, target);
      playCellSnap();
      setVehicles(next);
      setMoves((m) => m + 1);
      setActiveHint(null);
      if (isJamCleared(next)) {
        triggerVictory();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWinning, selectedId, triggerBumpFeedback, triggerVictory]);

  const handleVehiclePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, vehicle: BusVehicle) => {
      if (isWinning) return;
      e.stopPropagation();
      unlockBusJamAudio();
      e.currentTarget.setPointerCapture(e.pointerId);

      const { minPos, maxPos } = getSlideBounds(vehiclesRef.current, vehicle.id);
      const startPos = vehicle.orientation === 'h' ? vehicle.col : vehicle.row;

      dragRef.current = {
        vehicleId: vehicle.id,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startPos,
        minPos,
        maxPos,
        offsetPx: 0,
        lastRoundedCell: startPos,
        bumpedNeg: false,
        bumpedPos: false,
      };
      setSelectedId(vehicle.id);
      setDraggingId(vehicle.id);
      setDragOffsetPx(0);
    },
    [isWinning],
  );

  const handleVehiclePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, vehicle: BusVehicle) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId || drag.vehicleId !== vehicle.id) return;

      const rawDelta =
        vehicle.orientation === 'h'
          ? e.clientX - drag.startClientX
          : e.clientY - drag.startClientY;

      const minOffset = (drag.minPos - drag.startPos) * cellSize;
      const maxOffset = (drag.maxPos - drag.startPos) * cellSize;
      const clampedOffset = Math.min(Math.max(rawDelta, minOffset), maxOffset);

      drag.offsetPx = clampedOffset;
      setDragOffsetPx(clampedOffset);

      // Soft mechanical click when crossing grid boundaries
      const roundedCell = drag.startPos + Math.round(clampedOffset / cellSize);
      if (roundedCell !== drag.lastRoundedCell) {
        drag.lastRoundedCell = roundedCell;
        playCellSnap();
      }

      // Blocked bump + honk when pushing > 10px past bounds into another vehicle
      if (rawDelta < minOffset - 10 && !drag.bumpedNeg) {
        drag.bumpedNeg = true;
        const blocker = getBlockingVehicleAt(vehiclesRef.current, vehicle.id, -1);
        if (blocker) triggerBumpFeedback(blocker);
      } else if (rawDelta > maxOffset + 10 && !drag.bumpedPos) {
        drag.bumpedPos = true;
        const blocker = getBlockingVehicleAt(vehiclesRef.current, vehicle.id, 1);
        if (blocker) triggerBumpFeedback(blocker);
      }

      if (rawDelta > minOffset - 4) drag.bumpedNeg = false;
      if (rawDelta < maxOffset + 4) drag.bumpedPos = false;
    },
    [cellSize, triggerBumpFeedback],
  );

  const handleVehiclePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, vehicle: BusVehicle) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId || drag.vehicleId !== vehicle.id) return;

      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }

      const rawTarget = drag.startPos + Math.round(drag.offsetPx / cellSize);
      const nextPos = Math.min(Math.max(rawTarget, drag.minPos), drag.maxPos);
      const moved = nextPos !== drag.startPos;

      dragRef.current = null;
      setDraggingId(null);
      setDragOffsetPx(0);

      if (moved) {
        const nextVehicles = applyVehicleMove(vehiclesRef.current, vehicle.id, nextPos);
        setVehicles(nextVehicles);
        setMoves((m) => m + 1);
        setActiveHint(null);
        if (isJamCleared(nextVehicles)) {
          triggerVictory();
        }
      }
    },
    [cellSize, triggerVictory],
  );

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <style>{`
        @keyframes busjam-jiggle {
          0%, 100% { transform: translate(0, 0); }
          25% { transform: translate(-3px, 1px); }
          50% { transform: translate(3px, -1px); }
          75% { transform: translate(-2px, 0); }
        }
        @keyframes busjam-exit-pulse {
          0%, 100% { transform: translateX(0); opacity: 0.9; }
          50% { transform: translateX(6px); opacity: 1; }
        }
        @keyframes busjam-puff {
          0% { transform: scale(0.4) translateX(0); opacity: 0.78; }
          100% { transform: scale(1.7) translateX(-28px); opacity: 0; }
        }
        @keyframes busjam-hint-bounce {
          0%, 100% { opacity: 0.85; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.18); }
        }
      `}</style>

      <section
        role="dialog"
        aria-modal="true"
        aria-label="Bus Stand Bumper Lock Jam"
        className="flex max-h-[96dvh] w-full max-w-[520px] flex-col gap-2 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Comic Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
                Bumper Lock Jam
              </h2>
              <span className="rounded-full border-2 border-outline bg-amber-300 px-2 py-0.5 font-bangla text-[11px] font-extrabold text-outline">
                {preset.nameBn}
              </span>
            </div>
            <p className="font-bangla text-xs font-bold text-slate-700">
              বাস সরিয়ে লাল বিআরটিসি বের করুন • চাল:{' '}
              <span className="font-mono font-extrabold text-outline">{moves}</span>
            </p>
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

        {/* Driver Banter Strip */}
        <div
          className={`flex min-h-[38px] items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            isWinning ? 'bg-emerald-300' : bumpId ? 'bg-rose-200' : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* 6×6 Dhaka Asphalt Intersection + Concrete Curb Frame */}
        <div className="flex items-center justify-center overflow-visible py-1">
          <div
            className="relative overflow-visible rounded-2xl border-[4px] border-outline bg-[#8f97a3] p-2.5 shadow-[0_6px_0_0_#090d16]"
            style={{ width: 'fit-content' }}
          >
            {/* Tiny Corner Road Cone Accents */}
            <div className="pointer-events-none absolute -top-2 -left-2 z-20">
              <RoadConeSvg />
            </div>
            <div className="pointer-events-none absolute -bottom-2 -left-2 z-20">
              <RoadConeSvg />
            </div>

            {/* Exit Gate Cutout on Right Concrete Curb (Row 2) */}
            <div
              className="pointer-events-none absolute z-10 flex items-center justify-center"
              style={{
                right: -6,
                top: 10 + EXIT_ROW * cellSize,
                height: cellSize,
                width: 18,
                backgroundColor: '#383e49',
                borderTop: '3px solid #090d16',
                borderBottom: '3px solid #090d16',
              }}
            >
              {/* Zebra Stripes */}
              <div className="flex h-full w-full flex-col justify-evenly py-1">
                <div className="h-1.5 w-full bg-amber-300/90" />
                <div className="h-1.5 w-full bg-amber-300/90" />
                <div className="h-1.5 w-full bg-amber-300/90" />
              </div>
            </div>

            {/* Pulsing Green Exit Sign */}
            <div
              className="pointer-events-none absolute z-20 hidden items-center gap-0.5 rounded-xl border-[2.5px] border-outline bg-emerald-400 px-2 py-1 text-[10px] font-extrabold text-outline shadow-[0_3px_0_0_#090d16] sm:flex"
              style={{
                right: -68,
                top: 10 + EXIT_ROW * cellSize + cellSize / 2 - 14,
                animation: 'busjam-exit-pulse 1.1s ease-in-out infinite',
              }}
            >
              <span className="font-bangla whitespace-nowrap">বের হওয়ার পথ</span>
              <span>→</span>
            </div>

            {/* Inner 6×6 Asphalt Grid */}
            <div
              ref={boardRef}
              className="relative overflow-visible rounded-lg border-[3px] border-outline bg-[#383e49]"
              style={{
                width: 'clamp(288px, 54dvh, 414px)',
                height: 'clamp(288px, 54dvh, 414px)',
                backgroundImage:
                  'radial-gradient(rgba(255,255,255,0.04) 1px, transparent 0), radial-gradient(rgba(0,0,0,0.12) 1px, transparent 0)',
                backgroundSize: '18px 18px',
                backgroundPosition: '0 0, 9px 9px',
              }}
            >
              {/* Subtle Lane Grid Lines */}
              <div
                className="pointer-events-none absolute inset-0 grid grid-cols-6 grid-rows-6 overflow-hidden rounded-md"
                aria-hidden="true"
              >
                {Array.from({ length: GRID_SIZE * GRID_SIZE }, (_, idx) => {
                  const r = Math.floor(idx / GRID_SIZE);
                  const isExitRow = r === EXIT_ROW;
                  return (
                    <div
                      key={idx}
                      className={`border border-slate-500/25 ${
                        isExitRow ? 'bg-amber-300/[0.06]' : ''
                      }`}
                    />
                  );
                })}
              </div>

              {/* BRTC Express Lane Yellow-White Center Dashes */}
              <div
                className="pointer-events-none absolute left-0 right-0 flex items-center justify-around px-2"
                style={{
                  top: EXIT_ROW * cellSize + cellSize / 2 - 2,
                  height: 4,
                }}
              >
                {Array.from({ length: 8 }, (_, i) => (
                  <div
                    key={i}
                    className={`h-full w-6 rounded-full ${
                      i % 2 === 0 ? 'bg-amber-300/65' : 'bg-white/60'
                    }`}
                  />
                ))}
              </div>

              {/* Mobile-friendly Exit Arrow Inside Right Edge of Row 2 */}
              <div
                className="pointer-events-none absolute right-1 flex items-center justify-center sm:hidden"
                style={{
                  top: EXIT_ROW * cellSize,
                  height: cellSize,
                  animation: 'busjam-exit-pulse 1.1s ease-in-out infinite',
                }}
              >
                <span className="rounded-md border-2 border-outline bg-emerald-400 px-1 py-0.5 text-xs font-black text-outline">
                  →
                </span>
              </div>

              {/* Vehicles Layer */}
              {vehicles.map((vehicle) => {
                const isH = vehicle.orientation === 'h';
                const isTarget = Boolean(vehicle.isTarget);
                const isDragging = draggingId === vehicle.id;
                const isSelected = selectedId === vehicle.id;
                const isBumped = bumpId === vehicle.id;
                const isHinted = activeHint?.vehicleId === vehicle.id;

                const baseLeft = vehicle.col * cellSize + 3;
                const baseTop = vehicle.row * cellSize + 4;
                const tx =
                  isTarget && isWinning
                    ? 140
                    : isDragging && isH
                      ? dragOffsetPx
                      : 0;
                const ty = isDragging && !isH ? dragOffsetPx : 0;

                const curPos = isH ? vehicle.col : vehicle.row;
                const hintDir =
                  isHinted && activeHint ? Math.sign(activeHint.targetPos - curPos) : 0;

                const transformStr = `translate3d(${tx}px, ${ty}px, 0)`;
                const transitionStr =
                  isTarget && isWinning
                    ? 'transform 550ms cubic-bezier(0.2, 0.85, 0.3, 1)'
                    : isDragging
                      ? 'none'
                      : 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)';

                return (
                  <div
                    key={vehicle.id}
                    onPointerDown={(e) => handleVehiclePointerDown(e, vehicle)}
                    onPointerMove={(e) => handleVehiclePointerMove(e, vehicle)}
                    onPointerUp={(e) => handleVehiclePointerUp(e, vehicle)}
                    onPointerCancel={(e) => handleVehiclePointerUp(e, vehicle)}
                    style={{
                      position: 'absolute',
                      left: baseLeft,
                      top: baseTop,
                      transform: transformStr,
                      transition: transitionStr,
                      zIndex: isTarget && isWinning ? 30 : isDragging ? 25 : isSelected ? 15 : 10,
                      touchAction: 'none',
                      filter: isDragging
                        ? 'drop-shadow(0 8px 6px rgba(9,13,22,0.5))'
                        : isHinted
                          ? 'drop-shadow(0 0 8px rgba(250,204,21,0.95))'
                          : 'drop-shadow(0 3px 0 rgba(9,13,22,0.45))',
                    }}
                    className={`${
                      isWinning ? 'cursor-default' : isDragging ? 'cursor-grabbing' : 'cursor-grab'
                    }`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${vehicle.labelBn} ${isH ? 'horizontal' : 'vertical'}`}
                    onFocus={() => setSelectedId(vehicle.id)}
                  >
                    <div
                      style={
                        isBumped
                          ? { animation: 'busjam-jiggle 160ms ease-in-out' }
                          : undefined
                      }
                      className="relative"
                    >
                      <BusVehicleSvg
                        vehicle={vehicle}
                        isTarget={isTarget}
                        cellSize={cellSize}
                      />

                      {/* Animated Cartoon Exhaust Puffs During Victory Drive-Off */}
                      {isTarget && isWinning && (
                        <>
                          <span
                            className="pointer-events-none absolute -left-3 top-3 h-4 w-4 rounded-full bg-slate-300"
                            style={{ animation: 'busjam-puff 480ms ease-out forwards' }}
                          />
                          <span
                            className="pointer-events-none absolute -left-4 bottom-3 h-5 w-5 rounded-full bg-slate-200"
                            style={{ animation: 'busjam-puff 520ms ease-out 80ms forwards' }}
                          />
                          <span
                            className="pointer-events-none absolute -left-5 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-slate-400"
                            style={{ animation: 'busjam-puff 460ms ease-out 150ms forwards' }}
                          />
                        </>
                      )}

                      {/* Golden Traffic Police Hint Arrow */}
                      {isHinted && hintDir !== 0 && !isWinning && (
                        <div
                          className="pointer-events-none absolute inset-0 flex items-center justify-center"
                          style={{ animation: 'busjam-hint-bounce 700ms ease-in-out infinite' }}
                        >
                          <span className="rounded-full border-2 border-outline bg-amber-300 px-2 py-0.5 text-sm font-black text-outline shadow-[0_2px_0_0_#090d16]">
                            {isH ? (hintDir > 0 ? '→' : '←') : hintDir > 0 ? '↓' : '↑'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Utility Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={isWinning}
            onClick={handleReset}
            className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-[3px] border-outline bg-[#f6efe2] px-3 py-2 text-xs font-extrabold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
          >
            <RotateCcw className="h-4 w-4 stroke-[2.8]" />
            <span className="font-bangla">রিসেট</span>
          </button>

          <button
            type="button"
            disabled={isWinning || !hintUnlocked}
            onClick={handleShowHint}
            className={`flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl border-[3px] border-outline px-3 py-2 text-xs font-extrabold text-outline shadow-[0_4px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm ${
              hintUnlocked ? 'bg-amber-300' : 'bg-slate-200'
            }`}
          >
            <Lightbulb className="h-4 w-4 stroke-[2.8]" />
            <span className="font-bangla">
              {hintUnlocked ? 'ইশারা (Hint)' : 'ইশারা (১০স)'}
            </span>
          </button>
        </div>
      </section>
    </div>
  );
}
