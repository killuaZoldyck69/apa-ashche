import {
  PLAYER_CONFIG,
  generateRoomCode,
  normalizeRoomCode,
} from '@apa-ashche/shared';
import { AlertTriangle, Dices, Loader2, Play, Radio } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useGameStore } from '../store/useGameStore';

export function LobbyEntry() {
  const status = useGameStore((s) => s.status);
  const errorMessage = useGameStore((s) => s.errorMessage);
  const connectToRoom = useGameStore((s) => s.connectToRoom);
  const clearError = useGameStore((s) => s.clearError);

  const [name, setName] = useState('');
  const [roomCode, setRoomCode] = useState('WARD10');

  const isConnecting = status === 'connecting';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void connectToRoom(name, roomCode);
  };

  const handleRandomCode = () => {
    clearError();
    setRoomCode(generateRoomCode());
  };

  return (
    <div className="relative flex h-screen w-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_25%_20%,_#1e3a5f_0%,_#0f172a_55%,_#090d16_100%)] p-4 select-none">
      <section className="w-full max-w-md rounded-3xl border-[3px] border-outline bg-amber-50 p-6 text-outline shadow-[0_6px_0_0_#090d16]">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border-[3px] border-outline bg-panic px-3 py-1 text-white shadow-[0_3px_0_0_#090d16]">
          <Radio className="h-3.5 w-3.5" />
          <span className="font-bangla text-sm font-bold leading-none">
            আপা আসছে!
          </span>
        </div>

        <h1 className="font-display text-4xl font-bold tracking-tight text-outline">
          Apa Ashche!
        </h1>
        <p className="mt-1 text-sm font-bold text-slate-700">
          Dhaka Ward 10 &bull; Courtyard Lobby
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border-[3px] border-outline bg-panic p-3 text-sm font-bold text-white shadow-[0_3px_0_0_#090d16]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
              className="min-h-[44px] w-full rounded-2xl border-[3px] border-outline bg-white px-4 py-2 font-display text-base font-bold text-outline placeholder:text-slate-400 focus:bg-yellow-50 focus:outline-none"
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
                className="min-h-[44px] flex-1 rounded-2xl border-[3px] border-outline bg-white px-4 py-2 font-mono text-lg font-bold tracking-widest uppercase text-outline placeholder:text-slate-400 focus:bg-yellow-50 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleRandomCode}
                disabled={isConnecting}
                aria-label="Generate random room code"
                title="Random 6-char code"
                className="min-h-[44px] min-w-[48px] cursor-pointer rounded-2xl border-[3px] border-outline bg-chada px-3 text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16] disabled:opacity-60"
              >
                <Dices className="mx-auto h-5 w-5" />
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isConnecting}
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-[3px] border-outline bg-civic px-5 py-3 font-display text-lg font-bold tracking-wide text-outline shadow-[0_4px_0_0_#090d16] transition-transform hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_0_#090d16] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isConnecting ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>CONNECTING...</span>
              </>
            ) : (
              <>
                <Play className="h-5 w-5 fill-current" />
                <span>CREATE / JOIN WARD</span>
              </>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
