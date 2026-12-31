import { HASINA_CONFIG } from '@apa-ashche/shared';
import { Radio, UserX, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function HasinaGaslightModal() {
  const phase = useGameStore((s) => s.phase);
  const myRole = useGameStore((s) => s.myRole);
  const secondaryReadyAtMs = useGameStore((s) => s.secondaryReadyAtMs);
  const secondaryUsesLeft = useGameStore((s) => s.secondaryUsesLeft);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const useHasinaGaslight = useGameStore((s) => s.useHasinaGaslight);

  if (phase !== 'street' || myRole !== 'sheikh_hasina') {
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
        aria-label="Gaslight Directive"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border-[4px] border-outline bg-red-50 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold leading-none text-red-900">
              Gaslight Directive
            </h2>
            <p className="font-bangla text-xs font-bold text-red-700">
              {secondaryUsesLeft <= 0
                ? 'কোনো ব্যবহার বাকি নেই (0/' + HASINA_CONFIG.GASLIGHT_MAX_USES + ')'
                : waitSec > 0
                  ? `কুলডাউন: ${waitSec}s • বাকি: ${secondaryUsesLeft}/${HASINA_CONFIG.GASLIGHT_MAX_USES}`
                  : `বাকি: ${secondaryUsesLeft}/${HASINA_CONFIG.GASLIGHT_MAX_USES} • একটি অপশন বেছে নিন`}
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
              useHasinaGaslight('broadcast');
              setActiveModal(null);
            }}
            className="flex w-full cursor-pointer items-start gap-3 rounded-2xl border-[3px] border-outline bg-amber-300 p-4 text-left shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-55"
          >
            <Radio className="mt-0.5 h-6 w-6 shrink-0 text-outline" />
            <div>
              <div className="font-display text-base font-bold">
                TV Unnoyon Broadcast
              </div>
              <div className="font-bangla text-xs font-bold text-slate-800">
                লাইভ ভাষণ • +{HASINA_CONFIG.BROADCAST_PANIC_DELTA}% Return Panic,
                scrambles CCTV for 10s, injects 2 AI deepfake tapes &amp; global
                chyron.
              </div>
            </div>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              useHasinaGaslight('frame_job');
              setActiveModal(null);
            }}
            className="flex w-full cursor-pointer items-start gap-3 rounded-2xl border-[3px] border-outline bg-panic p-4 text-left text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px] disabled:cursor-not-allowed disabled:opacity-55"
          >
            <UserX className="mt-0.5 h-6 w-6 shrink-0" />
            <div>
              <div className="font-display text-base font-bold">
                False Case / Frame Job
              </div>
              <div className="font-bangla text-xs font-bold text-red-100">
                মিথ্যা মামলা • Plants 18s Curfew Heat on nearest non-Impostor
                within {HASINA_CONFIG.FRAME_JOB_RADIUS_PX}px (delayed warning
                toast after 5s).
              </div>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
