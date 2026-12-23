import React from 'react';
import { Scene } from '@/components/story/Scenery';
import { stillFor } from '@/components/story/stills';
import { Words } from '@/components/story/Words';
import { Digits } from './Digits';

/**
 * Shared building blocks for the inner pages, matching the home story: a
 * large headline whose words rise in on load (wrap a phrase in *asterisks*
 * for the accent colour), the character standing on a line at the side, and
 * numbered sections with their title in the margin.
 */
export function PageHero({
  eyebrow,
  title,
  lead,
  actions,
  figure,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  actions?: React.ReactNode;
  figure: { gesture: Parameters<typeof stillFor>[0]; scene: string };
}) {
  return (
    <header className="page-hero">
      <div className="page-hero-text">
        <p className="chapter-eyebrow" dir="auto">
          {eyebrow}
        </p>
        <h1 className="page-title" dir="auto">
          <Words text={title} />
        </h1>
        {lead ? (
          <p className="page-lead" dir="auto">
            {lead}
          </p>
        ) : null}
        {actions ? <div className="chapter-links page-actions">{actions}</div> : null}
      </div>
      <div className="figure" aria-hidden="true">
        <Scene id={figure.scene} />
        {/* Pre-sized 14 KB still; the image optimiser would add nothing */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={stillFor(figure.gesture)} alt="" width={756} height={900} fetchPriority="high" />
      </div>
    </header>
  );
}

export function PageSection({
  id,
  index,
  title,
  intro,
  children,
}: {
  id: string;
  index: number;
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="page-section">
      <div className="section-head">
        <span className="section-index">{String(index).padStart(2, '0')}</span>
        <h2 id={`${id}-heading`} className="section-title" dir="auto">
          {title}
        </h2>
        {intro ? <div className="section-intro">{intro}</div> : null}
      </div>
      <div className="section-body">{children}</div>
    </section>
  );
}

/** A strip of headline numbers. */
export function StatStrip({ stats }: { stats: { value: string; label: string }[] }) {
  return (
    <dl className="panel stat-strip">
      {stats.map((stat) => (
        <div key={stat.label}>
          <dt dir="auto">{stat.label}</dt>
          <dd>
            <Digits value={stat.value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
