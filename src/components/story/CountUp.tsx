'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Counts from `from` to the number in `value` when its card comes into view.
 * Keeps the source formatting (separators, decimals, suffix such as "+" or "%").
 * The final value is server-rendered, so the number is right without JS, and
 * screen readers always get the final one.
 */
export function CountUp({
  value,
  from = 0,
  duration = 1400,
}: {
  value: string;
  from?: number;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    const panel = el?.closest('.chapter');
    if (!el || !panel || !document.documentElement.classList.contains('story-js')) return;

    const match = value.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
    if (!match) return;
    const [, prefix, numeric, suffix] = match;
    const target = parseFloat(numeric.replace(/,/g, ''));
    const decimals = numeric.includes('.') ? numeric.split('.')[1].length : 0;
    const grouped = numeric.includes(',');
    const format = (n: number) =>
      prefix +
      n.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
        useGrouping: grouped,
      }) +
      suffix;

    let frame = 0;
    const run = () => {
      cancelAnimationFrame(frame);
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 4);
        el.textContent = format(from + (target - from) * eased);
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    // The stage marks a chapter as shown in the same moment its words rise
    let shown = false;
    const sync = () => {
      if (panel.hasAttribute('data-shown') === shown && shown) return;
      shown = panel.hasAttribute('data-shown');
      cancelAnimationFrame(frame);
      if (shown) run();
      else el.textContent = format(from);
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(panel, { attributes: true, attributeFilter: ['data-shown'] });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = value;
    };
  }, [value, from, duration]);

  return (
    <span className="chapter-stat-value">
      <span ref={ref} aria-hidden="true">
        {value}
      </span>
      <span className="sr-only">{value}</span>
    </span>
  );
}
