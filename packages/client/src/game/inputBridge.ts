export interface VirtualMoveInput {
  dx: number;
  dy: number;
  active: boolean;
}

const virtualMoveState: VirtualMoveInput = {
  dx: 0,
  dy: 0,
  active: false,
};

export function setVirtualMoveInput(dx: number, dy: number): void {
  const safeDx = Number.isFinite(dx) ? dx : 0;
  const safeDy = Number.isFinite(dy) ? dy : 0;
  virtualMoveState.dx = safeDx;
  virtualMoveState.dy = safeDy;
  virtualMoveState.active = safeDx !== 0 || safeDy !== 0;
}

export function resetVirtualMoveInput(): void {
  virtualMoveState.dx = 0;
  virtualMoveState.dy = 0;
  virtualMoveState.active = false;
}

export function getVirtualMoveInput(): Readonly<VirtualMoveInput> {
  return virtualMoveState;
}
