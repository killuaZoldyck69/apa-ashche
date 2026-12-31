import {
  CCTV_CONFIG,
  MAP_BOUNDS,
  WALL_RECTS,
  ZONE_RECTS,
} from '@apa-ashche/shared';
import { Radar, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

export function CantonmentRadarModal() {
  const isRadarOpen = useGameStore((s) => s.isRadarOpen);
  const phase = useGameStore((s) => s.phase);
  const descoPower = useGameStore((s) => s.descoPower);
  const radarSnapshot = useGameStore((s) => s.radarSnapshot);
  const closeRadar = useGameStore((s) => s.closeRadar);
  const [pulseTick, setPulseTick] = useState(0);

  useEffect(() => {
    if (!isRadarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRadar();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const id = window.setInterval(() => setPulseTick((v) => v + 1), 120);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearInterval(id);
    };
  }, [isRadarOpen, closeRadar]);

  if (!isRadarOpen || phase !== 'street') {
    return null;
  }

  const countByZone = new Map<string, number>();
  if (radarSnapshot && !radarSnapshot.scrambled) {
    for (const entry of radarSnapshot.zones) {
      countByZone.set(entry.zoneId, entry.count);
    }
  }
  const totalVisible = radarSnapshot?.scrambled
    ? 0
    : Array.from(countByZone.values()).reduce((sum, n) => sum + n, 0);
  const powerPct = Math.max(0, Math.min(100, Math.round(descoPower)));
  const sweepAngle = (pulseTick * 12) % 360;
  const scrambled = Boolean(radarSnapshot?.scrambled);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cantonment Zone Radar"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/80 p-2 backdrop-blur-[3px] sm:p-4 select-none"
    >
      <section className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-[4px] border-outline bg-[#061811] p-2.5 text-emerald-100 shadow-[0_8px_0_0_#090d16] sm:p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-[3px] border-emerald-900 bg-[#0b261c] px-3 py-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-outline bg-emerald-500 text-outline">
              <Radar className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold leading-none text-emerald-200 sm:text-xl">
                CANTONMENT ZONE RADAR
              </h2>
              <p className="font-bangla text-[10px] font-bold text-emerald-400 sm:text-xs">
                ক্যান্টনমেন্ট জোন রাডার — জীবিত অবস্থান গণনা (পরিচয় গোপন)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border-2 border-outline bg-emerald-400 px-2.5 py-1 font-mono text-[10px] font-bold text-outline sm:text-xs">
              <Zap className="h-3.5 w-3.5" />
              <span>
                GRID {powerPct}% (-{CCTV_CONFIG.RADAR_DRAIN_PER_SEC}%/s)
              </span>
            </div>
            <button
              type="button"
              onClick={closeRadar}
              className="flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border-[3px] border-outline bg-panic px-3 py-1 font-display text-xs font-bold text-white shadow-[0_3px_0_0_#090d16]"
            >
              <X className="h-4 w-4 stroke-[3]" />
              <span>EXIT</span>
            </button>
          </div>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border-[3px] border-emerald-800 bg-[#03100b]">
          <svg
            viewBox={`0 0 ${MAP_BOUNDS.WIDTH} ${MAP_BOUNDS.HEIGHT}`}
            className="block h-full max-h-[66dvh] w-full"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Subtle phosphor grid */}
            <defs>
              <pattern id="radarGrid" width="320" height="320" patternUnits="userSpaceOnUse">
                <path
                  d="M 320 0 L 0 0 0 320"
                  fill="none"
                  stroke="#10b981"
                  strokeOpacity="0.14"
                  strokeWidth="6"
                />
              </pattern>
            </defs>
            <rect width={MAP_BOUNDS.WIDTH} height={MAP_BOUNDS.HEIGHT} fill="url(#radarGrid)" />

            {/* 19 zone silhouettes */}
            {ZONE_RECTS.map((z) => {
              const count = countByZone.get(z.id) ?? 0;
              const cx = z.x + z.w / 2;
              const cy = z.y + z.h / 2;
              const dots = Math.min(count, 5);
              return (
                <g key={z.id}>
                  <rect
                    x={z.x}
                    y={z.y}
                    width={z.w}
                    height={z.h}
                    rx={26}
                    fill={count > 0 ? '#065f46' : '#062c1f'}
                    fillOpacity={count > 0 ? 0.65 : 0.45}
                    stroke={count > 0 ? '#34d399' : '#10b981'}
                    strokeWidth={count > 0 ? 18 : 10}
                    strokeOpacity={count > 0 ? 0.95 : 0.45}
                  />
                  <text
                    x={cx}
                    y={z.y + 72}
                    textAnchor="middle"
                    fill="#6ee7b7"
                    fillOpacity="0.72"
                    fontFamily="Fredoka, Nunito, sans-serif"
                    fontSize="44"
                    fontWeight="700"
                  >
                    {z.label.split(' & ')[0]}
                  </text>
                  {count > 0 && (
                    <g>
                      {Array.from({ length: dots }, (_, i) => {
                        const offset = (i - (dots - 1) / 2) * 58;
                        return (
                          <g key={i}>
                            <circle
                              cx={cx + offset}
                              cy={cy + 30}
                              r="32"
                              fill="#f97316"
                              fillOpacity="0.32"
                            />
                            <circle
                              cx={cx + offset}
                              cy={cy + 30}
                              r="20"
                              fill="#fb923c"
                              stroke="#090d16"
                              strokeWidth="6"
                            />
                          </g>
                        );
                      })}
                      <rect
                        x={cx - 46}
                        y={cy + 68}
                        width="92"
                        height="58"
                        rx="18"
                        fill="#f97316"
                        stroke="#090d16"
                        strokeWidth="8"
                      />
                      <text
                        x={cx}
                        y={cy + 111}
                        textAnchor="middle"
                        fill="#090d16"
                        fontFamily="Space Mono, monospace"
                        fontSize="40"
                        fontWeight="700"
                      >
                        {count >= 3 ? `${count}+` : String(count)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Subtle wall outlines */}
            {WALL_RECTS.map((w, i) => (
              <rect
                key={i}
                x={w.x}
                y={w.y}
                width={w.w}
                height={w.h}
                fill="#10b981"
                fillOpacity="0.18"
              />
            ))}

            {/* Animated sweep arm */}
            <g transform={`translate(${MAP_BOUNDS.WIDTH / 2}, ${MAP_BOUNDS.HEIGHT / 2}) rotate(${sweepAngle})`}>
              <line
                x1="0"
                y1="0"
                x2="3800"
                y2="0"
                stroke="#34d399"
                strokeWidth="20"
                strokeOpacity="0.38"
              />
            </g>
          </svg>

          {scrambled && (
            <div
              className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/88"
              style={{
                backgroundImage:
                  pulseTick % 2 === 0
                    ? 'repeating-linear-gradient(0deg, #6ee7b7 0px, #6ee7b7 2px, transparent 2px, transparent 8px)'
                    : 'repeating-linear-gradient(0deg, transparent 0px, transparent 3px, #34d399 3px, #34d399 7px)',
              }}
            >
              <div className="rounded-2xl border-[3px] border-red-500 bg-red-950/95 px-5 py-3 text-center">
                <div className="font-mono text-sm font-bold text-red-200 sm:text-base">
                  RADAR SIGNAL SCRAMBLED
                </div>
                <div className="font-bangla text-xs font-bold text-amber-200">
                  লাইভ ভাষণ সম্প্রচারে রাডার জ্যাম হয়েছে!
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-emerald-300 sm:text-xs">
          <span>
            {scrambled
              ? 'Contacts: JAMMED'
              : `Active Signatures: ${totalVisible} (excludes ghosts & toilet booths)`}
          </span>
          <span className="font-mono uppercase text-emerald-400">
            Anonymous Zone Headcounts · Esc to close
          </span>
        </div>
      </section>
    </div>
  );
}
