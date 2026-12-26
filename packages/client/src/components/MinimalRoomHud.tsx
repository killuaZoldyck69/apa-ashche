import { ROOM_CONSTANTS } from '@apa-ashche/shared';
import { Check, Copy, LogOut, Users } from 'lucide-react';
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';

export function MinimalRoomHud() {
  const roomCode = useGameStore((s) => s.roomCode);
  const playerCount = useGameStore((s) => s.playerCount);
  const leaveRoom = useGameStore((s) => s.leaveRoom);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be unavailable on insecure origins.
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 p-4 select-none">
      {/* Top-Left: Room code + player counter */}
      <div className="pointer-events-auto absolute top-4 left-4 flex flex-wrap items-center gap-2.5">
        <div className="flex min-h-[44px] items-center gap-2 rounded-2xl border-[3px] border-outline bg-amber-50 px-3.5 py-1.5 text-outline shadow-[0_4px_0_0_#090d16]">
          <span className="font-mono text-sm font-bold tracking-wider">
            ROOM: {roomCode}
          </span>
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="Copy room code"
            title="Copy room code"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border-2 border-outline bg-chada text-outline transition-transform active:translate-y-[1px]"
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="flex min-h-[44px] items-center gap-2 rounded-2xl border-[3px] border-outline bg-civic px-3.5 py-1.5 text-outline shadow-[0_4px_0_0_#090d16]">
          <Users className="h-4 w-4" />
          <span className="font-mono text-sm font-bold">
            Players: {playerCount}/{ROOM_CONSTANTS.MAX_PLAYERS}
          </span>
        </div>
      </div>

      {/* Top-Right: Leave button */}
      <div className="pointer-events-auto absolute top-4 right-4">
        <button
          type="button"
          onClick={() => void leaveRoom()}
          className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-2xl border-[3px] border-outline bg-panic px-4 py-2 font-display text-sm font-bold tracking-wide text-white shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16]"
        >
          <LogOut className="h-4 w-4" />
          <span>LEAVE</span>
        </button>
      </div>

      {/* Bottom-Left: Subtle movement hint */}
      <div className="pointer-events-none absolute bottom-4 left-4">
        <div className="rounded-xl border-[3px] border-outline bg-amber-50/90 px-3 py-1.5 text-xs font-bold text-outline shadow-[0_3px_0_0_#090d16]">
          WASD / Arrows to move
        </div>
      </div>
    </div>
  );
}
