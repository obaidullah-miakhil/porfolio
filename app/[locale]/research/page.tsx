import type { Metadata } from 'next';
import React from 'react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowUpRight } from 'lucide-react';
import {
  profile,
  countPublications,
  getFeaturedPublication,
  getGrade,
  type PublicationStatus,
} from '@/content/profile';
import { buildPageMetadata, buildResearchJsonLd } from '@/lib/seo';
import { PageHero, PageSection, StatStrip } from '@/components/page/PageParts';
import { ConfidenceSimulation } from '@/components/page/ConfidenceSimulation';
import { HeadScan } from '@/components/page/HeadScan';
import { CopyButton } from '@/components/page/CopyButton';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return buildPageMetadata({
    locale,
    pathname: '/research',
    title: t('researchTitle'),
    description: t('researchDescription'),
  });
}

function Authors({ authors }: { authors: string[] }) {
  return (
    <bdi>
      {authors.map((author, i) => (
        <React.Fragment key={author}>
          {author.includes('Miakhil') ? <strong>{author}</strong> : author}
          {i < authors.length - 1 ? ', ' : ''}
        </React.Fragment>
      ))}
    </bdi>
  );
}

export default async function ResearchPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: 'researchPage' });
  const tStatus = await getTranslations({ locale, namespace: 'status' });
  const tSim = await getTranslations({ locale, namespace: 'simulation' });
  const tScan = await getTranslations({ locale, namespace: 'headScan' });
  const paper = getFeaturedPublication();
  const unpublished: PublicationStatus[] = ['review', 'preparation'];

  return (
    <div className="page">
      <script
        id="research-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(buildResearchJsonLd()) }}
      />

      <PageHero
        eyebrow={t('eyebrow')}
        title={t('heroTitle')}
        lead={t('intro')}
        figure={{ gesture: 'present', scene: 'question' }}
      />

      <StatStrip
        stats={[
          { value: '0.983', label: t('stats.auroc') },
          { value: '752,802', label: t('stats.slices') },
          {
            value: String(profile.publications.length),
            label: t('stats.papers', {
              published: countPublications('published'),
              review: countPublications('review'),
              preparation: countPublications('preparation'),
            }),
          },
          { value: getGrade('ms-ai'), label: t('stats.cgpa') },
        ]}
      />

      <PageSection id="publications" index={1} title={t('publicationsHeading')}>
        <article className="panel feature-paper">
          <div className="feature-paper-main">
            <div className="pill-row">
              <span className="pill pill-accent">{tStatus('published')}</span>
              {paper.badges?.map((badge) => (
                <span key={badge} className="pill">
                  <bdi>{badge}</bdi>
                </span>
              ))}
            </div>
            <h3 className="feature-paper-title">
              <bdi>{paper.title}</bdi>
            </h3>
            <p className="meta-line">
              <Authors authors={paper.authors} />
            </p>
            <p className="meta-line">
              <bdi>
                <cite>{paper.venue}</cite>, vol. {paper.volume}, article {paper.articleNumber} ·{' '}
                {paper.publishedDate}
                {paper.funding ? ` · ${paper.funding}` : ''}
              </bdi>
            </p>
            <p className="body-text">
              <bdi>{paper.summary}</bdi>
            </p>
            <div className="chapter-links">
              <a className="btn-primary" href={`https://doi.org/${paper.doi}`} target="_blank" rel="noopener noreferrer">
                {t('readPaper')}
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
              {paper.bibtex ? (
                <CopyButton text={paper.bibtex} label={t('copyCitation')} done={t('copied')} />
              ) : null}
            </div>
          </div>
          <div className="feature-paper-stat">
            <span className="big-number">0.777</span>
            <div
              className="meter meter-static"
              aria-hidden="true"
              style={{ '--score': 0.777, '--baseline': 0.33 } as React.CSSProperties}
            >
              <span className="meter-fill" />
              <span className="meter-mark" />
            </div>
            <span className="chapter-stat-caption" dir="auto">
              {t('stats.praucDetail')}
            </span>
          </div>
        </article>

        {unpublished.map((status) => (
          <div key={status} className="publication-group">
            <h3 className="group-title" dir="auto">
              {tStatus(status)}
              <span>{countPublications(status)}</span>
            </h3>
            <ol className="panel row-list">
              {profile.publications
                .filter((pub) => pub.status === status)
                .map((pub) => (
                  <li key={pub.id}>
                    <h4 className="row-title">
                      <bdi>{pub.title}</bdi>
                    </h4>
                    <p className="meta-line">
                      <Authors authors={pub.authors} />
                      {pub.authors[0].includes('Miakhil') ? <> · {t('firstAuthor')}</> : null}
                    </p>
                  </li>
                ))}
            </ol>
          </div>
        ))}
      </PageSection>

      <PageSection id="head-scan" index={2} title={tScan('heading')} intro={<p dir="auto">{tScan('intro')}</p>}>
        <HeadScan
          labels={{
            slice: tScan.raw('slice'),
            label: tScan('label'),
            bleed: tScan('bleed'),
            look: tScan('look'),
            again: tScan('again'),
            task: tScan('task'),
            spotted: tScan('spotted'),
            found: tScan('found'),
            drag: tScan('drag'),
            note: tScan('note'),
          }}
        />
      </PageSection>

      <PageSection id="simulation" index={3} title={tSim('heading')} intro={<p dir="auto">{tSim('intro')}</p>}>
        <ConfidenceSimulation
          labels={{
            slider: tSim('slider'),
            answered: tSim('answered'),
            wrong: tSim('wrong'),
            passed: tSim('passed'),
            avoided: tSim('avoided'),
            right: tSim('right'),
            no: tSim('no'),
            yes: tSim('yes'),
            again: tSim('again'),
            note: tSim('note'),
            summary: tSim.raw('summary'),
          }}
        />
      </PageSection>

      <PageSection id="research-projects" index={4} title={t('projectsHeading')}>
        <div className="card-grid">
          {profile.researchProjects.map((project) => (
            <article key={project.id} className="panel project-card">
              <span className="section-index">
                <bdi>{project.period}</bdi>
              </span>
              <h3 className="row-title">
                <bdi>{project.title}</bdi>
              </h3>
              <p className="body-text">
                <bdi>{project.description}</bdi>
              </p>
              {project.supervisor ? (
                <p className="meta-line">
                  {t('supervisorLabel')} <bdi>{project.supervisor}</bdi>
                </p>
              ) : null}
              <div className="pill-row card-foot">
                {project.metricsOrMethods.map((m) => (
                  <span key={m} className="pill">
                    <bdi>{m}</bdi>
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </PageSection>

      <PageSection id="interests" index={5} title={t('interestsHeading')}>
        <ul className="interest-list">
          {profile.researchInterests.map((interest) => (
            <li key={interest}>
              <bdi>{interest}</bdi>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageSection id="teaching" index={6} title={t('teachingHeading')}>
        <div className="card-grid">
          <ul className="panel row-list">
            {profile.teachingAndService.map((item) => (
              <li key={item}>
                <p className="body-text">
                  <bdi>{item}</bdi>
                </p>
              </li>
            ))}
          </ul>
          <div className="panel">
            <h3 className="row-title" dir="auto">
              {t('talksHeading')}
            </h3>
            <ul className="row-list">
              {profile.talksAndConferences.map((talk) => (
                <li key={talk.id}>
                  <p className="body-text">
                    <bdi>{talk.title}</bdi>
                  </p>
                  <p className="meta-line">
                    <bdi>
                      {talk.venue} · {talk.date}
                    </bdi>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </PageSection>
    </div>
  );
}
