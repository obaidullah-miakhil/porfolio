'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { isModestDevice } from '@/lib/device';
import { Mountains } from './Scenery';
import { StoryCharacter } from './StoryCharacter';
import { setActiveChapter, storyState, type StoryChapterMeta } from './storyState';

// Only once he is there in 3D; until then, and without WebGL, line drawings stand in
const StoryWorld = dynamic(() => import('@/three/StoryWorld'), { ssr: false });

/** Scroll distance per chapter, in stage heights. */
const SCROLL_PER_CHAPTER = 1.4;
/** Share of each chapter's scroll spent standing still before walking on. */
const DWELL = 0.36;
/** How close to a stop (in chapters) counts as "arrived". */
const ARRIVE = 0.16;
/** A chapter's text rises in at this distance, and resets once out of sight. */
const REVEAL = 0.5;
const FORGET = 0.98;
/** Seconds standing still at a stop before the scroll cue comes back. */
const CUE_IDLE = 6;
/** Smallest scale a chapter card may shrink to so it fits its screen. */
const MIN_CARD_SCALE = 0.72;

// Runs while the page is parsed, so the story never flashes in its stacked form
const ENABLE_SCRIPT = `try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('story-js')}catch(e){}`;

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/** Raw scroll progress → track position: hold at each stop, then travel. */
function toPosition(raw: number, last: number) {
  const i = Math.floor(raw);
  if (i >= last) return last;
  const t = Math.min(1, Math.max(0, (raw - i - DWELL) / (1 - DWELL)));
  return i + easeInOut(t);
}

export function StoryStage({
  chapters,
  railLabel,
  cueLabels,
  children,
}: {
  chapters: StoryChapterMeta[];
  railLabel: string;
  cueLabels: { scroll: string; swipe: string };
  children: React.ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const fillRef = useRef<HTMLDivElement | null>(null);
  const walkedRef = useRef<HTMLDivElement | null>(null);
  const cueRef = useRef<HTMLDivElement | null>(null);
  const gotoRef = useRef<(index: number, smooth?: boolean) => void>(() => {});
  const [enabled, setEnabled] = useState(false);
  const [current, setCurrent] = useState(0);
  const [touch, setTouch] = useState(false);
  const [live, setLive] = useState(false);
  const [world, setWorld] = useState(false);
  const count = chapters.length;

  // Horizontal mode only when motion is welcome; otherwise chapters stack
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.documentElement.classList.add('story-js');
    setEnabled(true);
    setTouch(window.matchMedia('(pointer: coarse)').matches);
    return () => document.documentElement.classList.remove('story-js');
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const sticky = stickyRef.current;
    const track = trackRef.current;
    if (!enabled || !root || !sticky || !track) return;

    const panels = Array.from(track.querySelectorAll<HTMLElement>('[data-chapter]'));
    const ridges = Array.from(sticky.querySelectorAll<SVGElement>('[data-ridge]')).map((el) => ({
      el,
      depth: Number(el.dataset.ridge),
    }));
    const ambient = document.querySelector<HTMLElement>('.ambient');
    const last = count - 1;
    let distance = 1;
    let top = 0;
    let position = -1;
    let drawn = -1;
    let lastTime = performance.now();
    let frame = 0;
    let shown = -2;
    let railed = -1;
    let lastMove = performance.now();
    let lastRaw = -1;
    let cueVisible = false;
    let size = '';
    // Where a jump in progress will end, so quick key presses add up
    let goal = { index: 0, until: 0 };

    storyState.direction = document.documentElement.dir === 'rtl' ? -1 : 1;

    // Shrink cards (CSS zoom) whose content is taller than the space they have.
    // Shrinking also lets lines run longer, so search for the largest size that
    // fits; all cards step together to keep it to a handful of layouts.
    const fitCards = () => {
      const cards = panels.flatMap((panel) => {
        const body = panel.querySelector<HTMLElement>('.chapter-body');
        const card = panel.querySelector<HTMLElement>('.chapter-card');
        return body && card ? [{ body, card, low: MIN_CARD_SCALE, high: 1, room: 0 }] : [];
      });
      cards.forEach(({ card }) => card.style.removeProperty('zoom'));
      cards.forEach((c) => (c.room = c.body.clientHeight));
      const tall = cards.filter((c) => c.room > 0 && c.card.offsetHeight > c.room);
      for (let i = 0; i < 6 && tall.length > 0; i++) {
        tall.forEach((c) => c.card.style.setProperty('zoom', String((c.low + c.high) / 2)));
        const heights = tall.map((c) => c.card.getBoundingClientRect().height);
        tall.forEach((c, k) => {
          const middle = (c.low + c.high) / 2;
          if (heights[k] <= c.room) c.low = middle;
          else c.high = middle;
        });
      }
      tall.forEach((c) => c.card.style.setProperty('zoom', c.low.toFixed(3)));
    };

    const measure = (force = false) => {
      // The stage is 100svh, which holds still when a phone's address bar hides
      const height = sticky.clientHeight;
      const next = `${window.innerWidth}x${height}`;
      if (!force && next === size) return;
      size = next;
      const raw = (window.scrollY - top) / distance;
      const wasInside = distance > 1 && raw > 0 && raw < last;
      distance = height * SCROLL_PER_CHAPTER;
      root.style.setProperty('--story-height', `${height + last * distance}px`);
      top = root.getBoundingClientRect().top + window.scrollY;
      fitCards();
      drawn = -1;
      // Stay at the same point of the walk when the window changes shape
      if (wasInside) window.scrollTo({ top: top + raw * distance, behavior: 'auto' });
    };
    const onResize = () => measure();

    const markActive = (index: number) => {
      if (index === shown) return;
      shown = index;
      panels.forEach((panel, i) => panel.toggleAttribute('data-active', i === index));
      setActiveChapter(index);
    };

    const markShown = () => {
      panels.forEach((panel, i) => {
        const away = Math.abs(position - i);
        if (away < REVEAL) panel.toggleAttribute('data-shown', true);
        else if (away > FORGET) panel.toggleAttribute('data-shown', false);
      });
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - lastTime) / 1000) || 0.016;
      lastTime = now;
      const raw = Math.min(last, Math.max(0, (window.scrollY - top) / distance));
      const target = toPosition(raw, last);

      // Scroll cue: shown at the start, and again after idling at a stop
      if (Math.abs(raw - lastRaw) > 0.0005) lastMove = now;
      lastRaw = raw;
      storyState.idle = (now - lastMove) / 1000 > CUE_IDLE;
      const showCue = position < 0.05 || (storyState.idle && Math.round(position) < last);
      if (showCue !== cueVisible) {
        cueVisible = showCue;
        cueRef.current?.toggleAttribute('data-visible', showCue);
      }

      // A light follow keeps travel smooth when the wheel moves in steps
      const next = position < 0 ? target : position + (target - position) * (1 - Math.exp(-12 * dt));
      position = Math.abs(next - target) < 0.0004 ? target : next;
      storyState.position = position;
      if (position === drawn) return;
      drawn = position;

      const shift = -position * 100 * storyState.direction;
      track.style.transform = `translate3d(${shift}vw,0,0)`;
      for (const { el, depth } of ridges) el.style.transform = `translate3d(${shift * depth}vw,0,0)`;
      const share = `scaleX(${position / last})`;
      if (fillRef.current) fillRef.current.style.transform = share;
      if (walkedRef.current) walkedRef.current.style.transform = share;
      ambient?.style.setProperty('--p', position.toFixed(3));

      const nearest = Math.round(position);
      markActive(Math.abs(position - nearest) < ARRIVE ? nearest : -1);
      markShown();
      if (nearest !== railed) {
        railed = nearest;
        setCurrent(nearest);
      }
    };

    gotoRef.current = (index, smooth = true) => {
      const clamped = Math.min(last, Math.max(0, index));
      goal = { index: clamped, until: performance.now() + (smooth ? 900 : 0) };
      window.scrollTo({
        top: top + clamped * distance + (clamped < last ? distance * 0.02 : 0),
        behavior: smooth ? 'smooth' : 'auto',
      });
    };

    const indexOfNode = (node: Element | null | undefined) => {
      const panel = node?.closest<HTMLElement>('[data-chapter]');
      return panel && track.contains(panel) ? Number(panel.dataset.chapter) : -1;
    };
    const indexFromHash = (hash: string) =>
      hash.length < 2 ? -1 : indexOfNode(document.getElementById(decodeURIComponent(hash.slice(1))));

    // In-page links (header "Contact", hash URLs) jump to the matching stop
    const onClick = (e: MouseEvent) => {
      const anchor = (e.target as Element | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null;
      if (!anchor || anchor.origin !== window.location.origin) return;
      if (anchor.pathname.replace(/\/$/, '') !== window.location.pathname.replace(/\/$/, '')) return;
      const index = indexFromHash(anchor.hash);
      if (index < 0) return;
      e.preventDefault();
      history.replaceState(null, '', anchor.hash);
      gotoRef.current(index);
    };

    // Tabbing to a link in another chapter walks there
    const onFocus = (e: FocusEvent) => {
      const index = indexOfNode(e.target as Element);
      if (index >= 0 && index !== Math.round(position)) gotoRef.current(index, false);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      const forward = storyState.direction === 1 ? 'ArrowRight' : 'ArrowLeft';
      const back = storyState.direction === 1 ? 'ArrowLeft' : 'ArrowRight';
      const raw = (window.scrollY - top) / distance;
      if (raw < -0.2 || raw > last + 0.6) return;
      const jumping = performance.now() < goal.until;
      if (e.key === forward) {
        e.preventDefault();
        gotoRef.current((jumping ? goal.index : Math.floor(raw + 0.05)) + 1);
      } else if (e.key === back) {
        e.preventDefault();
        gotoRef.current((jumping ? goal.index : Math.ceil(raw - 0.5)) - 1);
      }
    };

    measure(true);
    document.fonts?.ready.then(() => measure(true)).catch(() => {});
    const initial = indexFromHash(window.location.hash);
    if (initial > 0) gotoRef.current(initial, false);

    frame = requestAnimationFrame(tick);
    window.addEventListener('resize', onResize);
    document.addEventListener('click', onClick, true);
    track.addEventListener('focusin', onFocus);
    window.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('click', onClick, true);
      track.removeEventListener('focusin', onFocus);
      window.removeEventListener('keydown', onKey);
      root.style.removeProperty('--story-height');
      ambient?.style.removeProperty('--p');
      track.style.transform = '';
      panels.forEach((panel) => {
        panel.removeAttribute('data-active');
        panel.removeAttribute('data-shown');
        panel.querySelector<HTMLElement>('.chapter-card')?.style.removeProperty('zoom');
      });
      storyState.position = 0;
      storyState.idle = false;
    };
  }, [enabled, count]);

  return (
    <div
      ref={rootRef}
      className="story"
      style={{ '--chapters': count } as React.CSSProperties}
    >
      <script dangerouslySetInnerHTML={{ __html: ENABLE_SCRIPT }} />
      <div ref={stickyRef} className="story-sticky" data-world={(live && world) || undefined}>
        <Mountains />
        <div className="story-ground" aria-hidden="true" />
        {live && !isModestDevice() ? <StoryWorld chapters={chapters} onReady={setWorld} /> : null}
        <div ref={trackRef} className="story-track">
          <div className="story-ticks" aria-hidden="true" />
          <div ref={walkedRef} className="story-walked" aria-hidden="true" />
          {children}
        </div>
        <div className="story-character" aria-hidden="true">
          <StoryCharacter chapters={chapters} enabled={enabled} onLive={setLive} />
        </div>
        <div ref={cueRef} className="story-cue" aria-hidden="true">
          <span className={touch ? 'story-cue-swipe' : 'story-cue-mouse'} />
          {touch ? cueLabels.swipe : cueLabels.scroll}
        </div>
        <nav className="story-rail" aria-label={railLabel}>
          <div className="story-rail-line" aria-hidden="true">
            <div ref={fillRef} className="story-rail-fill" />
          </div>
          {chapters.map((chapter, i) => (
            <button
              key={chapter.id}
              type="button"
              dir="auto"
              // On phones the visible label collapses to a dot
              aria-label={`${String(i + 1).padStart(2, '0')} ${chapter.label}`}
              aria-current={current === i ? 'step' : undefined}
              onClick={() => gotoRef.current(i)}
            >
              <span>{String(i + 1).padStart(2, '0')}</span>{' '}
              <b>{chapter.label}</b>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
