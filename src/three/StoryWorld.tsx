'use client';

import React, { useEffect, useRef } from 'react';
import { storyState, type StoryChapterMeta } from '@/components/story/storyState';
import { insistsOn3D } from '@/lib/device';
import { STOPS } from './world/stops';
import { WorldStage } from './world/WorldStage';

/** Most pixels to draw per frame; steps down when frames take too long. */
const PIXEL_BUDGETS = [2_600_000, 1_700_000, 1_100_000, 700_000];
const MAX_PIXEL_RATIO = 2;
const SLOW_FRAME = 1 / 38;
/** This many frames in a row slower than 8 a second, and the line drawings come back. */
const CRAWL_FRAME = 1 / 8;
const CRAWL_LIMIT = 12;

/**
 * Mounts the 3D scenery behind him. Like him, it reads the shared scroll state
 * every frame; unlike him, it only draws when something changed.
 */
export default function StoryWorld({
  chapters,
  onReady,
}: {
  chapters: StoryChapterMeta[];
  onReady: (ready: boolean) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const sticky = canvas?.closest<HTMLElement>('.story-sticky');
    const him = sticky?.querySelector('.story-character');
    if (!canvas || !sticky || !him) return;

    let disposed = false;
    let frame = 0;
    let running = false;
    let visible = true;
    let lost = false;
    let last = 0;
    let budget = window.matchMedia('(pointer: coarse)').matches ? 1 : 0;
    let slow = 0;
    let measured = 0;
    let crawling = 0;
    const insist = insistsOn3D();
    let drew = false;

    const stage = new WorldStage(
      canvas,
      chapters.map((c) => STOPS[c.id as keyof typeof STOPS]),
      storyState.direction === -1 ? -1 : 1,
      true,
      (x, y, seconds) => {
        storyState.notice = { x, y, until: performance.now() + seconds * 1000 };
      }
    );

    const resize = () => {
      const box = canvas.getBoundingClientRect();
      if (box.width === 0) return;
      const feet = him.getBoundingClientRect();
      const fits = Math.sqrt(PIXEL_BUDGETS[budget] / (box.width * box.height));
      const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO, fits);
      stage.resize(box.width, box.height, feet.left + feet.width / 2 - box.left, ratio);
    };

    /** Trade sharpness, then shadows, for smoothness. Only counts frames drawn back to back. */
    const watchSpeed = (dt: number) => {
      crawling = dt > CRAWL_FRAME ? crawling + 1 : 0;
      if (crawling >= CRAWL_LIMIT && !insist) {
        lost = true;
        setRunning();
        onReady(false);
        return;
      }
      if (dt > 0.25) return;
      measured += 1;
      if (dt > SLOW_FRAME) slow += 1;
      if (measured < 45) return;
      if (slow > 22) {
        if (budget < PIXEL_BUDGETS.length - 1) {
          budget += 1;
          resize();
        } else {
          stage.simplify();
        }
      }
      measured = 0;
      slow = 0;
    };

    const tick = (now: number) => {
      if (disposed || !running) return;
      frame = requestAnimationFrame(tick);
      const dt = (now - last) / 1000;
      if (dt < 1 / 75) return;
      last = now;
      if (drew) watchSpeed(dt);
      drew = stage.update(Math.min(dt, 0.1), storyState.position);
      if (drew) stage.render();
    };

    const setRunning = () => {
      const next = visible && !lost && !document.hidden;
      if (next === running) return;
      running = next;
      cancelAnimationFrame(frame);
      if (running) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    /** The prop under the pointer, unless the page has something in front of it. */
    const propAt = (e: PointerEvent | MouseEvent) => {
      const target = e.target as Element | null;
      if (!target || !sticky.contains(target) || target.closest('a, button, .chapter-card, .story-character-hit')) return null;
      const box = canvas.getBoundingClientRect();
      return stage.pick(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      stage.point({ x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1 });
      sticky.toggleAttribute('data-over-prop', propAt(e) !== null);
    };
    const onLeave = () => stage.point(null);
    const onClick = (e: MouseEvent) => {
      const prop = propAt(e);
      if (prop) stage.touch(prop);
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      setRunning();
      onReady(false);
    };
    const onRestored = () => {
      lost = false;
      stage.redraw();
      setRunning();
      onReady(true);
    };

    resize();
    const sized = new ResizeObserver(resize);
    sized.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      setRunning();
    });
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    sticky.addEventListener('click', onClick);
    document.addEventListener('visibilitychange', setRunning);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    // Shaders first, off the main thread where the browser can, so nothing stutters
    stage.update(0, storyState.position);
    stage
      .compile()
      .then(() => {
        if (disposed) return;
        seen.observe(canvas);
        setRunning();
        onReady(true);
      })
      .catch(() => onReady(false));

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      sized.disconnect();
      seen.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      sticky.removeEventListener('click', onClick);
      sticky.removeAttribute('data-over-prop');
      document.removeEventListener('visibilitychange', setRunning);
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      stage.dispose();
      storyState.notice = null;
      onReady(false);
    };
  }, [chapters, onReady]);

  return (
    <div className="story-world" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
