export const RECONNECT_CONFIG = {
  GRACE_SECONDS: 45,
  STORAGE_KEY: 'apa_ashche_reconnect_v1',
} as const;

export const JOYSTICK_CONFIG = {
  MAX_RADIUS: 48,
  DEADZONE: 0.15,
  SEND_EPSILON: 0.05,
} as const;

export function computeJoystickVector(
  deltaX: number,
  deltaY: number,
  maxRadius: number = JOYSTICK_CONFIG.MAX_RADIUS,
  deadzone: number = JOYSTICK_CONFIG.DEADZONE,
): { dx: number; dy: number } {
  if (
    !Number.isFinite(deltaX) ||
    !Number.isFinite(deltaY) ||
    !Number.isFinite(maxRadius) ||
    !Number.isFinite(deadzone) ||
    maxRadius <= 0 ||
    deadzone < 0 ||
    deadzone >= 1
  ) {
    return { dx: 0, dy: 0 };
  }

  const dist = Math.hypot(deltaX, deltaY);
  if (dist === 0) {
    return { dx: 0, dy: 0 };
  }

  const rawMag = Math.min(1, dist / maxRadius);
  if (rawMag < deadzone) {
    return { dx: 0, dy: 0 };
  }

  const scaledMag = Math.min(
    1,
    Math.max(0, (rawMag - deadzone) / (1 - deadzone)),
  );
  const ux = deltaX / dist;
  const uy = deltaY / dist;

  return {
    dx: ux * scaledMag,
    dy: uy * scaledMag,
  };
}
