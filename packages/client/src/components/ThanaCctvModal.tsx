import {
  CCTV_CAMERAS,
  CCTV_CONFIG,
  WALL_RECTS,
  getZoneMeta,
  isFloodedZone,
  isFrequencyMatched,
  type AudioTapeSummary,
  type CctvCameraDef,
  type TransitNetwork,
} from '@apa-ashche/shared';
import {
  CheckCircle2,
  Lock,
  Radio,
  ShieldAlert,
  Stamp,
  Tv,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

interface LiveFeedPlayer {
  sessionId: string;
  name: string;
  color: string;
  x: number;
  y: number;
  facingLeft: boolean;
}

interface LiveFeedBody {
  bodyId: string;
  victimName: string;
  color: string;
  x: number;
  y: number;
}

interface LiveFeedPatrol {
  active: boolean;
  x: number;
  y: number;
  facingLeft: boolean;
}

function buildSinePath(freqHz: number, phaseOffset: number): string {
  const width = 260;
  const height = 68;
  const midY = height / 2;
  const amp = 22;
  const cycles = 1.5 + ((freqHz - 200) / 600) * 6;
  const steps = 64;
  let d = '';
  for (let i = 0; i <= steps; i += 1) {
    const x = (i / steps) * width;
    const t = (i / steps) * Math.PI * 2 * cycles + phaseOffset;
    const y = midY + Math.sin(t) * amp;
    d += i === 0 ? `M ${x.toFixed(1)} ${y.toFixed(1)}` : ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

function ZoneCameraFeed({
  cam,
  players,
  bodies,
  patrol,
  activeSabotage,
  isScrambled,
  pulseTick,
}: {
  cam: CctvCameraDef;
  players: LiveFeedPlayer[];
  bodies: LiveFeedBody[];
  patrol: LiveFeedPatrol;
  activeSabotage: string;
  isScrambled: boolean;
  pulseTick: number;
}) {
  const [bgFailed, setBgFailed] = useState(false);
  const [bgLoaded, setBgLoaded] = useState(false);
  const zone = getZoneMeta(cam.zoneId);
  const showBgImage = bgLoaded && !bgFailed;
  const zonePlayers = players.filter(
    (p) =>
      p.x >= zone.x &&
      p.x <= zone.x + zone.w &&
      p.y >= zone.y &&
      p.y <= zone.y + zone.h,
  );
  const zoneBodies = bodies.filter(
    (b) =>
      b.x >= zone.x &&
      b.x <= zone.x + zone.w &&
      b.y >= zone.y &&
      b.y <= zone.y + zone.h,
  );
  const patrolInZone =
    patrol.active &&
    patrol.x >= zone.x &&
    patrol.x <= zone.x + zone.w &&
    patrol.y >= zone.y &&
    patrol.y <= zone.y + zone.h;
  const recOn = pulseTick % 2 === 0;
  const viewPad = 24;

  if (!cam.online) {
    return (
      <div className="flex flex-col overflow-hidden rounded-xl border-[3px] border-outline bg-slate-950">
        <div className="flex shrink-0 items-center justify-between gap-1.5 border-b-2 border-[#090d16] bg-slate-950/95 px-2.5 py-1">
          <span className="truncate font-mono text-[9px] font-bold text-slate-300 sm:text-[10px]">
            {cam.label}
          </span>
          <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-300">
            OFFLINE
          </span>
        </div>
        <div className="relative flex aspect-[16/10] flex-1 min-h-0 flex-col items-center justify-center overflow-hidden bg-slate-950 p-2 text-center">
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                pulseTick % 2 === 0
                  ? 'repeating-linear-gradient(0deg, #94a3b8 0px, #94a3b8 2px, transparent 2px, transparent 6px)'
                  : 'repeating-linear-gradient(0deg, transparent 0px, transparent 3px, #64748b 3px, #64748b 5px)',
            }}
          />
          <div className="relative z-10 rounded-lg border-2 border-red-500/70 bg-red-950/90 px-2.5 py-1.5">
            <div className="font-mono text-[10px] font-bold text-red-300 sm:text-xs">
              NO SIGNAL — BLIND SPOT
            </div>
            <div className="mt-0.5 font-mono text-[9px] text-amber-200">
              {cam.offlineReason ?? 'CAMERA OFFLINE'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border-[3px] border-outline bg-slate-950">
      <div className="flex shrink-0 items-center justify-between gap-1.5 border-b-2 border-[#090d16] bg-slate-950/95 px-2.5 py-1">
        <span className="truncate font-mono text-[9px] font-bold text-emerald-300 sm:text-[10px]">
          {cam.label}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
          <span
            className={`h-2 w-2 rounded-full ${
              recOn ? 'bg-red-500' : 'bg-red-900'
            }`}
          />
          REC
        </span>
      </div>
      <div className="relative aspect-[16/10] flex-1 min-h-0 overflow-hidden bg-[#0f172a]">
        <svg
          viewBox={`${zone.x - viewPad} ${zone.y - viewPad} ${zone.w + viewPad * 2} ${zone.h + viewPad * 2}`}
          className="block h-full w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Zone floor */}
          <rect
            x={zone.x}
            y={zone.y}
            width={zone.w}
            height={zone.h}
            fill={zone.floorColor}
          />
          {!bgFailed && (
            <image
              href={`/assets/zones/${cam.zoneId}_bg.webp`}
              x={zone.x}
              y={zone.y}
              width={zone.w}
              height={zone.h}
              preserveAspectRatio="none"
              onLoad={() => setBgLoaded(true)}
              onError={() => setBgFailed(true)}
            />
          )}
          {/* Fallback landmark hints (hidden once real _bg.webp loads) */}
          {!showBgImage && cam.zoneId === 'ward_office' && (
            <rect
              x={zone.x + 176}
              y={zone.y + 180}
              width="200"
              height="102"
              rx="14"
              fill="#16a34a"
              stroke="#090d16"
              strokeWidth="8"
            />
          )}
          {!showBgImage && cam.zoneId === 'secretariat' && (
            <>
              <circle
                cx={zone.x + zone.w / 2}
                cy={zone.y + 336}
                r="88"
                fill="#92400e"
                stroke="#090d16"
                strokeWidth="8"
              />
              <circle
                cx={zone.x + zone.w / 2}
                cy={zone.y + 336}
                r="18"
                fill="#ef4444"
                stroke="#090d16"
                strokeWidth="6"
              />
            </>
          )}
          {cam.zoneId === 'bus_stand' && (
            <>
              {!showBgImage && (
                <>
                  <rect
                    x={zone.x + 128}
                    y={zone.y + 148}
                    width="300"
                    height="114"
                    rx="18"
                    fill="#16a34a"
                    stroke="#090d16"
                    strokeWidth="8"
                  />
                  <rect
                    x={zone.x + 184}
                    y={zone.y + 450}
                    width="128"
                    height="96"
                    rx="12"
                    fill="#f59e0b"
                    stroke="#090d16"
                    strokeWidth="8"
                  />
                </>
              )}
              {activeSabotage === 'bus_arson' && (
                <g transform={`translate(${zone.x + zone.w * 0.69}, ${zone.y + zone.h * 0.29})`}>
                  {/* Warm flickering ground glow */}
                  <ellipse
                    cx="0"
                    cy="24"
                    rx={pulseTick % 2 === 0 ? 116 : 98}
                    ry={pulseTick % 2 === 0 ? 58 : 48}
                    fill="#ff7a18"
                    fillOpacity="0.28"
                  />
                  {/* Dark petrol slick */}
                  <ellipse cx="-6" cy="26" rx="76" ry="26" fill="#121318" fillOpacity="0.78" />
                  <ellipse cx="-4" cy="26" rx="70" ry="22" fill="none" stroke="#ff7a18" strokeWidth="4" strokeOpacity="0.8" />
                  {/* Rising smoke puffs */}
                  <circle
                    cx={pulseTick % 2 === 0 ? 12 : 20}
                    cy={pulseTick % 2 === 0 ? -48 : -64}
                    r="28"
                    fill="#334155"
                    fillOpacity="0.52"
                  />
                  <circle
                    cx={pulseTick % 2 === 0 ? -18 : -10}
                    cy={pulseTick % 2 === 0 ? -68 : -84}
                    r="34"
                    fill="#475569"
                    fillOpacity="0.38"
                  />
                  {/* Layered flickering SVG flame tongues */}
                  <path
                    d={
                      pulseTick % 2 === 0
                        ? 'M -46 22 Q -52 -18 -24 -44 Q -10 -12 0 -62 Q 16 -22 28 -48 Q 52 -16 44 22 Z'
                        : 'M -44 22 Q -46 -26 -20 -52 Q -4 -16 4 -56 Q 22 -24 32 -40 Q 50 -10 42 22 Z'
                    }
                    fill="#ef4444"
                    fillOpacity="0.92"
                  />
                  <path
                    d={
                      pulseTick % 2 === 0
                        ? 'M -30 22 Q -32 -8 -14 -28 Q 0 -4 8 -40 Q 20 -12 28 22 Z'
                        : 'M -28 22 Q -24 -14 -10 -34 Q 2 -8 12 -32 Q 22 -8 26 22 Z'
                    }
                    fill="#f97316"
                    fillOpacity="0.95"
                  />
                  <path
                    d="M -16 22 Q -12 0 0 -18 Q 12 -2 16 22 Z"
                    fill="#fef08a"
                    fillOpacity="0.96"
                  />
                </g>
              )}
            </>
          )}

          {/* Crisis overlays: Rooppur Cherenkov alert & WASA flood shimmer */}
          {cam.zoneId === 'rooppur_atomic' && activeSabotage === 'rooppur_grid_trip' && (
            <rect
              x={zone.x}
              y={zone.y}
              width={zone.w}
              height={zone.h}
              fill={pulseTick % 2 === 0 ? '#ef4444' : '#06b6d4'}
              fillOpacity="0.28"
            />
          )}
          {activeSabotage === 'wasa_flood' && isFloodedZone(cam.zoneId) && (
            <rect
              x={zone.x}
              y={zone.y}
              width={zone.w}
              height={zone.h}
              fill="#0284c7"
              fillOpacity={pulseTick % 2 === 0 ? '0.24' : '0.16'}
            />
          )}

          {/* Walls clipped to viewport */}
          {WALL_RECTS.filter(
            (w) =>
              w.x + w.w >= zone.x - viewPad &&
              w.x <= zone.x + zone.w + viewPad &&
              w.y + w.h >= zone.y - viewPad &&
              w.y <= zone.y + zone.h + viewPad,
          ).map((w, idx) => (
            <rect
              key={idx}
              x={w.x}
              y={w.y}
              width={w.w}
              height={w.h}
              fill="#334155"
              stroke="#090d16"
              strokeWidth="4"
            />
          ))}

          {/* Mini live Army Patrol Jeep inside camera viewport */}
          {patrolInZone && (
            <g transform={`translate(${patrol.x}, ${patrol.y}) scale(${patrol.facingLeft ? -1 : 1}, 1)`}>
              <rect
                x="-52"
                y="-22"
                width="104"
                height="44"
                rx="10"
                fill="#3f6212"
                stroke="#090d16"
                strokeWidth="7"
              />
              <rect
                x="10"
                y="-14"
                width="26"
                height="16"
                rx="4"
                fill="#0f172a"
              />
              <circle
                cx="-12"
                cy="-26"
                r="8"
                fill={pulseTick % 2 === 0 ? '#ef4444' : '#7f1d1d'}
                stroke="#090d16"
                strokeWidth="4"
              />
              <circle
                cx="12"
                cy="-26"
                r="8"
                fill={pulseTick % 2 === 0 ? '#1e3a8a' : '#3b82f6'}
                stroke="#090d16"
                strokeWidth="4"
              />
            </g>
          )}

          {/* Dead bodies visible on CCTV */}
          {zoneBodies.map((b) => (
            <g key={b.bodyId} transform={`translate(${b.x}, ${b.y})`}>
              <ellipse cx="0" cy="14" rx="34" ry="12" fill="#090d16" fillOpacity="0.4" />
              <g transform="rotate(-72)">
                <rect
                  x="-18"
                  y="-24"
                  width="36"
                  height="46"
                  rx="16"
                  fill={b.color}
                  stroke="#090d16"
                  strokeWidth="6"
                />
                <rect
                  x="-2"
                  y="-14"
                  width="18"
                  height="11"
                  rx="5"
                  fill="#94a3b8"
                  stroke="#090d16"
                  strokeWidth="4"
                />
              </g>
              <circle cx="28" cy="10" r="8" fill="#ef4444" stroke="#090d16" strokeWidth="4" />
            </g>
          ))}

          {/* Live non-detained players in this zone */}
          {zonePlayers.map((p) => (
            <g key={p.sessionId} transform={`translate(${p.x}, ${p.y})`}>
              <ellipse cx="0" cy="24" rx="24" ry="9" fill="#090d16" fillOpacity="0.35" />
              <rect
                x="-19"
                y="-28"
                width="38"
                height="48"
                rx="18"
                fill={p.color}
                stroke="#090d16"
                strokeWidth="6"
              />
              <rect
                x={p.facingLeft ? -18 : -1}
                y="-18"
                width="20"
                height="13"
                rx="6"
                fill="#7dd3fc"
                stroke="#090d16"
                strokeWidth="5"
              />
              <text
                x="0"
                y="-40"
                textAnchor="middle"
                fill="#f8fafc"
                stroke="#090d16"
                strokeWidth="8"
                paintOrder="stroke"
                fontFamily="Fredoka, Nunito, sans-serif"
                fontSize="26"
                fontWeight="700"
              >
                {p.name}
              </text>
            </g>
          ))}
        </svg>

        {/* Subtle CRT scanlines */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, #090d16 0px, #090d16 1px, transparent 1px, transparent 4px)',
          }}
        />
        {isScrambled && (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/85"
            style={{
              backgroundImage:
                pulseTick % 2 === 0
                  ? 'repeating-linear-gradient(0deg, #e2e8f0 0px, #e2e8f0 2px, transparent 2px, transparent 7px)'
                  : 'repeating-linear-gradient(0deg, transparent 0px, transparent 3px, #94a3b8 3px, #94a3b8 6px)',
            }}
          >
            <span className="rounded-lg border-2 border-red-500 bg-red-950/95 px-2.5 py-1 font-mono text-[10px] font-bold text-red-200">
              SIGNAL SCRAMBLED
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function ThanaCctvModal() {
  const isCctvOpen = useGameStore((s) => s.isCctvOpen);
  const phase = useGameStore((s) => s.phase);
  const room = useGameStore((s) => s.room);
  const myRole = useGameStore((s) => s.myRole);
  const descoPower = useGameStore((s) => s.descoPower);
  const activeSabotage = useGameStore((s) => s.activeSabotage);
  const cctvScrambledUntilMs = useGameStore((s) => s.cctvScrambledUntilMs);
  const transitLogs = useGameStore((s) => s.transitLogs);
  const audioTapes = useGameStore((s) => s.audioTapes);
  const stampedEvidence = useGameStore((s) => s.stampedEvidence);
  const closeCctv = useGameStore((s) => s.closeCctv);
  const verifyAudioTape = useGameStore((s) => s.verifyAudioTape);
  const stampEvidence = useGameStore((s) => s.stampEvidence);

  const [players, setPlayers] = useState<LiveFeedPlayer[]>([]);
  const [bodies, setBodies] = useState<LiveFeedBody[]>([]);
  const [patrol, setPatrol] = useState<LiveFeedPatrol>({
    active: false,
    x: 0,
    y: 0,
    facingLeft: false,
  });
  const [pulseTick, setPulseTick] = useState(0);
  const [selectedTapeId, setSelectedTapeId] = useState<string | null>(null);
  const [tunerHz, setTunerHz] = useState(500);
  const [mobileTab, setMobileTab] = useState<'feeds' | 'audio'>('feeds');
  const [camPage, setCamPage] = useState<1 | 2>(1);

  useEffect(() => {
    if (!isCctvOpen) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeCctv();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCctvOpen, closeCctv]);

  // Sample live non-detained player positions at ~20fps for the 2x2 SVG cameras.
  useEffect(() => {
    if (!isCctvOpen || !room) {
      return;
    }
    let rafId = 0;
    let lastSample = 0;

    const tick = (now: number) => {
      if (now - lastSample >= 50) {
        lastSample = now;
        const snapshot: LiveFeedPlayer[] = [];
        room.state?.players?.forEach((p, sid) => {
          if (p.isDetained || p.isKilled || p.hiddenInToiletId !== '') {
            return;
          }
          snapshot.push({
            sessionId: sid,
            name: p.name,
            color: p.color,
            x: p.x,
            y: p.y,
            facingLeft: Boolean(p.facingLeft),
          });
        });
        setPlayers(snapshot);
        const bodySnap: LiveFeedBody[] = [];
        room.state?.bodies?.forEach((b) => {
          bodySnap.push({
            bodyId: b.bodyId,
            victimName: b.victimName,
            color: b.color,
            x: b.x,
            y: b.y,
          });
        });
        setBodies(bodySnap);
        setPatrol({
          active: Boolean(room.state?.patrolActive),
          x: room.state?.patrolX ?? 0,
          y: room.state?.patrolY ?? 0,
          facingLeft: Boolean(room.state?.patrolFacingLeft),
        });
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    const pulseId = window.setInterval(() => setPulseTick((v) => v + 1), 450);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(pulseId);
    };
  }, [isCctvOpen, room]);

  // Keep selected tape in sync and offset tuner slider when selecting a new unverified tape.
  const selectedTape: AudioTapeSummary | null = useMemo(() => {
    if (audioTapes.length === 0) return null;
    const found = audioTapes.find((t) => t.id === selectedTapeId);
    return found ?? audioTapes[audioTapes.length - 1];
  }, [audioTapes, selectedTapeId]);

  useEffect(() => {
    if (selectedTape && selectedTape.status === 'unverified') {
      const offset = selectedTape.targetFreqHz > 500 ? -160 : 160;
      setTunerHz(Math.max(200, Math.min(800, selectedTape.targetFreqHz + offset)));
    }
  }, [selectedTape?.id]);

  if (!isCctvOpen || phase !== 'street') {
    return null;
  }

  const isInspector = myRole === 'db_inspector';
  const unverifiedCount = audioTapes.filter((t) => t.status === 'unverified').length;
  const powerPct = Math.max(0, Math.min(100, Math.round(descoPower)));
  const powerBadgeClass =
    powerPct < 15
      ? 'animate-pulse bg-panic text-white'
      : powerPct < 30
        ? 'animate-pulse bg-amber-400 text-outline'
        : 'bg-emerald-400 text-outline';
  const waveformAligned =
    selectedTape?.status === 'unverified' &&
    isFrequencyMatched(selectedTape.targetFreqHz, tunerHz);
  const evidenceLogFull = stampedEvidence.length >= CCTV_CONFIG.MAX_STAMPED_EVIDENCE;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Local Thana CCTV Console"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/80 p-2 backdrop-blur-[3px] sm:p-3 select-none"
    >
      <div className="cctv-scroll flex max-h-[92dvh] w-full max-w-6xl flex-col overflow-y-auto rounded-3xl border-[4px] border-outline bg-[#0f172a] p-2.5 text-white shadow-[0_8px_0_0_#090d16] sm:p-3.5">
        {/* Top Surveillance Header */}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[3px] border-outline bg-slate-800 px-3 py-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border-2 border-outline bg-blue-500 text-white">
              <Tv className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-sm font-bold leading-none sm:text-lg">
                LOCAL THANA CCTV CONSOLE
              </h2>
              <p className="font-bangla text-[10px] font-bold text-slate-300 sm:text-xs">
                স্থানীয় থানা সিসিটিভি ও অডিও ফরেনসিক ল্যাব
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-outline px-2.5 py-1 font-mono text-[10px] font-bold sm:text-xs ${powerBadgeClass}`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>
                DESCO GRID: {powerPct}% (-{CCTV_CONFIG.DRAIN_PER_SEC}%/s)
              </span>
            </div>
            <button
              type="button"
              onClick={closeCctv}
              className="flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border-[3px] border-outline bg-panic px-3 py-1 font-display text-xs font-bold text-white shadow-[0_3px_0_0_#090d16] active:translate-y-[1px]"
            >
              <X className="h-4 w-4 stroke-[3]" />
              <span>EXIT</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher (< 768px) */}
        <div className="mb-2 flex gap-2 md:hidden">
          <button
            type="button"
            onClick={() => setMobileTab('feeds')}
            className={`min-h-[44px] flex-1 cursor-pointer rounded-xl border-[3px] border-outline font-display text-xs font-bold ${
              mobileTab === 'feeds'
                ? 'bg-emerald-400 text-outline'
                : 'bg-slate-700 text-white'
            }`}
          >
            Live Feeds (2x2)
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('audio')}
            className={`flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-[3px] border-outline font-display text-xs font-bold ${
              mobileTab === 'audio'
                ? 'bg-blue-500 text-white'
                : 'bg-slate-700 text-white'
            }`}
          >
            <span>Audio Verifier</span>
            {isInspector && unverifiedCount > 0 && (
              <span className="inline-flex min-w-[20px] items-center justify-center rounded-full border-2 border-outline bg-amber-300 px-1 font-mono text-[10px] font-bold text-outline">
                {unverifiedCount}
              </span>
            )}
          </button>
        </div>

        {/* Main Split: ~65% 2x2 Camera Grid / ~35% Leaked Audio Verifier */}
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 md:flex-row">
          {/* Left: 2-Page Switcher + 2x2 Live Camera Grid + Anonymous Transit Logs */}
          <div
            className={`flex flex-col gap-2 md:w-[65%] ${
              mobileTab === 'feeds' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCamPage(1)}
                className={`min-h-[34px] flex-1 cursor-pointer rounded-xl border-2 border-outline px-3 font-mono text-[10px] font-bold uppercase transition-colors ${
                  camPage === 1
                    ? 'bg-emerald-400 text-outline'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Page 1: Core Dhaka (CAM 01–04)
              </button>
              <button
                type="button"
                onClick={() => setCamPage(2)}
                className={`min-h-[34px] flex-1 cursor-pointer rounded-xl border-2 border-outline px-3 font-mono text-[10px] font-bold uppercase transition-colors ${
                  camPage === 2
                    ? 'bg-sky-400 text-outline'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Page 2: Outer Gateways (CAM 05–08)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {CCTV_CAMERAS.filter((cam) => cam.page === camPage).map((cam) => (
                <ZoneCameraFeed
                  key={cam.id}
                  cam={cam}
                  players={players}
                  bodies={bodies}
                  patrol={patrol}
                  activeSabotage={activeSabotage}
                  isScrambled={cctvScrambledUntilMs > Date.now()}
                  pulseTick={pulseTick}
                />
              ))}
            </div>

            {/* Anonymous Public Transit Telemetry Log */}
            <div className="relative overflow-hidden rounded-xl border-2 border-outline bg-slate-900 px-2.5 py-2">
              <div className="mb-1 flex items-center justify-between font-mono text-[9px] font-bold uppercase text-cyan-300">
                <span>Transit Telemetry Log (Anonymous)</span>
                <span>{transitLogs.length}/{CCTV_CONFIG.MAX_TRANSIT_LOGS}</span>
              </div>
              {transitLogs.length === 0 ? (
                <div className="font-mono text-[10px] text-slate-400">
                  No recent MRT-6, Water Taxi, or Grid Shuttle departures logged.
                </div>
              ) : (
                <ul className="space-y-0.5 font-mono text-[10px] text-slate-200">
                  {[...transitLogs].reverse().map((log) => {
                    const secAgo = Math.max(0, Math.round((Date.now() - log.departedAtMs) / 1000));
                    const netLabel: Record<TransitNetwork, string> = {
                      mrt6: '🚇 MRT-6',
                      water_taxi: '🚤 Water Taxi',
                      shuttle: '🚐 Shuttle',
                    };
                    const fromName = getZoneMeta(log.fromZoneId).label.split(' & ')[0];
                    const toName = getZoneMeta(log.toZoneId).label.split(' & ')[0];
                    return (
                      <li key={log.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">
                          <span className="text-amber-300">{netLabel[log.network]}</span>
                          {' · '}
                          {fromName} → {toName}
                        </span>
                        <span className="shrink-0 text-slate-400">{secAgo}s ago</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {cctvScrambledUntilMs > Date.now() && (
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/90"
                  style={{
                    backgroundImage:
                      pulseTick % 2 === 0
                        ? 'repeating-linear-gradient(0deg, #e2e8f0 0px, #e2e8f0 2px, transparent 2px, transparent 6px)'
                        : 'repeating-linear-gradient(0deg, transparent 0px, transparent 2px, #94a3b8 2px, #94a3b8 5px)',
                  }}
                >
                  <span className="rounded border border-red-400 bg-red-950 px-2 py-0.5 font-mono text-[9px] font-bold text-red-200">
                    TELEMETRY SCRAMBLED
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Leaked Audio Verifier Panel */}
          <aside
            className={`flex min-h-0 flex-col rounded-2xl border-[3px] border-outline bg-slate-800 p-2.5 md:w-[35%] ${
              mobileTab === 'audio' ? 'flex' : 'hidden md:flex'
            }`}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Radio className="h-4 w-4 text-sky-400" />
                <span className="font-display text-xs font-bold uppercase tracking-wide sm:text-sm">
                  Leaked Audio Verifier
                </span>
              </div>
              {isInspector && (
                <span className="rounded-lg border border-outline bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                  LOG {stampedEvidence.length}/{CCTV_CONFIG.MAX_STAMPED_EVIDENCE}
                </span>
              )}
            </div>

            {!isInspector ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-[3px] border-blue-400 bg-blue-950/80 p-4 text-center">
                <Lock className="mb-2 h-8 w-8 text-blue-300" />
                <p className="font-display text-sm font-bold text-blue-100">
                  DB INSPECTOR CLEARANCE REQUIRED
                </p>
                <p className="mt-1.5 text-xs font-semibold text-blue-200/90">
                  Citizens can monitor live cameras, but only the DB Inspector can
                  verify intercepted audio leaks.
                </p>
              </div>
            ) : audioTapes.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-600 bg-slate-900/70 p-4 text-center">
                <Radio className="mb-2 h-7 w-7 animate-pulse text-slate-400" />
                <p className="font-mono text-xs font-bold text-slate-300">
                  Listening for leaked audio...
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Sabotages, vents, Chada tolls, and AI rumors trigger intercepted
                  tapes here.
                </p>
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col gap-2.5">
                {/* Intercepted Tape Selector */}
                <div className="cctv-scroll flex max-h-[135px] flex-col gap-1 overflow-y-auto pr-1 md:max-h-[175px]">
                  {audioTapes.map((tape) => {
                    const isSelected = selectedTape?.id === tape.id;
                    const pillClass =
                      tape.status === 'authentic'
                        ? 'bg-emerald-400 text-outline'
                        : tape.status === 'deepfake'
                          ? 'bg-rose-500 text-white'
                          : 'bg-amber-300 text-outline';
                    return (
                      <button
                        key={tape.id}
                        type="button"
                        onClick={() => setSelectedTapeId(tape.id)}
                        className={`flex min-h-[36px] cursor-pointer items-center justify-between gap-2 rounded-lg border-2 px-2 py-1 text-left transition-colors ${
                          isSelected
                            ? 'border-sky-400 bg-slate-700'
                            : 'border-outline bg-slate-900/80 hover:bg-slate-700/70'
                        }`}
                      >
                        <span className="truncate font-mono text-[10px] font-bold">
                          {tape.code}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-extrabold uppercase ${pillClass}`}
                        >
                          {tape.status}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Tape Inspector */}
                {selectedTape && (
                  <div className="flex flex-col gap-2.5 rounded-xl border-2 border-outline bg-slate-900 p-2.5">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-xs font-bold text-sky-300">
                          {selectedTape.code}
                        </span>
                        <span className="font-mono text-[9px] uppercase text-slate-400">
                          {getZoneMeta(selectedTape.zoneId).label.split(' & ')[0]}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-semibold text-slate-200">
                        {selectedTape.eventHint}
                      </p>
                    </div>

                    {selectedTape.status === 'unverified' && (
                      <div className="space-y-2">
                        <div className="rounded-lg border-2 border-slate-700 bg-slate-950 p-1.5">
                          <svg
                            viewBox="0 0 260 68"
                            className="block h-14 w-full"
                          >
                            <line
                              x1="0"
                              y1="34"
                              x2="260"
                              y2="34"
                              stroke="#334155"
                              strokeWidth="1"
                              strokeDasharray="4 4"
                            />
                            <path
                              d={buildSinePath(
                                selectedTape.targetFreqHz,
                                pulseTick * 0.4,
                              )}
                              fill="none"
                              stroke="#22d3ee"
                              strokeWidth="2.5"
                              strokeOpacity="0.9"
                            />
                            <path
                              d={buildSinePath(tunerHz, pulseTick * 0.4)}
                              fill="none"
                              stroke={waveformAligned ? '#4ade80' : '#fbbf24'}
                              strokeWidth="2.5"
                            />
                          </svg>
                        </div>
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className="text-cyan-300">TARGET SIGNAL</span>
                          <span
                            className={
                              waveformAligned
                                ? 'font-bold text-emerald-300'
                                : 'text-amber-300'
                            }
                          >
                            {tunerHz} Hz {waveformAligned ? '• LOCKED' : ''}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={200}
                          max={800}
                          step={5}
                          value={tunerHz}
                          onChange={(e) => setTunerHz(Number(e.target.value))}
                          aria-label="Waveform frequency tuner"
                          className="h-6 w-full cursor-pointer accent-amber-400"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            verifyAudioTape(selectedTape.id, tunerHz)
                          }
                          className={`min-h-[44px] w-full cursor-pointer rounded-xl border-[3px] border-outline px-3 py-1.5 font-display text-xs font-bold uppercase shadow-[0_3px_0_0_#090d16] active:translate-y-[1px] ${
                            waveformAligned
                              ? 'bg-civic text-outline'
                              : 'bg-sky-400 text-outline'
                          }`}
                        >
                          Analyze Voiceprint
                        </button>
                      </div>
                    )}

                    {selectedTape.status === 'authentic' && (
                      <div className="space-y-2">
                        <div className="rounded-lg border-2 border-emerald-400 bg-emerald-950/90 p-2 text-[11px] font-bold text-emerald-200">
                          <div className="flex items-center gap-1 text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>VERIFIED AUTHENTIC</span>
                          </div>
                          <p className="mt-1 font-normal text-emerald-100">
                            {selectedTape.verifiedSummary}
                          </p>
                        </div>

                        {selectedTape.suspectPool &&
                          selectedTape.suspectPool.length > 0 && (
                            <div className="rounded-lg border border-slate-700 bg-slate-950 p-2">
                              <div className="mb-1 font-mono text-[9px] font-bold uppercase text-amber-300">
                                Voiceprint Match:
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {selectedTape.suspectPool.map((s, idx) => (
                                  <span
                                    key={`${s.name}-${idx}`}
                                    className="inline-flex items-center gap-1 rounded-lg border-2 border-outline bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-outline"
                                  >
                                    <span
                                      className="h-2.5 w-2.5 rounded-full border border-outline"
                                      style={{ backgroundColor: s.color }}
                                    />
                                    {s.name}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                        <button
                          type="button"
                          disabled={selectedTape.stamped || evidenceLogFull}
                          onClick={() => stampEvidence(selectedTape.id)}
                          className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border-[3px] border-outline bg-chada px-3 py-1.5 font-display text-[11px] font-bold uppercase text-outline shadow-[0_3px_0_0_#090d16] active:translate-y-[1px] disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300"
                        >
                          <Stamp className="h-4 w-4" />
                          <span>
                            {selectedTape.stamped
                              ? 'STAMPED ✓'
                              : evidenceLogFull
                                ? 'LOG FULL (3/3)'
                                : 'STAMP EVIDENCE TO BOITHOK LOG'}
                          </span>
                        </button>
                      </div>
                    )}

                    {selectedTape.status === 'deepfake' && (
                      <div className="rounded-xl border-[3px] border-red-500 bg-red-950/90 p-3 text-center">
                        <ShieldAlert className="mx-auto mb-1 h-6 w-6 text-red-400" />
                        <div className="font-mono text-xs font-extrabold uppercase text-red-300">
                          AI DEEPFAKE — REJECTED
                        </div>
                        <p className="mt-1 text-[10px] text-red-100">
                          {selectedTape.verifiedSummary}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
