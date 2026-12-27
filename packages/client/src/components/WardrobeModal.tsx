import { BEAN_COLORS, HAT_OPTIONS } from '@apa-ashche/shared';
import { Check, Lock, Sparkles, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { BeanAvatarSvg } from './BeanAvatarSvg';

export function WardrobeModal() {
  const phase = useGameStore((s) => s.phase);
  const mySessionId = useGameStore((s) => s.mySessionId);
  const myColor = useGameStore((s) => s.myColor);
  const myHat = useGameStore((s) => s.myHat);
  const roster = useGameStore((s) => s.roster);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const setCosmetics = useGameStore((s) => s.setCosmetics);

  if (phase !== 'lobby') {
    return null;
  }

  const takenColors = new Set(
    roster
      .filter((p) => p.sessionId !== mySessionId)
      .map((p) => p.color),
  );

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-3 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Lobby Wardrobe"
        className="cctv-scroll max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border-[4px] border-outline bg-amber-50 p-4 text-outline shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-[3px] border-outline bg-chada text-outline shadow-[0_3px_0_0_#090d16]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold leading-none">
                Wardrobe
              </h2>
              <p className="font-bangla text-xs font-bold text-slate-700">
                রঙ ও টুপি বেছে নিন (শুধুমাত্র কসমেটিক)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close wardrobe"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row">
          {/* Live Preview */}
          <div className="flex flex-col items-center justify-center rounded-2xl border-[3px] border-outline bg-slate-800 px-6 py-4 text-white sm:w-44 sm:shrink-0">
            <BeanAvatarSvg color={myColor} hat={myHat} size={108} />
            <span className="mt-2 rounded-lg border-2 border-outline bg-amber-200 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-outline">
              {HAT_OPTIONS.find((h) => h.id === myHat)?.label ?? 'None'}
            </span>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-3">
            {/* Colors */}
            <div>
              <div className="mb-1.5 text-[11px] font-extrabold tracking-wide uppercase text-outline">
                Bean Color
              </div>
              <div className="grid grid-cols-5 gap-2">
                {BEAN_COLORS.map((hex) => {
                  const isMine = myColor === hex;
                  const isTaken = takenColors.has(hex);
                  return (
                    <button
                      key={hex}
                      type="button"
                      disabled={isTaken}
                      onClick={() => setCosmetics({ color: hex })}
                      aria-label={`Select color ${hex}`}
                      className={`flex min-h-[44px] items-center justify-center rounded-xl border-[3px] border-outline shadow-[0_3px_0_0_#090d16] transition-transform ${
                        isTaken
                          ? 'cursor-not-allowed opacity-40'
                          : 'cursor-pointer active:translate-y-[1px]'
                      } ${isMine ? 'ring-2 ring-blue-500 ring-offset-1' : ''}`}
                      style={{ backgroundColor: hex }}
                    >
                      {isMine && (
                        <Check
                          className={`h-5 w-5 stroke-[3] ${
                            hex === '#f8fafc' || hex === '#eab308'
                              ? 'text-outline'
                              : 'text-white'
                          }`}
                        />
                      )}
                      {isTaken && !isMine && (
                        <Lock
                          className={`h-4 w-4 ${
                            hex === '#f8fafc' || hex === '#eab308'
                              ? 'text-outline'
                              : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hats */}
            <div>
              <div className="mb-1.5 text-[11px] font-extrabold tracking-wide uppercase text-outline">
                Hats &amp; Accessories
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {HAT_OPTIONS.map((opt) => {
                  const isSelected = myHat === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCosmetics({ hat: opt.id })}
                      className={`flex min-h-[44px] cursor-pointer flex-col items-start justify-center rounded-xl border-[3px] border-outline px-2.5 py-1.5 text-left shadow-[0_3px_0_0_#090d16] transition-colors active:translate-y-[1px] ${
                        isSelected
                          ? 'bg-sky-300 text-outline'
                          : 'bg-white text-outline hover:bg-amber-100'
                      }`}
                    >
                      <span className="font-display text-xs font-bold leading-tight">
                        {opt.label}
                      </span>
                      <span className="font-bangla text-[10px] font-semibold text-slate-700">
                        {opt.banglaLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
