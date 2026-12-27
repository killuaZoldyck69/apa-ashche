import { JOYSTICK_CONFIG, computeJoystickVector } from '@apa-ashche/shared';
import { type PointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { resetVirtualMoveInput, setVirtualMoveInput } from '../game/inputBridge';
import { useGameStore } from '../store/useGameStore';
import { useViewportFlags } from '../utils/touchDetect';

export function VirtualJoystick() {
  const { isTouch } = useViewportFlags();
  const phase = useGameStore((s) => s.phase);
  const activeModal = useGameStore((s) => s.activeModal);
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const isCctvOpen = useGameStore((s) => s.isCctvOpen);
  const curfewFrozenUntil = useGameStore((s) => s.curfewFrozenUntil);
  const [nowTs, setNowTs] = useState(() => Date.now());

  useEffect(() => {
    if (curfewFrozenUntil <= Date.now()) {
      return;
    }
    setNowTs(Date.now());
    const id = window.setInterval(() => setNowTs(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [curfewFrozenUntil]);

  const knobRef = useRef<HTMLDivElement | null>(null);
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  const isVisible =
    isTouch &&
    (phase === 'lobby' || phase === 'street') &&
    activeModal === null &&
    !isMapOpen &&
    !isCctvOpen &&
    curfewFrozenUntil <= nowTs;

  const resetStick = useCallback(() => {
    activePointerIdRef.current = null;
    resetVirtualMoveInput();
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  }, []);

  useEffect(() => {
    if (!isVisible) {
      resetStick();
    }
  }, [isVisible, resetStick]);

  useEffect(() => {
    const onBlurOrHide = () => {
      if (document.hidden) {
        resetStick();
      }
    };
    window.addEventListener('blur', resetStick);
    document.addEventListener('visibilitychange', onBlurOrHide);
    return () => {
      window.removeEventListener('blur', resetStick);
      document.removeEventListener('visibilitychange', onBlurOrHide);
      resetStick();
    };
  }, [resetStick]);

  const applyPointerPosition = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const deltaX = clientX - centerX;
    const deltaY = clientY - centerY;

    const dist = Math.hypot(deltaX, deltaY);
    const maxR = JOYSTICK_CONFIG.MAX_RADIUS;
    const clampScale = dist > maxR && dist > 0 ? maxR / dist : 1;
    const kx = deltaX * clampScale;
    const ky = deltaY * clampScale;

    if (knobRef.current) {
      knobRef.current.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
    }

    const { dx, dy } = computeJoystickVector(deltaX, deltaY);
    setVirtualMoveInput(dx, dy);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    applyPointerPosition(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    applyPointerPosition(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    resetStick();
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed bottom-0 left-0 z-20 select-none"
      style={{
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 14px)',
        paddingLeft: 'calc(env(safe-area-inset-left, 0px) + 14px)',
      }}
    >
      <div
        ref={padRef}
        role="application"
        aria-label="Movement joystick"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
        className="pointer-events-auto relative flex h-[116px] w-[116px] touch-none items-center justify-center rounded-full border-[3px] border-outline bg-slate-900/45 shadow-[0_4px_0_0_#090d16] backdrop-blur-[2px] select-none"
      >
        {/* Subtle inner direction guide ring */}
        <div className="pointer-events-none absolute h-[74px] w-[74px] rounded-full border-2 border-dashed border-amber-50/35" />
        {/* Chunky cartoon thumb knob */}
        <div
          ref={knobRef}
          className="pointer-events-none h-12 w-12 rounded-full border-[3px] border-outline bg-amber-50/95 shadow-[0_3px_0_0_#090d16]"
          style={{ transform: 'translate3d(0px, 0px, 0)', willChange: 'transform' }}
        />
      </div>
    </div>
  );
}
