import {
  CONNECTORS,
  INTERACTABLES,
  MAP_BOUNDS,
  PUBLIC_TOILETS,
  SABOTAGE_DEFINITIONS,
  TRANSIT_NETWORK_META,
  TRANSIT_STATIONS,
  VENT_NETWORKS,
  WALL_RECTS,
  ZONE_RECTS,
  findAssignedTaskAtInteractable,
  getActiveTaskStep,
  getInteractableById,
  getTransitStationsByNetwork,
  isImpostorRole,
  type TransitNetwork,
  type TransitNetworkHint,
} from '@apa-ashche/shared';
import { Map as MapIcon, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

const TRANSIT_ORDER: Record<TransitNetwork, readonly string[]> = {
  mrt6: [
    'transit_mrt_airport',
    'transit_mrt_smuct',
    'transit_mrt_karwan',
    'transit_mrt_shahbagh',
    'transit_mrt_highcourt',
  ],
  water_taxi: [
    'transit_water_khilkhet',
    'transit_water_hatirjheel',
    'transit_water_sadarghat',
  ],
  shuttle: [
    'transit_shuttle_rooppur',
    'transit_shuttle_gulshan',
    'transit_shuttle_desco',
  ],
};

function buildTransitPolyline(network: TransitNetwork): string {
  const byId = new Map(getTransitStationsByNetwork(network).map((s) => [s.id, s]));
  return TRANSIT_ORDER[network]
    .map((id) => byId.get(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .map((s) => `${s.x},${s.y}`)
    .join(' ');
}

const TRANSIT_HINT_BADGE: Record<TransitNetworkHint, string> = {
  mrt6: 'MRT-6',
  water_taxi: 'Water Taxi',
  shuttle: 'Shuttle',
  walk: '',
};

export function WardMapModal() {
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const setMapOpen = useGameStore((s) => s.setMapOpen);
  const phase = useGameStore((s) => s.phase);
  const myRole = useGameStore((s) => s.myRole);
  const activeSabotage = useGameStore((s) => s.activeSabotage);
  const assignedTasks = useGameStore((s) => s.assignedTasks);
  const completedTasks = useGameStore((s) => s.completedTasks);
  const taskSteps = useGameStore((s) => s.taskSteps);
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

  const activeSabotageFixIds =
    phase === 'street' && activeSabotage !== ''
      ? SABOTAGE_DEFINITIONS[activeSabotage].fixInteractableIds
      : [];
  const showVentLinks = myRole !== null && isImpostorRole(myRole);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mega-Dhaka Map"
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-2 backdrop-blur-[2px] sm:p-4"
      onClick={() => setMapOpen(false)}
    >
      <section
        className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border-[3px] border-outline bg-amber-50 p-2.5 text-outline shadow-[0_8px_0_0_#090d16] sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex shrink-0 items-center justify-between gap-3 sm:mb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-[3px] border-outline bg-blue-500 text-white shadow-[0_3px_0_0_#090d16] sm:h-10 sm:w-10">
              <MapIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold leading-none text-outline sm:text-xl">
                Mega-Dhaka Map (19 Zones)
              </h2>
              <p className="font-bangla text-xs font-bold text-slate-700 sm:text-sm">
                মেগা-ঢাকা মানচিত্র ও ট্রানজিট রুট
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

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border-[3px] border-outline bg-[#182420]">
          <svg
            viewBox={`0 0 ${MAP_BOUNDS.WIDTH} ${MAP_BOUNDS.HEIGHT}`}
            className="block h-full max-h-[62dvh] w-full"
            preserveAspectRatio="xMidYMid meet"
          >
            {/* Scenic Water Bands */}
            <rect
              x={3700}
              y={3020}
              width={MAP_BOUNDS.WIDTH - 3700}
              height={1180}
              rx={48}
              fill="#0c4a6e"
              fillOpacity="0.88"
            />
            <rect
              x={0}
              y={4960}
              width={MAP_BOUNDS.WIDTH}
              height={MAP_BOUNDS.HEIGHT - 4960}
              fill="#0c4a6e"
              fillOpacity="0.9"
            />

            {/* Typed Connectors */}
            {CONNECTORS.map((c) => {
              const fill =
                c.style === 'bridge'
                  ? '#dc2626'
                  : c.style === 'alley'
                    ? '#d97706'
                    : c.style === 'gate'
                      ? '#eab308'
                      : c.style === 'pier'
                        ? '#9a3412'
                        : c.style === 'turnstile'
                          ? '#0f766e'
                          : '#475569';
              const segs = c.segments ?? [c];
              return (
                <g key={c.id}>
                  {segs.map((s, idx) => (
                    <rect
                      key={`${c.id}_${idx}`}
                      x={s.x}
                      y={s.y}
                      width={s.w}
                      height={s.h}
                      fill={fill}
                      stroke="#090d16"
                      strokeWidth="8"
                    />
                  ))}
                </g>
              );
            })}

            {/* 18 Irregular Zone Shapes */}
            {ZONE_RECTS.map((zone) => {
              const minDim = Math.min(zone.w, zone.h);
              const enSize = Math.max(46, Math.min(72, Math.round(minDim * 0.1)));
              const bnSize = Math.max(42, Math.min(64, Math.round(minDim * 0.088)));
              return (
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
                    y={zone.y + zone.h / 2 - 14}
                    textAnchor="middle"
                    fill="#090d16"
                    fillOpacity="0.72"
                    fontFamily="Fredoka, Nunito, sans-serif"
                    fontSize={enSize}
                    fontWeight="700"
                  >
                    {zone.label.split(' & ')[0]}
                  </text>
                  <text
                    x={zone.x + zone.w / 2}
                    y={zone.y + zone.h / 2 + bnSize}
                    textAnchor="middle"
                    fill="#090d16"
                    fillOpacity="0.65"
                    fontFamily="Hind Siliguri, Fredoka, sans-serif"
                    fontSize={bnSize}
                    fontWeight="700"
                  >
                    {zone.banglaLabel}
                  </text>
                </g>
              );
            })}

            {/* Perimeter Walls */}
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

            {/* 3-Network Transit Route Polylines */}
            {(['mrt6', 'water_taxi', 'shuttle'] as const).map((net) => (
              <polyline
                key={net}
                points={buildTransitPolyline(net)}
                fill="none"
                stroke={TRANSIT_NETWORK_META[net].color}
                strokeWidth="22"
                strokeDasharray={net === 'mrt6' ? undefined : '44 26'}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.88"
              />
            ))}

            {/* Transit Station Markers */}
            {TRANSIT_STATIONS.map((s) => (
              <g key={s.id}>
                <circle
                  cx={s.x}
                  cy={s.y}
                  r="48"
                  fill={TRANSIT_NETWORK_META[s.network].color}
                  stroke="#090d16"
                  strokeWidth="12"
                />
                <text
                  x={s.x}
                  y={s.y + 16}
                  textAnchor="middle"
                  fill="#090d16"
                  fontFamily="Space Mono, monospace"
                  fontSize="44"
                  fontWeight="700"
                >
                  {s.network === 'mrt6' ? 'M' : s.network === 'water_taxi' ? 'W' : 'S'}
                </text>
              </g>
            ))}

            {/* Public Toilet Booth Icons */}
            {PUBLIC_TOILETS.map((t) => (
              <g key={t.id}>
                <rect
                  x={t.x - 36}
                  y={t.y - 36}
                  width="72"
                  height="72"
                  rx="14"
                  fill="#06b6d4"
                  stroke="#090d16"
                  strokeWidth="10"
                />
                <text
                  x={t.x}
                  y={t.y + 13}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontFamily="Space Mono, monospace"
                  fontSize="32"
                  fontWeight="700"
                >
                  WC
                </text>
              </g>
            ))}

            {/* Impostor-only bidirectional Storm Vent network lines */}
            {showVentLinks &&
              Object.values(VENT_NETWORKS).map((net) => {
                const pts = net.vents
                  .map((id) => getInteractableById(id))
                  .filter((v): v is NonNullable<typeof v> => Boolean(v));
                if (pts.length < 3) return null;
                return (
                  <g key={net.id}>
                    <polygon
                      points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill="none"
                      stroke="#22c55e"
                      strokeWidth="14"
                      strokeDasharray="34 24"
                      strokeOpacity="0.8"
                    />
                    {pts.map((p) => (
                      <circle
                        key={p.id}
                        cx={p.x}
                        cy={p.y}
                        r="34"
                        fill="#15803d"
                        stroke="#090d16"
                        strokeWidth="8"
                      />
                    ))}
                  </g>
                );
              })}

            {/* Core Interactables (only show assigned incomplete task markers; chain shows active step only) */}
            {INTERACTABLES.filter((i) => {
              if (i.kind === 'transit' || i.kind === 'public_toilet') {
                return false;
              }
              if (activeSabotageFixIds.includes(i.id)) {
                return true;
              }
              if (i.kind === 'task') {
                if (phase !== 'street') return false;
                return Boolean(
                  findAssignedTaskAtInteractable(
                    i.id,
                    assignedTasks,
                    completedTasks,
                    taskSteps,
                  ),
                );
              }
              return true;
            }).map((item) => {
              if (activeSabotageFixIds.includes(item.id)) {
                return (
                  <g key={item.id}>
                    <circle
                      cx={item.x}
                      cy={item.y}
                      r="76"
                      fill="#ef4444"
                      fillOpacity="0.35"
                    >
                      <animate
                        attributeName="r"
                        values="62;110;62"
                        dur="1s"
                        repeatCount="indefinite"
                      />
                    </circle>
                    <circle
                      cx={item.x}
                      cy={item.y}
                      r="52"
                      fill="#dc2626"
                      stroke="#fef08a"
                      strokeWidth="12"
                    />
                    <text
                      x={item.x}
                      y={item.y + 18}
                      textAnchor="middle"
                      fill="#fef08a"
                      fontFamily="Space Mono, monospace"
                      fontSize="52"
                      fontWeight="700"
                    >
                      !
                    </text>
                  </g>
                );
              }
              if (item.kind === 'radar') {
                return (
                  <g key={item.id}>
                    <circle
                      cx={item.x}
                      cy={item.y}
                      r="46"
                      fill="#10b981"
                      stroke="#090d16"
                      strokeWidth="10"
                    />
                    <circle
                      cx={item.x}
                      cy={item.y}
                      r="20"
                      fill="none"
                      stroke="#090d16"
                      strokeWidth="7"
                    />
                    <circle cx={item.x} cy={item.y} r="7" fill="#090d16" />
                  </g>
                );
              }
              if (item.kind === 'task') {
                const taskDef = findAssignedTaskAtInteractable(
                  item.id,
                  assignedTasks,
                  completedTasks,
                  taskSteps,
                );
                if (taskDef?.isChain && taskDef.steps) {
                  const stepIdx = taskSteps[taskDef.id] ?? 0;
                  const activeStep = getActiveTaskStep(taskDef, stepIdx);
                  const stepLabel = `${(activeStep?.stepIndex ?? stepIdx) + 1}/${taskDef.steps.length}`;
                  const hintText = activeStep
                    ? TRANSIT_HINT_BADGE[activeStep.transitHint]
                    : '';
                  return (
                    <g key={item.id}>
                      <circle
                        cx={item.x}
                        cy={item.y}
                        r="56"
                        fill="none"
                        stroke="#f59e0b"
                        strokeWidth="10"
                        strokeOpacity="0.6"
                      />
                      <rect
                        x={item.x - 54}
                        y={item.y - 38}
                        width="108"
                        height="76"
                        rx="22"
                        fill="#f59e0b"
                        stroke="#090d16"
                        strokeWidth="10"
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
                        {stepLabel}
                      </text>
                      {hintText && (
                        <g>
                          <rect
                            x={item.x - 86}
                            y={item.y + 44}
                            width="172"
                            height="40"
                            rx="12"
                            fill="#090d16"
                          />
                          <text
                            x={item.x}
                            y={item.y + 72}
                            textAnchor="middle"
                            fill="#fef08a"
                            fontFamily="Space Mono, monospace"
                            fontSize="26"
                            fontWeight="700"
                          >
                            {hintText}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                }
                return (
                  <g key={item.id}>
                    <circle
                      cx={item.x}
                      cy={item.y}
                      r="44"
                      fill="#facc15"
                      stroke="#090d16"
                      strokeWidth="10"
                    />
                    <text
                      x={item.x}
                      y={item.y + 16}
                      textAnchor="middle"
                      fill="#090d16"
                      fontFamily="Space Mono, monospace"
                      fontSize="50"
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
                      r="48"
                      fill="#ef4444"
                      stroke="#090d16"
                      strokeWidth="10"
                    />
                    <text
                      x={item.x}
                      y={markerY + 16}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontFamily="Space Mono, monospace"
                      fontSize="38"
                      fontWeight="700"
                    >
                      B
                    </text>
                  </g>
                );
              }
              if (item.kind === 'sabotage') {
                return (
                  <g key={item.id}>
                    <circle
                      cx={item.x}
                      cy={item.y}
                      r="44"
                      fill="#dc2626"
                      stroke="#090d16"
                      strokeWidth="10"
                    />
                    <text
                      x={item.x}
                      y={item.y + 16}
                      textAnchor="middle"
                      fill="#fef08a"
                      fontFamily="Space Mono, monospace"
                      fontSize="44"
                      fontWeight="700"
                    >
                      🔥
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
                      r="40"
                      fill="#f59e0b"
                      stroke="#090d16"
                      strokeWidth="10"
                    />
                    <text
                      x={item.x}
                      y={item.y + 15}
                      textAnchor="middle"
                      fill="#090d16"
                      fontFamily="Hind Siliguri, sans-serif"
                      fontSize="44"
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
                      x={item.x - 36}
                      y={item.y - 30}
                      width="72"
                      height="60"
                      rx="12"
                      fill="#38bdf8"
                      stroke="#090d16"
                      strokeWidth="10"
                    />
                    <circle cx={item.x} cy={item.y} r="13" fill="#090d16" />
                  </g>
                );
              }
              return (
                <circle
                  key={item.id}
                  cx={item.x}
                  cy={item.y}
                  r="28"
                  fill="#475569"
                  stroke="#090d16"
                  strokeWidth="8"
                />
              );
            })}

            {/* Live Army Patrol Jeep Marker */}
            {patrolPos && (
              <g transform={`translate(${patrolPos.x}, ${patrolPos.y})`}>
                <rect
                  x="-76"
                  y="-34"
                  width="152"
                  height="68"
                  rx="16"
                  fill="#3f6212"
                  stroke="#090d16"
                  strokeWidth="12"
                />
                <text
                  x="0"
                  y="14"
                  textAnchor="middle"
                  fill="#fef08a"
                  fontFamily="Space Mono, monospace"
                  fontSize="30"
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
                  r="95"
                  fill="#3b82f6"
                  fillOpacity="0.4"
                >
                  <animate
                    attributeName="r"
                    values="75;140;75"
                    dur="1.2s"
                    repeatCount="indefinite"
                  />
                  <animate
                    attributeName="fill-opacity"
                    values="0.55;0.15;0.55"
                    dur="1.2s"
                    repeatCount="indefinite"
                  />
                </circle>
                <circle
                  cx={playerPos.x}
                  cy={playerPos.y}
                  r="58"
                  fill="#3b82f6"
                  stroke="#ffffff"
                  strokeWidth="16"
                />
                <circle
                  cx={playerPos.x}
                  cy={playerPos.y}
                  r="72"
                  fill="none"
                  stroke="#090d16"
                  strokeWidth="12"
                />
              </g>
            )}
          </svg>
        </div>

        {/* Compact Legend */}
        <div className="mt-2 flex shrink-0 flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-slate-800 sm:mt-3 sm:text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-full border-2 border-outline bg-blue-500" />
              You
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-full border-2 border-outline bg-emerald-500" />
              MRT-6
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-full border-2 border-outline bg-cyan-500" />
              Water Taxi
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-full border-2 border-outline bg-amber-500" />
              Shuttle
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded border-2 border-outline bg-cyan-400" />
              WC Booth
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-full border-2 border-outline bg-yellow-400" />
              Task (!)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded border-2 border-outline bg-amber-500" />
              Chain (1/3)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-full border-2 border-outline bg-emerald-500" />
              Radar
            </span>
            {showVentLinks && (
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-emerald-600" />
                Vents
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded-full border-2 border-outline bg-panic" />
              Bell (B)
            </span>
          </div>
          <span className="font-mono text-[10px] uppercase text-slate-600">
            Press Tab / M / Esc to close
          </span>
        </div>
      </section>
    </div>
  );
}
