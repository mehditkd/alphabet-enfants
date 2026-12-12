// Parent-area session (A30): once the gate is answered, the parent area stays open a few
// minutes so a parent moving between its screens is not asked again. Memory only: closing the
// app closes the parent area.

import { isGateStillOpen } from '../core/parentGate';

let openedAt: number | null = null;

export function openParentArea(now = Date.now()): void {
  openedAt = now;
}

export function closeParentArea(): void {
  openedAt = null;
}

export function isParentAreaOpen(now = Date.now()): boolean {
  return isGateStillOpen(openedAt, now);
}
