import {
  INTERACTABLES,
  MAP_BOUNDS,
  WALL_RECTS,
  ZONE_RECTS,
} from '@apa-ashche/shared';
import { Map as MapIcon, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

export function WardMapModal() {
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const room = useGameStore((s) => s.room);
  const mySessionId = useGameStore((s) => s.mySessionId);

  const [playerPos, setPlayerPos] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [patrolPos, setPatrolPos] = useState<{ x: number; y: number } | null>(
    null,
  );

  useEffect(() => {
    if (!isMapOpen || !room || !mySessionId) {
      return;
    }

    let rafId = 0;
    const tick = () => {
      const me = room.state?.players?.get(mySessionId);
      if (me) {
        setPlayerPos((prev) =>
          prev && prev.x === me.x && prev.y === me.y
            ? prev
            : { x: me.x, y: me.y },
        );
      }
      if (room.state?.patrolActive) {
        const px = room.state.patrolX;
        const py = room.state.patrolY;
        setPatrolPos((prev) =>
          prev && prev.x === px && prev.y === py ? prev : { x: px, y: py },
        );
      } else {
        setPatrolPos((prev) => (prev === null ? prev : null));
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isMapOpen, room, mySessionId]);

  if (!isMapOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Dhaka Ward 10 Map"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/60 p-4 backdrop-blur-[2px]"
      onClick={() => setMapOpen(false)}
    >
      <section
        className="max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-3xl border-[3px] border-outline bg-amber-50 p-3 text-outline shadow-[0_8px_0_0_#090d16] sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-[3px] border-outline bg-blue-500 text-white shadow-[0_3px_0_0_#090d16]">
              <MapIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-none text-outline">
                Dhaka Ward 10 Map
              </h2>
              <p className="font-bangla text-sm font-bold text-slate-700">
                ঢাকা ওয়ার্ড ১০ মানচিত্র
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMapOpen(false)}
            aria-label="Close map"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border-[3px] border-outline bg-slate-900">
          <svg
            viewBox={`0 0 ${MAP_BOUNDS.WIDTH} ${MAP_BOUNDS.HEIGHT}`}
            className="block h-auto max-h-[60dvh] w-full"
          >
            {/* Room Floors */}
            {ZONE_RECTS.map((zone) => (
              <g key={zone.id}>
                <rect
                  x={zone.x}
                  y={zone.y}
                  width={zone.w}
                  height={zone.h}
                  fill={zone.floorColor}
                />
                <text
                  x={zone.x + zone.w / 2}
                  y={zone.y + zone.h / 2 - 12}
                  textAnchor="middle"
                  fill="#090d16"
                  fillOpacity="0.65"
                  fontFamily="Fredoka, Nunito, sans-serif"
                  fontSize="44"
                  fontWeight="700"
                >
                  {zone.label}
                </text>
                <text
                  x={zone.x + zone.w / 2}
                  y={zone.y + zone.h / 2 + 40}
                  textAnchor="middle"
                  fill="#090d16"
                  fillOpacity="0.6"
                  fontFamily="Hind Siliguri, Fredoka, sans-serif"
                  fontSize="42"
                  fontWeight="700"
                >
                  {zone.banglaLabel}
                </text>
              </g>
            ))}

            {/* Walls */}
            {WALL_RECTS.map((w, idx) => (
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

            {/* Interactables */}
            {INTERACTABLES.map((item) => {
              if (item.kind === 'task') {
                return (
                  <g key={item.id}>
                    <circle
                      cx={item.x}
                      cy={item.y}
                      r="34"
                      fill="#facc15"
                      stroke="#090d16"
                      strokeWidth="8"
                    />
                    <text
                      x={item.x}
                      y={item.y + 14}
                      textAnchor="middle"
                      fill="#090d16"
                      fontFamily="Space Mono, monospace"
                      fontSize="40"
                      fontWeight="700"
                    >
                      !
                    </text>
                  </g>
                );
              }
              if (item.kind === 'bell') {
                const markerY = item.zoneId === 'secretariat' ? item.y - 125 : item.y;
                return (
                  <g key={item.id}>
                    <circle
                      cx={item.x}
                      cy={markerY}
                      r="38"
                      fill="#ef4444"
                      stroke="#090d16"
                      strokeWidth="8"
                    />
                    <text
                      x={item.x}
                      y={markerY + 12}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontFamily="Space Mono, monospace"
                      fontSize="30"
                      fontWeight="700"
                    >
                      B
                    </text>
                  </g>
                );
              }
              if (item.kind === 'chada') {
                return (
                  <g key={item.id}>
                    <circle
                      cx={item.x}
                      cy={item.y}
                      r="32"
                      fill="#f59e0b"
                      stroke="#090d16"
                      strokeWidth="8"
                    />
                    <text
                      x={item.x}
                      y={item.y + 13}
                      textAnchor="middle"
                      fill="#090d16"
                      fontFamily="Hind Siliguri, sans-serif"
                      fontSize="38"
                      fontWeight="700"
                    >
                      ৳
                    </text>
                  </g>
                );
              }
              if (item.kind === 'cctv') {
                return (
                  <g key={item.id}>
                    <rect
                      x={item.x - 28}
                      y={item.y - 24}
                      width="56"
                      height="48"
                      rx="10"
                      fill="#38bdf8"
                      stroke="#090d16"
                      strokeWidth="8"
                    />
                    <circle cx={item.x} cy={item.y} r="10" fill="#090d16" />
                  </g>
                );
              }
              return (
                <circle
                  key={item.id}
                  cx={item.x}
                  cy={item.y}
                  r="20"
                  fill="#475569"
                  stroke="#090d16"
                  strokeWidth="6"
                />
              );
            })}

            {/* Live Army Patrol Jeep Marker */}
            {patrolPos && (
              <g transform={`translate(${patrolPos.x}, ${patrolPos.y})`}>
                <rect
                  x="-54"
                  y="-24"
                  width="108"
                  height="48"
                  rx="12"
                  fill="#3f6212"
                  stroke="#090d16"
                  strokeWidth="8"
                />
                <circle cx="-16" cy="-26" r="9" fill="#ef4444" stroke="#090d16" strokeWidth="4" />
                <circle cx="16" cy="-26" r="9" fill="#3b82f6" stroke="#090d16" strokeWidth="4" />
                <text
                  x="0"
                  y="10"
                  textAnchor="middle"
                  fill="#fef08a"
                  fontFamily="Space Mono, monospace"
                  fontSize="22"
                  fontWeight="700"
                >
                  PATROL
                </text>
              </g>
            )}

            {/* Live Player Position Dot */}
            {playerPos && (
              <g>
                <circle
                  cx={playerPos.x}
                  cy={playerPos.y}
                  r="48"
                  fill="#3b82f6"
                  fillOpacity="0.35"
                >
                  <animate
                    attributeName="r"
                    values="38;64;38"
                    dur="1.2s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="fill-opacity"
                    values="0.5;0.15;0.5"
                    dur="1.2s"
                    repeatCount="indefinite"
                  />
                </circle>
                <circle
                  cx={playerPos.x}
                  cy={playerPos.y}
                  r="28"
                  fill="#3b82f6"
                  stroke="#ffffff"
                  strokeWidth="8"
                />
                <circle
                  cx={playerPos.x}
                  cy={playerPos.y}
                  r="34"
                  fill="none"
                  stroke="#090d16"
                  strokeWidth="6"
                />
              </g>
            )}
          </svg>
        </div>

        {/* Compact Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-800">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full border-2 border-outline bg-blue-500" />
              You
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full border-2 border-outline bg-yellow-400" />
              Task (!)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full border-2 border-outline bg-panic" />
              Boithok Bell (B)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full border-2 border-outline bg-chada" />
              Chada Booth (৳)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full border-2 border-outline bg-slate-600" />
              Storm Vent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3.5 w-5 rounded border-2 border-outline bg-[#3f6212]" />
              Patrol Jeep
            </span>
          </div>
          <span className="font-mono text-[11px] uppercase text-slate-600">
            Press M / Esc to close
          </span>
        </div>
      </section>
    </div>
  );
}
