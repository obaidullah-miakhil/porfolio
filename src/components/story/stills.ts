import type { Gesture } from '@/three/avatar/gestures';

/**
 * Seconds into each gesture at which its still is taken. The live character
 * starts from the same moment, so swapping one for the other doesn't show.
 */
export const STILL_SECONDS: Record<Exclude<Gesture, 'beckon'>, number> = {
  greet: 1.25,
  remember: 2,
  proud: 5,
  point: 2,
  present: 2.4,
  explain: 1.2,
  laptop: 4.9,
  farewell: 2,
};

/** Pre-rendered frame of a gesture, in the same framing as the live canvas. */
export function stillFor(gesture: keyof typeof STILL_SECONDS) {
  return `/images/avatar/${gesture}.webp`;
}
