import type { Metadata } from 'next';
import React from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight, ArrowUpRight, Download } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { profile, getFeaturedPublication, getGrade } from '@/content/profile';
import { buildPageMetadata, buildHomeJsonLd } from '@/lib/seo';
import { StoryStage } from '@/components/story/StoryStage';
import { Words } from '@/components/story/Words';
import { CopyButton } from '@/components/page/CopyButton';
import { CountUp } from '@/components/story/CountUp';
import { Scene } from '@/components/story/Scenery';
import { stillFor } from '@/components/story/stills';
import type { StoryChapterMeta } from '@/components/story/storyState';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return buildPageMetadata({
    locale,
    pathname: '',
    title: t('homeTitle'),
    description: t('homeDescription'),
    isHome: true,
  });
}

// The order of the walk; see docs/STORY.md
const CHAPTERS = [
  { id: 'intro', gesture: 'greet' },
  { id: 'roots', gesture: 'remember' },
  { id: 'border', gesture: 'proud' },
  { id: 'paper', gesture: 'point' },
  { id: 'question', gesture: 'present' },
  { id: 'teaching', gesture: 'explain' },
  { id: 'building', gesture: 'laptop' },
  { id: 'next', gesture: 'farewell' },
] as const satisfies readonly Omit<StoryChapterMeta, 'label'>[];

type ChapterId = (typeof CHAPTERS)[number]['id'];

const indexOf = (id: ChapterId) => CHAPTERS.findIndex((c) => c.id === id);

function Rise({ order, children }: { order: number; children: React.ReactNode }) {
  return (
    <div className="rise" style={{ '--d': order } as React.CSSProperties}>
      {children}
    </div>
  );
}

/** The one number a chapter turns on, with what it means. */
function Stat({
  value,
  caption,
  duration,
  meter,
}: {
  value: string;
  caption: string;
  duration?: number;
  /** Shows a 0–1 score against the level a guess would reach. */
  meter?: { score: number; baseline: number; label: string };
}) {
  return (
    <div className="chapter-stat">
      <CountUp value={value} duration={duration} />
      <span className="chapter-stat-caption" dir="auto">
        {caption}
      </span>
      {meter ? (
        <div
          className="meter"
          aria-hidden="true"
          style={{ '--score': meter.score, '--baseline': meter.baseline } as React.CSSProperties}
        >
          <span className="meter-fill" />
          <span className="meter-mark" />
          <span className="meter-label">{meter.label}</span>
        </div>
      ) : null}
    </div>
  );
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'story' });
  const tCta = await getTranslations({ locale, namespace: 'cta' });
  const tNav = await getTranslations({ locale, namespace: 'nav' });
  const paper = getFeaturedPublication();
  const jsonLd = buildHomeJsonLd(locale);
  const internships = profile.experience.filter((e) => /intern/i.test(e.role)).length;

  const chapters: StoryChapterMeta[] = CHAPTERS.map((c) => ({
    ...c,
    label: t(`${c.id}.label`),
  }));

  const builds = [
    { key: 'chatbot', href: null },
    { key: 'emotion', href: profile.githubProjects[0].url },
    { key: 'federated', href: profile.huggingfaceUrl },
    { key: 'websites', href: profile.websitesBuilt[0].url },
  ] as const satisfies readonly { key: string; href: string | null }[];

  // A function rather than a component, so every chapter shares `t`
  const chapter = (id: ChapterId, children: React.ReactNode) => (
    <section
      key={id}
      id={id}
      data-chapter={indexOf(id)}
      // The first card is readable before any script runs
      data-shown={indexOf(id) === 0 ? '' : undefined}
      className="chapter"
      aria-labelledby={`${id}-title`}
    >
      <Scene id={id} />
      <div className="chapter-marker" aria-hidden="true">
        <strong>{t(`${id}.marker`)}</strong>
        <span>{t(`${id}.place`)}</span>
      </div>
      {/* Only the stacked, motion-free layout shows this */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="chapter-still"
        src={stillFor(CHAPTERS[indexOf(id)].gesture)}
        alt=""
        width={756}
        height={900}
        loading="lazy"
      />
      <div className="chapter-body">
        <div className="chapter-card">
          <p className="chapter-eyebrow" dir="auto">
            {t(`${id}.eyebrow`)}
          </p>
          <h2 id={`${id}-title`} className="chapter-title" dir="auto">
            <Words text={t(`${id}.title`)} />
          </h2>
          {children}
        </div>
      </div>
    </section>
  );

  return (
    <>
      <script
        id="home-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1 className="sr-only">
        {profile.name} — {profile.roleLine}
      </h1>

      <StoryStage
        chapters={chapters}
        railLabel={t('railLabel')}
        cueLabels={{ scroll: t('scrollCue'), swipe: t('swipeCue') }}
      >
        {chapter(
          'intro',
          <>
            <Rise order={0}>
              <p className="chapter-text" dir="auto">
                {t('intro.text')}
              </p>
            </Rise>
            <Rise order={1}>
              <div className="shortcuts">
                <span className="chapter-stat-caption" dir="auto">
                  {t('intro.hurry')}
                </span>
                <a className="chip" href={profile.academicCvPath} download>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  {tCta('academicCv')}
                </a>
                <Link className="chip" href="/research">
                  {tNav('research')}
                </Link>
                <a className="chip" href="#contact">
                  {t('intro.contact')}
                </a>
              </div>
            </Rise>
          </>
        )}

        {chapter(
          'roots',
          <>
            <Rise order={0}>
              <p className="chapter-text" dir="auto">
                {t('roots.text')}
              </p>
            </Rise>
            <Rise order={1}>
              <Stat value={getGrade('high-school')} caption={t('roots.statCaption')} />
            </Rise>
          </>
        )}

        {chapter(
          'border',
          <>
            <Rise order={0}>
              <p className="chapter-text" dir="auto">
                {t('border.text')}
              </p>
            </Rise>
            <Rise order={1}>
              <p className="chapter-text chapter-text-extra" dir="auto">
                {t('border.extra')}
              </p>
            </Rise>
            <Rise order={2}>
              <Stat value={String(internships)} caption={t('border.statCaption')} duration={900} />
            </Rise>
          </>
        )}

        {chapter(
          'paper',
          <>
            <Rise order={0}>
              <p className="chapter-text" dir="auto">
                {t('paper.text')}
              </p>
            </Rise>
            <Rise order={1}>
              <Stat
                value="0.777"
                caption={t('paper.statCaption')}
                meter={{ score: 0.777, baseline: 0.33, label: t('paper.baseline') }}
              />
            </Rise>
            <Rise order={2}>
              <div className="chapter-links">
                <a className="btn-primary" href={paper.url} target="_blank" rel="noopener noreferrer">
                  {t('paper.cta')}
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <span className="chapter-stat-caption hide-mobile">doi:{paper.doi}</span>
              </div>
            </Rise>
          </>
        )}

        {chapter(
          'question',
          <>
            <Rise order={0}>
              <p className="chapter-text" dir="auto">
                {t('question.text')}
              </p>
            </Rise>
            <Rise order={1}>
              <Stat
                value="0.983"
                caption={t('question.statCaption')}
                meter={{ score: 0.983, baseline: 0.5, label: t('question.baseline') }}
              />
            </Rise>
            <Rise order={2}>
              <div className="chapter-links">
                <Link className="text-link link-arrow" href="/research">
                  {t('question.cta')} <ArrowRight className="inline w-4 h-4 rtl-flip" aria-hidden="true" />
                </Link>
                <Link className="text-link" href="/research#simulation">
                  {t('question.try')}
                </Link>
              </div>
            </Rise>
          </>
        )}

        {chapter(
          'teaching',
          <>
            <Rise order={0}>
              <p className="chapter-text" dir="auto">
                {t('teaching.text')}
              </p>
            </Rise>
            <Rise order={1}>
              <Stat value={profile.supervisedProjectsTotal} caption={t('teaching.statCaption')} />
            </Rise>
            <Rise order={2}>
              <div className="chapter-links">
                <Link className="text-link link-arrow" href="/projects#student-projects">
                  {t('teaching.cta')} <ArrowRight className="inline w-4 h-4 rtl-flip" aria-hidden="true" />
                </Link>
              </div>
            </Rise>
          </>
        )}

        {chapter(
          'building',
          <>
            <Rise order={0}>
              <ul className="build-list">
                {builds.map((item, i) => (
                  <li key={item.key}>
                    <span className="mono">{String(i + 1).padStart(2, '0')}</span>
                    <h3 dir="auto">
                      {item.href ? (
                        <a className="card-link" href={item.href} target="_blank" rel="noopener noreferrer">
                          {t(`building.items.${item.key}.title`)}
                          <ArrowUpRight className="inline w-4 h-4" aria-hidden="true" />
                        </a>
                      ) : (
                        t(`building.items.${item.key}.title`)
                      )}
                    </h3>
                    <p dir="auto">{t(`building.items.${item.key}.text`)}</p>
                  </li>
                ))}
              </ul>
            </Rise>
            <Rise order={1}>
              <div className="chapter-links">
                <Link className="text-link link-arrow" href="/projects">
                  {t('building.cta')} <ArrowRight className="inline w-4 h-4 rtl-flip" aria-hidden="true" />
                </Link>
                <a className="text-link" href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
              </div>
            </Rise>
          </>
        )}

        {chapter(
          'next',
          <>
            <Rise order={0}>
              <p className="chapter-text" dir="auto">
                {t('next.text')}
              </p>
            </Rise>
            <Rise order={1}>
              <div className="email-row">
                <a id="contact" className="contact-email" href={`mailto:${profile.emailPrimary}`} dir="ltr">
                  {profile.emailPrimary}
                </a>
                <CopyButton compact text={profile.emailPrimary} label={tCta('copyEmail')} done={tCta('copied')} />
              </div>
            </Rise>
            <Rise order={2}>
              <div className="chapter-links">
                <a className="btn-primary" href={profile.academicCvPath} download>
                  <Download className="w-4 h-4" aria-hidden="true" />
                  {tCta('academicCv')}
                </a>
                <a className="btn-quiet" href={profile.resumePath} download>
                  {tCta('resume')}
                </a>
              </div>
            </Rise>
            <Rise order={3}>
              <div className="chapter-links">
                <a className="text-link" href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
                <a className="text-link" href={profile.scholarUrl} target="_blank" rel="noopener noreferrer">
                  Scholar
                </a>
                <a className="text-link" href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
                <a className="text-link" href={profile.whatsappUrl} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
                <a className="text-link again" href="#intro">
                  {t('next.again')}
                </a>
              </div>
            </Rise>
          </>
        )}
      </StoryStage>
    </>
  );
}
