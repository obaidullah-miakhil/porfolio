import React from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { ArrowUpRight } from 'lucide-react';
import type { EnrichedGitHubRepo } from '@/lib/github';
import type { WebsiteProjectItem } from '@/content/profile';

export function RepoCard({ repo }: { repo: EnrichedGitHubRepo }) {
  const t = useTranslations('projectsPage');

  return (
    <article className="panel project-card card-hover">
      <span className="section-index" dir="ltr">
        {repo.repoName}
      </span>
      <h3 className="row-title">
        <a href={repo.url} target="_blank" rel="noopener noreferrer" className="card-link card-cover">
          <bdi>{repo.title}</bdi>
          <ArrowUpRight className="inline w-4 h-4 ms-1" aria-hidden="true" />
        </a>
      </h3>
      <p className="body-text">
        <bdi>{repo.description}</bdi>
      </p>
      <div className="card-foot">
        <span className="pill">
          <bdi>{repo.language}</bdi>
        </span>
        {repo.date ? (
          <span className="chapter-stat-caption">
            <bdi>{repo.date}</bdi>
          </span>
        ) : null}
        {repo.stars > 0 ? (
          <span className="chapter-stat-caption">
            ★ {repo.stars} {t('starsLabel')}
          </span>
        ) : null}
      </div>
    </article>
  );
}

export function WebsiteCard({ site }: { site: WebsiteProjectItem }) {
  const t = useTranslations('projectsPage');

  return (
    <article className="panel project-card site-card card-hover">
      <div className="site-frame" aria-hidden={site.desktopImage ? undefined : true}>
        <div className="site-frame-bar" aria-hidden="true">
          <span />
          <span />
          <span />
          <em dir="ltr">{site.displayDomain}</em>
        </div>
        {site.desktopImage ? (
          <div className="relative w-full aspect-[16/10] overflow-hidden">
            <Image
              src={site.desktopImage}
              alt={`Home page of ${site.name}`}
              fill
              sizes="(max-width: 900px) 92vw, 440px"
              className="object-cover object-top"
            />
          </div>
        ) : (
          <p className="site-name" dir="ltr">
            {site.name}
          </p>
        )}
      </div>
      <h3 className="row-title">
        <a href={site.url} target="_blank" rel="noopener noreferrer" className="card-link card-cover">
          <bdi>{site.name}</bdi>
          <ArrowUpRight className="inline w-4 h-4 ms-1" aria-hidden="true" />
        </a>
      </h3>
      <p className="body-text">
        <span className="text-[var(--muted)]">{t('roleLabel')} </span>
        <bdi>{site.role}</bdi>
      </p>
    </article>
  );
}
