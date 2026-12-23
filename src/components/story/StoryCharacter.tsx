'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { preload } from 'react-dom';
import { shouldSkipStoryAvatar } from '@/lib/device';
import { stillFor } from './stills';
import { onActiveChapter, type StoryChapterMeta } from './storyState';

const AVATAR_MODEL_URL = '/models/avatar.glb';
const StoryAvatar = dynamic(() => import('@/three/StoryAvatar'), { ssr: false });

/**
 * The walking 3D character. A still in the same pose and framing shows until
 * the model has loaded; if it can't, stills carry the whole story.
 */
export function StoryCharacter({
  chapters,
  enabled,
  onLive,
}: {
  chapters: StoryChapterMeta[];
  enabled: boolean;
  /** Whether he is on screen in 3D, so his world may follow. */
  onLive: (live: boolean) => void;
}) {
  const [mode, setMode] = useState<'loading' | '3d' | 'stills'>('loading');
  const [canRender, setCanRender] = useState(false);
  const [chapter, setChapter] = useState(0);
  const gestures = useMemo(() => chapters.map((c) => c.gesture), [chapters]);

  useEffect(() => {
    if (!enabled) return;
    if (shouldSkipStoryAvatar()) {
      setMode('stills');
      return;
    }
    // Fetch the model alongside the renderer's code rather than after it
    preload(AVATAR_MODEL_URL, { as: 'fetch', crossOrigin: 'anonymous' });
    setCanRender(true);
  }, [enabled]);

  useEffect(() => {
    onLive(mode === '3d');
    if (mode === '3d') return;
    return onActiveChapter((active) => {
      if (active >= 0) setChapter(active);
    });
  }, [mode, onLive]);

  return (
    <>
      {mode !== '3d' ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={gestures[chapter]}
          className="story-still"
          src={stillFor(gestures[chapter])}
          alt=""
          width={756}
          height={900}
          fetchPriority="high"
        />
      ) : null}
      {canRender && mode !== 'stills' ? (
        <div className="story-live" data-ready={mode === '3d' || undefined}>
          <StoryAvatar modelUrl={AVATAR_MODEL_URL} gestures={gestures} onReady={() => setMode('3d')} onFail={() => setMode('stills')} />
        </div>
      ) : null}
    </>
  );
}
