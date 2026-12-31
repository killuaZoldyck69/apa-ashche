import {
  VENT_NETWORKS,
  getConnectedVents,
  getInteractableById,
  getVentNetworkId,
  getZoneMeta,
} from '@apa-ashche/shared';
import { Wind, X } from 'lucide-react';
import { useEffect } from 'react';
import { useGameStore } from '../store/useGameStore';

export function VentPickerPopover() {
  const originVentId = useGameStore((s) => s.ventPickerOriginId);
  const activeSabotage = useGameStore((s) => s.activeSabotage);
  const setVentPickerOriginId = useGameStore((s) => s.setVentPickerOriginId);
  const useVent = useGameStore((s) => s.useVent);

  const targets = originVentId ? getConnectedVents(originVentId) : [];

  useEffect(() => {
    if (!originVentId) return;
    if (activeSabotage === 'wasa_flood') {
      setVentPickerOriginId(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setVentPickerOriginId(null);
      } else if (e.key === '1' && targets[0]) {
        e.preventDefault();
        useVent(targets[0]);
      } else if (e.key === '2' && targets[1]) {
        e.preventDefault();
        useVent(targets[1]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [originVentId, activeSabotage, targets, setVentPickerOriginId, useVent]);

  if (!originVentId || targets.length === 0) {
    return null;
  }

  const netId = getVentNetworkId(originVentId);
  const netMeta = netId ? VENT_NETWORKS[netId] : null;

  return (
    <div
      role="dialog"
      aria-label="Storm Vent Destinations"
      className="pointer-events-auto mb-2 w-64 rounded-2xl border-[3px] border-outline bg-emerald-950/95 p-2.5 text-white shadow-[0_6px_0_0_#090d16]"
    >
      <div className="mb-2 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1.5">
          <Wind className="h-4 w-4 text-emerald-300" />
          <div>
            <div className="font-mono text-[10px] font-bold uppercase text-emerald-300">
              {netMeta?.label ?? 'Storm Vent Line'}
            </div>
            <div className="font-bangla text-[10px] font-bold text-emerald-100">
              {netMeta?.banglaLabel ?? 'গন্তব্য নির্বাচন করুন'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setVentPickerOriginId(null)}
          aria-label="Cancel vent"
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border-2 border-outline bg-slate-700 text-white hover:bg-slate-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="space-y-1.5">
        {targets.map((targetId, idx) => {
          const item = getInteractableById(targetId);
          if (!item) return null;
          const z = getZoneMeta(item.zoneId);
          return (
            <button
              key={targetId}
              type="button"
              onClick={() => useVent(targetId)}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-outline bg-emerald-400 px-3 py-1.5 text-left text-outline shadow-[0_3px_0_0_#090d16] hover:brightness-105 active:translate-y-[1px]"
            >
              <span className="min-w-0">
                <span className="block truncate font-display text-xs font-bold leading-tight">
                  {z.label.split(' & ')[0]}
                </span>
                <span className="block truncate font-bangla text-[10px] font-bold text-emerald-950">
                  {z.banglaLabel}
                </span>
              </span>
              <span className="shrink-0 rounded-md border-2 border-outline bg-white px-1.5 py-0.5 font-mono text-[10px] font-extrabold">
                [{idx + 1}]
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
