import {
  PLAYER_CONFIG,
  generateRoomCode,
  normalizeRoomCode,
} from '@apa-ashche/shared';
import {
  AlertTriangle,
  Check,
  Dices,
  Link2,
  Loader2,
  Play,
  Radio,
} from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import {
  enterFullscreen,
  isCurrentlyFullscreen,
  isFullscreenSupported,
  isStandalonePwa,
  isTouchDevice,
} from '../utils/fullscreen';
import {
  buildInviteUrl,
  getHttpHealthUrl,
  parseRoomCodeFromSearch,
} from '../utils/serverUrl';

type ServerHealthStatus = 'waking' | 'ready' | 'offline';

export function LobbyEntry() {
  const status = useGameStore((s) => s.status);
  const errorMessage = useGameStore((s) => s.errorMessage);
  const toastMessage = useGameStore((s) => s.toastMessage);
  const toastTone = useGameStore((s) => s.toastTone);
  const connectToRoom = useGameStore((s) => s.connectToRoom);
  const clearError = useGameStore((s) => s.clearError);

  const [invitedCode] = useState(() => parseRoomCodeFromSearch(window.location.search));
  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState(() => invitedCode || 'WARD10');
  const [serverHealth, setServerHealth] = useState<ServerHealthStatus>('waking');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const checkServerHealth = useCallback(async () => {
    setServerHealth('waking');
    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 45_000);
      const res = await fetch(getHttpHealthUrl(), {
        cache: 'no-store',
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);
      setServerHealth(res.ok ? 'ready' : 'offline');
    } catch {
      setServerHealth('offline');
    }
  }, []);

  useEffect(() => {
    void checkServerHealth();
  }, [checkServerHealth]);

  const isConnecting = status === 'connecting';
  const showIosHomeScreenTip =
    isTouchDevice() && !isFullscreenSupported() && !isStandalonePwa();

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (
      isTouchDevice() &&
      isFullscreenSupported() &&
      !isStandalonePwa() &&
      !isCurrentlyFullscreen()
    ) {
      void enterFullscreen({ lockLandscape: true });
    }
    void connectToRoom(name, roomCode);
  };

  const handleRandomCode = () => {
    clearError();
    setRoomCode(generateRoomCode());
  };

  const handleCopyInvite = async () => {
    const normalized = normalizeRoomCode(roomCode);
    if (!normalized) return;
    try {
      await navigator.clipboard.writeText(
        buildInviteUrl(window.location.origin, normalized),
      );
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      // Clipboard API may be unavailable on insecure origins.
    }
  };

  return (
    <div className="relative flex h-dvh w-dvw items-center justify-center overflow-y-auto bg-[radial-gradient(circle_at_25%_20%,#1e3a5f_0%,#0f172a_55%,#090d16_100%)] p-4 select-none">
      <section className="my-auto w-full max-w-md rounded-3xl border-[3px] border-outline bg-amber-50 p-5 text-outline shadow-[0_6px_0_0_#090d16] sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 rounded-full border-[3px] border-outline bg-panic px-3 py-1 text-white shadow-[0_3px_0_0_#090d16]">
            <Radio className="h-3.5 w-3.5" />
            <span className="font-bangla text-sm font-bold leading-none">
              আপা আসছে!
            </span>
          </div>

          {invitedCode && (
            <div className="inline-flex items-center gap-1.5 rounded-full border-[3px] border-outline bg-yellow-300 px-3 py-1 font-mono text-[11px] font-bold text-outline shadow-[0_3px_0_0_#090d16]">
              <span>Invited to Room {invitedCode}</span>
            </div>
          )}
        </div>

        <h1 className="font-display text-4xl font-bold tracking-tight text-outline">
          Apa Ashche!
        </h1>
        <p className="mt-1 text-sm font-bold text-slate-700">
          Dhaka Ward 10 &bull; Courtyard Lobby
        </p>

        {/* Server Pre-Warm Status Pill */}
        <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border-2 border-outline bg-white px-3 py-2 text-xs font-bold">
          {serverHealth === 'ready' ? (
            <span className="inline-flex items-center gap-2 text-emerald-800">
              <span className="h-2.5 w-2.5 rounded-full bg-civic ring-2 ring-outline" />
              Ward 10 Server Ready
            </span>
          ) : serverHealth === 'waking' ? (
            <span className="inline-flex items-center gap-2 text-amber-800">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-amber-400 ring-2 ring-outline" />
              Waking up Ward 10 server... (first load may take ~40s)
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 text-red-700">
              <span className="h-2.5 w-2.5 rounded-full bg-panic ring-2 ring-outline" />
              Server Offline — check connection
            </span>
          )}

          {serverHealth === 'offline' && (
            <button
              type="button"
              onClick={() => void checkServerHealth()}
              className="shrink-0 cursor-pointer underline hover:text-outline"
            >
              Retry
            </button>
          )}
        </div>

        {toastMessage && !errorMessage && (
          <div
            role="status"
            className={`mt-4 rounded-2xl border-[3px] border-outline p-3 text-center text-xs font-bold shadow-[0_3px_0_0_#090d16] ${
              toastTone === 'warning'
                ? 'bg-yellow-300 text-outline'
                : toastTone === 'danger'
                  ? 'bg-panic text-white'
                  : toastTone === 'success'
                    ? 'bg-civic text-outline'
                    : 'bg-sky-200 text-outline'
            }`}
          >
            {toastMessage}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border-[3px] border-outline bg-panic p-3 text-sm font-bold text-white shadow-[0_3px_0_0_#090d16]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="nickname-input"
              className="mb-1.5 block text-xs font-extrabold tracking-wide uppercase text-outline"
            >
              Nickname
            </label>
            <input
              id="nickname-input"
              type="text"
              value={name}
              onChange={(e) => {
                clearError();
                setName(e.target.value.slice(0, PLAYER_CONFIG.MAX_NAME_LENGTH));
              }}
              placeholder="e.g. Rahim"
              maxLength={PLAYER_CONFIG.MAX_NAME_LENGTH}
              autoComplete="off"
              className="min-h-11 w-full rounded-2xl border-[3px] border-outline bg-white px-4 py-2 font-display text-base font-bold text-outline placeholder:text-slate-400 focus:bg-yellow-50 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="room-code-input"
              className="mb-1.5 block text-xs font-extrabold tracking-wide uppercase text-outline"
            >
              Room Code (6 chars)
            </label>
            <div className="flex gap-2">
              <input
                id="room-code-input"
                type="text"
                value={roomCode}
                onChange={(e) => {
                  clearError();
                  setRoomCode(normalizeRoomCode(e.target.value));
                }}
                placeholder="WARD10"
                maxLength={6}
                autoComplete="off"
                className="min-h-11 min-w-0 flex-1 rounded-2xl border-[3px] border-outline bg-white px-4 py-2 font-mono text-lg font-bold tracking-widest uppercase text-outline placeholder:text-slate-400 focus:bg-yellow-50 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleRandomCode}
                disabled={isConnecting}
                aria-label="Generate random room code"
                title="Random 6-char code"
                className="min-h-11 min-w-11.5 cursor-pointer rounded-2xl border-[3px] border-outline bg-chada px-3 text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:opacity-60"
              >
                <Dices className="mx-auto h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => void handleCopyInvite()}
                disabled={isConnecting || !roomCode}
                aria-label="Copy invite link"
                title={copiedInvite ? 'Copied Invite Link!' : 'Copy shareable invite link'}
                className="min-h-11 min-w-11.5 cursor-pointer rounded-2xl border-[3px] border-outline bg-sky-300 px-3 text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:opacity-60"
              >
                {copiedInvite ? (
                  <Check className="mx-auto h-5 w-5" />
                ) : (
                  <Link2 className="mx-auto h-5 w-5" />
                )}
              </button>
            </div>
            {copiedInvite && (
              <p className="mt-1.5 font-mono text-[11px] font-bold text-emerald-700">
                Copied Invite Link!
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isConnecting}
            className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-[3px] border-outline bg-civic px-5 py-3 font-display text-lg font-bold tracking-wide text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-0.5 active:shadow-[0_2px_0_0_#090d16] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isConnecting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Connecting to Ward 10...</span>
              </>
            ) : (
              <>
                <Play className="h-5 w-5 fill-current" />
                <span>CREATE / JOIN WARD</span>
              </>
            )}
          </button>
        </form>

        {showIosHomeScreenTip && (
          <p className="mt-3 rounded-xl border-2 border-outline/20 bg-white/80 px-3 py-2 text-center text-[11px] font-bold leading-snug text-slate-700">
            iPhone Safari tip: tap <span className="text-outline">Share &rarr; Add to Home Screen</span> to hide top &amp; bottom browser bars.
          </p>
        )}
      </section>
    </div>
  );
}
