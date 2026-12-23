import type { Gesture } from '@/three/avatar/gestures';

/** Pre-rendered frame of a gesture, in the same framing as the live canvas. */
export function stillFor(gesture: Gesture) {
  return `/images/avatar/${gesture}.webp`;
}
