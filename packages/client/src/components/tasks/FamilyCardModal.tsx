import { X } from 'lucide-react';
import { type PointerEvent, useRef, useState } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { playTaskError, playTaskSuccess } from '../../utils/soundboard';

type SwipeStatus = 'ready' | 'too_fast' | 'too_slow' | 'approved';

const DEFAULT_TRACK_MAX_PX = 280;

export function FamilyCardModal() {
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const completeTask = useGameStore((s) => s.completeTask);

  const [cardX, setCardX] = useState(0);
  const [status, setStatus] = useState<SwipeStatus>('ready');
  const [isDragging, setIsDragging] = useState(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const maxTrackRef = useRef(DEFAULT_TRACK_MAX_PX);
  const dragStartClientX = useRef(0);
  const dragStartTime = useRef(0);
  const completedRef = useRef(false);

  const getTrackMaxPx = () => {
    const trackWidth = trackRef.current?.clientWidth ?? 0;
    const cardWidth = cardRef.current?.offsetWidth ?? 144;
    if (trackWidth <= 0) {
      return DEFAULT_TRACK_MAX_PX;
    }
    return Math.max(120, trackWidth - cardWidth - 16);
  };

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (completedRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    maxTrackRef.current = getTrackMaxPx();
    setIsDragging(true);
    setStatus('ready');
    dragStartClientX.current = e.clientX - cardX;
    dragStartTime.current = performance.now();
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!isDragging || completedRef.current) return;
    const raw = e.clientX - dragStartClientX.current;
    const clamped = Math.max(0, Math.min(maxTrackRef.current, raw));
    setCardX(clamped);
  };

  const finishSwipe = () => {
    if (!isDragging || completedRef.current) return;
    setIsDragging(false);

    if (cardX < maxTrackRef.current - 20) {
      setStatus('ready');
      setCardX(0);
      return;
    }

    const duration = performance.now() - dragStartTime.current;
    if (duration < 300) {
      playTaskError();
      setStatus('too_fast');
      setCardX(0);
    } else if (duration > 1200) {
      playTaskError();
      setStatus('too_slow');
      setCardX(0);
    } else {
      playTaskSuccess();
      completedRef.current = true;
      setStatus('approved');
      completeTask('swipe_family_card');
      window.setTimeout(() => {
        setActiveModal(null);
      }, 600);
    }
  };

  const ledColor =
    status === 'approved'
      ? 'bg-civic'
      : status === 'too_fast' || status === 'too_slow'
        ? 'bg-panic'
        : 'bg-amber-400';

  const statusText =
    status === 'approved'
      ? 'APPROVED! ✓'
      : status === 'too_fast'
        ? 'TOO FAST! TRY AGAIN'
        : status === 'too_slow'
          ? 'TOO SLOW! TRY AGAIN'
          : 'SWIPE CARD  →';

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-outline/65 p-4 backdrop-blur-[2px]"
      onClick={() => setActiveModal(null)}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Swipe Family Card"
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border-[4px] border-outline bg-slate-700 p-4 text-white shadow-[0_8px_0_0_#090d16] sm:p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold leading-none">
              TCB Family Card Reader
            </h2>
            <p className="font-bangla text-sm font-bold text-amber-200">
              ফ্যামিলি কার্ড সোয়াইপ করুন (0.3s–1.2s)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label="Close"
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-2xl border-[3px] border-outline bg-panic text-white shadow-[0_4px_0_0_#090d16] active:translate-y-[2px]"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {/* Reader Slot & LED Display */}
        <div className="rounded-2xl border-[3px] border-outline bg-slate-900 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex-1 rounded-xl border-2 border-slate-600 bg-emerald-950 px-3 py-2 font-mono text-sm font-bold text-emerald-300">
              {statusText}
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`h-5 w-5 rounded-full border-2 border-outline ${ledColor}`}
              />
            </div>
          </div>

          {/* Drag Track */}
          <div
            ref={trackRef}
            className="relative h-28 overflow-hidden rounded-xl border-[3px] border-outline bg-slate-800 p-2"
          >
            {/* Guide rail */}
            <div className="pointer-events-none absolute top-1/2 right-4 left-4 h-3 -translate-y-1/2 rounded-full bg-outline/80" />

            {/* Draggable Green TCB Card */}
            <button
              ref={cardRef}
              type="button"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishSwipe}
              onPointerCancel={finishSwipe}
              style={{ transform: `translateX(${cardX}px)` }}
              className={`relative z-10 flex h-20 w-36 touch-none flex-col justify-between rounded-xl border-[3px] border-outline bg-civic p-2.5 text-left text-outline shadow-[0_4px_0_0_#090d16] ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase">
                  TCB SMART
                </span>
                <span className="h-3.5 w-5 rounded-sm border border-outline bg-yellow-300" />
              </div>
              <div className="font-bangla text-xs font-bold leading-none">
                ফ্যামিলি কার্ড
              </div>
              <div className="font-mono text-[9px] font-bold opacity-80">
                WARD 10 &bull; DHAKA
              </div>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
