'use client';

import React, { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowUpRight, Search } from 'lucide-react';
import type { SupervisedStudentProject } from '@/content/supervisedProjects';
import { GitHubIcon, LinkedInIcon } from './BrandIcons';

type StudentProject = Omit<SupervisedStudentProject, 'members'> & { members: { name: string }[] };

/** Shown before "Show all"; the live sites come first. */
const PREVIEW = 6;

export function StudentProjects({ projects }: { projects: StudentProject[] }) {
  const t = useTranslations('students');
  const [liveOnly, setLiveOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);

  const live = useMemo(() => projects.filter((p) => p.isPublished).length, [projects]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((project) => {
      if (liveOnly && !project.isPublished) return false;
      if (!q) return true;
      return [project.projectName, project.description, project.course, ...project.members.map((m) => m.name)].some(
        (text) => text.toLowerCase().includes(q)
      );
    });
  }, [projects, liveOnly, query]);

  const searching = query.trim() !== '' || liveOnly;
  const shown = expanded || searching ? matches : matches.slice(0, PREVIEW);

  return (
    <>
      <div className="panel filter-bar">
        <div className="segmented" role="group" aria-label={t('filterLabel')}>
          <button type="button" onClick={() => setLiveOnly(false)} aria-pressed={!liveOnly}>
            {t('all')} <span>{projects.length}</span>
          </button>
          <button type="button" onClick={() => setLiveOnly(true)} aria-pressed={liveOnly}>
            {t('liveOnly')} <span>{live}</span>
          </button>
        </div>
        <label className="search-field">
          <Search className="w-4 h-4" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search')}
            aria-label={t('search')}
          />
        </label>
      </div>

      <ul className="panel row-list student-list" aria-live="polite">
        {shown.length === 0 ? <li className="meta-line">{t('empty', { query: query.trim() })}</li> : null}
        {shown.map((project) => (
          <li key={project.id}>
            <div className="student-main">
              <h3 className="row-title">
                <bdi>{project.projectName}</bdi>
                {project.isPublished ? <span className="pill pill-accent">{t('liveTag')}</span> : null}
              </h3>
              <p className="body-text">
                <bdi>{project.description}</bdi>
              </p>
              <p className="meta-line">
                <bdi>{project.members.map((m) => m.name).join(', ')}</bdi>
              </p>
            </div>
            <div className="student-actions">
              {project.liveUrl ? (
                <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="chip chip-accent" aria-label={`${t('visit')}: ${project.projectName}`}>
                  {t('visit')} <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              ) : null}
              {project.githubUrl ? (
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="chip" aria-label={`${t('code')}: ${project.projectName}`}>
                  <GitHubIcon size={13} /> {t('code')}
                </a>
              ) : null}
              {project.linkedinUrl ? (
                <a href={project.linkedinUrl} target="_blank" rel="noopener noreferrer" className="chip" aria-label={`${t('demo')}: ${project.projectName}`}>
                  <LinkedInIcon size={12} /> {t('demo')}
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {!searching && matches.length > PREVIEW ? (
        <button type="button" className="btn-quiet self-start" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
          {expanded ? t('less') : t('more', { count: matches.length })}
        </button>
      ) : null}
    </>
  );
}
