'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Shuffle } from 'lucide-react';
import { confidence, drawScans, tally, type Scan } from '@/lib/confidence';

const MIN = 50;
const MAX = 99;
/** Where the short demonstration leaves the slider. */
const DEMO_TO = 80;
/** Room above the piles for the two labels. */
const LABELS = 28;

export interface SimulationLabels {
  slider: string;
  answered: string;
  wrong: string;
  passed: string;
  avoided: string;
  right: string;
  no: string;
  yes: string;
  again: string;
  note: string;
  /** With {sure}, {answered}, {wrong} and {passed} to fill in. */
  summary: string;
}

/** Draws the scans and moves them to where they belong. Sleeps when all is still. */
class ScanField {
  private context: CanvasRenderingContext2D;
  private scans: Scan[] = [];
  private x = new Float32Array(0);
  private y = new Float32Array(0);
  private toX = new Float32Array(0);
  private toY = new Float32Array(0);
  private wait = new Float32Array(0);
  private width = 0;
  private height = 0;
  private radius = 4;
  private axis = 0;
  private threshold = 0.5;
  private band = 0.5;
  private frame = 0;
  private last = 0;
  private started = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private still: boolean,
    private mirrored: boolean
  ) {
    this.context = canvas.getContext('2d')!;
  }

  setScans(scans: Scan[]) {
    this.scans = scans;
    const n = scans.length;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.toX = new Float32Array(n);
    this.toY = new Float32Array(n);
    this.wait = new Float32Array(n);
    this.place();
    if (this.started) this.drop();
  }

  setThreshold(threshold: number) {
    this.threshold = threshold;
    this.place();
    if (this.started) this.wake();
  }

  resize() {
    const { clientWidth, clientHeight } = this.canvas;
    if (clientWidth === 0 || (clientWidth === this.width && clientHeight === this.height)) return;
    this.width = clientWidth;
    this.height = clientHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(clientWidth * ratio);
    this.canvas.height = Math.round(clientHeight * ratio);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.place();
    if (!this.started) return;
    this.x.set(this.toX);
    this.y.set(this.toY);
    this.wake();
  }

  /** The scans arrive from above, one after the other. */
  drop() {
    this.started = true;
    for (let i = 0; i < this.scans.length; i++) {
      this.x[i] = this.toX[i];
      this.y[i] = this.still ? this.toY[i] : -this.radius * 2;
      this.wait[i] = this.still ? 0 : i * 0.0035;
    }
    this.wake();
  }

  dispose() {
    cancelAnimationFrame(this.frame);
  }

  /** Answers pile up on the line by score; the rest go in a tray underneath. */
  private place() {
    if (this.width === 0) return;
    const columns = Math.min(60, Math.round(this.width / (this.width < 520 ? 11 : 16)));
    const pitch = this.width / columns;
    const trayRows = Math.ceil(this.scans.length / columns);
    const tray = Math.min(trayRows * pitch, this.height * 0.32);
    this.axis = this.height - tray - 14;

    const all = new Uint16Array(columns);
    const column = (scan: Scan) => Math.min(columns - 1, Math.floor(scan.score * columns));
    for (const scan of this.scans) all[column(scan)] += 1;
    const rise = Math.min(pitch, (this.axis - LABELS - 6) / Math.max(1, ...all));
    this.radius = Math.min(pitch, rise * 1.15) * 0.41;

    const filled = new Uint16Array(columns);
    const passed: number[] = [];
    this.scans.forEach((scan, i) => {
      if (confidence(scan) < this.threshold) {
        passed.push(i);
        return;
      }
      const c = column(scan);
      this.toX[i] = this.flip((c + 0.5) * pitch);
      this.toY[i] = this.axis - 3 - (filled[c] + 0.5) * rise;
      filled[c] += 1;
    });

    passed.sort((a, b) => this.scans[a].score - this.scans[b].score);
    const used = Math.ceil(passed.length / trayRows);
    const drop = tray / trayRows;
    passed.forEach((i, k) => {
      this.toX[i] = this.flip(this.width / 2 + (Math.floor(k / trayRows) - (used - 1) / 2) * pitch);
      this.toY[i] = this.axis + 11 + ((k % trayRows) + 0.5) * drop;
    });
  }

  private flip(x: number) {
    return this.mirrored ? this.width - x : x;
  }

  private wake() {
    if (this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    let moving = false;

    const gap = this.threshold - this.band;
    this.band = this.still || Math.abs(gap) < 0.0008 ? this.threshold : this.band + gap * (1 - Math.exp(-14 * dt));
    if (this.band !== this.threshold) moving = true;

    for (let i = 0; i < this.scans.length; i++) {
      if (this.wait[i] > 0) {
        this.wait[i] -= dt;
        moving = true;
        continue;
      }
      const dx = this.toX[i] - this.x[i];
      const dy = this.toY[i] - this.y[i];
      if (this.still || Math.abs(dx) + Math.abs(dy) < 0.25) {
        this.x[i] = this.toX[i];
        this.y[i] = this.toY[i];
        continue;
      }
      // Each at its own pace, so they pour rather than march
      const pace = 1 - Math.exp(-(6.5 + (i % 7)) * dt);
      this.x[i] += dx * pace;
      this.y[i] += dy * pace;
      moving = true;
    }

    this.draw();
    this.frame = moving ? requestAnimationFrame(this.tick) : 0;
  };

  private draw() {
    const { context: c, width, height, axis, radius } = this;
    c.clearRect(0, 0, width, height);

    // The part of the scale where the model stays quiet
    const half = (this.band - 0.5) * width;
    if (half > 0.5) {
      c.fillStyle = 'rgba(94, 62, 38, 0.07)';
      c.fillRect(width / 2 - half, LABELS, half * 2, axis - LABELS);
      c.fillStyle = 'rgba(20, 20, 19, 0.45)';
      c.fillRect(width / 2 - half - 0.5, LABELS, 1, axis - LABELS);
      c.fillRect(width / 2 + half - 0.5, LABELS, 1, axis - LABELS);
    }
    c.fillStyle = '#141413';
    c.fillRect(0, axis - 0.5, width, 1);

    // Four looks, one path each
    const circle = (i: number, r: number) => {
      c.moveTo(this.x[i] + r, this.y[i]);
      c.arc(this.x[i], this.y[i], r, 0, Math.PI * 2);
    };
    const each = (passed: boolean, correct: boolean, r: number) => {
      c.beginPath();
      this.scans.forEach((scan, i) => {
        if (confidence(scan) < this.threshold === passed && scan.correct === correct && this.wait[i] <= 0) circle(i, r);
      });
    };
    c.fillStyle = '#3A3733';
    each(false, true, radius);
    c.fill();
    c.fillStyle = '#F04400';
    each(false, false, radius * 1.12);
    c.fill();
    c.lineWidth = 1.4;
    c.strokeStyle = 'rgba(20, 20, 19, 0.4)';
    each(true, true, radius - 0.7);
    c.stroke();
    c.strokeStyle = '#F04400';
    each(true, false, radius - 0.7);
    c.stroke();
  }
}

/**
 * Try it: set how sure the model must be, and watch mistakes turn into scans
 * a radiologist reads. It shows itself once when it scrolls into view.
 */
export function ConfidenceSimulation({ labels }: { labels: SimulationLabels }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fieldRef = useRef<ScanField | null>(null);
  const demo = useRef(0);
  const [seed, setSeed] = useState(4);
  const [sure, setSure] = useState(MIN);
  const scans = useMemo(() => drawScans(seed), [seed]);
  const { answered, wrong, passed, avoided } = tally(scans, sure / 100);

  const stopDemo = () => cancelAnimationFrame(demo.current);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const field = new ScanField(canvas, still, document.documentElement.dir === 'rtl');
    fieldRef.current = field;
    field.resize();

    const sized = new ResizeObserver(() => field.resize());
    sized.observe(canvas);
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        seen.disconnect();
        field.drop();
        if (still) {
          setSure(DEMO_TO);
          return;
        }
        const start = performance.now() + 1900;
        const step = (now: number) => {
          const t = Math.min(1, Math.max(0, (now - start) / 2200));
          setSure(Math.round(MIN + (DEMO_TO - MIN) * t * t * (3 - 2 * t)));
          if (t < 1) demo.current = requestAnimationFrame(step);
        };
        demo.current = requestAnimationFrame(step);
      },
      { threshold: 0.4 }
    );
    seen.observe(canvas);

    return () => {
      sized.disconnect();
      seen.disconnect();
      cancelAnimationFrame(demo.current);
      field.dispose();
      fieldRef.current = null;
    };
  }, []);

  useEffect(() => fieldRef.current?.setScans(scans), [scans]);
  useEffect(() => fieldRef.current?.setThreshold(sure / 100), [sure, scans]);

  const summary = labels.summary
    .replace('{sure}', String(sure))
    .replace('{answered}', String(answered))
    .replace('{wrong}', String(wrong))
    .replace('{passed}', String(passed));

  return (
    <div className="panel sim no-print">
      <dl className="sim-numbers">
        <div>
          <dt dir="auto">{labels.answered}</dt>
          <dd>{answered}</dd>
        </div>
        <div className="sim-hot">
          <dt dir="auto">{labels.wrong}</dt>
          <dd>{wrong}</dd>
        </div>
        <div>
          <dt dir="auto">{labels.passed}</dt>
          <dd>{passed}</dd>
        </div>
        <div>
          <dt dir="auto">{labels.avoided}</dt>
          <dd>{avoided}</dd>
        </div>
      </dl>

      <div className="sim-field" aria-hidden="true">
        <span dir="auto">{labels.no}</span>
        <span dir="auto">{labels.yes}</span>
        <canvas ref={canvasRef} />
      </div>

      <div className="sim-controls">
        <label className="sim-slider">
          <span dir="auto">
            {labels.slider} <b>{sure}%</b>
          </span>
          <input
            type="range"
            min={MIN}
            max={MAX}
            value={sure}
            aria-valuetext={summary}
            style={{ '--v': (sure - MIN) / (MAX - MIN) } as React.CSSProperties}
            onPointerDown={stopDemo}
            onKeyDown={stopDemo}
            onChange={(e) => {
              stopDemo();
              setSure(Number(e.target.value));
            }}
          />
        </label>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => {
            stopDemo();
            setSeed((s) => s + 1);
          }}
        >
          <Shuffle className="w-4 h-4" aria-hidden="true" />
          {labels.again}
        </button>
      </div>

      <ul className="sim-key" aria-hidden="true">
        <li>{labels.right}</li>
        <li data-look="wrong">{labels.wrong}</li>
        <li data-look="passed">{labels.passed}</li>
        <li data-look="avoided">{labels.avoided}</li>
      </ul>
      <p className="meta-line" dir="auto">
        {labels.note}
      </p>
    </div>
  );
}
