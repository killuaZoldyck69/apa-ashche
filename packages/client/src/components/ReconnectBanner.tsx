import { Loader2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function ReconnectBanner() {
  const isReconnecting = useGameStore((s) => s.isReconnecting);
  const cancelReconnect = useGameStore((s) => s.cancelReconnect);

  if (!isReconnecting) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-3"
      style={{ top: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}
    >
      <div className="pointer-events-auto flex max-w-lg flex-wrap items-center justify-center gap-2.5 rounded-2xl border-[3px] border-outline bg-amber-300 px-3.5 py-2 text-outline shadow-[0_4px_0_0_#090d16]">
        <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
        <span className="font-display text-xs font-bold sm:text-sm">
          🔄 Connection lost — Reconnecting to Ward 10...
        </span>
        <button
          type="button"
          onClick={() => void cancelReconnect()}
          className="min-h-[44px] cursor-pointer rounded-xl border-[3px] border-outline bg-panic px-3 py-1.5 font-display text-xs font-bold text-white shadow-[0_3px_0_0_#090d16] active:translate-y-[1px]"
        >
          Return to Lobby
        </button>
      </div>
    </div>
  );
}
