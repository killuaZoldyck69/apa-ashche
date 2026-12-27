import { useEffect, useState } from 'react';

export function isTouchControlEnabled(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get('touch') === '1') {
    return true;
  }
  const coarse =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const maxTouchPoints =
    typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;
  return coarse || maxTouchPoints > 0;
}

export function isCompactViewport(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.innerHeight <= 520 || window.innerWidth <= 900;
}

export interface ViewportFlags {
  isTouch: boolean;
  isCompact: boolean;
}

export function useViewportFlags(): ViewportFlags {
  const [flags, setFlags] = useState<ViewportFlags>(() => ({
    isTouch: isTouchControlEnabled(),
    isCompact: isCompactViewport(),
  }));

  useEffect(() => {
    const update = () => {
      const nextTouch = isTouchControlEnabled();
      const nextCompact = isCompactViewport();
      setFlags((prev) =>
        prev.isTouch === nextTouch && prev.isCompact === nextCompact
          ? prev
          : { isTouch: nextTouch, isCompact: nextCompact },
      );
    };

    const mq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;

    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    mq?.addEventListener?.('change', update);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      mq?.removeEventListener?.('change', update);
    };
  }, []);

  return flags;
}
