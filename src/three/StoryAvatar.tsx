'use client';

import React, { useEffect, useRef } from 'react';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { STILL_SECONDS } from '@/components/story/stills';
import { storyState, type StoryChapterMeta } from '@/components/story/storyState';
import { isModestDevice } from '@/lib/device';
import { AvatarStage } from './avatar/stage';
import { AvatarRig } from './avatar/rig';

/** Most pixels to draw per frame; steps down when frames take too long. */
const PIXEL_BUDGETS = [1_700_000, 1_100_000, 700_000, 420_000];
const MAX_PIXEL_RATIO = 2.5;
/** While the visitor lingers, he invites them on for a moment every so often. */
const BECKON_EVERY = 13;
const BECKON_FOR = 2.7;
const SLOW_FRAME = 1 / 38;
/** Breathing looks the same at half the frames, for half the battery. */
const REST_FRAME = 1 / 32;

/**
 * Mounts the 3D character. It reads the shared scroll state every frame, so
 * React never re-renders while he walks.
 */
export default function StoryAvatar({
  modelUrl,
  gestures,
  onReady,
  onFail,
}: {
  modelUrl: string;
  gestures: StoryChapterMeta['gesture'][];
  onReady: () => void;
  onFail: () => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<AvatarStage | null>(null);
  const callbacks = useRef({ onReady, onFail });
  callbacks.current = { onReady, onFail };

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let disposed = false;
    let frame = 0;
    let stage: AvatarStage | null = null;
    let visible = true;
    let running = false;
    let last = 0;
    let lastPosition = storyState.position;
    let pointer: { x: number; y: number } | null = null;
    let box = wrap.getBoundingClientRect();

    const modest = isModestDevice();
    let budget = modest ? 2 : 0;
    let cardBelow = false;
    let idleTime = 0;
    let resting = false;
    let pointerMoved = 0;
    let slow = 0;
    let measured = 0;

    const resize = () => {
      box = wrap.getBoundingClientRect();
      if (!stage || box.width === 0) return;
      // He stands mid-screen when the card is below him, to one side when it's beside him
      cardBelow = Math.abs(box.left + box.width / 2 - window.innerWidth / 2) < window.innerWidth * 0.1;
      const fits = Math.sqrt(PIXEL_BUDGETS[budget] / (box.width * box.height));
      stage.resize(box.width, box.height, Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO, fits));
    };

    /** Trade sharpness for smoothness when the device can't keep up. */
    const watchSpeed = (dt: number) => {
      if (dt > 0.25) return;
      measured += 1;
      if (dt > SLOW_FRAME) slow += 1;
      if (measured < 45) return;
      if (slow > 22) {
        if (budget < PIXEL_BUDGETS.length - 1) {
          budget += 1;
          resize();
        } else {
          stage?.simplify();
        }
      }
      measured = 0;
      slow = 0;
    };

    const tick = (now: number) => {
      if (!stage || disposed || !running) return;
      frame = requestAnimationFrame(tick);
      const dt = (now - last) / 1000;
      // No need for more than 60 frames a second on fast displays
      if (dt < (resting ? REST_FRAME : 1 / 75)) return;
      last = now;
      if (!resting) watchSpeed(dt);

      const { position, idle } = storyState;
      const travelPx = (position - lastPosition) * window.innerWidth;
      lastPosition = position;
      const stop = Math.min(gestures.length - 1, Math.max(0, Math.round(position)));
      const gesture = gestures[stop];
      idleTime = idle ? idleTime + dt : 0;
      const beckon =
        idle && gesture !== 'laptop' && stop > 0 && stop < gestures.length - 1 && idleTime % BECKON_EVERY < BECKON_FOR;
      const notice = storyState.notice && storyState.notice.until > now ? storyState.notice : null;
      resting = idle && !beckon && !notice && now - pointerMoved > 2500;
      stage.setDaylight(position / (gestures.length - 1));
      stage.update(dt, { travelPx, gesture: beckon ? 'beckon' : gesture, pointer, notice, cardBelow });
      stage.render();
    };

    const setRunning = () => {
      const next = visible && !document.hidden && stage !== null;
      if (next === running) return;
      running = next;
      cancelAnimationFrame(frame);
      if (running) {
        last = performance.now();
        lastPosition = storyState.position;
        frame = requestAnimationFrame(tick);
      }
    };

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerMoved = performance.now();
      pointer = {
        x: e.clientX - (box.left + box.width / 2),
        y: e.clientY - (box.top + box.height * AvatarStage.EYES_AT),
      };
    };
    const onPointerGone = () => {
      pointer = null;
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      callbacks.current.onFail();
    };

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader
      .loadAsync(modelUrl)
      .then(async (gltf) => {
        if (disposed) return;
        if (!AvatarRig.supports(gltf.scene)) throw new Error('Unsupported skeleton');
        stage = new AvatarStage({
          canvas,
          model: gltf.scene,
          direction: storyState.direction === -1 ? -1 : 1,
          light: modest,
        });
        stageRef.current = stage;
        resize();
        await stage.compile();
        if (disposed) return;
        stage.setDaylight(storyState.position / (gestures.length - 1));
        // Pick up exactly where the still left off
        const first = gestures[Math.min(gestures.length - 1, Math.max(0, storyState.active))];
        stage.prepare(first, STILL_SECONDS[first], cardBelow);
        stage.render();
        setRunning();
        callbacks.current.onReady();
      })
      .catch(() => {
        if (!disposed) callbacks.current.onFail();
      });

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      setRunning();
    });
    seen.observe(wrap);
    const sized = new ResizeObserver(resize);
    sized.observe(wrap);
    document.addEventListener('visibilitychange', setRunning);
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerGone);
    canvas.addEventListener('webglcontextlost', onLost);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener('visibilitychange', setRunning);
      window.removeEventListener('pointermove', onPointer);
      document.documentElement.removeEventListener('pointerleave', onPointerGone);
      canvas.removeEventListener('webglcontextlost', onLost);
      stage?.dispose();
      stageRef.current = null;
    };
  }, [gestures, modelUrl]);

  return (
    <div ref={wrapRef} className="story-canvas">
      <canvas ref={canvasRef} />
      {/* Click him and he waves back */}
      <div className="story-character-hit" onClick={() => stageRef.current?.rig.react()} />
    </div>
  );
}
