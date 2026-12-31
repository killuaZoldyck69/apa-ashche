import type { TaskId } from '@apa-ashche/shared';
import { RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  disposeWasaPipeAudio,
  playFilterActivate,
  playLockedClank,
  playPipeRotate,
  playSherbetPourVictory,
  playWaterSurge,
  unlockWasaPipeAudio,
} from './wasaPipe/wasaPipeAudio';
import {
  PIPE_COLS,
  PIPE_ROWS,
  clonePipeCells,
  computeWaterFlow,
  getOpenPorts,
  getOppositeDir,
  pickRandomWasaPreset,
  rotateCell,
  type CellFlowState,
  type PipeCell,
  type PipeDir,
  type WasaPipePreset,
  type WaterFlowResult,
} from './wasaPipe/wasaPipeLogic';

let lastWasaPresetId: string | undefined;

const CELL_PX = 76;
const BOARD_W = PIPE_COLS * CELL_PX; // 380
const BOARD_H = PIPE_ROWS * CELL_PX; // 304

interface LeakDroplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  pure: boolean;
}

interface TileTween {
  startAngle: number;
  targetAngle: number;
  startTime: number;
  duration: number;
}

interface WasaPipeModalProps {
  taskId?: TaskId;
  subtitleBn?: string;
}

const BANTER_START = 'সাংবাদিক: এমডি স্যার, পানি তো এখনও কাদামাখা বাদামি!';
const BANTER_SLUDGE = 'এমডি সাহেব: আরে, আগে মাঝখানের ফিল্টারে লাইনটা লাগান!';
const BANTER_FILTERED =
  'বাহ! পানি নীল হয়ে গেছে — এবার ডানের গ্লাস পর্যন্ত লাইন মেলান!';
const BANTER_WIN = '১০০% খাঁটি ওয়াসার শরবত রেডি! প্রেস ব্রিফিং সফল! 🍋🥤';

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

const DIR_ANGLE: Record<PipeDir, number> = {
  E: 0,
  S: Math.PI / 2,
  W: Math.PI,
  N: -Math.PI / 2,
};

const DIR_VEC: Record<PipeDir, { dx: number; dy: number }> = {
  N: { dx: 0, dy: -1 },
  E: { dx: 1, dy: 0 },
  S: { dx: 0, dy: 1 },
  W: { dx: -1, dy: 0 },
};

function drawPipeArm(
  ctx: CanvasRenderingContext2D,
  angle: number,
  halfLen: number,
  width: number,
  fillStyle: string,
  strokeStyle: string,
): void {
  ctx.save();
  ctx.rotate(angle);
  ctx.fillStyle = fillStyle;
  ctx.fillRect(0, -width / 2, halfLen, width);
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -width / 2);
    ctx.lineTo(halfLen, -width / 2);
    ctx.moveTo(0, width / 2);
    ctx.lineTo(halfLen, width / 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPressDemoGlass({
  pourPct,
  isSolved,
}: {
  pourPct: number;
  isSolved: boolean;
}) {
  const fillH = Math.round(pourPct * 78);
  const liquidTop = 94 - fillH;

  return (
    <svg width="74" height="118" viewBox="0 0 74 118" className="block overflow-visible">
      {/* Shimmering pour stream from brass tap */}
      {isSolved && pourPct < 0.94 && (
        <rect
          x="32"
          y="0"
          width="10"
          height={Math.max(0, liquidTop + 6)}
          rx="4"
          fill="#38bdf8"
          opacity="0.88"
        />
      )}

      {/* Red-striped straw dropping in at 70% fill */}
      {pourPct >= 0.7 && (
        <g transform="rotate(14 44 38)">
          <rect
            x="40"
            y="8"
            width="6"
            height="68"
            rx="2"
            fill="#ffffff"
            stroke="#090d16"
            strokeWidth="1.6"
          />
          <rect x="40" y="18" width="6" height="6" fill="#ef4444" />
          <rect x="40" y="34" width="6" height="6" fill="#ef4444" />
          <rect x="40" y="50" width="6" height="6" fill="#ef4444" />
        </g>
      )}

      {/* Tall clear drinking glass clip */}
      <defs>
        <clipPath id="wasa-glass-clip">
          <polygon points="14,16 60,16 54,96 20,96" />
        </clipPath>
      </defs>

      <g clipPath="url(#wasa-glass-clip)">
        {/* Glass interior background */}
        <polygon points="14,16 60,16 54,96 20,96" fill="rgba(226,232,240,0.45)" />

        {/* Rising sparkling blue sherbet liquid */}
        {fillH > 0 && (
          <g>
            <rect
              x="12"
              y={liquidTop}
              width="50"
              height={fillH + 6}
              fill="url(#wasa-pure-grad)"
            />
            <ellipse cx="37" cy={liquidTop} rx="22" ry="3.5" fill="#7dd3fc" />
            {/* Sparkling bubbles */}
            <circle cx="28" cy={liquidTop + 14} r="2.2" fill="#e0f2fe" opacity="0.85" />
            <circle cx="44" cy={liquidTop + 26} r="1.8" fill="#e0f2fe" opacity="0.8" />
            <circle cx="34" cy={liquidTop + 42} r="2.5" fill="#e0f2fe" opacity="0.7" />
          </g>
        )}

        {/* Ice cubes & green lemon slice at 70%+ fill */}
        {pourPct >= 0.7 && (
          <>
            <rect
              x="22"
              y={liquidTop + 4}
              width="11"
              height="10"
              rx="2"
              transform={`rotate(-12 27 ${liquidTop + 9})`}
              fill="rgba(240,249,255,0.85)"
              stroke="#7dd3fc"
              strokeWidth="1.2"
            />
            <rect
              x="38"
              y={liquidTop + 8}
              width="10"
              height="9"
              rx="2"
              transform={`rotate(16 43 ${liquidTop + 12})`}
              fill="rgba(240,249,255,0.82)"
              stroke="#7dd3fc"
              strokeWidth="1.2"
            />
            <g transform={`translate(28, ${liquidTop - 2}) rotate(-22)`}>
              <circle r="10" fill="#22c55e" stroke="#090d16" strokeWidth="1.5" />
              <circle r="7.5" fill="#fde047" />
              <circle r="1.5" fill="#ffffff" />
            </g>
          </>
        )}
      </g>

      <defs>
        <linearGradient id="wasa-pure-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>

      {/* Glass outer comic outline & sheen */}
      <polygon
        points="14,16 60,16 54,96 20,96"
        fill="none"
        stroke="#090d16"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <line x1="21" y1="24" x2="24" y2="86" stroke="rgba(255,255,255,0.75)" strokeWidth="2.2" strokeLinecap="round" />

      {/* WASA 100% PURE Label */}
      <rect
        x="12"
        y="50"
        width="50"
        height="22"
        rx="4"
        fill="#fef08a"
        stroke="#090d16"
        strokeWidth="1.6"
      />
      <text
        x="37"
        y="58.5"
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="900"
        fill="#090d16"
        fontFamily='"Space Mono", monospace'
      >
        WASA
      </text>
      <text
        x="37"
        y="67.5"
        textAnchor="middle"
        fontSize="6.5"
        fontWeight="800"
        fill="#0284c7"
        fontFamily='"Space Mono", monospace'
      >
        100% PURE
      </text>

      {/* Peeking cartoon press microphone */}
      <g transform="translate(60, 82) rotate(24)">
        <rect x="-3" y="8" width="6" height="22" rx="2" fill="#334155" stroke="#090d16" strokeWidth="1.6" />
        <ellipse cx="0" cy="4" rx="7" ry="8" fill="#1e293b" stroke="#090d16" strokeWidth="1.8" />
        <rect x="-4.5" y="10" width="9" height="4" fill="#ef4444" />
      </g>
    </svg>
  );
}

export function WasaPipeModal({
  taskId = 'wasa_pressure_valve',
  subtitleBn,
}: WasaPipeModalProps) {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const preset = useMemo<WasaPipePreset>(() => {
    const picked = pickRandomWasaPreset(lastWasaPresetId);
    lastWasaPresetId = picked.id;
    return picked;
  }, []);

  const [cells, setCells] = useState<PipeCell[]>(() => clonePipeCells(preset.cells));
  const [flow, setFlow] = useState<WaterFlowResult>(() =>
    computeWaterFlow(preset, preset.cells),
  );
  const [banter, setBanter] = useState(BANTER_START);
  const [isWinning, setIsWinning] = useState(false);
  const [pourPct, setPourPct] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number>(-1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cellsRef = useRef<PipeCell[]>(cells);
  cellsRef.current = cells;
  const flowRef = useRef<WaterFlowResult>(flow);
  flowRef.current = flow;
  const tweensRef = useRef<Map<number, TileTween>>(new Map());
  const shakeRef = useRef<Map<number, number>>(new Map());
  const dropletsRef = useRef<LeakDroplet[]>([]);
  const hoverIdxRef = useRef<number>(-1);
  hoverIdxRef.current = hoverIdx;
  const isWinningRef = useRef<boolean>(false);
  const filterChimedRef = useRef<boolean>(flow.filterReached);
  const winTimerRef = useRef<number | null>(null);
  const winStartMsRef = useRef<number>(0);
  const rafRef = useRef<number>(0);

  const triggerVictory = useCallback(() => {
    if (isWinningRef.current) return;
    isWinningRef.current = true;
    winStartMsRef.current = performance.now();
    setIsWinning(true);
    setBanter(BANTER_WIN);
    playSherbetPourVictory();
    winTimerRef.current = window.setTimeout(() => {
      completeTask(taskId);
      setActiveModal(null);
    }, 1_050);
  }, [completeTask, setActiveModal, taskId]);

  const applyRotation = useCallback(
    (row: number, col: number, delta: 1 | -1) => {
      if (isWinningRef.current) return;
      unlockWasaPipeAudio();
      const idx = row * PIPE_COLS + col;
      const cell = cellsRef.current[idx];
      if (!cell) return;

      if (cell.locked) {
        playLockedClank();
        shakeRef.current.set(idx, performance.now() + 220);
        return;
      }

      const prevFlow = flowRef.current;
      const nextCells = rotateCell(cellsRef.current, row, col, delta);
      const nextCell = nextCells[idx];
      const nextFlow = computeWaterFlow(preset, nextCells);

      // Smooth 140ms easeOutBack rotation tween
      const now = performance.now();
      const prevAngle = cell.rotation * (Math.PI / 2);
      const targetAngle = prevAngle + delta * (Math.PI / 2);
      tweensRef.current.set(idx, {
        startAngle: prevAngle,
        targetAngle,
        startTime: now,
        duration: 140,
      });

      playPipeRotate();
      if (nextFlow.filterReached && !filterChimedRef.current) {
        filterChimedRef.current = true;
        playFilterActivate();
      } else if (nextFlow.pressurizedCount > prevFlow.pressurizedCount) {
        playWaterSurge(nextFlow.filterReached);
      }

      cellsRef.current = nextCells;
      flowRef.current = nextFlow;
      setCells(nextCells);
      setFlow(nextFlow);

      if (nextFlow.isSolved) {
        triggerVictory();
      } else if (nextFlow.filterReached) {
        setBanter(BANTER_FILTERED);
      } else if (nextFlow.pressurizedCount > 0) {
        setBanter(BANTER_SLUDGE);
      } else {
        setBanter(BANTER_START);
      }
      // Silence unused variable warnings when nextCell exists
      void nextCell;
    },
    [preset, triggerVictory],
  );

  const handleReset = useCallback(() => {
    if (isWinningRef.current) return;
    unlockWasaPipeAudio();
    const fresh = clonePipeCells(preset.cells);
    const freshFlow = computeWaterFlow(preset, fresh);
    cellsRef.current = fresh;
    flowRef.current = freshFlow;
    filterChimedRef.current = freshFlow.filterReached;
    dropletsRef.current = [];
    tweensRef.current.clear();
    setCells(fresh);
    setFlow(freshFlow);
    setBanter(BANTER_START);
  }, [preset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(BOARD_W * dpr);
    canvas.height = Math.round(BOARD_H * dpr);

    let lastTime = performance.now();

    const frame = (now: number) => {
      const dtSec = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
      lastTime = now;
      const timeSec = now / 1000;

      if (isWinningRef.current) {
        const p = Math.min(1, (now - winStartMsRef.current) / 860);
        setPourPct(p * 0.86 / 0.86);
      }

      const curCells = cellsRef.current;
      const curFlow = flowRef.current;

      // Spawn animated leak droplets at every leakingPort on pressurized cells
      if (!isWinningRef.current && dropletsRef.current.length < 48) {
        for (let i = 0; i < curCells.length; i++) {
          const st = curFlow.cellStates[i];
          if (st.fluid === 'none' || st.leakingPorts.length === 0) continue;
          const cell = curCells[i];
          for (const dir of st.leakingPorts) {
            if (Math.random() < 0.11) {
              const v = DIR_VEC[dir];
              const cx = cell.col * CELL_PX + CELL_PX / 2 + v.dx * (CELL_PX * 0.44);
              const cy = cell.row * CELL_PX + CELL_PX / 2 + v.dy * (CELL_PX * 0.44);
              dropletsRef.current.push({
                x: cx,
                y: cy,
                vx: v.dx * (48 + Math.random() * 44) + (Math.random() - 0.5) * 32,
                vy: v.dy * (48 + Math.random() * 44) - 22 + (Math.random() - 0.5) * 20,
                age: 0,
                life: 0.42 + Math.random() * 0.25,
                pure: st.fluid === 'pure',
              });
            }
          }
        }
      }

      // Advance leak droplets
      const drops = dropletsRef.current;
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.age += dtSec;
        if (d.age >= d.life) {
          drops.splice(i, 1);
          continue;
        }
        d.vy += 320 * dtSec;
        d.x += d.vx * dtSec;
        d.y += d.vy * dtSec;
      }

      // Render 5x4 cast-iron plumbing cabinet
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Recessed dark steel interior
      ctx.fillStyle = '#1e2933';
      ctx.fillRect(0, 0, BOARD_W, BOARD_H);

      // Subtle steel tile grid & hover highlight
      for (let r = 0; r < PIPE_ROWS; r++) {
        for (let c = 0; c < PIPE_COLS; c++) {
          const idx = r * PIPE_COLS + c;
          const tx = c * CELL_PX;
          const ty = r * CELL_PX;
          ctx.fillStyle =
            hoverIdxRef.current === idx && !curCells[idx].locked && !isWinningRef.current
              ? 'rgba(56, 189, 248, 0.14)'
              : (r + c) % 2 === 0
                ? 'rgba(255,255,255,0.025)'
                : 'rgba(0,0,0,0.05)';
          ctx.fillRect(tx + 2, ty + 2, CELL_PX - 4, CELL_PX - 4);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx + 1, ty + 1, CELL_PX - 2, CELL_PX - 2);
        }
      }

      // Highlight intake row left seam & outlet row right seam
      const inY = preset.intakeRow * CELL_PX + CELL_PX / 2;
      ctx.fillStyle = '#7c5832';
      ctx.fillRect(0, inY - 12, 8, 24);
      const outY = preset.outletRow * CELL_PX + CELL_PX / 2;
      ctx.fillStyle = curFlow.isSolved ? '#2bb5f4' : '#334155';
      ctx.fillRect(BOARD_W - 8, outY - 12, 8, 24);

      // Draw each pipe tile
      for (let i = 0; i < curCells.length; i++) {
        const cell = curCells[i];
        const st: CellFlowState = curFlow.cellStates[i];
        const cx = cell.col * CELL_PX + CELL_PX / 2;
        const cy = cell.row * CELL_PX + CELL_PX / 2;

        // Compute smooth animated rotation angle
        let renderAngle = cell.rotation * (Math.PI / 2);
        const tw = tweensRef.current.get(i);
        if (tw) {
          const t = (now - tw.startTime) / tw.duration;
          if (t >= 1) {
            tweensRef.current.delete(i);
          } else {
            renderAngle = tw.startAngle + (tw.targetAngle - tw.startAngle) * easeOutBack(t);
          }
        }

        const shakeUntil = shakeRef.current.get(i) ?? 0;
        const shakeX = shakeUntil > now ? Math.sin(now * 0.08) * 3 : 0;

        ctx.save();
        ctx.translate(cx + shakeX, cy);

        if (cell.kind === 'blocker') {
          // Cute comic red-taped polythene/brick obstruction
          ctx.fillStyle = '#3f2e2b';
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(-26, -24, 52, 48, 8);
          ctx.fill();
          ctx.stroke();

          // Red hazard cross tape
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(-18, -16);
          ctx.lineTo(18, 16);
          ctx.moveTo(18, -16);
          ctx.lineTo(-18, 16);
          ctx.stroke();

          ctx.fillStyle = '#fef08a';
          ctx.font = '800 9px "Hind Siliguri", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('জ্যাম!', 0, 1);
          ctx.restore();
          continue;
        }

        // Rotate pipe art to its live tween angle
        ctx.rotate(renderAngle);

        const fluidColor =
          st.fluid === 'pure'
            ? '#2bb5f4'
            : st.fluid === 'sludge'
              ? '#7c5832'
              : '#22303c';
        const fluidStreak =
          st.fluid === 'pure'
            ? '#e0f2fe'
            : st.fluid === 'sludge'
              ? '#a17648'
              : 'rgba(255,255,255,0.06)';

        if (cell.kind === 'filter') {
          // Central Carbon Purifier Filter Chamber
          drawPipeArm(ctx, Math.PI, CELL_PX / 2, 26, '#5a6c7d', '#090d16');
          drawPipeArm(ctx, 0, CELL_PX / 2, 26, '#5a6c7d', '#090d16');

          // Inner glass water slot
          drawPipeArm(ctx, Math.PI, CELL_PX / 2, 13, st.fluid !== 'none' ? '#7c5832' : '#22303c', '');
          drawPipeArm(ctx, 0, CELL_PX / 2, 13, curFlow.filterReached ? '#2bb5f4' : '#22303c', '');

          // Glossy teal purifier cylinder
          ctx.fillStyle = curFlow.filterReached ? '#0ea5e9' : '#0f4c5c';
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.roundRect(-22, -26, 44, 52, 10);
          ctx.fill();
          ctx.stroke();

          // Charcoal core + spinning turbine impeller
          ctx.fillStyle = curFlow.filterReached ? '#38bdf8' : '#1e293b';
          ctx.beginPath();
          ctx.roundRect(-15, -18, 30, 36, 6);
          ctx.fill();

          ctx.save();
          if (curFlow.filterReached) ctx.rotate(timeSec * 6);
          ctx.strokeStyle = curFlow.filterReached ? '#e0f2fe' : '#64748b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-9, 0);
          ctx.lineTo(9, 0);
          ctx.moveTo(0, -9);
          ctx.lineTo(0, 9);
          ctx.stroke();
          ctx.restore();

          // Subtle label
          ctx.fillStyle = '#090d16';
          ctx.fillRect(-16, 15, 32, 11);
          ctx.fillStyle = '#fef08a';
          ctx.font = '800 8px "Hind Siliguri", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('ফিল্টার', 0, 21);

          ctx.restore();
          continue;
        }

        // Standard cast-iron flanged cutaway pipes (at base rotation 0)
        const baseDirs = getOpenPorts(cell.kind, 0);
        const half = CELL_PX / 2;

        // Outer cast-iron pipe casing
        for (const d of baseDirs) {
          drawPipeArm(ctx, DIR_ANGLE[d], half, 28, '#5a6c7d', '#090d16');
        }
        ctx.beginPath();
        ctx.arc(0, 0, 14.5, 0, Math.PI * 2);
        ctx.fillStyle = '#5a6c7d';
        ctx.fill();
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Glass cutaway center slot showing live fluid
        for (const d of baseDirs) {
          drawPipeArm(ctx, DIR_ANGLE[d], half, 14, fluidColor, '');
        }
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = fluidColor;
        ctx.fill();

        // Animated flowing streaks inside pressurized pipes
        if (st.fluid !== 'none') {
          ctx.strokeStyle = fluidStreak;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          const phase = (timeSec * (st.fluid === 'pure' ? 42 : 22)) % 18;
          for (const d of baseDirs) {
            ctx.save();
            ctx.rotate(DIR_ANGLE[d]);
            ctx.beginPath();
            ctx.moveTo(6 + phase * 0.6, 0);
            ctx.lineTo(14 + phase * 0.6, 0);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Brass bolted flange collars at pipe ends
        for (const d of baseDirs) {
          ctx.save();
          ctx.rotate(DIR_ANGLE[d]);
          ctx.fillStyle = '#d4a65a';
          ctx.strokeStyle = '#090d16';
          ctx.lineWidth = 1.6;
          ctx.fillRect(half - 6, -17, 6, 34);
          ctx.strokeRect(half - 6, -17, 6, 34);
          ctx.restore();
        }

        ctx.restore();
      }

      // Draw Live Leak Droplet Splash Particles
      for (const d of drops) {
        const alpha = Math.max(0, 1 - d.age / d.life);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = d.pure ? '#7dd3fc' : '#7c5832';
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.pure ? 3.2 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
      rafRef.current = window.requestAnimationFrame(frame);
    };

    rafRef.current = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      if (winTimerRef.current !== null) window.clearTimeout(winTimerRef.current);
      disposeWasaPipeAudio();
    };
  }, [preset]);

  const getCellFromEvent = useCallback((e: React.PointerEvent<HTMLCanvasElement> | React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * BOARD_W;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * BOARD_H;
    const col = Math.floor(x / CELL_PX);
    const row = Math.floor(y / CELL_PX);
    if (row < 0 || row >= PIPE_ROWS || col < 0 || col >= PIPE_COLS) return null;
    return { row, col, idx: row * PIPE_COLS + col };
  }, []);

  // Avoid unused import warning for getOppositeDir
  void getOppositeDir;

  const statusPill = flow.isSolved
    ? { text: '১০০% বিশুদ্ধ! · PURE', cls: 'bg-sky-300' }
    : flow.filterReached
      ? { text: 'ফিল্টার সক্রিয় · FILTERING', cls: 'bg-cyan-200' }
      : { text: 'কাঁচা পানি · RAW SLUDGE', cls: 'bg-amber-300' };

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/70 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setActiveModal(null)}
    >
      <style>{`
        @keyframes wasa-wheel-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      <section
        role="dialog"
        aria-modal="true"
        aria-label="WASA Pure Sherbet Valve"
        className="flex max-h-[96dvh] w-full max-w-[660px] flex-col gap-2 rounded-3xl border-[4px] border-outline bg-[#E9E5DA] p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:gap-2.5 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Comic Header & Purity Status Pill */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-bold leading-tight sm:text-xl">
                WASA Sherbet Valve
              </h2>
              <span className="rounded-full border-2 border-outline bg-teal-200 px-2 py-0.5 font-bangla text-[11px] font-extrabold">
                {preset.nameBn}
              </span>
              <span
                className={`rounded-full border-2 border-outline px-2 py-0.5 font-bangla text-[10.5px] font-extrabold ${statusPill.cls}`}
              >
                {statusPill.text}
              </span>
            </div>
            {subtitleBn && (
              <p className="font-bangla text-xs font-bold text-slate-700">{subtitleBn}</p>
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

        {/* Dynamic Press Banter Bar */}
        <div
          className={`flex min-h-[36px] items-center justify-center rounded-2xl border-[3px] border-outline px-3 py-1 text-center shadow-[0_3px_0_0_#090d16] transition-colors ${
            flow.isSolved ? 'bg-sky-300' : flow.filterReached ? 'bg-cyan-100' : 'bg-amber-200'
          }`}
        >
          <p className="font-bangla text-xs font-extrabold leading-snug text-outline sm:text-sm">
            {banter}
          </p>
        </div>

        {/* Main Horizontal Assembly: Intake Wheel -> 5x4 Pipe Cabinet -> Brass Tap & Glass */}
        <div className="flex items-center justify-center gap-1.5 sm:gap-2.5">
          {/* Left: Raw Intake Pipe & Spinning Red Handwheel */}
          <div className="hidden shrink-0 flex-col items-center gap-1 sm:flex">
            <svg width="48" height="48" viewBox="0 0 48 48" style={{ animation: 'wasa-wheel-spin 8s linear infinite' }}>
              <circle cx="24" cy="24" r="19" fill="none" stroke="#c84b3b" strokeWidth="6" />
              <circle cx="24" cy="24" r="19" fill="none" stroke="#090d16" strokeWidth="2" />
              <line x1="24" y1="5" x2="24" y2="43" stroke="#c84b3b" strokeWidth="4" />
              <line x1="5" y1="24" x2="43" y2="24" stroke="#c84b3b" strokeWidth="4" />
              <circle cx="24" cy="24" r="5" fill="#d4a65a" stroke="#090d16" strokeWidth="2" />
            </svg>
            <span className="rounded-md border-2 border-outline bg-[#7c5832] px-1.5 py-0.5 font-bangla text-[10px] font-extrabold text-amber-100">
              ইনটেক
            </span>
          </div>

          {/* Center: Interactive 5x4 Pipe Cabinet Canvas */}
          <div className="relative flex-1 max-w-[400px]">
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                if (e.button === 2) return;
                const hit = getCellFromEvent(e);
                if (hit) applyRotation(hit.row, hit.col, 1);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                const hit = getCellFromEvent(e);
                if (hit) applyRotation(hit.row, hit.col, -1);
              }}
              onPointerMove={(e) => {
                const hit = getCellFromEvent(e);
                setHoverIdx(hit ? hit.idx : -1);
              }}
              onPointerLeave={() => setHoverIdx(-1)}
              style={{ touchAction: 'manipulation' }}
              className={`aspect-[380/304] w-full rounded-2xl border-[4px] border-outline bg-[#263440] shadow-[0_6px_0_0_#090d16] ${
                isWinning ? 'cursor-default' : 'cursor-pointer'
              }`}
            />
            {isWinning && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="rounded-2xl border-[4px] border-outline bg-sky-300 px-4 py-1.5 font-bangla text-lg font-black text-outline shadow-[0_6px_0_0_#090d16]">
                  ১০০% বিশুদ্ধ শরবত!
                </div>
              </div>
            )}
          </div>

          {/* Right: Brass Faucet & MD's Press Demo Glass */}
          <div className="flex shrink-0 flex-col items-center">
            <div className="mb-[-6px] flex items-center gap-0.5 rounded-t-lg border-[2.5px] border-outline bg-amber-400 px-2 py-0.5 font-bangla text-[9px] font-extrabold shadow-sm">
              <span>কল</span>
            </div>
            {drawPressDemoGlass({
              pourPct: isWinning ? pourPct : 0,
              isSolved: isWinning,
            })}
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="flex items-center justify-between gap-2">
          <p className="font-bangla text-[11px] font-bold text-slate-700 sm:text-xs">
            পাইপে ক্লিক করে ঘোরান (ডান-ক্লিকে উল্টো ঘুরবে) — ইনটেক → ফিল্টার → গ্লাস সংযোগ দিন
          </p>
          <button
            type="button"
            disabled={isWinning}
            onClick={handleReset}
            className="flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 rounded-2xl border-[3px] border-outline bg-[#f6efe2] px-3 py-1.5 text-xs font-extrabold text-outline shadow-[0_3px_0_0_#090d16] active:translate-y-0.5 active:shadow-[0_1px_0_0_#090d16] disabled:opacity-55"
          >
            <RotateCcw className="h-3.5 w-3.5 stroke-[2.8]" />
            <span className="font-bangla">রিসেট</span>
          </button>
        </div>
      </section>
    </div>
  );
}
