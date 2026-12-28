import {
  TRANSIT_CONFIG,
  TRANSIT_NETWORK_META,
  getTransitStationById,
  getTransitStationsByNetwork,
  getZoneMeta,
} from '@apa-ashche/shared';
import { Anchor, Bus, TrainFront, X, ZapOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

export function TransitModal() {
  const activeTransitStationId = useGameStore((s) => s.activeTransitStationId);
  const boardingEndsAt = useGameStore((s) => s.boardingEndsAt);
  const boardingTargetStationId = useGameStore((s) => s.boardingTargetStationId);
  const transitReadyAt = useGameStore((s) => s.transitReadyAt);
  const activeSabotage = useGameStore((s) => s.activeSabotage);
  const boardTransit = useGameStore((s) => s.boardTransit);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const [nowTs, setNowTs] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowTs(Date.now()), 50);
    return () => window.clearInterval(id);
  }, []);

  if (!activeTransitStationId) return null;
  const station = getTransitStationById(activeTransitStationId);
  if (!station) return null;

  const netMeta = TRANSIT_NETWORK_META[station.network];
  const destinations = getTransitStationsByNetwork(station.network).filter(
    (s) => s.id !== station.id,
  );
  const isOfflineBlackout =
    station.disabledDuringBlackout && activeSabotage === 'desco_blackout';
  const cooldownLeftSec = Math.max(0, Math.ceil((transitReadyAt - nowTs) / 1000));
  const isBoarding = boardingEndsAt > nowTs;
  const boardingPct = isBoarding
    ? Math.max(
        0,
        Math.min(
          100,
          ((TRANSIT_CONFIG.BOARD_CAST_MS - (boardingEndsAt - nowTs)) /
            TRANSIT_CONFIG.BOARD_CAST_MS) *
            100,
        ),
      )
    : 0;

  const NetworkIcon =
    station.network === 'mrt6'
      ? TrainFront
      : station.network === 'water_taxi'
        ? Anchor
        : Bus;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${netMeta.label} Route Picker`}
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-3 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        className="w-full max-w-lg rounded-3xl border-[4px] border-outline bg-amber-50 p-4 text-outline shadow-[0_8px_0_0_#090d16]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-[3px] border-outline text-white shadow-[0_3px_0_0_#090d16]"
              style={{ backgroundColor: netMeta.bgHex }}
            >
              <NetworkIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                {netMeta.label}
              </h2>
              <p className="font-bangla text-sm font-bold text-slate-700">
                {netMeta.bnLabel} • From {station.label}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close transit card"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {isOfflineBlackout && (
          <div className="mb-3 flex items-center gap-2 rounded-2xl border-[3px] border-outline bg-red-600 px-3 py-2 text-xs font-extrabold text-white shadow-[0_3px_0_0_#090d16]">
            <ZapOff className="h-4 w-4 shrink-0" />
            <span>DESCO BLACKOUT — MRT-6 Metro is offline until power returns!</span>
          </div>
        )}

        {cooldownLeftSec > 0 && !isBoarding && (
          <div className="mb-3 rounded-2xl border-[3px] border-outline bg-yellow-200 px-3 py-2 text-center font-mono text-xs font-bold text-outline">
            Personal Transit Cooldown: {cooldownLeftSec}s
          </div>
        )}

        {isBoarding && (
          <div className="mb-3 rounded-2xl border-[3px] border-outline bg-white p-2.5 shadow-[0_3px_0_0_#090d16]">
            <div className="mb-1 flex items-center justify-between text-xs font-extrabold">
              <span>
                Boarding to{' '}
                {boardingTargetStationId
                  ? getTransitStationById(boardingTargetStationId)?.label ?? 'Destination'
                  : 'Destination'}
                ... Stay still!
              </span>
              <span className="font-mono">{Math.round(boardingPct)}%</span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-lg border-2 border-outline bg-slate-800">
              <div
                className="h-full transition-all duration-75"
                style={{ width: `${boardingPct}%`, backgroundColor: netMeta.color }}
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {destinations.map((dest) => {
            const zMeta = getZoneMeta(dest.zoneId);
            const disabled = isOfflineBlackout || cooldownLeftSec > 0 || isBoarding;
            return (
              <button
                key={dest.id}
                type="button"
                disabled={disabled}
                onClick={() => boardTransit(station.id, dest.id)}
                className="flex min-h-[58px] cursor-pointer flex-col items-start justify-center rounded-2xl border-[3px] border-outline bg-white px-3.5 py-2 text-left shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-95 active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-50"
                style={{ borderLeftWidth: '10px', borderLeftColor: netMeta.color }}
              >
                <span className="font-display text-sm font-bold leading-tight text-outline">
                  {dest.label}
                </span>
                <span className="font-bangla text-xs font-bold text-slate-600">
                  {dest.bnLabel} ({zMeta.label.split(' & ')[0]})
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-center font-mono text-[10px] font-bold uppercase text-slate-500">
          Moving &gt;{TRANSIT_CONFIG.MAX_MOVE_CANCEL_PX}px cancels boarding • 8s cooldown
        </p>
      </section>
    </div>
  );
}
