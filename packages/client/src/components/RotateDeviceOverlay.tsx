import { useEffect, useState } from 'react';

function isNarrowPortrait(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.innerHeight > window.innerWidth && window.innerWidth < 768;
}

export function RotateDeviceOverlay() {
  const [showPortrait, setShowPortrait] = useState(isNarrowPortrait);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const update = () => {
      setShowPortrait(isNarrowPortrait());
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  if (!showPortrait || dismissed) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Rotate your phone sideways"
      className="pointer-events-auto fixed inset-0 z-[60] flex items-center justify-center bg-outline/90 p-6 text-outline backdrop-blur-sm select-none"
    >
      <div className="w-full max-w-xs rounded-3xl border-[4px] border-outline bg-amber-50 p-6 text-center shadow-[0_8px_0_0_#090d16]">
        <div className="mb-3 text-5xl" aria-hidden="true">
          📱
        </div>
        <h2 className="font-display text-xl font-bold leading-tight text-outline">
          Rotate your phone sideways to play Apa Ashche!
        </h2>
        <p className="font-bangla mt-2 text-sm font-bold text-slate-700">
          খেলতে আপনার ফোনটি আড়াআড়ি ঘোরান
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="mt-5 min-h-[44px] w-full cursor-pointer rounded-2xl border-[3px] border-outline bg-slate-200 px-4 py-2 font-display text-xs font-bold text-outline shadow-[0_3px_0_0_#090d16] active:translate-y-[1px]"
        >
          Play in portrait anyway
        </button>
      </div>
    </div>
  );
}
