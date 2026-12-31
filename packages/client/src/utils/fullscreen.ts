interface FullscreenDocument extends Document {
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface FullscreenElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return (
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
    navigator.maxTouchPoints > 0
  );
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const nav = navigator as NavigatorWithStandalone;
  return (
    Boolean(window.matchMedia?.('(display-mode: fullscreen)').matches) ||
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches) ||
    nav.standalone === true
  );
}

export function isFullscreenSupported(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const doc = document as FullscreenDocument;
  const el = document.documentElement as FullscreenElement;
  const enabled = Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
  const hasMethod =
    typeof el.requestFullscreen === 'function' ||
    typeof el.webkitRequestFullscreen === 'function';
  return enabled && hasMethod;
}

export function isCurrentlyFullscreen(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const doc = document as FullscreenDocument;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function enterFullscreen(
  options: { lockLandscape?: boolean } = {},
): Promise<boolean> {
  if (typeof document === 'undefined' || !isFullscreenSupported()) {
    return false;
  }
  if (isCurrentlyFullscreen()) {
    return true;
  }

  const el = document.documentElement as FullscreenElement;
  let entered = false;

  if (typeof el.requestFullscreen === 'function') {
    try {
      await el.requestFullscreen({ navigationUI: 'hide' });
      entered = true;
    } catch {
      try {
        await el.requestFullscreen();
        entered = true;
      } catch {
        entered = false;
      }
    }
  } else if (typeof el.webkitRequestFullscreen === 'function') {
    try {
      await el.webkitRequestFullscreen();
      entered = true;
    } catch {
      entered = false;
    }
  }

  if (entered && options.lockLandscape && typeof screen !== 'undefined') {
    const orientation = screen.orientation as
      | (Partial<Pick<ScreenOrientation, 'lock' | 'unlock'>>)
      | undefined;
    try {
      await orientation?.lock?.('landscape');
    } catch {
      // Orientation lock is optional and unsupported on several mobile browsers.
    }
  }

  return entered;
}

export async function exitFullscreen(): Promise<void> {
  if (typeof document === 'undefined' || !isCurrentlyFullscreen()) {
    return;
  }
  const doc = document as FullscreenDocument;

  try {
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore browser rejection when exiting fullscreen outside active state.
  }

  if (typeof screen !== 'undefined') {
    const orientation = screen.orientation as
      | (Partial<Pick<ScreenOrientation, 'lock' | 'unlock'>>)
      | undefined;
    try {
      orientation?.unlock?.();
    } catch {
      // Ignore unsupported orientation unlock.
    }
  }
}

export async function toggleFullscreen(
  options: { lockLandscape?: boolean } = {},
): Promise<boolean> {
  if (isCurrentlyFullscreen()) {
    await exitFullscreen();
    return false;
  }
  return enterFullscreen(options);
}

export function subscribeFullscreenChange(
  listener: (isFullscreen: boolean) => void,
): () => void {
  if (typeof document === 'undefined') {
    return () => {};
  }
  const handleChange = () => {
    listener(isCurrentlyFullscreen());
  };
  document.addEventListener('fullscreenchange', handleChange);
  document.addEventListener('webkitfullscreenchange', handleChange);
  return () => {
    document.removeEventListener('fullscreenchange', handleChange);
    document.removeEventListener('webkitfullscreenchange', handleChange);
  };
}
