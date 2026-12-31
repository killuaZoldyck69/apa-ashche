import { PM_MODI_CONFIG } from '@apa-ashche/shared';
import { TrendingUp, X, ZapOff } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function ModiLeverageModal() {
  const phase = useGameStore((s) => s.phase);
  const myRole = useGameStore((s) => s.myRole);
  const secondaryReadyAtMs = useGameStore((s) => s.secondaryReadyAtMs);
  const secondaryUsesLeft = useGameStore((s) => s.secondaryUsesLeft);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const useModiLeverage = useGameStore((s) => s.useModiLeverage);

  if (phase !== 'street' || myRole !== 'pm_modi') {
    return null;
  }

  const waitSec = Math.max(0, Math.ceil((secondaryReadyAtMs - Date.now()) / 1000));
  const disabled = secondaryUsesLeft <= 0 || waitSec > 0;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Diplomatic Leverage"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-rose-50 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold leading-none text-rose-900">
              Diplomatic Leverage
            </h2>
            <p className="font-bangla text-xs font-bold text-rose-700">
              {secondaryUsesLeft <= 0
                ? 'No uses remaining (0/' + PM_MODI_CONFIG.LEVERAGE_MAX_USES + ')'
                : waitSec > 0
                  ? `Cooldown: ${waitSec}s • Left: ${secondaryUsesLeft}/${PM_MODI_CONFIG.LEVERAGE_MAX_USES}`
                  : `Left: ${secondaryUsesLeft}/${PM_MODI_CONFIG.LEVERAGE_MAX_USES} • Pick diplomatic lever`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              useModiLeverage('supply_squeeze');
              setActiveModal(null);
            }}
            className="flex w-full cursor-pointer items-start gap-3 rounded-2xl border-[3px] border-outline bg-amber-300 p-4 text-left shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-55"
          >
            <TrendingUp className="mt-0.5 h-6 w-6 shrink-0 text-outline" />
            <div>
              <div className="font-display text-base font-bold">
                Trade Supply Squeeze
              </div>
              <div className="text-xs font-bold text-slate-800">
                Adds +{PM_MODI_CONFIG.SUPPLY_SQUEEZE_INFLATION_DELTA.toFixed(2)}x
                Bazaar Inflation (max 2.50x) and airs a breaking-news chyron.
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              useModiLeverage('grid_hold');
              setActiveModal(null);
            }}
            className="flex w-full cursor-pointer items-start gap-3 rounded-2xl border-[3px] border-outline bg-rose-600 p-4 text-left text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-55"
          >
            <ZapOff className="mt-0.5 h-6 w-6 shrink-0" />
            <div>
              <div className="font-display text-base font-bold">
                Cross-Border Grid Hold
              </div>
              <div className="text-xs font-bold text-rose-100">
                Drains DESCO Grid Power by {Math.abs(PM_MODI_CONFIG.GRID_HOLD_POWER_DELTA)}%
                (shuts down CCTV if it hits 0%).
              </div>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
