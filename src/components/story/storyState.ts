import type { Gesture } from '@/three/avatar/gestures';

export interface StoryChapterMeta {
  id: string;
  gesture: Exclude<Gesture, 'beckon'>;
  /** Short label for the chapter rail, e.g. "Hello". */
  label: string;
}

type Listener = (active: number) => void;

/**
 * Shared, mutable scroll state for the story. The stage writes it every frame;
 * the 3D character reads it inside its render loop, so nothing here triggers
 * React renders. Only changes of the active chapter are broadcast.
 */
export const storyState = {
  /** Continuous position along the track, 0 … chapters - 1. */
  position: 0,
  /** Index of the chapter the visitor is stopped at, or -1 while travelling. */
  active: 0,
  /** The visitor has paused at a stop for a while. */
  idle: false,
  /** Something beside him that he should look at: metres from his feet, x along the walk. */
  notice: null as { x: number; y: number; until: number } | null,
  /** +1 for left-to-right layouts, -1 for right-to-left. */
  direction: 1,
};

const listeners = new Set<Listener>();

export function setActiveChapter(index: number) {
  if (storyState.active === index) return;
  storyState.active = index;
  listeners.forEach((fn) => fn(index));
}

export function onActiveChapter(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
