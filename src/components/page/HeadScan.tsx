'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScanSearch, Undo2 } from 'lucide-react';
import { shouldSkip3D } from '@/lib/device';
import { BEST_SLICE, cut, hasBleed, LEANED, SLICES, toPath, WEIGHTS } from '@/lib/headscan';
import type { ScanStage } from '@/three/scan/ScanStage';

const LOOK_SECONDS = 2.2;
const PEAK = Math.max(...WEIGHTS);

export interface HeadScanLabels {
  /** With {n} and {total} to fill in. */
  slice: string;
  label: string;
  bleed: string;
  look: string;
  again: string;
  /** At first, on finding the bleed, and once the model has looked. */
  task: string;
  spotted: string;
  found: string;
  drag: string;
  note: string;
}

/**
 * One label for a whole scan: find the slices yourself, then let the model
 * look. The head turns in 3D where the device can; the flat picture and the
 * slider work everywhere.
 */
export function HeadScan({ labels }: { labels: HeadScanLabels }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<ScanStage | null>(null);
  const pass = useRef(0);
  const [slice, setSlice] = useState(6);
  const [looked, setLooked] = useState(false);
  /** How far down the stack the model has got, in slices from the top. */
  const [read, setRead] = useState(0);
  const [flat, setFlat] = useState(false);
  const latest = useRef({ slice, marked: false });

  // Load the 3D part only when the section is about to be seen
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (shouldSkip3D()) {
      setFlat(true);
      return;
    }
    let disposed = false;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const resize = () => {
      if (canvas.clientWidth > 0) stageRef.current?.resize(canvas.clientWidth, canvas.clientHeight);
    };
    const sized = new ResizeObserver(resize);
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) stageRef.current?.start();
    });
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        import('@/three/scan/ScanStage')
          .then(({ ScanStage }) => {
            if (disposed) return;
            stageRef.current = new ScanStage(canvas, still);
            stageRef.current.choose(latest.current.slice);
            stageRef.current.look(latest.current.marked);
            sized.observe(canvas);
            resize();
            seen.observe(canvas);
          })
          .catch(() => !disposed && setFlat(true));
      },
      { rootMargin: '500px' }
    );
    near.observe(canvas);
    return () => {
      disposed = true;
      near.disconnect();
      seen.disconnect();
      sized.disconnect();
      cancelAnimationFrame(pass.current);
      stageRef.current?.dispose();
      stageRef.current = null;
    };
  }, []);

  const marked = looked && read >= SLICES;
  useEffect(() => {
    latest.current = { slice, marked };
    stageRef.current?.choose(slice);
    stageRef.current?.look(marked);
  }, [slice, marked]);

  const look = () => {
    cancelAnimationFrame(pass.current);
    setLooked(true);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRead(SLICES);
      setSlice(BEST_SLICE);
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 1000 / LOOK_SECONDS);
      const done = Math.round(t * SLICES);
      setRead(done);
      setSlice(t < 1 ? Math.max(0, SLICES - 1 - done) : BEST_SLICE);
      if (t < 1) pass.current = requestAnimationFrame(step);
    };
    pass.current = requestAnimationFrame(step);
  };

  const reset = () => {
    cancelAnimationFrame(pass.current);
    setLooked(false);
    setRead(0);
    setSlice(6);
  };

  // Drag sideways to turn the head; vertical swipes still scroll the page
  const drag = useRef<number | null>(null);
  const shapes = useMemo(() => cut(slice), [slice]);
  const name = labels.slice.replace('{n}', String(slice + 1)).replace('{total}', String(SLICES));

  return (
    <div className="panel scan no-print" data-flat={flat || undefined}>
      <div
        className="scan-head"
        aria-hidden="true"
        onPointerDown={(e) => {
          drag.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (drag.current === null) return;
          stageRef.current?.turn((e.clientX - drag.current) * 0.009);
          drag.current = e.clientX;
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <canvas ref={canvasRef} />
        <span className="meta-line" dir="auto">
          {labels.drag}
        </span>
      </div>

      <div className="scan-side">
        <p className="scan-label" dir="auto">
          {labels.label} <strong>{labels.bleed}</strong>
        </p>
        <svg className="scan-film" viewBox="-1.12 -1.12 2.24 2.24" aria-hidden="true">
          <path className="film-skin" d={toPath(shapes.skin)} />
          <path className="film-skull" d={toPath(shapes.bone)} />
          <path className="film-gap" d={toPath(shapes.skull)} />
          <path className="film-brain" d={toPath(shapes.brain)} />
          {shapes.midline.length ? <path className="film-midline" d={toPath(shapes.midline, false)} /> : null}
          {shapes.ventricles.map((space, i) => (
            <path key={i} className="film-fluid" d={toPath(space)} />
          ))}
          {shapes.bleed ? <path className="film-blood" d={toPath(shapes.bleed)} data-found={marked || undefined} /> : null}
        </svg>
        <p className="scan-task" dir="auto" aria-live="polite">
          {marked ? labels.found : !looked && shapes.bleed ? labels.spotted : labels.task}
        </p>
      </div>

      <div className="scan-controls">
        <label className="sim-slider">
          <span dir="auto">{name}</span>
          <span className="scan-weights" aria-hidden="true">
            {WEIGHTS.map((weight, i) => (
              <i
                key={i}
                data-read={(looked && weight > LEANED && SLICES - i <= read) || undefined}
                style={{ '--w': looked && SLICES - i <= read ? weight / PEAK : 0 } as React.CSSProperties}
              />
            ))}
          </span>
          <input
            type="range"
            min={0}
            max={SLICES - 1}
            value={slice}
            aria-valuetext={hasBleed(slice) ? `${name}: ${labels.bleed}` : name}
            style={{ '--v': slice / (SLICES - 1) } as React.CSSProperties}
            onPointerDown={() => cancelAnimationFrame(pass.current)}
            onChange={(e) => {
              cancelAnimationFrame(pass.current);
              if (looked) setRead(SLICES);
              setSlice(Number(e.target.value));
            }}
          />
        </label>
        <button type="button" className={looked ? 'btn-quiet' : 'btn-primary'} onClick={looked ? reset : look}>
          {looked ? <Undo2 className="w-4 h-4" aria-hidden="true" /> : <ScanSearch className="w-4 h-4" aria-hidden="true" />}
          {looked ? labels.again : labels.look}
        </button>
      </div>

      <p className="meta-line" dir="auto">
        {labels.note}
      </p>
    </div>
  );
}
